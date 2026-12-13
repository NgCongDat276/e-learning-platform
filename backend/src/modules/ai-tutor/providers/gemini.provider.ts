import { GoogleGenAI, type Content } from "@google/genai";
import { envConfig } from "../../../config/env.config";
import type {
  AIProvider,
  ChatMessageInput,
  EmbeddingTaskType,
  StreamChatOptions,
  StreamChatResult,
} from "./ai-provider.interface";

const EMBEDDING_BATCH_SIZE = 40;
const EMBEDDING_RPM_SAFE_LIMIT = 80; // Chừa biên an toàn dưới trần 100 RPM của Gemini Free Tier
const EMBEDDING_WINDOW_MS = 62_000;
const MAX_RETRIES = 4;
const BASE_RETRY_DELAY_MS = 1500;
const RATE_LIMIT_FALLBACK_DELAY_MS = 62_000;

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

function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; code?: string | number; message?: string };
  if (err.status === 429 || err.code === 429) return true;
  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("quota exceeded")
  );
}

/**
 * Đọc thời gian chờ từ thông báo lỗi của Google (ví dụ "Please retry in 42.5s" hoặc "retryDelay":"42s")
 */
function extractRetryDelayMs(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const msg = (error as { message?: string }).message || "";

  const retryInMatch = /retry in\s+(\d+(?:\.\d+)?)\s*s/i.exec(msg);
  if (retryInMatch) {
    const secs = Number(retryInMatch[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(70_000, Math.ceil(secs * 1000) + 1500);
    }
  }

  const retryDelayMatch = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i.exec(msg);
  if (retryDelayMatch) {
    const secs = Number(retryDelayMatch[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(70_000, Math.ceil(secs * 1000) + 1500);
    }
  }

  return null;
}

/**
 * Kiểm tra lỗi có phải dạng tạm thời (rate limit 429, quá tải 503, lỗi mạng) để retry
 */
function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if (isRateLimitError(error)) return true;
  const err = error as { status?: number; code?: string | number; message?: string };
  if (err.status === 503 || err.status === 500) {
    return true;
  }
  const msg = (err.message || "").toLowerCase();
  return (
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

      const delayMs = isRateLimitError(error)
        ? (extractRetryDelayMs(error) ?? RATE_LIMIT_FALLBACK_DELAY_MS)
        : BASE_RETRY_DELAY_MS * Math.pow(2, attempt);

      console.warn(
        `[GeminiProvider] Retryable error (attempt ${attempt + 1}/${MAX_RETRIES}), waiting ${Math.round(delayMs / 1000)}s...`,
      );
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
   * Nhúng danh sách văn bản theo từng batch 40 đoạn bằng gemini-embedding-001 (768d),
   * tự động điều tiết tốc độ dưới trần 100 RPM của Free Tier để file lớn không bị lỗi 429.
   */
  async embedTexts(
    texts: string[],
    taskType: EmbeddingTaskType,
  ): Promise<number[][]> {
    if (texts.length === 0) return [];

    const ai = this.getClient();
    const allVectors: number[][] = [];
    let windowStart = Date.now();
    let sentInWindow = 0;

    for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
      const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);

      // Nếu gửi thêm batch này sẽ vượt ngưỡng an toàn trong cửa sổ 1 phút -> chờ qua cửa sổ mới
      if (sentInWindow > 0 && sentInWindow + batch.length > EMBEDDING_RPM_SAFE_LIMIT) {
        const elapsed = Date.now() - windowStart;
        if (elapsed < EMBEDDING_WINDOW_MS) {
          const waitMs = EMBEDDING_WINDOW_MS - elapsed;
          console.log(
            `[GeminiProvider] Pacing embedding requests (${sentInWindow} sent), waiting ${Math.ceil(waitMs / 1000)}s for next RPM window...`,
          );
          await sleep(waitMs);
        }
        windowStart = Date.now();
        sentInWindow = 0;
      }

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

      sentInWindow += batch.length;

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
