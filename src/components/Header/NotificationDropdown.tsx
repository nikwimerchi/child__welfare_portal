import React, { useCallback, useEffect, useState } from 'react';
import { BsBell, BsCheckCircle, BsExclamationCircle, BsInfoCircle, BsXCircle } from 'react-icons/bs';
import { formatDistanceToNow } from 'date-fns';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { useAuth } from '../../hooks/useAuth';

interface Notification {
    id: string;
    title: string;
    message: string;
    time: Date;
    read: boolean;
    type: 'info' | 'success' | 'warning' | 'error';
    link: string;
}

const getNotificationLink = (role: string | null, type: 'child' | 'measurement', childId?: string) => {
    if (role === 'parent' && childId) {
        return type === 'measurement'
            ? `/parent/measurements?childId=${childId}`
            : `/parent/growth?childId=${childId}`;
    }
    if (role === 'advisor') return type === 'measurement' ? '/advisor/measurements' : '/advisor/children';
    return type === 'measurement' ? '/admin/measurements' : '/admin/children';
};

const NotificationDropdown: React.FC = () => {
    const navigate = useNavigate();
    const { user, role } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [items, setItems] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);
    const unreadCount = items.filter(n => !n.read).length;

    const loadNotifications = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            let childIds: string[] | undefined;
            if (role === 'parent') {
                const { data: ownChildren } = await supabase.from('children').select('id').eq('parent_id', user.id);
                childIds = (ownChildren || []).map(child => child.id);
            }

            let childrenQuery = supabase.from('children').select('id, first_name, last_name, created_at').order('created_at', { ascending: false }).limit(5);
            let measurementsQuery = supabase.from('measurements').select('id, child_id, status, recorded_at, children(first_name, last_name)').order('recorded_at', { ascending: false }).limit(5);
            if (childIds) {
                if (childIds.length === 0) {
                    setItems([]);
                    return;
                }
                childrenQuery = childrenQuery.in('id', childIds);
                measurementsQuery = measurementsQuery.in('child_id', childIds);
            }

            const [{ data: children }, { data: measurements }] = await Promise.all([childrenQuery, measurementsQuery]);
            const childNotifications: Notification[] = (children || []).map(child => ({
                id: `child-${child.id}`,
                title: 'Child record updated',
                message: `${child.first_name || ''} ${child.last_name || ''}`.trim() || 'A child record was added.',
                time: new Date(child.created_at),
                read: false,
                type: 'success',
                link: getNotificationLink(role, 'child', child.id),
            }));
            const measurementNotifications: Notification[] = (measurements || []).map(measurement => {
                const child = Array.isArray(measurement.children) ? measurement.children[0] : measurement.children;
                const childName = child ? `${child.first_name || ''} ${child.last_name || ''}`.trim() : 'A child';
                return {
                    id: `measurement-${measurement.id}`,
                    title: measurement.status === 'SAM' || measurement.status === 'MAM' ? 'Follow-up needed' : 'Measurement recorded',
                    message: `${childName} has a new growth assessment${measurement.status ? ` (${measurement.status})` : ''}.`,
                    time: new Date(measurement.recorded_at),
                    read: false,
                    type: measurement.status === 'SAM' || measurement.status === 'MAM' ? 'warning' : 'info',
                    link: getNotificationLink(role, 'measurement', measurement.child_id),
                };
            });

            setItems([...childNotifications, ...measurementNotifications].sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 8));
        } catch (error) {
            console.error('Error loading notifications:', error);
        } finally {
            setLoading(false);
        }
    }, [role, user]);

    useEffect(() => {
        loadNotifications();
        if (!user) return;
        const channel = supabase
            .channel(`notifications-${user.id}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, loadNotifications)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, loadNotifications)
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [loadNotifications, user]);

    const getTypeIcon = (type: string) => {
        const icons = {
            info: <BsInfoCircle className="text-info" />,
            success: <BsCheckCircle className="text-success" />,
            warning: <BsExclamationCircle className="text-warning" />,
            error: <BsXCircle className="text-error" />,
        };
        return icons[type as keyof typeof icons] || icons.info;
    };

    const getTypeBg = (type: string) => {
        const colors = {
            info: 'bg-info/5 text-info',
            success: 'bg-success/5 text-success',
            warning: 'bg-warning/5 text-warning',
            error: 'bg-error/5 text-error',
        };
        return colors[type as keyof typeof colors] || colors.info;
    };

    const markAllAsRead = () => {
        setItems(previous => previous.map(n => ({ ...n, read: true })));
    };

    const markAsRead = (id: string) => {
        setItems(previous => previous.map(n => n.id === id ? { ...n, read: true } : n));
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative rounded-xl p-2.5 text-waterloo transition-all hover:bg-gray-2 hover:text-primary dark:text-bodydark2 dark:hover:bg-meta-4 dark:hover:text-white"
                aria-label="Notifications"
                aria-expanded={isOpen}
            >
                <BsBell size={22} />
                {unreadCount > 0 && (
                    <span className="notification-dot notification-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="dropdown w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-stroke/80 bg-white/95 p-0 shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-strokedark dark:bg-boxdark/95">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 border-b border-stroke bg-slate-50/80 px-4 py-4 dark:border-strokedark dark:bg-boxdark-2/60">
                        <h3 className="text-sm font-bold text-boxdark dark:text-white sm:text-base">
                            Notifications
                            {unreadCount > 0 && (
                                <span className="ml-2 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                                    {unreadCount} new
                                </span>
                            )}
                        </h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllAsRead}
                                className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 hover:text-primary/80"
                            >
                                Mark all read
                            </button>
                        )}
                    </div>

                    {/* Notification List */}
                    <div className="max-h-80 overflow-y-auto custom-scrollbar">
                        {loading ? (
                            <div className="flex items-center justify-center px-5 py-10">
                                <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                            </div>
                        ) : items.length === 0 ? (
                            <div className="flex flex-col items-center px-5 py-10 text-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                    <BsBell size={24} />
                                </div>
                                <p className="text-sm font-semibold text-boxdark dark:text-white">No notifications</p>
                                <p className="empty-state-description text-xs">
                                    You're all caught up!
                                </p>
                            </div>
                        ) : (
                            items.map((notification) => (
                                <Link
                                    key={notification.id}
                                    to={notification.link}
                                    onClick={() => {
                                        markAsRead(notification.id);
                                        setIsOpen(false);
                                    }}
                                    className={`group relative block w-full cursor-pointer border-b border-stroke px-4 py-4 text-left transition-colors hover:bg-gray-2 last:border-none dark:border-strokedark dark:hover:bg-meta-4 ${!notification.read ? 'bg-primary/[0.06] dark:bg-primary/[0.08]' : ''
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        {/* Icon */}
                                        <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${getTypeBg(notification.type)}`}>
                                            {getTypeIcon(notification.type)}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-boxdark dark:text-white">
                                                {notification.title}
                                            </p>
                                            <p className="mt-0.5 text-sm text-waterloo dark:text-bodydark2 line-clamp-2">
                                                {notification.message}
                                            </p>
                                            <p className="mt-1 text-[11px] font-medium text-waterloo dark:text-bodydark2">
                                                {formatDistanceToNow(notification.time, { addSuffix: true })}
                                            </p>
                                        </div>

                                        {/* Unread indicator */}
                                        {!notification.read && (
                                            <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
                                        )}
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="border-t border-stroke bg-slate-50/60 px-4 py-3 dark:border-strokedark dark:bg-boxdark-2/40">
                        <button onClick={() => { setIsOpen(false); navigate(role === 'parent' ? '/parent/dashboard' : role === 'advisor' ? '/advisor/dashboard' : '/admin/dashboard'); }} className="w-full rounded-lg py-2 text-center text-sm font-semibold text-primary transition-colors hover:bg-primary/10 hover:text-primary/80">
                            View activity
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;