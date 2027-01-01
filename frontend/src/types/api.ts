export type Role = 'TESTER' | 'DEVELOPER' | 'ADMIN';

export type BugStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export type BugSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ApiErrorResponse {
    timestamp: string;
    status: number;
    error: string;
    message: string;
    path: string;
    fieldErrors: Record<string, string> | null;
}

export interface PageResponse<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
    first: boolean;
    last: boolean;
    numberOfElements: number;
    empty: boolean;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    name: string;
    email: string;
    password: string;
    role?: Role;
}

export interface AuthResponse {
    token: string;
    tokenType: string;
    expiresInMs: number;
    userId: number;
    name: string;
    email: string;
    role: Role;
}

export interface UserSummaryResponse {
    id: number;
    name: string;
    email: string;
    role: Role;
}

export interface ProjectResponse {
    id: number;
    name: string;
    code: string;
    description: string | null;
    createdAt: string;
}

export interface CreateProjectRequest {
    name: string;
    code: string;
    description?: string;
}

export interface UpdateProjectRequest {
    name: string;
    description?: string;
}

export interface BugResponse {
    id: number;
    title: string;
    description: string;
    severity: BugSeverity;
    status: BugStatus;
    projectId: number;
    projectCode: string;
    projectName: string;
    reporterId: number;
    reporterName: string;
    assigneeId: number | null;
    assigneeName: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface CreateBugRequest {
    title: string;
    description: string;
    severity: BugSeverity;
    projectId: number;
}

export interface UpdateBugStatusRequest {
    status: BugStatus;
}

export interface AssignBugRequest {
    assigneeId: number;
}

export interface CommentResponse {
    id: number;
    content: string;
    bugId: number;
    authorId: number;
    authorName: string;
    authorRole: Role;
    createdAt: string;
}

export interface CreateCommentRequest {
    content: string;
}

export interface NotificationResponse {
    id: number;
    message: string;
    read: boolean;
    bugId: number;
    createdAt: string;
}

export interface UnreadCountResponse {
    unreadCount: number;
}