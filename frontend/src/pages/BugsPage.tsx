import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
    Bug,
    ChevronLeft,
    ChevronRight,
    FilterX,
    Plus,
    UserRound,
} from 'lucide-react';
import { bugsApi } from '../api/bugs';
import { projectsApi } from '../api/projects';
import { SeverityBadge, StatusBadge } from '../components/BugBadges';
import { CreateBugModal } from '../components/CreateBugModal';
import {
    BUG_SEVERITIES,
    BUG_STATUSES,
    SEVERITY_LABELS,
    STATUS_LABELS,
} from '../utils/bugMetadata';
import { parseApiError } from '../utils/error';
import { formatDate } from '../utils/format';
import type {
    BugResponse,
    BugSeverity,
    BugStatus,
    PageResponse,
    ProjectResponse,
} from '../types/api';

const PAGE_SIZE = 10;

export function BugsPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const rawProjectId = searchParams.get('projectId') ?? '';
    const projectIdFilter = rawProjectId ? Number(rawProjectId) : undefined;
    const statusFilter = (searchParams.get('status') as BugStatus | null) ?? undefined;
    const severityFilter =
        (searchParams.get('severity') as BugSeverity | null) ?? undefined;
    const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

    const [projects, setProjects] = useState<ProjectResponse[]>([]);
    const [pageData, setPageData] = useState<PageResponse<BugResponse> | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        projectsApi
            .list({ page: 0, size: 50, sort: 'name,asc' })
            .then((data) => {
                if (!cancelled) setProjects(data.content);
            })
            .catch(() => {
                // Non-blocking: bug list can still load even if project dropdown fails
            });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        let cancelled = false;

        bugsApi
            .list({
                projectId: Number.isNaN(projectIdFilter) ? undefined : projectIdFilter,
                status: statusFilter,
                severity: severityFilter,
                page,
                size: PAGE_SIZE,
                sort: 'createdAt,desc',
            })
            .then((data) => {
                if (!cancelled) {
                    setPageData(data);
                    setErrorMessage(null);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setErrorMessage(parseApiError(err).message);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [projectIdFilter, statusFilter, severityFilter, page, refreshKey]);

    const updateFilter = (key: 'projectId' | 'status' | 'severity', value: string) => {
        const next = new URLSearchParams(searchParams);
        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }
        next.delete('page');
        setIsLoading(true);
        setSearchParams(next);
    };

    const clearFilters = () => {
        setIsLoading(true);
        setSearchParams({});
    };

    const goToPage = (targetPage: number) => {
        const next = new URLSearchParams(searchParams);
        if (targetPage <= 0) {
            next.delete('page');
        } else {
            next.set('page', String(targetPage));
        }
        setIsLoading(true);
        setSearchParams(next);
    };

    const triggerReload = () => {
        setIsLoading(true);
        setRefreshKey((prev) => prev + 1);
    };

    const hasActiveFilters = Boolean(rawProjectId || statusFilter || severityFilter);
    const bugs = pageData?.content ?? [];

    return (
        <section>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-100">Bugs</h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Filter issues by project, severity, or lifecycle state and open any record to
                        triage.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    disabled={projects.length === 0}
                    title={
                        projects.length === 0
                            ? 'Create a project first before reporting bugs'
                            : 'Report a new bug'
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Plus className="h-4 w-4" />
                    Report bug
                </button>
            </div>

            {/* Filter bar */}
            <div className="mt-6 grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-4">
                <div>
                    <label htmlFor="filter-project" className="block text-xs font-medium text-slate-400">
                        Project
                    </label>
                    <select
                        id="filter-project"
                        value={rawProjectId}
                        onChange={(e) => updateFilter('projectId', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                    >
                        <option value="">All projects</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                                [{p.code}] {p.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="filter-status" className="block text-xs font-medium text-slate-400">
                        Status
                    </label>
                    <select
                        id="filter-status"
                        value={statusFilter ?? ''}
                        onChange={(e) => updateFilter('status', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                    >
                        <option value="">All statuses</option>
                        {BUG_STATUSES.map((st) => (
                            <option key={st} value={st}>
                                {STATUS_LABELS[st]}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="filter-severity" className="block text-xs font-medium text-slate-400">
                        Severity
                    </label>
                    <select
                        id="filter-severity"
                        value={severityFilter ?? ''}
                        onChange={(e) => updateFilter('severity', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                    >
                        <option value="">All severities</option>
                        {BUG_SEVERITIES.map((sev) => (
                            <option key={sev} value={sev}>
                                {SEVERITY_LABELS[sev]}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-end">
                    <button
                        type="button"
                        disabled={!hasActiveFilters}
                        onClick={clearFilters}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <FilterX className="h-4 w-4" />
                        Clear filters
                    </button>
                </div>
            </div>

            {errorMessage && (
                <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                    <span>{errorMessage}</span>
                    <button
                        type="button"
                        onClick={triggerReload}
                        className="shrink-0 rounded-md border border-rose-400/30 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                        Retry
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="mt-6 space-y-3">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-16 animate-pulse rounded-xl border border-slate-800 bg-slate-900/70"
                        />
                    ))}
                </div>
            ) : bugs.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
                        <Bug className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-slate-200">No bugs found</h2>
                    <p className="mt-1 text-sm text-slate-400">
                        {hasActiveFilters
                            ? 'Try clearing or adjusting your filters.'
                            : 'Report the first bug to kick off the triage workflow.'}
                    </p>
                </div>
            ) : (
                <>
                    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wide text-slate-400">
                                <tr>
                                    <th className="px-4 py-3 font-medium">Bug</th>
                                    <th className="px-4 py-3 font-medium">Severity</th>
                                    <th className="px-4 py-3 font-medium">Status</th>
                                    <th className="px-4 py-3 font-medium">Assignee</th>
                                    <th className="px-4 py-3 font-medium">Reported</th>
                                </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/80">
                                {bugs.map((bug) => (
                                    <tr
                                        key={bug.id}
                                        className="transition hover:bg-slate-800/40"
                                    >
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center gap-2">
                          <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                            {bug.projectCode}
                          </span>
                                                <span className="font-mono text-xs text-slate-500">
                            #{bug.id}
                          </span>
                                            </div>
                                            <Link
                                                to={`/bugs/${bug.id}`}
                                                className="mt-1 block font-medium text-slate-100 hover:text-emerald-400"
                                            >
                                                {bug.title}
                                            </Link>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                Reported by {bug.reporterName}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            <SeverityBadge severity={bug.severity} />
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            <StatusBadge status={bug.status} />
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            {bug.assigneeName ? (
                                                <span className="inline-flex items-center gap-1.5 text-slate-200">
                            <UserRound className="h-3.5 w-3.5 text-sky-400" />
                                                    {bug.assigneeName}
                          </span>
                                            ) : (
                                                <span className="text-xs italic text-slate-500">Unassigned</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-400">
                                            {formatDate(bug.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {pageData && pageData.totalPages > 1 && (
                        <div className="mt-6 flex items-center justify-between text-sm text-slate-400">
              <span>
                Page {pageData.number + 1} of {pageData.totalPages} ({pageData.totalElements}{' '}
                  total)
              </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={pageData.first}
                                    onClick={() => goToPage(page - 1)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    disabled={pageData.last}
                                    onClick={() => goToPage(page + 1)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {isCreateOpen && (
                <CreateBugModal
                    projects={projects}
                    defaultProjectId={
                        projectIdFilter && !Number.isNaN(projectIdFilter)
                            ? projectIdFilter
                            : undefined
                    }
                    onClose={() => setIsCreateOpen(false)}
                    onCreated={() => {
                        setIsCreateOpen(false);
                        if (page !== 0) {
                            goToPage(0);
                        } else {
                            triggerReload();
                        }
                    }}
                />
            )}
        </section>
    );
}