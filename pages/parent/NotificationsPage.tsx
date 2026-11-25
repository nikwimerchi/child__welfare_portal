/* src/pages/parent/NotificationsPage.tsx */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsBell,
  BsCheckCircle,
  BsInfoCircle,
  BsExclamationTriangle,
  BsArrowRepeat,
  BsCheck2All,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { formatDistanceToNow, parseISO, isValid } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface Notification {
  id: string;
  user_id?: string;
  title: string;
  message: string;
  created_at: string;
  read: boolean;
}

type NotificationFilter = 'ALL' | 'UNREAD' | 'READ';

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateString?: string | null): Date | null => {
  if (!dateString) return null;
  const parsed = parseISO(dateString);
  return isValid(parsed) ? parsed : null;
};

const formatRelativeTime = (dateString?: string | null) => {
  const parsed = safeParseDate(dateString);
  return parsed ? formatDistanceToNow(parsed, { addSuffix: true }) : 'Recently';
};

// ─── Component ───────────────────────────────────────────
const NotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>('ALL');
  const [userId, setUserId] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_notifications_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const fetchNotifications = useCallback(async ({ silent = false, showToast = false } = {}) => {
    const requestId = ++requestIdRef.current;
    if (!silent) setLoading(true);
    if (showToast) setRefreshing(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await (supabase.auth as any).getUser();

      if (authError) throw authError;

      if (!user) {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setUserId(null);
          toast.error('You must be logged in.');
        }
        return;
      }

      if (mountedRef.current && requestId === requestIdRef.current) {
        setUserId(user.id);
      }

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false });

      if (error) throw error;
      if (mountedRef.current && requestId === requestIdRef.current) {
        setNotifications(data || []);
        if (showToast) toast.success('Notifications refreshed');
      }
    } catch (error: any) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        console.error('Error fetching notifications:', error);
        toast.error('Failed to load notifications: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchNotifications({ silent: false });
    return () => {
      mountedRef.current = false;
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (!userId) return;
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => {
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchNotifications({ silent: true }), 400);
        }
      )
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [userId, fetchNotifications]);

  const markAsRead = async (id: string) => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);

    if (error && mountedRef.current) {
      console.error('Error marking notification as read:', error);
      toast.error('Could not mark notification as read.');
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
    }
  };

  const markAllAsRead = async () => {
    if (!userId || unreadCount === 0 || markingAll) return;
    setMarkingAll(true);

    const previousSnapshot = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);

      if (error) throw error;
      if (mountedRef.current) toast.success('All notifications marked as read');
    } catch (error: any) {
      if (mountedRef.current) {
        console.error('Error marking all as read:', error);
        toast.error('Failed to mark all as read.');
        setNotifications(previousSnapshot);
      }
    } finally {
      if (mountedRef.current) setMarkingAll(false);
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (filter === 'UNREAD') return notifications.filter((n) => !n.read);
    if (filter === 'READ') return notifications.filter((n) => n.read);
    return notifications;
  }, [notifications, filter]);

  const getIcon = (title: string) => {
    const lower = (title || '').toLowerCase();
    if (lower.includes('alert') || lower.includes('urgent') || lower.includes('sam')) {
      return <BsExclamationTriangle className="text-red-500" size={20} />;
    }
    return <BsInfoCircle className="text-primary" size={20} />;
  };

  const filterChips: { key: NotificationFilter; label: string }[] = [
    { key: 'ALL', label: `All (${notifications.length})` },
    { key: 'UNREAD', label: `Unread (${unreadCount})` },
    { key: 'READ', label: `Read (${notifications.length - unreadCount})` },
  ];

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
            aria-label="Go back"
          >
            <BsArrowLeft size={18} />
          </button>
          <div>
            <h2 className="flex items-center gap-3 text-2xl font-bold text-black dark:text-white sm:text-3xl">
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary/10 px-3 py-0.5 text-sm font-bold text-primary">
                  {unreadCount} new
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-sm text-body dark:text-gray-400">
              Alerts, appointment reminders, and nutrition updates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => fetchNotifications({ silent: true, showToast: true })}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
            title="Refresh notifications"
          >
            <BsArrowRepeat size={15} className={refreshing ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={markingAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <BsCheck2All size={17} />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-stroke bg-white p-4 dark:border-strokedark dark:bg-boxdark"
            >
              <div className="flex items-start gap-4">
                <div className="h-6 w-6 rounded-full bg-gray-200 dark:bg-meta-4" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 rounded bg-gray-200 dark:bg-meta-4" />
                  <div className="h-3 w-full max-w-md rounded bg-gray-200 dark:bg-meta-4" />
                  <div className="h-3 w-24 rounded bg-gray-200 dark:bg-meta-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stroke bg-white p-16 text-center dark:border-strokedark dark:bg-boxdark">
          <BsBell className="text-5xl text-gray-300 dark:text-gray-600" />
          <h3 className="mt-4 text-lg font-semibold text-black dark:text-white">No notifications</h3>
          <p className="text-sm text-body dark:text-gray-400">You're all caught up!</p>
        </div>
      ) : (
        <>
          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark">
            {filterChips.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full border px-3.5 py-1 text-xs font-bold transition-colors ${filter === key
                    ? 'border-primary bg-primary text-white'
                    : 'border-stroke bg-white text-gray-500 hover:border-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stroke bg-white p-12 text-center dark:border-strokedark dark:bg-boxdark">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                No notifications in this view.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`flex items-start gap-4 rounded-2xl border bg-white p-4 shadow-sm transition-all dark:bg-boxdark sm:p-5 ${notif.read
                      ? 'border-stroke dark:border-strokedark'
                      : 'border-primary/40 bg-primary/[0.02] dark:border-primary/40'
                    }`}
                >
                  <div className="mt-0.5 shrink-0">{getIcon(notif.title)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-black dark:text-white">{notif.title}</h4>
                      {!notif.read && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-body dark:text-gray-300">{notif.message}</p>
                    <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                      {formatRelativeTime(notif.created_at)}
                    </p>
                  </div>
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() => markAsRead(notif.id)}
                      className="shrink-0 rounded-lg p-1.5 text-primary transition-colors hover:bg-primary/10"
                      title="Mark as read"
                      aria-label="Mark notification as read"
                    >
                      <BsCheckCircle size={18} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NotificationsPage;