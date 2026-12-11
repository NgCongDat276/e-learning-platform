import prisma from "../../../prisma";
import { indexing_status, knowledge_source_type } from "@prisma/client";
import { emitToUser } from "../../../common/socket/socket";
import { uploadService } from "../../upload/upload.service";
import { geminiProvider } from "../providers/gemini.provider";
import { cleanExtractedText, parseDocumentBuffer } from "./document-parser";
import { chunkDocumentSections, type TextChunk } from "./text-chunker";

export interface IndexingStatusEvent {
  lessonId: string;
  resourceId: string;
  status: indexing_status;
  chunkCount?: number;
  error?: string | null;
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

  /**
   * Chèn danh sách chunks kèm vector vào PostgreSQL trong một transaction
   */
  private async insertChunksWithEmbeddings(
    tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
    params: {
      lessonId: string;
      resourceId: string | null;
      sourceType: knowledge_source_type;
      sourceTitle: string;
      chunks: TextChunk[];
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

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const vectorLiteral = formatVectorLiteral(embeddings[i]);

      if (resourceId) {
        await tx.$executeRaw`
          INSERT INTO "lesson_knowledge_chunks" (
            "lesson_id",
            "resource_id",
            "source_type",
            "source_title",
            "chunk_index",
            "content",
            "page_number",
            "token_count",
            "embedding"
          )
          VALUES (
            ${lessonId}::uuid,
            ${resourceId}::uuid,
            ${sourceType}::knowledge_source_type,
            ${sourceTitle},
            ${chunk.chunkIndex},
            ${chunk.content},
            ${chunk.pageNumber ?? null},
            ${chunk.tokenCount},
            ${vectorLiteral}::vector
          )
        `;
      } else {
        await tx.$executeRaw`
          INSERT INTO "lesson_knowledge_chunks" (
            "lesson_id",
            "resource_id",
            "source_type",
            "source_title",
            "chunk_index",
            "content",
            "page_number",
            "token_count",
            "embedding"
          )
          VALUES (
            ${lessonId}::uuid,
            NULL,
            ${sourceType}::knowledge_source_type,
            ${sourceTitle},
            ${chunk.chunkIndex},
            ${chunk.content},
            ${chunk.pageNumber ?? null},
            ${chunk.tokenCount},
            ${vectorLiteral}::vector
          )
        `;
      }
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
      await prisma.$transaction(async (tx) => {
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
      });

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

      await prisma.$transaction(async (tx) => {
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
      });
    } catch (error) {
      console.error(
        `[IndexingService] Failed to index lesson_content for lesson ${lessonId}:`,
        error,
      );
    } finally {
      this.activeJobs.delete(jobKey);
    }
  }
}

export const indexingService = new IndexingService();
