import { NavLink, Outlet } from 'react-router-dom';
import { Bug, FolderKanban, ListTodo, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types/api';
import { NotificationBell } from './NotificationBell';

const ROLE_STYLES: Record<Role, string> = {
    ADMIN: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
    DEVELOPER: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    TESTER: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
};

export function AppLayout() {
    const { user, logout } = useAuth();

    const navLinkClass = ({ isActive }: { isActive: boolean }) =>
        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
            isActive
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
        }`;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <div className="flex items-center gap-6">
                        <NavLink to="/projects" className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                                <Bug className="h-5 w-5" />
                            </div>
                            <span className="text-base font-bold tracking-tight text-slate-100">
                                BugTrack_IO
                            </span>
                        </NavLink>

                        <nav className="flex items-center gap-1">
                            <NavLink to="/projects" className={navLinkClass}>
                                <FolderKanban className="h-4 w-4" />
                                Projects
                            </NavLink>
                            <NavLink to="/bugs" className={navLinkClass}>
                                <ListTodo className="h-4 w-4" />
                                Bugs
                            </NavLink>
                        </nav>
                    </div>

                    <div className="flex items-center gap-3">
                        <NotificationBell />

                        {user && (
                            <div className="hidden items-center gap-2.5 sm:flex">
                                <div className="text-right">
                                    <p className="text-sm font-medium leading-none text-slate-200">
                                        {user.name}
                                    </p>
                                    <p className="mt-1 text-xs leading-none text-slate-400">
                                        {user.email}
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ROLE_STYLES[user.role]}`}
                                >
                                    {user.role}
                                </span>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={logout}
                            title="Sign out"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-slate-100"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Sign out</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <Outlet />
            </main>
        </div>
    );
}