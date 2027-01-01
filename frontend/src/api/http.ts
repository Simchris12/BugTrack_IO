import axios from 'axios';

export const SESSION_STORAGE_KEY = 'bugtrack_auth_session';
export const UNAUTHORIZED_EVENT = 'bugtrack:unauthorized';

export interface StoredSession {
    token: string;
    expiresAt: number;
    userId: number;
    name: string;
    email: string;
    role: 'TESTER' | 'DEVELOPER' | 'ADMIN';
}

export function getStoredSession(): StoredSession | null {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw) as StoredSession;
        if (!parsed.token || Date.now() >= parsed.expiresAt) {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            return null;
        }
        return parsed;
    } catch {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
    }
}

export const http = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

http.interceptors.request.use((config) => {
    const session = getStoredSession();
    if (session?.token) {
        config.headers.Authorization = `Bearer ${session.token}`;
    }
    return config;
});

http.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const url: string = error.config?.url ?? '';
        const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

        if (status === 401 && !isAuthEndpoint) {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        }

        return Promise.reject(error);
    }
);