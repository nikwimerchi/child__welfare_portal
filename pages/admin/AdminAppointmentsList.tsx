import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BsCalendar2Check,
    BsPlusCircle,
    BsClock,
    BsCheckCircle,
    BsExclamationTriangle
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';
import { format, parseISO } from 'date-fns';

interface Appointment {
    id: string;
    child_id: string;
    advisor_id: string;
    scheduled_date: string;
    title: string;
    type: string;
    status: string;
    created_at: string;
    children?: {
        first_name: string;
        last_name: string;
        village?: string;
        sector?: string;
    };
    advisor?: {
        full_name: string;
    };
}

interface Child {
    id: string;
    first_name: string;
    last_name: string;
}

const StatusBadge = ({ status }: { status?: string }) => {
    if (!status) return null;

    const styles: Record<string, string> = {
        pending: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800',
        confirmed: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
        completed: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
    };
    const style = styles[status?.toLowerCase() || ''] || styles.pending;

    const getStatusIcon = () => {
        if (status?.toLowerCase() === 'confirmed') return <BsCheckCircle size={12} className="text-green-500 dark:text-green-400" />;
        if (status?.toLowerCase() === 'pending') return <BsClock size={12} className="text-yellow-500 dark:text-yellow-400" />;
        if (status?.toLowerCase() === 'cancelled') return <BsExclamationTriangle size={12} className="text-red-500 dark:text-red-400" />;
        return null;
    };

    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style}`}>
            {getStatusIcon()}
            {status || 'Pending'}
        </span>
    );
};

const SkeletonRow = () => (
    <div className="animate-pulse flex items-center gap-4 border-b border-stroke dark:border-strokedark py-3 px-4">
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-meta-4" />
        <div className="h-4 w-24 rounded bg-gray-200 dark:bg-meta-4" />
        <div className="h-4 w-24 rounded bg-gray-200 dark:bg-meta-4" />
        <div className="h-4 w-20 rounded bg-gray-200 dark:bg-meta-4" />
        <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-meta-4" />
    </div>
);

const AdminAppointmentsList = () => {
    const navigate = useNavigate();
    const { role, user, profile } = useAuth();

    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [page, setPage] = useState(0);
    const PAGE_SIZE = 20;

    const [children, setChildren] = useState<Child[]>([]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            if (role === 'parent' && user) {
                const { data: childrenData, error: childError } = await supabase
                    .from('children')
                    .select('id, first_name, last_name')
                    .eq('parent_id', user.id);
                if (childError) throw childError;
                setChildren(childrenData || []);

                if (!childrenData || childrenData.length === 0) {
                    setAppointments([]);
                    setHasMore(false);
                    setLoading(false);
                    return;
                }

                const childIds = childrenData.map(c => c.id);

                const { data, error } = await supabase
                    .from('appointments')
                    .select(`
                        *,
                        children:child_id (first_name, last_name),
                        advisor:advisor_id (full_name)
                    `)
                    .in('child_id', childIds)
                    .order('scheduled_date', { ascending: true })
                    .range(0, PAGE_SIZE - 1);

                if (error) throw error;
                setAppointments(data || []);
                setHasMore((data?.length || 0) === PAGE_SIZE);
                setPage(0);
            } else {
                let query = supabase
                    .from('appointments')
                    .select(`
                        *,
                        children!inner (first_name, last_name, village, sector),
                        advisor:advisor_id (full_name)
                    `)
                    .order('scheduled_date', { ascending: true });

                if (role === 'advisor') {
                    if (profile?.village) query = query.eq('children.village', profile.village);
                    else if (profile?.sector) query = query.eq('children.sector', profile.sector);
                }

                const { data, error } = await query.range(0, PAGE_SIZE - 1);

                if (error) throw error;
                setAppointments(data || []);
                setHasMore((data?.length || 0) === PAGE_SIZE);
                setPage(0);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    }, [role, user, profile?.village, profile?.sector]);

    const loadMore = useCallback(async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);

        try {
            const nextPage = page + 1;
            const from = nextPage * PAGE_SIZE;
            const to = from + PAGE_SIZE - 1;

            let query = supabase
                .from('appointments')
                .select(`
                    *,
                    children!inner (first_name, last_name, village, sector),
                    advisor:advisor_id (full_name)
                `)
                .order('scheduled_date', { ascending: true })
                .range(from, to);

            if (role === 'parent' && children.length > 0) {
                const childIds = children.map(c => c.id);
                query = query.in('child_id', childIds);
            } else if (role === 'advisor') {
                if (profile?.village) query = query.eq('children.village', profile.village);
                else if (profile?.sector) query = query.eq('children.sector', profile.sector);
            }

            const { data, error } = await query;
            if (error) throw error;

            if (data && data.length > 0) {
                setAppointments(prev => [...prev, ...data]);
                setPage(nextPage);
                setHasMore(data.length === PAGE_SIZE);
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error('Error loading more appointments:', error);
        } finally {
            setLoadingMore(false);
        }
    }, [page, hasMore, loadingMore, role, children, profile?.village, profile?.sector]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const formatDate = (dateString: string) => {
        try {
            return format(parseISO(dateString), 'MMM d, yyyy h:mm a');
        } catch {
            return 'N/A';
        }
    };

    const getAddAppointmentPath = () => {
        if (role === 'parent') return '/parent/add-appointment';
        if (role === 'advisor') return '/advisor/appointments/add';
        return '/admin/appointments/add';
    };

    return (
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl flex items-center gap-3">
                        <BsCalendar2Check className="text-primary" size={28} />
                        Appointments
                        <span className="text-sm font-normal text-bodydark2 dark:text-gray-400 bg-gray-200 dark:bg-meta-4 px-3 py-0.5 rounded-full">
                            {appointments.length}
                        </span>
                    </h2>
                    <p className="mt-1 text-sm text-body dark:text-gray-400">
                        {role === 'parent' ? 'Manage your child\'s appointments' : 'View and manage appointments'}
                    </p>
                </div>

                <button
                    onClick={() => navigate(getAddAppointmentPath())}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto"
                >
                    <BsPlusCircle size={18} />
                    {role === 'parent' ? 'Request Appointment' : 'New Appointment'}
                </button>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm dark:border-strokedark dark:bg-boxdark">
                    <div className="mb-4 border-b border-stroke pb-3 dark:border-strokedark">
                        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-meta-4" />
                    </div>
                    {[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}
                </div>
            ) : appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 dark:border-strokedark dark:bg-boxdark">
                    <div className="mb-4 rounded-full bg-gray-100 p-4 text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
                        <BsCalendar2Check size={48} />
                    </div>
                    <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">No appointments yet</h3>
                    <p className="text-sm text-body dark:text-gray-400">
                        {role === 'parent' ? 'Request an appointment for your child.' : 'No appointments have been scheduled.'}
                    </p>
                    <button
                        onClick={() => navigate(getAddAppointmentPath())}
                        className="mt-4 flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
                    >
                        <BsPlusCircle size={16} />
                        {role === 'parent' ? 'Request Appointment' : 'Create Appointment'}
                    </button>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
                    <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full table-auto">
                            <thead className="bg-gray-50 dark:bg-meta-4 border-b border-stroke dark:border-strokedark">
                                <tr>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Date</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Child</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Advisor</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Title</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Type</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stroke dark:divide-strokedark">
                                {appointments.map((appt) => (
                                    <tr key={appt.id} className="hover:bg-gray-50 dark:hover:bg-meta-4/50 transition-colors">
                                        <td className="py-4 px-6 text-sm text-body dark:text-gray-400">{formatDate(appt.scheduled_date)}</td>
                                        <td className="py-4 px-6 text-sm font-medium text-black dark:text-white">
                                            {appt.children?.first_name} {appt.children?.last_name}
                                        </td>
                                        <td className="py-4 px-6 text-sm text-body dark:text-gray-400">
                                            {appt.advisor?.full_name || 'N/A'}
                                        </td>
                                        <td className="py-4 px-6 text-sm text-black dark:text-white">{appt.title}</td>
                                        <td className="py-4 px-6 text-sm text-body dark:text-gray-400">{appt.type}</td>
                                        <td className="py-4 px-6">
                                            <StatusBadge status={appt.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-col gap-3 p-4 sm:hidden">
                        {appointments.map((appt) => (
                            <div key={appt.id} className="rounded-xl border border-stroke bg-white p-4 dark:border-strokedark dark:bg-boxdark shadow-sm">
                                <div className="mb-3 flex items-center justify-between border-b border-stroke pb-2 dark:border-strokedark">
                                    <span className="text-xs font-bold text-bodydark2 dark:text-gray-400">{formatDate(appt.scheduled_date)}</span>
                                    <StatusBadge status={appt.status} />
                                </div>
                                <div className="space-y-1">
                                    <p className="font-medium text-black dark:text-white">{appt.title}</p>
                                    <p className="text-xs text-body dark:text-gray-400">
                                        <span className="font-medium">Child:</span> {appt.children?.first_name} {appt.children?.last_name}
                                    </p>
                                    <p className="text-xs text-body dark:text-gray-400">
                                        <span className="font-medium">Advisor:</span> {appt.advisor?.full_name || 'N/A'}
                                    </p>
                                    <p className="text-xs text-body dark:text-gray-400">
                                        <span className="font-medium">Type:</span> {appt.type}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {hasMore && (
                        <div className="border-t border-stroke dark:border-strokedark p-4 text-center">
                            <button
                                onClick={loadMore}
                                disabled={loadingMore}
                                className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary hover:text-white disabled:opacity-50"
                            >
                                {loadingMore ? (
                                    <>
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-current border-t-transparent" />
                                        Loading...
                                    </>
                                ) : (
                                    <>
                                        <BsPlusCircle size={16} />
                                        Load More
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AdminAppointmentsList;