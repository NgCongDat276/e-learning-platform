import prisma from "../../../prisma";
import {
  Prisma,
  indexing_status,
  knowledge_source_type,
  lesson_type,
  transcript_source,
} from "@prisma/client";
import { emitToUser } from "../../../common/socket/socket";
import { uploadService } from "../../upload/upload.service";
import { geminiProvider } from "../providers/gemini.provider";
import { transcriptionProvider } from "../providers/transcription.provider";
import {
  extractAudioFromVideoUrl,
  type ExtractedAudioResult,
} from "./audio-extractor";
import { cleanExtractedText, parseDocumentBuffer } from "./document-parser";
import type { TranscriptSegment } from "./subtitle-parser";
import { chunkDocumentSections } from "./text-chunker";
import { chunkTranscript } from "./transcript-chunker";

export interface EmbeddableChunk {
  chunkIndex: number;
  content: string;
  pageNumber?: number | null;
  startSeconds?: number | null;
  endSeconds?: number | null;
  tokenCount: number;
}

export interface IndexingStatusEvent {
  lessonId: string;
  resourceId: string;
  status: indexing_status;
  chunkCount?: number;
  error?: string | null;
}

export type TranscriptStatusStep =
  | "downloading_video"
  | "extracting_audio"
  | "transcribing"
  | "indexing"
  | "ready"
  | "failed";

export interface TranscriptStatusEvent {
  lessonId: string;
  status: indexing_status;
  step: TranscriptStatusStep;
  chunkCount?: number;
  completedParts?: number;
  totalParts?: number;
  error?: string | null;
}

function parseStoredSegments(raw: unknown): TranscriptSegment[] | null {
  if (!Array.isArray(raw)) return null;
  const segments: TranscriptSegment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as { start?: unknown; end?: unknown; text?: unknown };
    const start = Number(rec.start);
    const end = Number(rec.end);
    const text = typeof rec.text === "string" ? rec.text.trim() : "";
    if (!text || !Number.isFinite(start) || !Number.isFinite(end)) continue;
    segments.push({ start, end, text });
  }
  return segments.length > 0 ? segments : null;
}

function formatVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message.slice(0, 500);
  }
  return "Unknown error occurred during indexing";
}

export class IndexingService {
  private activeJobs = new Set<string>();

  private emitIndexingStatus(
    userId: string | undefined,
    payload: IndexingStatusEvent,
  ): void {
    if (!userId) return;
    emitToUser(userId, "ai:indexing_status", payload);
  }

  private emitTranscriptStatus(
    userId: string | undefined,
    payload: TranscriptStatusEvent,
  ): void {
    if (!userId) return;
    emitToUser(userId, "ai:transcript_status", payload);
  }

  /**
   * Chèn danh sách chunks kèm vector vào PostgreSQL theo từng lô (Bulk INSERT)
   * để tránh quá nhiều round-trip làm hết hạn transaction.
   */
  private async insertChunksWithEmbeddings(
    tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
    params: {
      lessonId: string;
      resourceId: string | null;
      sourceType: knowledge_source_type;
      sourceTitle: string;
      chunks: EmbeddableChunk[];
      embeddings: number[][];
    },
  ): Promise<void> {
    const {
      lessonId,
      resourceId,
      sourceType,
      sourceTitle,
      chunks,
      embeddings,
    } = params;

    const INSERT_BATCH_SIZE = 30;

    for (let start = 0; start < chunks.length; start += INSERT_BATCH_SIZE) {
      const end = Math.min(start + INSERT_BATCH_SIZE, chunks.length);
      const rowFragments: Prisma.Sql[] = [];

      for (let i = start; i < end; i++) {
        const chunk = chunks[i];
        const vectorLiteral = formatVectorLiteral(embeddings[i]);

        rowFragments.push(
          resourceId
            ? Prisma.sql`(
                ${lessonId}::uuid,
                ${resourceId}::uuid,
                ${sourceType}::knowledge_source_type,
                ${sourceTitle},
                ${chunk.chunkIndex},
                ${chunk.content},
                ${chunk.pageNumber ?? null},
                ${chunk.startSeconds ?? null},
                ${chunk.endSeconds ?? null},
                ${chunk.tokenCount},
                ${vectorLiteral}::vector
              )`
            : Prisma.sql`(
                ${lessonId}::uuid,
                NULL,
                ${sourceType}::knowledge_source_type,
                ${sourceTitle},
                ${chunk.chunkIndex},
                ${chunk.content},
                ${chunk.pageNumber ?? null},
                ${chunk.startSeconds ?? null},
                ${chunk.endSeconds ?? null},
                ${chunk.tokenCount},
                ${vectorLiteral}::vector
              )`,
        );
      }

      await tx.$executeRaw(Prisma.sql`
        INSERT INTO "lesson_knowledge_chunks" (
          "lesson_id",
          "resource_id",
          "source_type",
          "source_title",
          "chunk_index",
          "content",
          "page_number",
          "start_seconds",
          "end_seconds",
          "token_count",
          "embedding"
        )
        VALUES ${Prisma.join(rowFragments)}
      `);
    }
  }

  /**
   * Tải file tài liệu từ Cloudflare R2 -> Parse -> Chunk -> Embed -> Lưu pgvector
   * và phát trạng thái realtime qua Socket.IO cho giảng viên.
   */
  async indexResourceAsync(
    resourceId: string,
    requestedByUserId?: string,
  ): Promise<void> {
    const jobKey = `resource:${resourceId}`;
    if (this.activeJobs.has(jobKey)) {
      return;
    }

    this.activeJobs.add(jobKey);
    let lessonId = "";
    let notifyUserId = requestedByUserId;

    try {
      const resource = await prisma.lesson_resources.findUnique({
        where: { id: resourceId },
      });

      if (!resource || !resource.include_in_ai) {
        return;
      }

      lessonId = resource.lesson_id;
      notifyUserId = requestedByUserId ?? resource.created_by ?? undefined;

      await prisma.lesson_resources.update({
        where: { id: resourceId },
        data: {
          indexing_status: indexing_status.processing,
          indexing_error: null,
          updated_at: new Date(),
        },
      });

      this.emitIndexingStatus(notifyUserId, {
        lessonId,
        resourceId,
        status: indexing_status.processing,
      });

      // 1. Tải Buffer từ Cloudflare R2
      const buffer = await uploadService.getObjectBuffer(resource.r2_key);

      // 2. Parse text theo định dạng file (PDF giữ pageNumber)
      const sections = await parseDocumentBuffer(
        buffer,
        resource.mime_type,
        resource.file_name,
      );

      // 3. Chia nhỏ thành các chunks có overlap
      const chunks = chunkDocumentSections(sections);
      if (chunks.length === 0) {
        throw new Error("Không trích xuất được đoạn văn bản hợp lệ từ tài liệu.");
      }

      // 4. Nhúng vector hàng loạt qua Gemini Embedding
      const embeddings = await geminiProvider.embedTexts(
        chunks.map((c) => c.content),
        "RETRIEVAL_DOCUMENT",
      );

      // 5. Thay thế chunks cũ và cập nhật trạng thái trong 1 transaction
      await prisma.$transaction(
        async (tx) => {
          await tx.lesson_knowledge_chunks.deleteMany({
            where: { resource_id: resourceId },
          });

          await this.insertChunksWithEmbeddings(tx, {
            lessonId: resource.lesson_id,
            resourceId,
            sourceType: knowledge_source_type.document,
            sourceTitle: resource.title || resource.file_name,
            chunks,
            embeddings,
          });

          await tx.lesson_resources.update({
            where: { id: resourceId },
            data: {
              indexing_status: indexing_status.ready,
              indexing_error: null,
              chunk_count: chunks.length,
              indexed_at: new Date(),
              updated_at: new Date(),
            },
          });
        },
        { maxWait: 10000, timeout: 60000 },
      );

      this.emitIndexingStatus(notifyUserId, {
        lessonId,
        resourceId,
        status: indexing_status.ready,
        chunkCount: chunks.length,
      });
    } catch (error) {
      const errorMessage = extractErrorMessage(error);
      console.error(
        `[IndexingService] Failed to index resource ${resourceId}:`,
        error,
      );

      try {
        await prisma.lesson_resources.update({
          where: { id: resourceId },
          data: {
            indexing_status: indexing_status.failed,
            indexing_error: errorMessage,
            updated_at: new Date(),
          },
        });
      } catch (dbErr) {
        console.error(
          `[IndexingService] Failed to persist failed status for ${resourceId}:`,
          dbErr,
        );
      }

      if (lessonId) {
        this.emitIndexingStatus(notifyUserId, {
          lessonId,
          resourceId,
          status: indexing_status.failed,
          error: errorMessage,
        });
      }
    } finally {
      this.activeJobs.delete(jobKey);
    }
  }

  /**
   * Tự động chunk & embed nội dung văn bản của bài học (lessons.lesson_content)
   */
  async indexLessonTextAsync(lessonId: string): Promise<void> {
    const jobKey = `lesson_text:${lessonId}`;
    if (this.activeJobs.has(jobKey)) {
      return;
    }

    this.activeJobs.add(jobKey);

    try {
      const lesson = await prisma.lessons.findUnique({
        where: { id: lessonId },
        select: { id: true, title: true, lesson_content: true },
      });

      if (!lesson) {
        return;
      }

      const cleaned = lesson.lesson_content
        ? cleanExtractedText(lesson.lesson_content)
        : "";

      if (cleaned.length < 10) {
        await prisma.lesson_knowledge_chunks.deleteMany({
          where: {
            lesson_id: lessonId,
            source_type: knowledge_source_type.lesson_text,
          },
        });
        return;
      }

      const chunks = chunkDocumentSections([{ text: cleaned }]);
      if (chunks.length === 0) {
        return;
      }

      const embeddings = await geminiProvider.embedTexts(
        chunks.map((c) => c.content),
        "RETRIEVAL_DOCUMENT",
      );

      await prisma.$transaction(
        async (tx) => {
          await tx.lesson_knowledge_chunks.deleteMany({
            where: {
              lesson_id: lessonId,
              source_type: knowledge_source_type.lesson_text,
            },
          });

          await this.insertChunksWithEmbeddings(tx, {
            lessonId,
            resourceId: null,
            sourceType: knowledge_source_type.lesson_text,
            sourceTitle: lesson.title,
            chunks,
            embeddings,
          });
        },
        { maxWait: 10000, timeout: 60000 },
      );
    } catch (error) {
      console.error(
        `[IndexingService] Failed to index lesson_content for lesson ${lessonId}:`,
        error,
      );
    } finally {
      this.activeJobs.delete(jobKey);
    }
  }

  /**
   * Core logic chia chunk + embed + lưu pgvector cho bảng lesson_transcripts.
   */
  private async runTranscriptIndexingCore(
    lessonId: string,
    requestedByUserId?: string,
  ): Promise<void> {
    const transcript = await prisma.lesson_transcripts.findUnique({
      where: { lesson_id: lessonId },
      include: {
        lessons: {
          select: { title: true },
        },
      },
    });

    if (!transcript) {
      return;
    }

    this.emitTranscriptStatus(requestedByUserId, {
      lessonId,
      status: indexing_status.processing,
      step: "indexing",
    });

    const segments = parseStoredSegments(transcript.segments);
    const cleanedRawText = cleanExtractedText(transcript.raw_text || "");

    const chunks = chunkTranscript({
      segments,
      rawText: cleanedRawText,
    });

    if (chunks.length === 0) {
      throw new Error(
        "Transcript không có nội dung hợp lệ để lập chỉ mục cho AI.",
      );
    }

    const embeddings = await geminiProvider.embedTexts(
      chunks.map((c) => c.content),
      "RETRIEVAL_DOCUMENT",
    );

    const sourceTitle = transcript.lessons.title
      ? `Video Transcript: ${transcript.lessons.title}`.slice(0, 255)
      : "Video Lecture Transcript";

    await prisma.$transaction(
      async (tx) => {
        await tx.lesson_knowledge_chunks.deleteMany({
          where: {
            lesson_id: lessonId,
            source_type: knowledge_source_type.video_transcript,
          },
        });

        await this.insertChunksWithEmbeddings(tx, {
          lessonId,
          resourceId: null,
          sourceType: knowledge_source_type.video_transcript,
          sourceTitle,
          chunks,
          embeddings,
        });

        await tx.lesson_transcripts.update({
          where: { lesson_id: lessonId },
          data: {
            indexing_status: indexing_status.ready,
            indexing_error: null,
            chunk_count: chunks.length,
            indexed_at: new Date(),
            updated_at: new Date(),
          },
        });
      },
      { maxWait: 10000, timeout: 60000 },
    );

    this.emitTranscriptStatus(requestedByUserId, {
      lessonId,
      status: indexing_status.ready,
      step: "ready",
      chunkCount: chunks.length,
    });
  }

  /**
   * Lập chỉ mục cho transcript đã có sẵn trong DB (từ upload .srt/.vtt hoặc chỉnh sửa thủ công).
   */
  async indexTranscriptAsync(
    lessonId: string,
    requestedByUserId?: string,
  ): Promise<void> {
    const jobKey = `transcript:${lessonId}`;
    if (this.activeJobs.has(jobKey)) {
      return;
    }

    this.activeJobs.add(jobKey);

    try {
      await prisma.lesson_transcripts.update({
        where: { lesson_id: lessonId },
        data: {
          indexing_status: indexing_status.processing,
          indexing_error: null,
          updated_at: new Date(),
        },
      });

      await this.runTranscriptIndexingCore(lessonId, requestedByUserId);
    } catch (error) {
      const errorMessage = extractErrorMessage(error);
      console.error(
        `[IndexingService] Failed to index transcript for lesson ${lessonId}:`,
        error,
      );

      try {
        await prisma.lesson_transcripts.update({
          where: { lesson_id: lessonId },
          data: {
            indexing_status: indexing_status.failed,
            indexing_error: errorMessage,
            updated_at: new Date(),
          },
        });
      } catch (dbErr) {
        console.error(
          `[IndexingService] Failed to persist failed transcript status for ${lessonId}:`,
          dbErr,
        );
      }

      this.emitTranscriptStatus(requestedByUserId, {
        lessonId,
        status: indexing_status.failed,
        step: "failed",
        error: errorMessage,
      });
    } finally {
      this.activeJobs.delete(jobKey);
    }
  }

  /**
   * Tự động tải video R2 -> FFmpeg tách/cắt audio -> Gemini 2.5 Flash Audio -> Lưu DB & Index pgvector.
   */
  async transcribeAndIndexVideoAsync(
    lessonId: string,
    requestedByUserId?: string,
  ): Promise<void> {
    const jobKey = `transcript:${lessonId}`;
    if (this.activeJobs.has(jobKey)) {
      return;
    }

    this.activeJobs.add(jobKey);
    let audioResult: ExtractedAudioResult | null = null;

    try {
      const lesson = await prisma.lessons.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          title: true,
          lesson_type: true,
          content_url: true,
        },
      });

      if (!lesson) {
        throw new Error("Không tìm thấy bài học để trích xuất transcript.");
      }

      if (lesson.lesson_type !== lesson_type.video || !lesson.content_url) {
        throw new Error(
          "Bài học phải thuộc loại video và đã có đường dẫn video để trích xuất transcript.",
        );
      }

      await prisma.lesson_transcripts.upsert({
        where: { lesson_id: lessonId },
        create: {
          lesson_id: lessonId,
          source: transcript_source.auto_gemini,
          language: "vi",
          raw_text: "",
          indexing_status: indexing_status.processing,
          indexing_error: null,
        },
        update: {
          indexing_status: indexing_status.processing,
          indexing_error: null,
          updated_at: new Date(),
        },
      });

      // 1. Tải video và tách audio MP3 8 phút/đoạn bằng FFmpeg
      audioResult = await extractAudioFromVideoUrl(lesson.content_url, {
        onStage: (stage) => {
          this.emitTranscriptStatus(requestedByUserId, {
            lessonId,
            status: indexing_status.processing,
            step: stage,
          });
        },
      });

      // 2. Gọi Gemini 2.5 Flash Audio chuyển lời nói thành segments có timestamp
      this.emitTranscriptStatus(requestedByUserId, {
        lessonId,
        status: indexing_status.processing,
        step: "transcribing",
        completedParts: 0,
        totalParts: audioResult.parts.length,
      });

      const transcription = await transcriptionProvider.transcribeAudioParts(
        audioResult.parts,
        {
          lessonTitle: lesson.title,
          onPartProgress: (completedParts, totalParts) => {
            this.emitTranscriptStatus(requestedByUserId, {
              lessonId,
              status: indexing_status.processing,
              step: "transcribing",
              completedParts,
              totalParts,
            });
          },
        },
      );

      // 3. Lưu transcript & segments vào DB
      await prisma.lesson_transcripts.upsert({
        where: { lesson_id: lessonId },
        create: {
          lesson_id: lessonId,
          source: transcript_source.auto_gemini,
          language: transcription.language,
          raw_text: transcription.rawText,
          segments: transcription.segments as unknown as Prisma.InputJsonValue,
          indexing_status: indexing_status.processing,
          indexing_error: null,
        },
        update: {
          source: transcript_source.auto_gemini,
          language: transcription.language,
          raw_text: transcription.rawText,
          segments: transcription.segments as unknown as Prisma.InputJsonValue,
          indexing_status: indexing_status.processing,
          indexing_error: null,
          updated_at: new Date(),
        },
      });

      // 4. Chunk theo cửa sổ thời gian, nhúng vector và lưu vào pgvector
      await this.runTranscriptIndexingCore(lessonId, requestedByUserId);
    } catch (error) {
      const errorMessage = extractErrorMessage(error);
      console.error(
        `[IndexingService] Failed to auto-transcribe lesson ${lessonId}:`,
        error,
      );

      try {
        await prisma.lesson_transcripts.update({
          where: { lesson_id: lessonId },
          data: {
            indexing_status: indexing_status.failed,
            indexing_error: errorMessage,
            updated_at: new Date(),
          },
        });
      } catch (dbErr) {
        console.error(
          `[IndexingService] Failed to persist failed auto-transcribe status for ${lessonId}:`,
          dbErr,
        );
      }

      this.emitTranscriptStatus(requestedByUserId, {
        lessonId,
        status: indexing_status.failed,
        step: "failed",
        error: errorMessage,
      });
    } finally {
      if (audioResult) {
        await audioResult.cleanup();
      }
      this.activeJobs.delete(jobKey);
    }
  }
}

export const indexingService = new IndexingService();
