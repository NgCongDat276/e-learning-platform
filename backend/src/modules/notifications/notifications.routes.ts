import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { validate } from "../../common/middlewares/validate";
import { notificationsController } from "./notifications.controller";
import {
  notificationIdParamSchema,
  notificationsQuerySchema,
} from "./notifications.schema";

const router = Router();

router.use(authenticate);

// [GET] /notifications - Danh sách thông báo của user hiện tại
router.get(
  "/",
  validate({ query: notificationsQuerySchema }),
  notificationsController.getMyNotifications,
);

// [GET] /notifications/unread-count - Số thông báo chưa đọc
router.get("/unread-count", notificationsController.getUnreadCount);

// [PATCH] /notifications/read-all - Đánh dấu tất cả đã đọc
router.patch("/read-all", notificationsController.markAllAsRead);

// [PATCH] /notifications/:id/read - Đánh dấu 1 thông báo đã đọc
router.patch(
  "/:id/read",
  validate({ params: notificationIdParamSchema }),
  notificationsController.markAsRead,
);

export default router;
