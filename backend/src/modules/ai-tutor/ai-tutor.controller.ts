import { NextFunction, Request, Response } from "express";
import { user_role } from "@prisma/client";
import { sendSuccess } from "../../common/utils/api-response";
import { aiTutorService } from "./ai-tutor.service";
import type { ChatMessageBody } from "./ai-tutor.schema";

function extractPreferredLanguage(req: Request): string | undefined {
  const header = req.headers["accept-language"];
  if (typeof header === "string" && header.trim()) {
    return header.split(",")[0]?.trim();
  }
  return undefined;
}

export class AiTutorController {
  /**
   * [GET] /ai-tutor/courses/:courseId/status - Trạng thái tri thức AI của khóa học
   */
  async getCourseStatus(req: Request, res: Response): Promise<Response> {
    const courseId = req.params.courseId as string;
    const status = await aiTutorService.getCourseAiStatus(
      courseId,
      req.user!.id,
      req.user!.role as user_role,
      extractPreferredLanguage(req),
    );
    return sendSuccess(res, status, "Course AI Tutor status fetched successfully");
  }

  /**
   * [GET] /ai-tutor/courses/:courseId/sessions - Danh sách phiên chat của học viên trong khóa học
   */
  async listCourseSessions(req: Request, res: Response): Promise<Response> {
    const courseId = req.params.courseId as string;
    const sessions = await aiTutorService.listCourseSessions(
      courseId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, sessions, "AI chat sessions fetched successfully");
  }

  /**
   * [GET] /ai-tutor/sessions/:sessionId/messages - Lịch sử tin nhắn của một phiên chat
   */
  async getSessionMessages(req: Request, res: Response): Promise<Response> {
    const sessionId = req.params.sessionId as string;
    const messages = await aiTutorService.getSessionMessages(
      sessionId,
      req.user!.id,
      req.user!.role as user_role,
    );
    return sendSuccess(res, messages, "AI chat messages fetched successfully");
  }

  /**
   * [DELETE] /ai-tutor/sessions/:sessionId - Xóa một phiên chat
   */
  async deleteSession(req: Request, res: Response): Promise<Response> {
    const sessionId = req.params.sessionId as string;
    await aiTutorService.deleteSession(sessionId, req.user!.id);
    return sendSuccess(res, null, "AI chat session deleted successfully");
  }

  /**
   * [POST] /ai-tutor/courses/:courseId/chat - Hỏi đáp AI Tutor dạng SSE Streaming
   */
  async chat(req: Request, res: Response, next: NextFunction): Promise<void> {
    const courseId = req.params.courseId as string;
    const body = req.body as ChatMessageBody;
    const abortController = new AbortController();

    let sseStarted = false;

    const ensureSseStarted = () => {
      if (sseStarted) return;
      sseStarted = true;
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();
    };

    const sendEvent = (event: string, data: unknown) => {
      if (res.writableEnded || abortController.signal.aborted) return;
      ensureSseStarted();
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const handleClientClose = () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };

    req.on("close", handleClientClose);

    try {
      const result = await aiTutorService.streamCourseChat(
        courseId,
        req.user!.id,
        req.user!.role as user_role,
        body,
        {
          signal: abortController.signal,
          preferredLanguage: extractPreferredLanguage(req),
          onSession: (sessionId) => sendEvent("session", { sessionId }),
          onStatus: (step, message) => sendEvent("status", { step, message }),
          onToken: (delta) => sendEvent("token", { delta }),
          onCitations: (citations) => sendEvent("citations", { citations }),
        },
      );

      if (!abortController.signal.aborted && !res.writableEnded) {
        sendEvent("done", {
          sessionId: result.sessionId,
          messageId: result.messageId,
        });
        res.end();
      }
    } catch (error) {
      if (abortController.signal.aborted) {
        if (!res.writableEnded) {
          res.end();
        }
        return;
      }

      // Nếu chưa mở luồng SSE (ví dụ 403 chưa enroll / đang làm Quiz, 404 không tìm thấy khóa)
      // thì đẩy về global errorHandler để trả đúng HTTP status JSON
      if (!sseStarted) {
        next(error);
        return;
      }

      const errorMessage =
        error instanceof Error && error.message
          ? error.message
          : "An unexpected error occurred while generating the answer";

      if (!res.writableEnded) {
        res.write(
          `event: error\ndata: ${JSON.stringify({ message: errorMessage })}\n\n`,
        );
        res.end();
      }
    } finally {
      req.off("close", handleClientClose);
    }
  }
}

export const aiTutorController = new AiTutorController();
