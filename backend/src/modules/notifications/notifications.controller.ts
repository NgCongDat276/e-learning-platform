import { Request, Response } from "express";
import { sendSuccess } from "../../common/utils/api-response";
import { notificationsService } from "./notifications.service";
import { NotificationsQueryInput } from "./notifications.schema";

export class NotificationsController {
  /**
   * [GET] /notifications - Lấy danh sách thông báo của tôi
   */
  async getMyNotifications(req: Request, res: Response): Promise<Response> {
    const query = req.query as unknown as NotificationsQueryInput;
    const result = await notificationsService.getMyNotifications(
      req.user!.id,
      query,
    );

    return sendSuccess(
      res,
      {
        items: result.items,
        unreadCount: result.unreadCount,
      },
      "Notifications retrieved successfully",
      200,
      result.pagination,
    );
  }

  /**
   * [GET] /notifications/unread-count - Đếm số thông báo chưa đọc
   */
  async getUnreadCount(req: Request, res: Response): Promise<Response> {
    const result = await notificationsService.getUnreadCount(req.user!.id);
    return sendSuccess(res, result, "Unread count retrieved successfully");
  }

  /**
   * [PATCH] /notifications/read-all - Đánh dấu tất cả đã đọc
   */
  async markAllAsRead(req: Request, res: Response): Promise<Response> {
    const result = await notificationsService.markAllAsRead(req.user!.id);
    return sendSuccess(res, result, "All notifications marked as read");
  }

  /**
   * [PATCH] /notifications/:id/read - Đánh dấu 1 thông báo đã đọc
   */
  async markAsRead(req: Request, res: Response): Promise<Response> {
    const result = await notificationsService.markAsRead(
      req.user!.id,
      req.params.id as string,
    );
    return sendSuccess(res, result, "Notification marked as read");
  }
}

export const notificationsController = new NotificationsController();
