/* src/components/Header/NotificationDropdown.tsx */
import { useEffect, useState } from 'react';
import { BsBell, BsExclamationTriangle } from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';

const NotificationDropdown = () => {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [notifying, setNotifying] = useState(false);
    const [alerts, setAlerts] = useState<any[]>([]);

    useEffect(() => {
        const fetchAlerts = async () => {
            // Fetch recent measurements that are NOT 'Healthy'
            const { data } = await supabase
                .from('measurements')
                .select(`
          id, 
          status, 
          created_at, 
          children (name)
        `)
                .neq('status', 'Healthy')
                .order('created_at', { ascending: false })
                .limit(5);

            if (data && data.length > 0) {
                setAlerts(data);
                setNotifying(true);
            }
        };

        fetchAlerts();
    }, []);

    return (
        <li className="relative">
            <button
                onClick={() => {
                    setDropdownOpen(!dropdownOpen);
                    setNotifying(false);
                }}
                className="relative flex h-8.5 w-8.5 items-center justify-center rounded-full border-[0.5px] border-stroke bg-gray hover:text-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
            >
                {notifying && (
                    <span className="absolute -top-0.5 right-0 z-1 h-2 w-2 rounded-full bg-meta-1">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-meta-1 opacity-75"></span>
                    </span>
                )}
                <BsBell size={18} />
            </button>

            {dropdownOpen && (
                <div className="absolute -right-27 mt-2.5 flex h-90 w-75 flex-col rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark sm:right-0 sm:w-80">
                    <div className="px-4.5 py-3">
                        <h5 className="text-sm font-medium text-bodydark2">Notifications</h5>
                    </div>

                    <ul className="flex h-auto flex-col overflow-y-auto">
                        {alerts.length > 0 ? (
                            alerts.map((alert) => (
                                <li key={alert.id}>
                                    <div className="flex flex-col gap-2.5 border-t border-stroke px-4.5 py-3 hover:bg-gray-2 dark:border-strokedark dark:hover:bg-meta-4">
                                        <p className="text-sm">
                                            <span className="text-black dark:text-white font-bold">
                                                {alert.children?.name}
                                            </span>{' '}
                                            flagged as <span className="text-meta-1 font-medium">{alert.status}</span>
                                        </p>
                                        <p className="text-xs">{new Date(alert.created_at).toLocaleDateString()}</p>
                                    </div>
                                </li>
                            ))
                        ) : (
                            <li className="p-4 text-center text-sm text-body">No critical alerts.</li>
                        )}
                    </ul>
                </div>
            )}
        </li>
    );
};

export default NotificationDropdown;