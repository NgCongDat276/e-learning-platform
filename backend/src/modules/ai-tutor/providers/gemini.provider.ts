import { GoogleGenAI, type Content } from "@google/genai";
import { envConfig } from "../../../config/env.config";
import type {
  AIProvider,
  ChatMessageInput,
  EmbeddingTaskType,
  StreamChatOptions,
  StreamChatResult,
} from "./ai-provider.interface";

const EMBEDDING_BATCH_SIZE = 50;
const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1000;

/**
 * Chuẩn hóa vector theo chuẩn L2 (unit vector) để phép đo Cosine Distance (<=>)
 * trong pgvector đạt độ chính xác tối đa khi giảm chiều về 768.
 */
function l2Normalize(vector: number[]): number[] {
  let sumSquares = 0;
  for (let i = 0; i < vector.length; i++) {
    sumSquares += vector[i] * vector[i];
  }
  const norm = Math.sqrt(sumSquares);
  if (norm === 0) return vector;
  return vector.map((v) => v / norm);
}

/**
 * Kiểm tra lỗi có phải dạng tạm thời (rate limit 429, quá tải 503, lỗi mạng) để retry
 */
function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; code?: string | number; message?: string };
  if (err.status === 429 || err.status === 503 || err.status === 500) {
    return true;
  }
  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("unavailable") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout")
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === MAX_RETRIES || !isRetryableError(error)) {
        throw error;
      }
      const delayMs = BASE_RETRY_DELAY_MS * Math.pow(2, attempt);
      await sleep(delayMs);
    }
  }
  throw lastError;
}

export class GeminiProvider implements AIProvider {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (!envConfig.AI.GEMINI_API_KEY) {
      throw new Error(
        "GEMINI_API_KEY is not configured in backend environment variables",
      );
    }
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: envConfig.AI.GEMINI_API_KEY });
    }
    return this.client;
  }

  /**
   * Nhúng danh sách văn bản theo từng batch 50 đoạn bằng gemini-embedding-001 (768d)
   */
  async embedTexts(
    texts: string[],
    taskType: EmbeddingTaskType,
  ): Promise<number[][]> {
    if (texts.length === 0) return [];

    const ai = this.getClient();
    const allVectors: number[][] = [];

    for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
      const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);

      const response = await withRetry(() =>
        ai.models.embedContent({
          model: envConfig.AI.GEMINI_EMBEDDING_MODEL,
          contents: batch,
          config: {
            outputDimensionality: envConfig.AI.EMBEDDING_DIMENSIONS,
            taskType,
          },
        }),
      );

      const embeddings = response.embeddings ?? [];
      if (embeddings.length !== batch.length) {
        throw new Error(
          `Gemini embedding count mismatch: expected ${batch.length}, got ${embeddings.length}`,
        );
      }

      for (const item of embeddings) {
        if (!item.values || item.values.length === 0) {
          throw new Error("Gemini returned an empty embedding vector");
        }
        allVectors.push(l2Normalize(item.values));
      }
    }

    return allVectors;
  }

  /**
   * Viết lại câu hỏi nối tiếp thành câu hỏi độc lập dựa trên lịch sử gần nhất
   */
  async rewriteStandaloneQuestion(
    history: ChatMessageInput[],
    latestQuestion: string,
  ): Promise<string> {
    const trimmed = latestQuestion.trim();
    if (history.length === 0) {
      return trimmed;
    }

    try {
      const ai = this.getClient();
      const recentHistory = history
        .slice(-6)
        .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.content}`)
        .join("\n");

      const prompt = [
        "Given the following conversation history and a follow-up question from a student, rewrite the follow-up question into a clear, standalone search query in the SAME language.",
        "Do NOT answer the question. Do NOT add explanations. Return ONLY the rewritten standalone question.",
        "If the follow-up question is already standalone or changes topic completely, return it as-is.",
        "",
        "Conversation history:",
        recentHistory,
        "",
        `Follow-up question: ${trimmed}`,
        "Standalone question:",
      ].join("\n");

      const response = await ai.models.generateContent({
        model: envConfig.AI.GEMINI_CHAT_MODEL,
        contents: prompt,
        config: {
          temperature: 0.1,
          maxOutputTokens: 200,
        },
      });

      const rewritten = response.text?.trim();
      return rewritten && rewritten.length > 0 ? rewritten : trimmed;
    } catch (error) {
      console.warn(
        "[GeminiProvider] Failed to rewrite standalone question, using original:",
        error,
      );
      return trimmed;
    }
  }

  /**
   * Sinh câu trả lời dạng streaming bằng gemini-2.5-flash, hỗ trợ AbortSignal
   */
  async streamChat(
    options: StreamChatOptions,
    onToken: (delta: string) => void,
  ): Promise<StreamChatResult> {
    const ai = this.getClient();

    const contents: Content[] = [
      ...options.history.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })),
      {
        role: "user",
        parts: [{ text: options.userMessage }],
      },
    ];

    const stream = await ai.models.generateContentStream({
      model: envConfig.AI.GEMINI_CHAT_MODEL,
      contents,
      config: {
        systemInstruction: options.systemPrompt,
        temperature: 0.2,
        abortSignal: options.signal,
      },
    });

    let fullText = "";
    let promptTokens: number | undefined;
    let completionTokens: number | undefined;

    for await (const chunk of stream) {
      if (options.signal?.aborted) {
        break;
      }

      const delta = chunk.text;
      if (delta) {
        fullText += delta;
        onToken(delta);
      }

      if (chunk.usageMetadata) {
        promptTokens = chunk.usageMetadata.promptTokenCount ?? promptTokens;
        completionTokens =
          chunk.usageMetadata.candidatesTokenCount ?? completionTokens;
      }
    }

    return {
      fullText,
      promptTokens,
      completionTokens,
    };
  }
}

export const geminiProvider: AIProvider = new GeminiProvider();
