import { Router } from "express";
import { user_role } from "@prisma/client";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { lessonResourcesController } from "./lesson-resources.controller";
import {
  lessonIdParamSchema,
  resourceIdParamSchema,
  createLessonResourceSchema,
  updateLessonResourceSchema,
  saveLessonTranscriptSchema,
} from "./lesson-resources.schema";

const router = Router();

router.use(authenticate);

// [GET] /lesson-resources/lessons/:lessonId - Xem danh sách tài liệu bài học
router.get(
  "/lessons/:lessonId",
  validate({ params: lessonIdParamSchema }),
  lessonResourcesController.listByLesson,
);

// [POST] /lesson-resources/lessons/:lessonId - Thêm tài liệu mới vào bài học (Giảng viên / Admin)
router.post(
  "/lessons/:lessonId",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: lessonIdParamSchema, body: createLessonResourceSchema }),
  lessonResourcesController.createResource,
);

// [GET] /lesson-resources/lessons/:lessonId/transcript - Xem transcript bài học
router.get(
  "/lessons/:lessonId/transcript",
  validate({ params: lessonIdParamSchema }),
  lessonResourcesController.getTranscript,
);

// [POST] /lesson-resources/lessons/:lessonId/transcript/auto - Trích xuất transcript tự động từ video
router.post(
  "/lessons/:lessonId/transcript/auto",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: lessonIdParamSchema }),
  lessonResourcesController.triggerAutoTranscribe,
);

// [PUT] /lesson-resources/lessons/:lessonId/transcript - Lưu transcript (.srt/.vtt hoặc thủ công)
router.put(
  "/lessons/:lessonId/transcript",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: lessonIdParamSchema, body: saveLessonTranscriptSchema }),
  lessonResourcesController.saveTranscript,
);

// [DELETE] /lesson-resources/lessons/:lessonId/transcript - Xóa transcript & chunks video
router.delete(
  "/lessons/:lessonId/transcript",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: lessonIdParamSchema }),
  lessonResourcesController.deleteTranscript,
);

// [PATCH] /lesson-resources/:resourceId - Cập nhật tài liệu (Giảng viên / Admin)
router.patch(
  "/:resourceId",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: resourceIdParamSchema, body: updateLessonResourceSchema }),
  lessonResourcesController.updateResource,
);

// [POST] /lesson-resources/:resourceId/reindex - Kích hoạt index lại tài liệu (Giảng viên / Admin)
router.post(
  "/:resourceId/reindex",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: resourceIdParamSchema }),
  lessonResourcesController.reindexResource,
);

// [DELETE] /lesson-resources/:resourceId - Xóa tài liệu (Giảng viên / Admin)
router.delete(
  "/:resourceId",
  authorize(user_role.lecturer, user_role.admin),
  validate({ params: resourceIdParamSchema }),
  lessonResourcesController.deleteResource,
);

export default router;
