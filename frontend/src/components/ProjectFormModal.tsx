import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import { projectsApi } from '../api/projects';
import { parseApiError } from '../utils/error';
import type { ProjectResponse } from '../types/api';

interface ProjectFormModalProps {
    project: ProjectResponse | null;
    onClose: () => void;
    onSaved: () => void;
}

export function ProjectFormModal({
                                     project,
                                     onClose,
                                     onSaved,
                                 }: ProjectFormModalProps) {
    const isEditing = project !== null;

    const [name, setName] = useState(project?.name ?? '');
    const [code, setCode] = useState(project?.code ?? '');
    const [description, setDescription] = useState(project?.description ?? '');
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
        setErrorMessage(null);
        setFieldErrors({});
        setIsSubmitting(true);

        try {
            const trimmedDescription = description.trim();
            if (isEditing) {
                await projectsApi.update(project.id, {
                    name: name.trim(),
                    description: trimmedDescription || undefined,
                });
            } else {
                await projectsApi.create({
                    name: name.trim(),
                    code: code.trim().toUpperCase(),
                    description: trimmedDescription || undefined,
                });
            }
            onSaved();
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
                        <h2 className="text-lg font-semibold text-slate-100">
                            {isEditing ? 'Edit project' : 'New project'}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                            {isEditing
                                ? `Updating ${project.code}`
                                : 'Define a code and details to organize reported bugs.'}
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
                    <div>
                        <label htmlFor="project-name" className="block text-sm font-medium text-slate-300">
                            Project name
                        </label>
                        <input
                            id="project-name"
                            type="text"
                            required
                            maxLength={120}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Checkout Service"
                            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                        {fieldErrors.name && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="project-code" className="block text-sm font-medium text-slate-300">
                            Project code
                        </label>
                        <input
                            id="project-code"
                            type="text"
                            required={!isEditing}
                            disabled={isEditing}
                            minLength={2}
                            maxLength={20}
                            pattern="^[A-Za-z0-9_-]+$"
                            value={code}
                            onChange={(e) => setCode(e.target.value.toUpperCase())}
                            placeholder="CHK-API"
                            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm uppercase text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        <p className="mt-1 text-xs text-slate-500">
                            {isEditing
                                ? 'Project code cannot be modified after creation.'
                                : '2 to 20 characters: letters, numbers, hyphens or underscores.'}
                        </p>
                        {fieldErrors.code && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.code}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="project-description"
                            className="block text-sm font-medium text-slate-300"
                        >
                            Description <span className="text-slate-500">(optional)</span>
                        </label>
                        <textarea
                            id="project-description"
                            rows={4}
                            maxLength={2000}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Scope, repository notes, or environments covered by this project..."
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
                            disabled={isSubmitting}
                            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting
                                ? 'Saving...'
                                : isEditing
                                    ? 'Save changes'
                                    : 'Create project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}