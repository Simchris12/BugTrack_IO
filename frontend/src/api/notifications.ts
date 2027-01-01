import { http } from './http';
import type {
    NotificationResponse,
    PageResponse,
    UnreadCountResponse,
} from '../types/api';

export const notificationsApi = {
    async list(page = 0, size = 10): Promise<PageResponse<NotificationResponse>> {
        const { data } = await http.get<PageResponse<NotificationResponse>>('/notifications', {
            params: { page, size, sort: 'createdAt,desc' },
        });
        return data;
    },

    async getUnreadCount(): Promise<number> {
        const { data } = await http.get<UnreadCountResponse>('/notifications/unread-count');
        return data.unreadCount;
    },

    async markAsRead(id: number): Promise<NotificationResponse> {
        const { data } = await http.patch<NotificationResponse>(`/notifications/${id}/read`);
        return data;
    },
};