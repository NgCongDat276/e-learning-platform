import { Prisma, notification_type, user_role } from "@prisma/client";
import prisma from "../../prisma";
import { NotFoundError } from "../../common/errors/app-error";
import { emitToUser } from "../../common/socket/socket";
import { NotificationsQueryInput } from "./notifications.schema";

export interface CreateNotificationPayload {
  userId: string;
  type: notification_type;
  title: string;
  message: string;
  link?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export type BroadcastAdminNotificationPayload = Omit<
  CreateNotificationPayload,
  "userId"
>;

export class NotificationsService {
  /**
   * Lấy danh sách thông báo của người dùng hiện tại kèm số lượng chưa đọc.
   */
  async getMyNotifications(userId: string, query: NotificationsQueryInput) {
    const page = query.page || 1;
    const limit = query.limit || 15;
    const skip = (page - 1) * limit;

    const where: Prisma.notificationsWhereInput = {
      user_id: userId,
      ...(query.unreadOnly ? { is_read: false } : {}),
    };

    const [items, total, unreadCount] = await Promise.all([
      prisma.notifications.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.notifications.count({ where }),
      prisma.notifications.count({
        where: { user_id: userId, is_read: false },
      }),
    ]);

    return {
      items,
      unreadCount,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Đếm nhanh số thông báo chưa đọc của người dùng hiện tại.
   */
  async getUnreadCount(userId: string): Promise<{ unreadCount: number }> {
    const unreadCount = await prisma.notifications.count({
      where: { user_id: userId, is_read: false },
    });
    return { unreadCount };
  }

  /**
   * Đánh dấu 1 thông báo đã đọc.
   */
  async markAsRead(userId: string, notificationId: string) {
    const existing = await prisma.notifications.findFirst({
      where: { id: notificationId, user_id: userId },
    });

    if (!existing) {
      throw new NotFoundError("Notification not found");
    }

    if (existing.is_read) {
      return existing;
    }

    return prisma.notifications.update({
      where: { id: notificationId },
      data: {
        is_read: true,
        read_at: new Date(),
      },
    });
  }

  /**
   * Đánh dấu tất cả thông báo chưa đọc của user thành đã đọc.
   */
  async markAllAsRead(userId: string): Promise<{ updatedCount: number }> {
    const result = await prisma.notifications.updateMany({
      where: { user_id: userId, is_read: false },
      data: {
        is_read: true,
        read_at: new Date(),
      },
    });

    return { updatedCount: result.count };
  }

  /**
   * Tạo thông báo trong DB và đẩy realtime qua Socket.IO cho 1 user.
   * Bắt lỗi an toàn để không làm gián đoạn luồng nghiệp vụ chính.
   */
  async createAndEmit(payload: CreateNotificationPayload): Promise<void> {
    try {
      const created = await prisma.notifications.create({
        data: {
          user_id: payload.userId,
          type: payload.type,
          title: payload.title,
          message: payload.message,
          link: payload.link ?? null,
          ...(payload.metadata !== undefined && { metadata: payload.metadata }),
        },
      });

      emitToUser(payload.userId, "notification:new", created);
    } catch (error) {
      console.error("[Notifications] Failed to create/emit notification:", error);
    }
  }

  /**
   * Tạo thông báo trong DB và đẩy realtime cho toàn bộ Admin.
   */
  async createAndEmitForAdmins(
    payload: BroadcastAdminNotificationPayload,
  ): Promise<void> {
    try {
      const admins = await prisma.users.findMany({
        where: { role: user_role.admin },
        select: { id: true },
      });

      if (admins.length === 0) return;

      const createdList = await prisma.$transaction(
        admins.map((admin) =>
          prisma.notifications.create({
            data: {
              user_id: admin.id,
              type: payload.type,
              title: payload.title,
              message: payload.message,
              link: payload.link ?? null,
              ...(payload.metadata !== undefined && {
                metadata: payload.metadata,
              }),
            },
          }),
        ),
      );

      for (const item of createdList) {
        emitToUser(item.user_id, "notification:new", item);
      }
    } catch (error) {
      console.error(
        "[Notifications] Failed to create/emit admin notifications:",
        error,
      );
    }
  }
}

export const notificationsService = new NotificationsService();
