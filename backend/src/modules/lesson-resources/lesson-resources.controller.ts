import { Request, Response } from "express";
import { user_role } from "@prisma/client";
import { lessonResourcesService } from "./lesson-resources.service";
import { sendCreated, sendSuccess } from "../../common/utils/api-response";

export class LessonResourcesController {
  /**
   * [GET] /lesson-resources/lessons/:lessonId - Danh sách tài liệu của bài học
   */
  async listByLesson(req: Request, res: Response): Promise<Response> {
    const lessonId = req.params.lessonId as string;
    const resources = await lessonResourcesService.listByLesson(
      lessonId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, resources, "Lesson resources fetched successfully");
  }

  /**
   * [POST] /lesson-resources/lessons/:lessonId - Thêm tài liệu vào bài học
   */
  async createResource(req: Request, res: Response): Promise<Response> {
    const lessonId = req.params.lessonId as string;
    const resource = await lessonResourcesService.createResource(
      lessonId,
      req.user!.id,
      req.user!.role as user_role,
      req.body,
    );
    return sendCreated(res, resource, "Lesson resource added successfully");
  }

  /**
   * [PATCH] /lesson-resources/:resourceId - Cập nhật tài liệu bài học
   */
  async updateResource(req: Request, res: Response): Promise<Response> {
    const resourceId = req.params.resourceId as string;
    const updated = await lessonResourcesService.updateResource(
      resourceId,
      req.user!.id,
      req.user!.role as user_role,
      req.body,
    );
    return sendSuccess(res, updated, "Lesson resource updated successfully");
  }

  /**
   * [POST] /lesson-resources/:resourceId/reindex - Kích hoạt index lại tài liệu
   */
  async reindexResource(req: Request, res: Response): Promise<Response> {
    const resourceId = req.params.resourceId as string;
    const updated = await lessonResourcesService.reindexResource(
      resourceId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, updated, "Resource re-indexing started");
  }

  /**
   * [DELETE] /lesson-resources/:resourceId - Xóa tài liệu bài học
   */
  async deleteResource(req: Request, res: Response): Promise<Response> {
    const resourceId = req.params.resourceId as string;
    await lessonResourcesService.deleteResource(
      resourceId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, null, "Lesson resource deleted successfully");
  }

  /**
   * [GET] /lesson-resources/lessons/:lessonId/transcript - Lấy transcript bài học
   */
  async getTranscript(req: Request, res: Response): Promise<Response> {
    const lessonId = req.params.lessonId as string;
    const transcript = await lessonResourcesService.getTranscript(
      lessonId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, transcript, "Lesson transcript fetched successfully");
  }

  /**
   * [POST] /lesson-resources/lessons/:lessonId/transcript/auto - Trích xuất transcript tự động từ video
   */
  async triggerAutoTranscribe(req: Request, res: Response): Promise<Response> {
    const lessonId = req.params.lessonId as string;
    const transcript = await lessonResourcesService.triggerAutoTranscribe(
      lessonId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(
      res,
      transcript,
      "Automatic video transcription started",
    );
  }

  /**
   * [PUT] /lesson-resources/lessons/:lessonId/transcript - Upload .srt/.vtt hoặc lưu transcript thủ công
   */
  async saveTranscript(req: Request, res: Response): Promise<Response> {
    const lessonId = req.params.lessonId as string;
    const transcript = await lessonResourcesService.saveTranscript(
      lessonId,
      req.user!.id,
      req.user!.role as user_role,
      req.body,
    );
    return sendSuccess(
      res,
      transcript,
      "Lesson transcript saved and queued for indexing",
    );
  }

  /**
   * [DELETE] /lesson-resources/lessons/:lessonId/transcript - Xóa transcript và chunks video_transcript
   */
  async deleteTranscript(req: Request, res: Response): Promise<Response> {
    const lessonId = req.params.lessonId as string;
    await lessonResourcesService.deleteTranscript(
      lessonId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, null, "Lesson transcript deleted successfully");
  }
}

export const lessonResourcesController = new LessonResourcesController();
