import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    MessageSquare,
    Send,
    UserCheck,
} from 'lucide-react';
import { bugsApi } from '../api/bugs';
import { usersApi } from '../api/users';
import { SeverityBadge, StatusBadge } from '../components/BugBadges';
import { ALLOWED_TRANSITIONS, STATUS_LABELS } from '../utils/bugMetadata';
import { parseApiError } from '../utils/error';
import { formatDateTime } from '../utils/format';
import type {
    BugResponse,
    BugStatus,
    CommentResponse,
    Role,
    UserSummaryResponse,
} from '../types/api';

const ROLE_BADGE_STYLES: Record<Role, string> = {
    ADMIN: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
    DEVELOPER: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    TESTER: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
};

export function BugDetailPage() {
    const { id } = useParams();
    const bugId = Number(id);

    const [bug, setBug] = useState<BugResponse | null>(null);
    const [comments, setComments] = useState<CommentResponse[]>([]);
    const [developers, setDevelopers] = useState<UserSummaryResponse[]>([]);
    const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>('');

    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionNotice, setActionNotice] = useState<string | null>(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [isAssigning, setIsAssigning] = useState(false);

    const [commentText, setCommentText] = useState('');
    const [commentError, setCommentError] = useState<string | null>(null);
    const [isPostingComment, setIsPostingComment] = useState(false);

    useEffect(() => {
        if (!id || Number.isNaN(bugId)) {
            return;
        }

        let cancelled = false;

        Promise.all([bugsApi.getById(bugId), bugsApi.listComments(bugId)])
            .then(([bugData, commentsPage]) => {
                if (!cancelled) {
                    setBug(bugData);
                    setComments(commentsPage.content);
                    setSelectedAssigneeId(bugData.assigneeId ? String(bugData.assigneeId) : '');
                    setLoadError(null);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setLoadError(parseApiError(err).message);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        usersApi
            .list('DEVELOPER')
            .then((devs) => {
                if (!cancelled) setDevelopers(devs);
            })
            .catch(() => {
                // Non-blocking: assignment dropdown stays empty if lookup fails
            });

        return () => {
            cancelled = true;
        };
    }, [id, bugId]);

    const handleStatusTransition = async (nextStatus: BugStatus) => {
        if (!bug) return;
        setActionError(null);
        setActionNotice(null);
        setIsUpdatingStatus(true);

        try {
            const updated = await bugsApi.updateStatus(bug.id, nextStatus);
            setBug(updated);
            setActionNotice(`Status updated to ${STATUS_LABELS[updated.status]}.`);
        } catch (err) {
            setActionError(parseApiError(err).message);
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleAssign = async (e: FormEvent) => {
        e.preventDefault();
        if (!bug || !selectedAssigneeId) return;

        setActionError(null);
        setActionNotice(null);
        setIsAssigning(true);

        try {
            const updated = await bugsApi.assign(bug.id, Number(selectedAssigneeId));
            setBug(updated);
            setActionNotice(`Assigned to ${updated.assigneeName}.`);
        } catch (err) {
            setActionError(parseApiError(err).message);
        } finally {
            setIsAssigning(false);
        }
    };

    const handleAddComment = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = commentText.trim();
        if (!bug || !trimmed) return;

        setCommentError(null);
        setIsPostingComment(true);

        try {
            const created = await bugsApi.createComment(bug.id, trimmed);
            setComments((prev) => [...prev, created]);
            setCommentText('');
        } catch (err) {
            setCommentError(parseApiError(err).message);
        } finally {
            setIsPostingComment(false);
        }
    };

    if (!id || Number.isNaN(bugId)) {
        return (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-300">
                Invalid bug ID.{' '}
                <Link to="/bugs" className="underline">
                    Return to bugs
                </Link>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="space-y-4">
                <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-900" />
                <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
            </div>
        );
    }

    if (loadError || !bug) {
        return (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-300">
                <p>{loadError ?? 'Bug not found.'}</p>
                <Link
                    to="/bugs"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-emerald-400"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to bugs
                </Link>
            </div>
        );
    }

    const nextStatuses = ALLOWED_TRANSITIONS[bug.status];

    return (
        <section>
            <Link
                to="/bugs"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-emerald-400"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to bugs
            </Link>

            {actionError && (
                <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                    {actionError}
                </div>
            )}

            {actionNotice && (
                <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                    {actionNotice}
                </div>
            )}

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
                {/* Main content: details + comments */}
                <div className="space-y-6 lg:col-span-2">
                    <article className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                        <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                {bug.projectCode}
              </span>
                            <span className="font-mono text-xs text-slate-500">#{bug.id}</span>
                            <StatusBadge status={bug.status} />
                            <SeverityBadge severity={bug.severity} />
                        </div>

                        <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-100">
                            {bug.title}
                        </h1>

                        <div className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm leading-relaxed text-slate-300">
                            {bug.description}
                        </div>
                    </article>

                    {/* Comments timeline */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                        <div className="flex items-center gap-2">
                            <MessageSquare className="h-4 w-4 text-emerald-400" />
                            <h2 className="text-base font-semibold text-slate-100">
                                Comments ({comments.length})
                            </h2>
                        </div>

                        {comments.length === 0 ? (
                            <p className="mt-4 text-sm text-slate-500">
                                No comments yet. Share reproduction notes, investigation updates, or fix
                                details below.
                            </p>
                        ) : (
                            <ol className="mt-4 space-y-3">
                                {comments.map((comment) => (
                                    <li
                                        key={comment.id}
                                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-200">
                          {comment.authorName}
                        </span>
                                                <span
                                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ROLE_BADGE_STYLES[comment.authorRole]}`}
                                                >
                          {comment.authorRole}
                        </span>
                                            </div>
                                            <span className="text-xs text-slate-500">
                        {formatDateTime(comment.createdAt)}
                      </span>
                                        </div>
                                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">
                                            {comment.content}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        )}

                        <form onSubmit={handleAddComment} className="mt-5 border-t border-slate-800 pt-5">
                            <label htmlFor="comment-input" className="block text-sm font-medium text-slate-300">
                                Add a comment
                            </label>
                            {commentError && (
                                <p className="mt-2 text-xs text-rose-400">{commentError}</p>
                            )}
                            <textarea
                                id="comment-input"
                                rows={3}
                                required
                                maxLength={3000}
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                placeholder="Write an update or question..."
                                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                            />
                            <div className="mt-3 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={isPostingComment || !commentText.trim()}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    {isPostingComment ? 'Posting...' : 'Post comment'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Sidebar: transitions, assignee, metadata */}
                <aside className="space-y-6">
                    {/* Status transitions */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                        <h2 className="text-sm font-semibold text-slate-100">Lifecycle transition</h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Move this bug to an allowed next state.
                        </p>

                        {nextStatuses.length === 0 ? (
                            <p className="mt-4 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-slate-400">
                                This bug is in its final <strong className="text-slate-200">Closed</strong>{' '}
                                state. No further transitions are available.
                            </p>
                        ) : (
                            <div className="mt-4 flex flex-col gap-2">
                                {nextStatuses.map((targetStatus) => (
                                    <button
                                        key={targetStatus}
                                        type="button"
                                        disabled={isUpdatingStatus}
                                        onClick={() => handleStatusTransition(targetStatus)}
                                        className="inline-flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-emerald-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <span>Move to {STATUS_LABELS[targetStatus]}</span>
                                        <ArrowRight className="h-4 w-4 text-emerald-400" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Developer assignment */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                        <div className="flex items-center gap-2">
                            <UserCheck className="h-4 w-4 text-sky-400" />
                            <h2 className="text-sm font-semibold text-slate-100">Assignee</h2>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                            Only users with the DEVELOPER role can be assigned.
                        </p>

                        <form onSubmit={handleAssign} className="mt-4 space-y-3">
                            <select
                                value={selectedAssigneeId}
                                onChange={(e) => setSelectedAssigneeId(e.target.value)}
                                disabled={developers.length === 0 || isAssigning}
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                            >
                                <option value="">
                                    {developers.length === 0
                                        ? 'No developers registered'
                                        : 'Select a developer...'}
                                </option>
                                {developers.map((dev) => (
                                    <option key={dev.id} value={dev.id}>
                                        {dev.name} ({dev.email})
                                    </option>
                                ))}
                            </select>

                            <button
                                type="submit"
                                disabled={
                                    isAssigning ||
                                    !selectedAssigneeId ||
                                    Number(selectedAssigneeId) === bug.assigneeId
                                }
                                className="w-full rounded-lg bg-sky-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isAssigning ? 'Assigning...' : 'Assign developer'}
                            </button>
                        </form>
                    </div>

                    {/* Metadata */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                        <h2 className="text-sm font-semibold text-slate-100">Details</h2>
                        <dl className="mt-4 space-y-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-slate-500">Project</dt>
                                <dd className="font-medium text-slate-200">{bug.projectName}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-slate-500">Reporter</dt>
                                <dd className="font-medium text-slate-200">{bug.reporterName}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-slate-500">Assignee</dt>
                                <dd className="font-medium text-slate-200">
                                    {bug.assigneeName ?? 'Unassigned'}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                                <dt className="text-slate-500">Created</dt>
                                <dd className="text-slate-300">{formatDateTime(bug.createdAt)}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-slate-500">Last updated</dt>
                                <dd className="text-slate-300">{formatDateTime(bug.updatedAt)}</dd>
                            </div>
                        </dl>
                    </div>
                </aside>
            </div>
        </section>
    );
}