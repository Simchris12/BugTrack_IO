import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, ExternalLink } from 'lucide-react';
import { notificationsApi } from '../api/notifications';
import { parseApiError } from '../utils/error';
import { formatDateTime } from '../utils/format';
import type { NotificationResponse } from '../types/api';

const POLL_INTERVAL_MS = 15_000;

export function NotificationBell() {
    const navigate = useNavigate();
    const containerRef = useRef<HTMLDivElement>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [markingId, setMarkingId] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;

        const fetchUnreadCount = () => {
            if (document.visibilityState === 'hidden') return;
            notificationsApi
                .getUnreadCount()
                .then((count) => {
                    if (!cancelled) setUnreadCount(count);
                })
                .catch(() => {
                    // Silent retry on next polling cycle
                });
        };

        fetchUnreadCount();
        const intervalId = window.setInterval(fetchUnreadCount, POLL_INTERVAL_MS);
        window.addEventListener('focus', fetchUnreadCount);

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
            window.removeEventListener('focus', fetchUnreadCount);
        };
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const loadNotifications = async () => {
        setIsLoading(true);
        setErrorMessage(null);

        try {
            const [pageData, count] = await Promise.all([
                notificationsApi.list(0, 15),
                notificationsApi.getUnreadCount(),
            ]);
            setNotifications(pageData.content);
            setUnreadCount(count);
        } catch (err) {
            setErrorMessage(parseApiError(err).message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggle = () => {
        const nextOpen = !isOpen;
        setIsOpen(nextOpen);
        if (nextOpen) {
            void loadNotifications();
        }
    };

    const handleMarkAsRead = async (notification: NotificationResponse) => {
        if (notification.read) return;
        setMarkingId(notification.id);

        try {
            const updated = await notificationsApi.markAsRead(notification.id);
            setNotifications((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
        } catch (err) {
            setErrorMessage(parseApiError(err).message);
        } finally {
            setMarkingId(null);
        }
    };

    const handleOpenBug = async (notification: NotificationResponse) => {
        if (!notification.read) {
            await handleMarkAsRead(notification);
        }
        setIsOpen(false);
        navigate(`/bugs/${notification.bugId}`);
    };

    const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={handleToggle}
                aria-label="Notifications"
                aria-expanded={isOpen}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-slate-100"
            >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950">
            {badgeLabel}
          </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                        <div>
                            <h2 className="text-sm font-semibold text-slate-100">Notifications</h2>
                            <p className="text-xs text-slate-400">
                                {unreadCount === 0 ? 'All caught up' : `${unreadCount} unread`}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => void loadNotifications()}
                            disabled={isLoading}
                            className="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                        >
                            Refresh
                        </button>
                    </div>

                    {errorMessage && (
                        <div className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                            {errorMessage}
                        </div>
                    )}

                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/80">
                        {isLoading && notifications.length === 0 ? (
                            <div className="space-y-2 p-4">
                                {Array.from({ length: 3 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="h-14 animate-pulse rounded-lg bg-slate-800/70"
                                    />
                                ))}
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="px-4 py-10 text-center text-sm text-slate-400">
                                No notifications yet. Status changes on bugs you report or own will appear
                                here.
                            </div>
                        ) : (
                            notifications.map((item) => (
                                <div
                                    key={item.id}
                                    className={`flex items-start justify-between gap-3 px-4 py-3 transition ${
                                        item.read ? 'bg-slate-900' : 'bg-emerald-500/5'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => void handleOpenBug(item)}
                                        className="flex-1 text-left"
                                    >
                                        <div className="flex items-center gap-2">
                                            {!item.read && (
                                                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                                            )}
                                            <span className="text-xs font-mono text-emerald-400">
                        Bug #{item.bugId}
                      </span>
                                            <ExternalLink className="h-3 w-3 text-slate-500" />
                                        </div>
                                        <p
                                            className={`mt-1 text-xs leading-relaxed ${
                                                item.read ? 'text-slate-400' : 'font-medium text-slate-200'
                                            }`}
                                        >
                                            {item.message}
                                        </p>
                                        <p className="mt-1 text-[11px] text-slate-500">
                                            {formatDateTime(item.createdAt)}
                                        </p>
                                    </button>

                                    {!item.read && (
                                        <button
                                            type="button"
                                            title="Mark as read"
                                            disabled={markingId === item.id}
                                            onClick={() => void handleMarkAsRead(item)}
                                            className="mt-0.5 shrink-0 rounded-lg border border-slate-700 p-1.5 text-slate-400 transition hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-300 disabled:opacity-50"
                                        >
                                            <Check className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}