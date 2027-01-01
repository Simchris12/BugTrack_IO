import axios from 'axios';
import type { ApiErrorResponse } from '../types/api';

export interface ParsedApiError {
    message: string;
    fieldErrors: Record<string, string>;
    status?: number;
}

export function parseApiError(error: unknown): ParsedApiError {
    if (axios.isAxiosError<ApiErrorResponse>(error)) {
        const data = error.response?.data;
        if (data && typeof data === 'object' && 'message' in data) {
            return {
                message: data.message || 'An unexpected error occurred.',
                fieldErrors: data.fieldErrors ?? {},
                status: data.status ?? error.response?.status,
            };
        }

        if (!error.response) {
            return {
                message: 'Could not reach the server. Check that the backend is running.',
                fieldErrors: {},
            };
        }
    }

    return {
        message: 'An unexpected error occurred.',
        fieldErrors: {},
    };
}