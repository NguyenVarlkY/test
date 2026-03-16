import { apiClient, type ApiResponse } from "./client";

export interface NotificationItem {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface PaginatedNotifications {
  content: NotificationItem[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export async function getMyNotifications(params?: {
  page?: number;
  size?: number;
}): Promise<PaginatedNotifications> {
  const response = await apiClient.get<ApiResponse<PaginatedNotifications>>(
    "/api/notifications",
    { params },
  );
  return response.data.data;
}

export async function getUnreadCount(): Promise<number> {
  const response = await apiClient.get<ApiResponse<number>>(
    "/api/notifications/unread-count",
  );
  return response.data.data;
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.patch(`/api/notifications/${id}/read`);
}
