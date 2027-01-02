import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
} from 'react';
import {
  BsBell,
  BsCheckCircle,
  BsExclamationCircle,
  BsInfoCircle,
  BsXCircle,
  BsCheck2All,
  BsArrowRight,
  BsCheck2,
  BsTrash,
} from 'react-icons/bs';
import { formatDistanceToNow } from 'date-fns';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { supabase } from '../../../utils/supabaseClient';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../../common/Loader/Index';



type NotificationType = 'info' | 'success' | 'warning' | 'error';
type FilterTab = 'all' | 'unread';

interface RawNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  link: string;
  read: boolean;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  time: Date;
  read: boolean;
  type: NotificationType;
  link: string;
}

interface Group {
  label: string;
  items: Notification[];
}

const LIMIT = 20;

/* ---------------------------- Config ---------------------------- */

const TYPE_STYLES: Record<
  NotificationType,
  { icon: React.ReactNode; bg: string; ring: string; dot: string }
> = {
  info: {
    icon: <BsInfoCircle size={16} />,
    bg: 'bg-gradient-to-br from-info/20 to-info/5 text-info',
    ring: 'ring-info/20',
    dot: 'bg-info',
  },
  success: {
    icon: <BsCheckCircle size={16} />,
    bg: 'bg-gradient-to-br from-success/20 to-success/5 text-success',
    ring: 'ring-success/20',
    dot: 'bg-success',
  },
  warning: {
    icon: <BsExclamationCircle size={16} />,
    bg: 'bg-gradient-to-br from-warning/20 to-warning/5 text-warning',
    ring: 'ring-warning/20',
    dot: 'bg-warning',
  },
  error: {
    icon: <BsXCircle size={16} />,
    bg: 'bg-gradient-to-br from-danger/20 to-danger/5 text-danger',
    ring: 'ring-danger/20',
    dot: 'bg-danger',
  },
};

/* ---------------------------- Helpers ---------------------------- */

const mapRow = (row: RawNotification): Notification => ({
  id: row.id,
  title: row.title,
  message: row.message,
  time: new Date(row.created_at),
  read: row.read,
  type: row.type,
  link: row.link || '/',
});

const groupByTime = (items: Notification[]): Group[] => {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const groups: Group[] = [
    { label: 'Today', items: [] },
    { label: 'This week', items: [] },
    { label: 'This month', items: [] },
    { label: 'Older', items: [] },
  ];

  for (const item of items) {
    const age = now - item.time.getTime();
    if (age < day) groups[0].items.push(item);
    else if (age < 7 * day) groups[1].items.push(item);
    else if (age < 30 * day) groups[2].items.push(item);
    else groups[3].items.push(item);
  }

  return groups.filter((g) => g.items.length > 0);
};

/* --------------------------- Component --------------------------- */

const NotificationDropdown: React.FC = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('all');

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /* Derived */
  const unreadCount = useMemo(
    () => items.filter((n) => !n.read).length,
    [items],
  );

  const filteredItems = useMemo(
    () => (filter === 'unread' ? items.filter((n) => !n.read) : items),
    [items, filter],
  );

  const groups = useMemo(() => groupByTime(filteredItems), [filteredItems]);

  /* -------------------- Load from Supabase -------------------- */

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(LIMIT);

      if (error) throw error;

      setItems((data as RawNotification[] | null ?? []).map(mapRow));
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  /* -------------------- Initial load -------------------- */

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  /* -------------------- Realtime subscription -------------------- */

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload.new as RawNotification;
          setItems((prev) =>
            [mapRow(row), ...prev.filter((n) => n.id !== row.id)].slice(0, LIMIT),
          );
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload.new as RawNotification;
          setItems((prev) =>
            prev.map((n) => (n.id === row.id ? { ...n, read: row.read } : n)),
          );
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload.old as { id: string };
          setItems((prev) => prev.filter((n) => n.id !== row.id));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  /* -------------------- Click outside -------------------- */

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!dropdownRef.current) return;
      const target = e.target as Node;
      if (
        !isOpen ||
        dropdownRef.current.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [isOpen]);

  /* -------------------- Escape key -------------------- */

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  /* -------------------- Actions -------------------- */

  const markAsRead = useCallback(async (id: string) => {
    // Optimistic
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);

    if (error) {
      console.error('Failed to mark as read:', error);
      // Roll back
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: false } : n)),
      );
    }
  }, []);

  const markAllAsRead = async () => {
    const unreadIds = items.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    // Optimistic
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .in('id', unreadIds);

    if (error) {
      console.error('Failed to mark all as read:', error);
      toast.error('Could not mark all as read');
      loadNotifications();
      return;
    }

    toast.success('All notifications marked as read');
  };

  const deleteNotification = async (id: string) => {
    const backup = items;
    setItems((prev) => prev.filter((n) => n.id !== id));

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Failed to delete notification:', error);
      setItems(backup);
      toast.error('Could not delete notification');
    }
  };

  const handleViewActivity = () => {
    setIsOpen(false);
    const base =
      role === 'parent'
        ? '/parent/dashboard'
        : role === 'advisor'
        ? '/advisor/dashboard'
        : '/admin/dashboard';
    navigate(base);
  };

  /* -------------------- UI -------------------- */

  return (
    <div className="relative">
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl text-bodydark2 transition-all hover:bg-black/5 hover:text-primary active:scale-95 dark:hover:bg-white/5 dark:hover:text-white ${
          isOpen ? 'bg-black/5 text-primary dark:bg-white/5 dark:text-white' : ''
        }`}
      >
        <BsBell
          size={20}
          className={unreadCount > 0 ? 'animate-[bell-shake_1.4s_ease-in-out]' : ''}
        />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white shadow-md shadow-danger/30 ring-2 ring-white animate-[badge-pop_0.3s_ease-out] dark:ring-boxdark">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <div
        ref={dropdownRef}
        role="menu"
        className={`absolute right-0 mt-2 flex max-h-[calc(100vh-6rem)] w-[min(24rem,calc(100vw-1.5rem))] origin-top-right flex-col overflow-hidden rounded-2xl border border-stroke bg-white shadow-2xl shadow-black/10 transition-all duration-200 dark:border-strokedark dark:bg-boxdark ${
          isOpen
            ? 'pointer-events-auto scale-100 translate-y-0 opacity-100'
            : 'pointer-events-none scale-[0.98] -translate-y-2 opacity-0'
        }`}
      >
        {/* Header */}
        <div className="border-b border-stroke bg-gradient-to-br from-gray-50 via-white to-gray-50/50 px-4 py-3.5 dark:border-strokedark dark:from-meta-4 dark:via-boxdark dark:to-meta-4/50">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-black dark:text-white">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span className="flex h-5 items-center rounded-full bg-danger/10 px-2 text-[10px] font-bold uppercase tracking-wide text-danger animate-[badge-pop_0.3s_ease-out]">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-primary transition-all hover:bg-primary/20 active:scale-95"
                title="Mark all as read"
              >
                <BsCheck2All size={12} />
                <span className="hidden sm:inline">Mark all</span>
              </button>
            )}
          </div>

          {items.length > 0 && (
            <div className="mt-3 flex gap-1 rounded-lg bg-gray-2/70 p-0.5 dark:bg-meta-4/60">
              {(['all', 'unread'] as FilterTab[]).map((tab) => {
                const count = tab === 'all' ? items.length : unreadCount;
                const active = filter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold capitalize transition-all ${
                      active
                        ? 'bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white'
                        : 'text-bodydark2 hover:text-black dark:hover:text-white'
                    }`}
                  >
                    {tab}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'bg-gray-3 text-bodydark2 dark:bg-meta-4'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-gray-3 scrollbar-track-transparent dark:scrollbar-thumb-meta-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader fullScreen={false} size="md" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <div className="relative mb-4">
                <div className="absolute inset-0 animate-ping rounded-2xl bg-primary/10" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary">
                  <BsBell size={26} />
                </div>
              </div>
              <p className="text-sm font-semibold text-black dark:text-white">
                {filter === 'unread'
                  ? 'No unread notifications'
                  : "You're all caught up"}
              </p>
              <p className="mt-1 max-w-[16rem] text-xs text-bodydark2">
                {filter === 'unread'
                  ? 'Everything has been read. Nice work!'
                  : "We'll let you know when something new arrives."}
              </p>
              {filter === 'unread' && unreadCount === 0 && (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="mt-4 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                >
                  View all notifications
                </button>
              )}
            </div>
          ) : (
            groups.map((group, gIdx) => (
              <div key={group.label}>
                {/* Group header */}
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stroke bg-gray-50/95 px-4 py-2 backdrop-blur-md dark:border-strokedark dark:bg-meta-4/90">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-bodydark2">
                    {group.label}
                  </p>
                  <span className="rounded-full bg-gray-2 px-1.5 py-0.5 text-[9px] font-bold text-bodydark2 dark:bg-meta-4/60">
                    {group.items.length}
                  </span>
                </div>

                {/* Items */}
                {group.items.map((n, iIdx) => {
                  const style = TYPE_STYLES[n.type];
                  const isUnread = !n.read;
                  const delay = gIdx * 30 + iIdx * 20;

                  return (
                    <Link
                      key={n.id}
                      to={n.link}
                      role="menuitem"
                      onClick={() => {
                        if (isUnread) void markAsRead(n.id);
                        setIsOpen(false);
                      }}
                      style={{ animationDelay: `${delay}ms` }}
                      className={`group relative block border-b border-stroke px-4 py-3 transition-colors last:border-b-0 animate-[fade-slide-in_0.3s_ease-out_both] dark:border-strokedark ${
                        isUnread
                          ? 'bg-primary/[0.04] hover:bg-primary/[0.08] dark:bg-primary/[0.06] dark:hover:bg-primary/[0.1]'
                          : 'hover:bg-gray-2/70 dark:hover:bg-meta-4/60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${style.bg} ${style.ring}`}
                        >
                          {style.icon}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`text-sm leading-snug ${
                                isUnread
                                  ? 'font-semibold text-black dark:text-white'
                                  : 'font-medium text-black/80 dark:text-white/80'
                              }`}
                            >
                              {n.title}
                            </p>

                            <div className="mt-0.5 flex shrink-0 items-center gap-1">
                              {isUnread && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    void markAsRead(n.id);
                                  }}
                                  title="Mark as read"
                                  aria-label="Mark as read"
                                  className="flex h-5 w-5 items-center justify-center rounded-full text-primary opacity-0 transition-opacity hover:bg-primary/10 group-hover:opacity-100"
                                >
                                  <BsCheck2 size={12} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  void deleteNotification(n.id);
                                }}
                                title="Delete"
                                aria-label="Delete notification"
                                className="flex h-5 w-5 items-center justify-center rounded-full text-bodydark2 opacity-0 transition-opacity hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
                              >
                                <BsTrash size={11} />
                              </button>
                            </div>
                          </div>

                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-bodydark2">
                            {n.message}
                          </p>

                          <div className="mt-1.5 flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                isUnread
                                  ? 'bg-primary/10 text-primary'
                                  : 'bg-gray-2 text-bodydark2 dark:bg-meta-4'
                              }`}
                            >
                              <span
                                className={`h-1 w-1 rounded-full ${
                                  isUnread ? 'bg-primary' : style.dot
                                }`}
                              />
                              {formatDistanceToNow(n.time, { addSuffix: true })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-stroke bg-gradient-to-br from-gray-50/80 to-white px-3 py-2.5 dark:border-strokedark dark:from-meta-4/40 dark:to-boxdark">
          <button
            type="button"
            onClick={handleViewActivity}
            className="group flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            View all activity
            <BsArrowRight
              size={14}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes bell-shake {
          0%, 100% { transform: rotate(0); }
          15% { transform: rotate(14deg); }
          30% { transform: rotate(-12deg); }
          45% { transform: rotate(10deg); }
          60% { transform: rotate(-8deg); }
          75% { transform: rotate(4deg); }
        }
        @keyframes badge-pop {
          0% { transform: scale(0); opacity: 0; }
          60% { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes fade-slide-in {
          0% { opacity: 0; transform: translateY(4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .scrollbar-thin::-webkit-scrollbar { width: 6px; }
        .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.15);
          border-radius: 3px;
        }
        .dark .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
        }
      `}</style>
    </div>
  );
};

export default NotificationDropdown;