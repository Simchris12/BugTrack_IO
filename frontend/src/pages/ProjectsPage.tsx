import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    FolderKanban,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { projectsApi } from '../api/projects';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { useAuth } from '../context/AuthContext';
import { parseApiError } from '../utils/error';
import { formatDate } from '../utils/format';
import type { PageResponse, ProjectResponse } from '../types/api';

const PAGE_SIZE = 9;

export function ProjectsPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';

    const [page, setPage] = useState(0);
    const [refreshKey, setRefreshKey] = useState(0);
    const [pageData, setPageData] = useState<PageResponse<ProjectResponse> | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;

        projectsApi
            .list({ page, size: PAGE_SIZE, sort: 'createdAt,desc' })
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
    }, [page, refreshKey]);

    const reload = (targetPage = page) => {
        setIsLoading(true);
        setErrorMessage(null);
        if (targetPage !== page) {
            setPage(targetPage);
        } else {
            setRefreshKey((prev) => prev + 1);
        }
    };

    const openCreateModal = () => {
        setEditingProject(null);
        setIsModalOpen(true);
    };

    const openEditModal = (project: ProjectResponse) => {
        setEditingProject(project);
        setIsModalOpen(true);
    };

    const handleSaved = () => {
        setIsModalOpen(false);
        setEditingProject(null);
        reload(editingProject ? page : 0);
    };

    const handleDelete = async (id: number) => {
        setDeletingId(id);
        setErrorMessage(null);

        try {
            await projectsApi.remove(id);
            setConfirmDeleteId(null);
            const remainingOnPage = (pageData?.content.length ?? 1) - 1;
            const nextPage = remainingOnPage === 0 && page > 0 ? page - 1 : page;
            reload(nextPage);
        } catch (err) {
            setErrorMessage(parseApiError(err).message);
        } finally {
            setDeletingId(null);
        }
    };

    const projects = pageData?.content ?? [];

    return (
        <section>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-100">Projects</h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Browse registered products and jump straight into their bug trackers.
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                    >
                        <Plus className="h-4 w-4" />
                        New project
                    </button>
                )}
            </div>

            {errorMessage && (
                <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                    <span>{errorMessage}</span>
                    <button
                        type="button"
                        onClick={() => reload()}
                        className="shrink-0 rounded-md border border-rose-400/30 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                        Retry
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                        />
                    ))}
                </div>
            ) : projects.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
                        <FolderKanban className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-slate-200">No projects yet</h2>
                    <p className="mt-1 text-sm text-slate-400">
                        {isAdmin
                            ? 'Create your first project so testers can start reporting bugs.'
                            : 'Ask an administrator to create a project before reporting bugs.'}
                    </p>
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                        >
                            <Plus className="h-4 w-4" />
                            Create project
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((project) => (
                            <article
                                key={project.id}
                                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-slate-700"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                      {project.code}
                    </span>
                                        <span className="text-xs text-slate-500">
                      {formatDate(project.createdAt)}
                    </span>
                                    </div>

                                    <h2 className="mt-3 text-base font-semibold text-slate-100">
                                        {project.name}
                                    </h2>

                                    <p className="mt-1.5 line-clamp-3 text-sm text-slate-400">
                                        {project.description || 'No description provided.'}
                                    </p>
                                </div>

                                <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                                    <Link
                                        to={`/bugs?projectId=${project.id}`}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition hover:text-emerald-300"
                                    >
                                        View bugs
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>

                                    {isAdmin && (
                                        <div className="flex items-center gap-1.5">
                                            {confirmDeleteId === project.id ? (
                                                <>
                                                    <button
                                                        type="button"
                                                        disabled={deletingId === project.id}
                                                        onClick={() => handleDelete(project.id)}
                                                        className="rounded-md bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
                                                    >
                                                        {deletingId === project.id ? 'Deleting...' : 'Confirm'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={deletingId === project.id}
                                                        onClick={() => setConfirmDeleteId(null)}
                                                        className="rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
                                                    >
                                                        Cancel
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(project)}
                                                        title="Edit project"
                                                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmDeleteId(project.id)}
                                                        title="Delete project"
                                                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>

                    {pageData && pageData.totalPages > 1 && (
                        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-4 text-sm text-slate-400">
              <span>
                Page {pageData.number + 1} of {pageData.totalPages} ({pageData.totalElements}{' '}
                  total)
              </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={pageData.first}
                                    onClick={() => reload(page - 1)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    disabled={pageData.last}
                                    onClick={() => reload(page + 1)}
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

            {isModalOpen && (
                <ProjectFormModal
                    project={editingProject}
                    onClose={() => {
                        setIsModalOpen(false);
                        setEditingProject(null);
                    }}
                    onSaved={handleSaved}
                />
            )}
        </section>
    );
}