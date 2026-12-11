import prisma from "../../prisma";
import { enrollment_status, indexing_status, user_role } from "@prisma/client";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../common/errors/app-error";
import { uploadService } from "../upload/upload.service";
import { indexingService } from "../ai-tutor/ingestion/indexing.service";
import type {
  CreateLessonResourceInput,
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
}

export const lessonResourcesService = new LessonResourcesService();
