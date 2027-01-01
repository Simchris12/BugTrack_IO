import { http } from './http';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/api';

export const authApi = {
    async login(payload: LoginRequest): Promise<AuthResponse> {
        const { data } = await http.post<AuthResponse>('/auth/login', payload);
        return data;
    },

    async register(payload: RegisterRequest): Promise<AuthResponse> {
        const { data } = await http.post<AuthResponse>('/auth/register', payload);
        return data;
    },
};