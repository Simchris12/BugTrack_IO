import type { BugSeverity, BugStatus } from '../types/api';

export const BUG_STATUSES: BugStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const BUG_SEVERITIES: BugSeverity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const STATUS_LABELS: Record<BugStatus, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
};

export const STATUS_STYLES: Record<BugStatus, string> = {
    OPEN: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    IN_PROGRESS: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
    RESOLVED: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
    CLOSED: 'border-slate-600/50 bg-slate-700/40 text-slate-300',
};

export const SEVERITY_LABELS: Record<BugSeverity, string> = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
    CRITICAL: 'Critical',
};

export const SEVERITY_STYLES: Record<BugSeverity, string> = {
    LOW: 'border-slate-600/50 bg-slate-700/40 text-slate-300',
    MEDIUM: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    HIGH: 'border-orange-500/30 bg-orange-500/15 text-orange-300',
    CRITICAL: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

// Mirrors BugStatus.allowedTransitions() in the backend domain model
export const ALLOWED_TRANSITIONS: Record<BugStatus, BugStatus[]> = {
    OPEN: ['IN_PROGRESS', 'CLOSED'],
    IN_PROGRESS: ['RESOLVED', 'OPEN'],
    RESOLVED: ['CLOSED', 'IN_PROGRESS'],
    CLOSED: [],
};