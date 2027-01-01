import { http } from './http';
import type {
    BugResponse,
    BugSeverity,
    BugStatus,
    CommentResponse,
    CreateBugRequest,
    PageResponse,
} from '../types/api';

export interface BugListParams {
    projectId?: number;
    status?: BugStatus;
    severity?: BugSeverity;
    page?: number;
    size?: number;
    sort?: string;
}

export const bugsApi = {
    async list(params: BugListParams = {}): Promise<PageResponse<BugResponse>> {
        const query: Record<string, string | number> = {
            page: params.page ?? 0,
            size: params.size ?? 10,
            sort: params.sort ?? 'createdAt,desc',
        };

        if (params.projectId !== undefined) query.projectId = params.projectId;
        if (params.status) query.status = params.status;
        if (params.severity) query.severity = params.severity;

        const { data } = await http.get<PageResponse<BugResponse>>('/bugs', {
            params: query,
        });
        return data;
    },

    async getById(id: number): Promise<BugResponse> {
        const { data } = await http.get<BugResponse>(`/bugs/${id}`);
        return data;
    },

    async create(payload: CreateBugRequest): Promise<BugResponse> {
        const { data } = await http.post<BugResponse>('/bugs', payload);
        return data;
    },

    async updateStatus(id: number, status: BugStatus): Promise<BugResponse> {
        const { data } = await http.patch<BugResponse>(`/bugs/${id}/status`, { status });
        return data;
    },

    async assign(id: number, assigneeId: number): Promise<BugResponse> {
        const { data } = await http.patch<BugResponse>(`/bugs/${id}/assign`, {
            assigneeId,
        });
        return data;
    },

    async listComments(
        bugId: number,
        page = 0,
        size = 50
    ): Promise<PageResponse<CommentResponse>> {
        const { data } = await http.get<PageResponse<CommentResponse>>(
            `/bugs/${bugId}/comments`,
            {
                params: { page, size, sort: 'createdAt,asc' },
            }
        );
        return data;
    },

    async createComment(bugId: number, content: string): Promise<CommentResponse> {
        const { data } = await http.post<CommentResponse>(`/bugs/${bugId}/comments`, {
            content,
        });
        return data;
    },
};