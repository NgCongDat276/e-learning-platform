export type NotificationType =
  | 'order_paid'
  | 'course_sale'
  | 'course_enrolled'
  | 'payout_requested'
  | 'payout_reviewed'
  | 'lecturer_request_submitted'
  | 'lecturer_request_reviewed'
  | 'lesson_comment';

export interface NotificationItem {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  metadata: Record<string, unknown> | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationsListData {
  items: NotificationItem[];
  unreadCount: number;
}
