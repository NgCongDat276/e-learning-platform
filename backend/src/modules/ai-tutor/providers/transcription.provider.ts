import fsp from "fs/promises";
import { GoogleGenAI, Type, type Part } from "@google/genai";
import { envConfig } from "../../../config/env.config";
import type { ExtractedAudioPart } from "../ingestion/audio-extractor";
import type { TranscriptSegment } from "../ingestion/subtitle-parser";

export interface TranscriptionResult {
  segments: TranscriptSegment[];
  rawText: string;
  source: "auto_gemini";
  language: string;
}

export interface TranscribeAudioPartsOptions {
  /** Tiêu đề bài học giúp Gemini nhận diện chính xác thuật ngữ chuyên ngành. */
  lessonTitle?: string;
  /** Gợi ý ngôn ngữ nói chính (ví dụ: "vi", "en"). */
  languageHint?: string;
  /** Callback tiến độ sau khi xử lý xong từng đoạn audio. */
  onPartProgress?: (completedParts: number, totalParts: number) => void;
}

export interface TranscriptionProvider {
  transcribeAudioParts(
    parts: ExtractedAudioPart[],
    options?: TranscribeAudioPartsOptions,
  ): Promise<TranscriptionResult>;
}

interface RawGeminiTranscriptResponse {
  language?: unknown;
  segments?: Array<{
    start?: unknown;
    end?: unknown;
    text?: unknown;
  }>;
}

const INLINE_AUDIO_MAX_BYTES = 10 * 1024 * 1024; // 10MB (8 phút MP3 32kbps chỉ ~2MB)
const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1500;

const TRANSCRIPT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    language: {
      type: Type.STRING,
      description: "Primary spoken language ISO 639-1 code (e.g., vi, en)",
    },
    segments: {
      type: Type.ARRAY,
      description:
        "Chronological list of spoken segments with accurate timestamps in seconds relative to this audio clip",
      items: {
        type: Type.OBJECT,
        properties: {
          start: {
            type: Type.NUMBER,
            description: "Segment start time in seconds within this audio clip",
          },
          end: {
            type: Type.NUMBER,
            description: "Segment end time in seconds within this audio clip",
          },
          text: {
            type: Type.STRING,
            description: "Verbatim spoken transcript text for this segment",
          },
        },
        required: ["start", "end", "text"],
      },
    },
  },
  required: ["language", "segments"],
};

function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; message?: string };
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

function buildTranscriptionPrompt(options?: TranscribeAudioPartsOptions): string {
  const lines = [
    "Transcribe the spoken lecture audio accurately with timestamps.",
    "Rules:",
    "1. Transcribe verbatim in the original spoken language (keep English technical terms as spoken; do NOT translate).",
    "2. Split the speech into natural sentence-level segments of roughly 5 to 15 seconds each.",
    "3. Provide accurate `start` and `end` timestamps in seconds relative to the beginning of this audio clip (starting from 0).",
    "4. Ignore pure background noise or music. If there is no speech in this clip, return an empty `segments` array.",
    "5. Return valid JSON matching the requested schema only.",
  ];

  if (options?.lessonTitle?.trim()) {
    lines.push(
      `Lesson title context (for accurate technical spelling): "${options.lessonTitle.trim()}"`,
    );
  }

  if (options?.languageHint?.trim()) {
    lines.push(`Expected primary language: ${options.languageHint.trim()}`);
  }

  return lines.join("\n");
}

function parseGeminiJsonResponse(rawText: string): RawGeminiTranscriptResponse {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    return { segments: [] };
  }

  const parsed = JSON.parse(cleaned) as RawGeminiTranscriptResponse;
  return parsed && typeof parsed === "object" ? parsed : { segments: [] };
}

function roundSeconds(value: number): number {
  return Math.round(value * 100) / 100;
}

export class GeminiTranscriptionProvider implements TranscriptionProvider {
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
   * Transcribe một đoạn audio .mp3 bằng Gemini 2.5 Flash Audio (Structured Output JSON).
   * Tự chọn inline base64 cho file <= 10MB và Gemini Files API (có dọn file sau khi xong) cho file lớn hơn.
   */
  private async transcribeSinglePart(
    part: ExtractedAudioPart,
    prompt: string,
  ): Promise<{ language: string; segments: TranscriptSegment[] }> {
    const ai = this.getClient();
    let uploadedFileName: string | null = null;

    try {
      let audioPart: Part;

      if (part.sizeBytes <= INLINE_AUDIO_MAX_BYTES) {
        const buffer = await fsp.readFile(part.filePath);
        audioPart = {
          inlineData: {
            mimeType: "audio/mpeg",
            data: buffer.toString("base64"),
          },
        };
      } else {
        const uploaded = await withRetry(() =>
          ai.files.upload({
            file: part.filePath,
            config: { mimeType: "audio/mpeg" },
          }),
        );

        uploadedFileName = uploaded.name ?? null;
        if (!uploaded.uri) {
          throw new Error("Gemini Files API did not return a file URI");
        }

        audioPart = {
          fileData: {
            fileUri: uploaded.uri,
            mimeType: uploaded.mimeType ?? "audio/mpeg",
          },
        };
      }

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: envConfig.AI.GEMINI_CHAT_MODEL,
          contents: [
            {
              role: "user",
              parts: [audioPart, { text: prompt }],
            },
          ],
          config: {
            temperature: 0,
            responseMimeType: "application/json",
            responseSchema: TRANSCRIPT_RESPONSE_SCHEMA,
          },
        }),
      );

      const parsed = parseGeminiJsonResponse(response.text ?? "");
      const language =
        typeof parsed.language === "string" && parsed.language.trim()
          ? parsed.language.trim().slice(0, 20)
          : "vi";

      const rawSegments = Array.isArray(parsed.segments) ? parsed.segments : [];
      const segments: TranscriptSegment[] = [];

      for (const item of rawSegments) {
        const text =
          typeof item?.text === "string"
            ? item.text.replace(/\u0000/g, "").replace(/\s+/g, " ").trim()
            : "";
        if (!text) continue;

        const rawStart = Number(item?.start);
        const rawEnd = Number(item?.end);
        const localStart =
          Number.isFinite(rawStart) && rawStart >= 0 ? rawStart : 0;
        const localEnd =
          Number.isFinite(rawEnd) && rawEnd >= localStart ? rawEnd : localStart;

        segments.push({
          start: roundSeconds(localStart + part.offsetSeconds),
          end: roundSeconds(localEnd + part.offsetSeconds),
          text,
        });
      }

      return { language, segments };
    } finally {
      if (uploadedFileName) {
        await ai.files
          .delete({ name: uploadedFileName })
          .catch((err) =>
            console.warn(
              `[GeminiTranscriptionProvider] Failed to delete remote file ${uploadedFileName}:`,
              err,
            ),
          );
      }
    }
  }

  /**
   * Transcribe toàn bộ danh sách các đoạn audio đã tách từ FFmpeg và ghép lại kèm offset thời gian.
   */
  async transcribeAudioParts(
    parts: ExtractedAudioPart[],
    options?: TranscribeAudioPartsOptions,
  ): Promise<TranscriptionResult> {
    if (parts.length === 0) {
      throw new Error("Không có đoạn audio nào để thực hiện chuyển giọng nói thành văn bản.");
    }

    const prompt = buildTranscriptionPrompt(options);
    const allSegments: TranscriptSegment[] = [];
    let detectedLanguage = options?.languageHint?.trim() || "vi";

    for (let i = 0; i < parts.length; i++) {
      const partResult = await this.transcribeSinglePart(parts[i], prompt);

      if (i === 0 && partResult.language) {
        detectedLanguage = partResult.language;
      }

      allSegments.push(...partResult.segments);
      options?.onPartProgress?.(i + 1, parts.length);
    }

    allSegments.sort((a, b) => a.start - b.start);

    if (allSegments.length === 0) {
      throw new Error(
        "Không nhận diện được lời nói nào trong video bài giảng.",
      );
    }

    const rawText = allSegments
      .map((seg) => seg.text)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    return {
      segments: allSegments,
      rawText,
      source: "auto_gemini",
      language: detectedLanguage,
    };
  }
}

export const transcriptionProvider: TranscriptionProvider =
  new GeminiTranscriptionProvider();
