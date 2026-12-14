import prisma from "../../prisma";
import {
  Prisma,
  enrollment_status,
  indexing_status,
  knowledge_source_type,
  lesson_type,
  transcript_source,
  user_role,
} from "@prisma/client";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../common/errors/app-error";
import { uploadService } from "../upload/upload.service";
import { indexingService } from "../ai-tutor/ingestion/indexing.service";
import {
  parseSubtitleContent,
  type TranscriptSegment,
} from "../ai-tutor/ingestion/subtitle-parser";
import type {
  CreateLessonResourceInput,
  SaveLessonTranscriptInput,
  UpdateLessonResourceInput,
} from "./lesson-resources.schema";

export class LessonResourcesService {
  /**
   * Kiểm tra quyền xem tài liệu bài học (Học viên đã enroll active / Giảng viên chủ khóa / Admin)
   */
  private async verifyLessonReadAccess(
    lessonId: string,
    userId: string,
    userRole: user_role,
  ) {
    const lesson = await prisma.lessons.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        chapters: {
          select: {
            courses: {
              select: {
                id: true,
                lecturer_id: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundError("Lesson not found");
    }

    const course = lesson.chapters.courses;
    const isAdmin = userRole === user_role.admin;
    const isCourseLecturer = course.lecturer_id === userId;

    if (!isAdmin && !isCourseLecturer) {
      if (course.status !== "published") {
        throw new NotFoundError("Lesson not found");
      }

      const enrollment = await prisma.enrollments.findUnique({
        where: {
          user_id_course_id: {
            user_id: userId,
            course_id: course.id,
          },
        },
        select: { status: true },
      });

      if (!enrollment || enrollment.status !== enrollment_status.active) {
        throw new ForbiddenError(
          "You must enroll in this course to access lesson resources",
        );
      }
    }

    return { lesson, isManager: isAdmin || isCourseLecturer };
  }

  /**
   * Kiểm tra quyền quản lý tài liệu bài học (Giảng viên chủ khóa / Admin)
   */
  private async verifyLessonManageAccess(
    lessonId: string,
    userId: string,
    userRole: user_role,
  ) {
    const lesson = await prisma.lessons.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        chapters: {
          select: {
            courses: {
              select: {
                id: true,
                lecturer_id: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundError("Lesson not found");
    }

    if (
      userRole !== user_role.admin &&
      lesson.chapters.courses.lecturer_id !== userId
    ) {
      throw new ForbiddenError(
        "You do not have permission to manage resources for this lesson",
      );
    }

    return lesson;
  }

  /**
   * 1. Lấy danh sách tài liệu của một bài học
   */
  async listByLesson(lessonId: string, userId: string, userRole: user_role) {
    const { isManager } = await this.verifyLessonReadAccess(
      lessonId,
      userId,
      userRole,
    );

    const resources = await prisma.lesson_resources.findMany({
      where: { lesson_id: lessonId },
      orderBy: { created_at: "asc" },
      select: {
        id: true,
        lesson_id: true,
        title: true,
        file_name: true,
        file_url: true,
        mime_type: true,
        file_size: true,
        created_at: true,
        ...(isManager && {
          r2_key: true,
          include_in_ai: true,
          indexing_status: true,
          indexing_error: true,
          chunk_count: true,
          indexed_at: true,
          updated_at: true,
        }),
      },
    });

    return resources;
  }

  /**
   * 2. Gắn tài liệu đã upload lên Cloudflare R2 vào bài học
   */
  async createResource(
    lessonId: string,
    userId: string,
    userRole: user_role,
    input: CreateLessonResourceInput,
  ) {
    await this.verifyLessonManageAccess(lessonId, userId, userRole);

    const resource = await prisma.lesson_resources.create({
      data: {
        lesson_id: lessonId,
        title: input.title,
        file_name: input.file_name,
        file_url: input.file_url,
        r2_key: input.r2_key,
        mime_type: input.mime_type,
        file_size: input.file_size ?? null,
        include_in_ai: input.include_in_ai,
        indexing_status: indexing_status.pending,
        created_by: userId,
      },
    });

    if (input.include_in_ai) {
      void indexingService.indexResourceAsync(resource.id, userId);
    }

    return resource;
  }

  /**
   * 3. Cập nhật thông tin tài liệu (tiêu đề hoặc bật/tắt đưa vào AI)
   */
  async updateResource(
    resourceId: string,
    userId: string,
    userRole: user_role,
    input: UpdateLessonResourceInput,
  ) {
    const resource = await prisma.lesson_resources.findUnique({
      where: { id: resourceId },
    });

    if (!resource) {
      throw new NotFoundError("Lesson resource not found");
    }

    await this.verifyLessonManageAccess(resource.lesson_id, userId, userRole);

    const turningOffAi = input.include_in_ai === false && resource.include_in_ai;
    const turningOnAi = input.include_in_ai === true && !resource.include_in_ai;

    if (turningOffAi) {
      // Nếu giảng viên tắt include_in_ai, dọn ngay chunks của file này khỏi vector store
      await prisma.lesson_knowledge_chunks.deleteMany({
        where: { resource_id: resourceId },
      });
    }

    const updated = await prisma.lesson_resources.update({
      where: { id: resourceId },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.include_in_ai !== undefined && {
          include_in_ai: input.include_in_ai,
        }),
        ...(turningOffAi && {
          indexing_status: indexing_status.pending,
          indexing_error: null,
          chunk_count: 0,
          indexed_at: null,
        }),
        ...(turningOnAi && {
          indexing_status: indexing_status.pending,
          indexing_error: null,
        }),
        updated_at: new Date(),
      },
    });

    if (turningOnAi) {
      void indexingService.indexResourceAsync(resourceId, userId);
    }

    return updated;
  }

  /**
   * 3.5. Kích hoạt lập chỉ mục lại (Re-index) cho một tài liệu
   */
  async reindexResource(
    resourceId: string,
    userId: string,
    userRole: user_role,
  ) {
    const resource = await prisma.lesson_resources.findUnique({
      where: { id: resourceId },
    });

    if (!resource) {
      throw new NotFoundError("Lesson resource not found");
    }

    await this.verifyLessonManageAccess(resource.lesson_id, userId, userRole);

    if (!resource.include_in_ai) {
      throw new BadRequestError(
        "Cannot re-index a resource while include_in_ai is disabled",
      );
    }

    const updated = await prisma.lesson_resources.update({
      where: { id: resourceId },
      data: {
        indexing_status: indexing_status.pending,
        indexing_error: null,
        updated_at: new Date(),
      },
    });

    void indexingService.indexResourceAsync(resourceId, userId);

    return updated;
  }

  /**
   * 4. Xóa tài liệu khỏi bài học (tự động cascade chunks + xóa file trên R2)
   */
  async deleteResource(
    resourceId: string,
    userId: string,
    userRole: user_role,
  ) {
    const resource = await prisma.lesson_resources.findUnique({
      where: { id: resourceId },
    });

    if (!resource) {
      throw new NotFoundError("Lesson resource not found");
    }

    await this.verifyLessonManageAccess(resource.lesson_id, userId, userRole);

    await prisma.lesson_resources.delete({
      where: { id: resourceId },
    });

    // Best-effort cleanup trên Cloudflare R2
    if (resource.r2_key) {
      try {
        await uploadService.deleteObject(resource.r2_key);
      } catch (err) {
        console.warn(
          `[LessonResourcesService] Failed to delete R2 object "${resource.r2_key}":`,
          err,
        );
      }
    }

    return { success: true };
  }

  /**
   * 5. Lấy transcript hiện tại của bài học
   */
  async getTranscript(lessonId: string, userId: string, userRole: user_role) {
    await this.verifyLessonReadAccess(lessonId, userId, userRole);

    const transcript = await prisma.lesson_transcripts.findUnique({
      where: { lesson_id: lessonId },
    });

    return transcript;
  }

  /**
   * 6. Kích hoạt tự động trích xuất transcript từ video bài giảng (FFmpeg + Gemini Audio)
   */
  async triggerAutoTranscribe(
    lessonId: string,
    userId: string,
    userRole: user_role,
  ) {
    await this.verifyLessonManageAccess(lessonId, userId, userRole);

    const lesson = await prisma.lessons.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        lesson_type: true,
        content_url: true,
      },
    });

    if (!lesson) {
      throw new NotFoundError("Lesson not found");
    }

    if (lesson.lesson_type !== lesson_type.video) {
      throw new BadRequestError(
        "Auto transcription is only supported for video lessons",
      );
    }

    if (!lesson.content_url?.trim()) {
      throw new BadRequestError(
        "Please upload or link a video file before extracting transcript",
      );
    }

    const transcript = await prisma.lesson_transcripts.upsert({
      where: { lesson_id: lessonId },
      create: {
        lesson_id: lessonId,
        source: transcript_source.auto_gemini,
        language: "vi",
        raw_text: "",
        indexing_status: indexing_status.pending,
        indexing_error: null,
      },
      update: {
        indexing_status: indexing_status.pending,
        indexing_error: null,
        updated_at: new Date(),
      },
    });

    void indexingService.transcribeAndIndexVideoAsync(lessonId, userId);

    return transcript;
  }

  /**
   * 7. Lưu transcript từ file phụ đề (.srt/.vtt) hoặc chỉnh sửa thủ công và kích hoạt re-index
   */
  async saveTranscript(
    lessonId: string,
    userId: string,
    userRole: user_role,
    input: SaveLessonTranscriptInput,
  ) {
    await this.verifyLessonManageAccess(lessonId, userId, userRole);

    let rawText = "";
    let segments: TranscriptSegment[] | null = null;
    let sourceEnum: transcript_source;

    if (input.source === "uploaded_subtitle") {
      const parsed = parseSubtitleContent(
        input.subtitle_content || "",
        input.subtitle_format,
      );

      if (parsed.segments.length === 0 || !parsed.rawText) {
        throw new BadRequestError(
          "Could not parse any valid subtitle cues from the uploaded .srt/.vtt content",
        );
      }

      rawText = parsed.rawText;
      segments = parsed.segments;
      sourceEnum = transcript_source.uploaded_subtitle;
    } else {
      sourceEnum = transcript_source.manual;
      if (input.segments && input.segments.length > 0) {
        segments = input.segments.map((seg) => ({
          start: seg.start,
          end: seg.end >= seg.start ? seg.end : seg.start,
          text: seg.text.trim(),
        }));
        rawText =
          input.raw_text?.trim() ||
          segments.map((seg) => seg.text).join(" ").trim();
      } else {
        rawText = (input.raw_text || "").trim();
        segments = null;
      }
    }

    if (!rawText) {
      throw new BadRequestError("Transcript text cannot be empty");
    }

    const segmentsPayload =
      segments !== null
        ? (segments as unknown as Prisma.InputJsonValue)
        : Prisma.JsonNull;

    const transcript = await prisma.lesson_transcripts.upsert({
      where: { lesson_id: lessonId },
      create: {
        lesson_id: lessonId,
        source: sourceEnum,
        language: input.language || "vi",
        raw_text: rawText,
        segments: segmentsPayload,
        indexing_status: indexing_status.pending,
        indexing_error: null,
      },
      update: {
        source: sourceEnum,
        ...(input.language && { language: input.language }),
        raw_text: rawText,
        segments: segmentsPayload,
        indexing_status: indexing_status.pending,
        indexing_error: null,
        updated_at: new Date(),
      },
    });

    void indexingService.indexTranscriptAsync(lessonId, userId);

    return transcript;
  }

  /**
   * 8. Xóa transcript và toàn bộ chunks video_transcript của bài học
   */
  async deleteTranscript(lessonId: string, userId: string, userRole: user_role) {
    await this.verifyLessonManageAccess(lessonId, userId, userRole);

    await prisma.$transaction(async (tx) => {
      await tx.lesson_knowledge_chunks.deleteMany({
        where: {
          lesson_id: lessonId,
          source_type: knowledge_source_type.video_transcript,
        },
      });

      await tx.lesson_transcripts.deleteMany({
        where: { lesson_id: lessonId },
      });
    });

    return { success: true };
  }
}

export const lessonResourcesService = new LessonResourcesService();
