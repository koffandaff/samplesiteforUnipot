import { get, put } from './api';
import type { ApiResponse, Notification } from '@/types';

export const notificationService = {
  getNotifications: () =>
    get<ApiResponse<Notification[]>>('/notifications'),

  markAsRead: (id: string) =>
    put<ApiResponse<Notification>>(`/notifications/${id}/read`),

  markAllAsRead: () =>
    put<ApiResponse<null>>('/notifications/read-all'),

  getUnreadCount: () =>
    get<ApiResponse<{ count: number }>>('/notifications/unread-count'),
};
