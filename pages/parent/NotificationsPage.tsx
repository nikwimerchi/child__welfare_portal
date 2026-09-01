import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsBell,
  BsCheckCircle,
  BsInfoCircle,
  BsExclamationTriangle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { formatDistanceToNow, parseISO } from 'date-fns';

interface Notification {
  id: string;
  title: string;
  message: string;
  created_at: string;
  read: boolean;
}

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Assuming notifications table has user_id or child_id; adjust as needed
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        if (mountedRef.current) setNotifications(data || []);
      } catch (error: any) {
        if (mountedRef.current) {
          console.error('Error fetching notifications:', error);
          toast.error('Failed to load notifications.');
        }
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  const markAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);
    if (!error && mountedRef.current) {
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const getIcon = (title: string) => {
    if (title.toLowerCase().includes('alert') || title.toLowerCase().includes('urgent')) {
      return <BsExclamationTriangle className="text-red-500" size={20} />;
    }
    return <BsInfoCircle className="text-blue-500" size={20} />;
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 p-4 md:p-6 2xl:p-10">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
          aria-label="Go back"
        >
          <BsArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">Notifications</h2>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 dark:border-strokedark dark:bg-boxdark">
          <BsBell className="text-5xl text-gray-300 dark:text-gray-600" />
          <h3 className="mt-4 text-lg font-semibold text-black dark:text-white">No notifications</h3>
          <p className="text-sm text-body dark:text-gray-400">You're all caught up!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start gap-4 rounded-xl border bg-white p-4 shadow-sm dark:bg-boxdark ${
                notif.read ? 'border-stroke dark:border-strokedark' : 'border-primary/30 dark:border-primary/30'
              }`}
            >
              <div className="mt-1">{getIcon(notif.title)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-black dark:text-white">{notif.title}</h4>
                  {!notif.read && (
                    <span className="h-2 w-2 rounded-full bg-primary"></span>
                  )}
                </div>
                <p className="mt-1 text-sm text-body dark:text-gray-400">{notif.message}</p>
                <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                  {formatDistanceToNow(parseISO(notif.created_at), { addSuffix: true })}
                </p>
              </div>
              {!notif.read && (
                <button
                  onClick={() => markAsRead(notif.id)}
                  className="shrink-0 text-primary hover:text-primary/80"
                  title="Mark as read"
                >
                  <BsCheckCircle size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;