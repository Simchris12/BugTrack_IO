import { http } from './http';
import type {
    CreateProjectRequest,
    PageResponse,
    ProjectResponse,
    UpdateProjectRequest,
} from '../types/api';

export interface ProjectListParams {
    page?: number;
    size?: number;
    sort?: string;
}

export const projectsApi = {
    async list(params: ProjectListParams = {}): Promise<PageResponse<ProjectResponse>> {
        const { data } = await http.get<PageResponse<ProjectResponse>>('/projects', {
            params: {
                page: params.page ?? 0,
                size: params.size ?? 9,
                sort: params.sort ?? 'createdAt,desc',
            },
        });
        return data;
    },

    async getById(id: number): Promise<ProjectResponse> {
        const { data } = await http.get<ProjectResponse>(`/projects/${id}`);
        return data;
    },

    async create(payload: CreateProjectRequest): Promise<ProjectResponse> {
        const { data } = await http.post<ProjectResponse>('/projects', payload);
        return data;
    },

    async update(id: number, payload: UpdateProjectRequest): Promise<ProjectResponse> {
        const { data } = await http.put<ProjectResponse>(`/projects/${id}`, payload);
        return data;
    },

    async remove(id: number): Promise<void> {
        await http.delete(`/projects/${id}`);
    },
};