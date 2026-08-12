import React, { useState } from 'react';
import { BsBell, BsCheckCircle, BsExclamationCircle, BsInfoCircle, BsXCircle } from 'react-icons/bs';
import { formatDistanceToNow } from 'date-fns';

interface Notification {
    id: string;
    title: string;
    message: string;
    time: Date;
    read: boolean;
    type: 'info' | 'success' | 'warning' | 'error';
}

const notifications: Notification[] = [
    {
        id: '1',
        title: 'New Child Added',
        message: 'A new child record has been added to the system.',
        time: new Date(Date.now() - 1000 * 60 * 5),
        read: false,
        type: 'success',
    },
    {
        id: '2',
        title: 'Measurement Update',
        message: 'New growth measurements have been recorded.',
        time: new Date(Date.now() - 1000 * 60 * 30),
        read: false,
        type: 'info',
    },
    {
        id: '3',
        title: 'Advisor Assigned',
        message: 'A new advisor has been assigned to a child.',
        time: new Date(Date.now() - 1000 * 60 * 60 * 2),
        read: true,
        type: 'warning',
    },
    {
        id: '4',
        title: 'System Update',
        message: 'System maintenance scheduled for tonight.',
        time: new Date(Date.now() - 1000 * 60 * 60 * 5),
        read: true,
        type: 'error',
    },
];

const NotificationDropdown: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [items, setItems] = useState(notifications);
    const unreadCount = items.filter(n => !n.read).length;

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
        setItems(items.map(n => ({ ...n, read: true })));
    };

    const markAsRead = (id: string) => {
        setItems(items.map(n => n.id === id ? { ...n, read: true } : n));
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative rounded-xl p-2.5 text-waterloo transition-colors hover:bg-gray-2 hover:text-boxdark dark:text-bodydark2 dark:hover:bg-meta-4 dark:hover:text-white"
                aria-label="Notifications"
            >
                <BsBell size={22} />
                {unreadCount > 0 && (
                    <span className="notification-dot notification-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="dropdown w-[380px] max-w-[calc(100vw-2rem)] p-0">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-stroke px-4 py-3 dark:border-strokedark">
                        <h3 className="font-bold text-boxdark dark:text-white">
                            Notifications
                            {unreadCount > 0 && (
                                <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                                    {unreadCount} new
                                </span>
                            )}
                        </h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllAsRead}
                                className="text-xs text-primary transition-colors hover:text-primary/80"
                            >
                                Mark all read
                            </button>
                        )}
                    </div>

                    {/* Notification List */}
                    <div className="max-h-80 overflow-y-auto custom-scrollbar">
                        {items.length === 0 ? (
                            <div className="empty-state py-8">
                                <div className="empty-state-icon text-4xl">🔔</div>
                                <p className="empty-state-title text-sm">No notifications</p>
                                <p className="empty-state-description text-xs">
                                    You're all caught up!
                                </p>
                            </div>
                        ) : (
                            items.map((notification) => (
                                <div
                                    key={notification.id}
                                    onClick={() => markAsRead(notification.id)}
                                    className={`group relative cursor-pointer border-b border-stroke px-4 py-3 transition-colors hover:bg-gray-2 last:border-none dark:border-strokedark dark:hover:bg-meta-4 ${!notification.read ? 'bg-primary/5 dark:bg-primary/5' : ''
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        {/* Icon */}
                                        <div className={`mt-0.5 rounded-full p-1.5 ${getTypeBg(notification.type)}`}>
                                            {getTypeIcon(notification.type)}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-boxdark dark:text-white">
                                                {notification.title}
                                            </p>
                                            <p className="mt-0.5 text-sm text-waterloo dark:text-bodydark2 line-clamp-2">
                                                {notification.message}
                                            </p>
                                            <p className="mt-1 text-xs text-waterloo dark:text-bodydark2">
                                                {formatDistanceToNow(notification.time, { addSuffix: true })}
                                            </p>
                                        </div>

                                        {/* Unread indicator */}
                                        {!notification.read && (
                                            <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="border-t border-stroke px-4 py-3 dark:border-strokedark">
                        <button className="w-full text-center text-sm text-primary transition-colors hover:text-primary/80">
                            View all notifications
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;