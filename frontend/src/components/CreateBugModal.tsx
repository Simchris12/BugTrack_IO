import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import { bugsApi } from '../api/bugs';
import { BUG_SEVERITIES, SEVERITY_LABELS } from '../utils/bugMetadata';
import { parseApiError } from '../utils/error';
import type { BugResponse, BugSeverity, ProjectResponse } from '../types/api';

interface CreateBugModalProps {
    projects: ProjectResponse[];
    defaultProjectId?: number;
    onClose: () => void;
    onCreated: (bug: BugResponse) => void;
}

export function CreateBugModal({
                                   projects,
                                   defaultProjectId,
                                   onClose,
                                   onCreated,
                               }: CreateBugModalProps) {
    const initialProjectId =
        defaultProjectId ?? (projects.length > 0 ? projects[0].id : undefined);

    const [projectId, setProjectId] = useState<string>(
        initialProjectId ? String(initialProjectId) : ''
    );
    const [title, setTitle] = useState('');
    const [severity, setSeverity] = useState<BugSeverity>('MEDIUM');
    const [description, setDescription] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isSubmitting) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSubmitting, onClose]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!projectId) {
            setErrorMessage('Select a project before reporting a bug.');
            return;
        }

        setErrorMessage(null);
        setFieldErrors({});
        setIsSubmitting(true);

        try {
            const created = await bugsApi.create({
                projectId: Number(projectId),
                title: title.trim(),
                severity,
                description: description.trim(),
            });
            onCreated(created);
        } catch (err) {
            const parsed = parseApiError(err);
            setErrorMessage(parsed.message);
            setFieldErrors(parsed.fieldErrors);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
            onClick={() => !isSubmitting && onClose()}
        >
            <div
                className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-100">Report a bug</h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                            Provide reproduction context so developers can triage quickly.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200 disabled:opacity-50"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {errorMessage && (
                    <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                        {errorMessage}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="bug-project" className="block text-sm font-medium text-slate-300">
                                Project
                            </label>
                            <select
                                id="bug-project"
                                required
                                value={projectId}
                                onChange={(e) => setProjectId(e.target.value)}
                                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                            >
                                <option value="" disabled>
                                    Select project...
                                </option>
                                {projects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        [{p.code}] {p.name}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.projectId && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.projectId}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="bug-severity" className="block text-sm font-medium text-slate-300">
                                Severity
                            </label>
                            <select
                                id="bug-severity"
                                required
                                value={severity}
                                onChange={(e) => setSeverity(e.target.value as BugSeverity)}
                                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                            >
                                {BUG_SEVERITIES.map((sev) => (
                                    <option key={sev} value={sev}>
                                        {SEVERITY_LABELS[sev]}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.severity && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.severity}</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="bug-title" className="block text-sm font-medium text-slate-300">
                            Title
                        </label>
                        <input
                            id="bug-title"
                            type="text"
                            required
                            maxLength={200}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Checkout fails with 500 when discount code is empty"
                            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                        {fieldErrors.title && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.title}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="bug-description"
                            className="block text-sm font-medium text-slate-300"
                        >
                            Description
                        </label>
                        <textarea
                            id="bug-description"
                            rows={5}
                            required
                            maxLength={5000}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Steps to reproduce, expected behavior, and actual result..."
                            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                        {fieldErrors.description && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.description}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || projects.length === 0}
                            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit bug'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}