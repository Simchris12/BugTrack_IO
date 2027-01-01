import { http } from './http';
import type { Role, UserSummaryResponse } from '../types/api';

export const usersApi = {
    async list(role?: Role): Promise<UserSummaryResponse[]> {
        const { data } = await http.get<UserSummaryResponse[]>('/users', {
            params: role ? { role } : undefined,
        });
        return data;
    },
};