import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { validate } from "../../common/middlewares/validate";
import { aiChatRateLimiter } from "./ai-rate-limit.middleware";
import { aiTutorController } from "./ai-tutor.controller";
import {
  courseIdParamSchema,
  sessionIdParamSchema,
  chatMessageSchema,
} from "./ai-tutor.schema";

const router = Router();

router.use(authenticate);

// [GET] /ai-tutor/courses/:courseId/status - Kiểm tra tri thức AI của khóa học
router.get(
  "/courses/:courseId/status",
  validate({ params: courseIdParamSchema }),
  aiTutorController.getCourseStatus,
);

// [GET] /ai-tutor/courses/:courseId/sessions - Danh sách phiên chat của học viên trong khóa học
router.get(
  "/courses/:courseId/sessions",
  validate({ params: courseIdParamSchema }),
  aiTutorController.listCourseSessions,
);

// [POST] /ai-tutor/courses/:courseId/chat - Hỏi đáp AI Tutor dạng SSE Streaming
router.post(
  "/courses/:courseId/chat",
  aiChatRateLimiter,
  validate({ params: courseIdParamSchema, body: chatMessageSchema }),
  aiTutorController.chat,
);

// [GET] /ai-tutor/sessions/:sessionId/messages - Lịch sử tin nhắn của một phiên chat
router.get(
  "/sessions/:sessionId/messages",
  validate({ params: sessionIdParamSchema }),
  aiTutorController.getSessionMessages,
);

// [DELETE] /ai-tutor/sessions/:sessionId - Xóa một phiên chat
router.delete(
  "/sessions/:sessionId",
  validate({ params: sessionIdParamSchema }),
  aiTutorController.deleteSession,
);

export default router;
