import axiosClient from './axios-client';
import type { ApiResponse } from '../types/api';
import type {
  NotificationItem,
  NotificationsListData,
} from '../types/notification.types';

export const getNotificationsApi = async (params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<ApiResponse<NotificationsListData>> => {
  const response = (await axiosClient.get('/notifications', {
    params,
  })) as unknown as ApiResponse<NotificationsListData>;
  return response;
};

export const markNotificationReadApi = async (
  id: string
): Promise<ApiResponse<NotificationItem>> => {
  const response = (await axiosClient.patch(
    `/notifications/${id}/read`
  )) as unknown as ApiResponse<NotificationItem>;
  return response;
};

export const markAllNotificationsReadApi = async (): Promise<
  ApiResponse<{ updatedCount: number }>
> => {
  const response = (await axiosClient.patch(
    '/notifications/read-all'
  )) as unknown as ApiResponse<{ updatedCount: number }>;
  return response;
};
