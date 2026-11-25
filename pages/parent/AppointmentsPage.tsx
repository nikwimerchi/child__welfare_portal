/* src/pages/parent/AppointmentsPage.tsx */
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsCalendar2Check,
  BsPersonCircle,
  BsClock,
  BsPlusCircle,
  BsCheckCircle,
  BsXCircle,
  BsArrowRepeat,
  BsInfoCircle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, parseISO, isValid, differenceInDays, startOfDay } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface Child {
  id: string;
  first_name: string;
  last_name: string;
}

interface Appointment {
  id: string;
  child_id: string;
  scheduled_date: string;
  title: string;
  advisor_name?: string | null;
  type?: string | null;
  status: string;
}

type AppointmentFilter = 'ALL' | 'UPCOMING' | 'PENDING' | 'CONFIRMED' | 'CANCELLED';

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateString?: string | null): Date | null => {
  if (!dateString) return null;
  const parsed = parseISO(dateString);
  return isValid(parsed) ? parsed : null;
};

const formatDate = (dateString?: string | null) => {
  const parsed = safeParseDate(dateString);
  return parsed ? format(parsed, 'MMM d, yyyy') : 'N/A';
};

const getRelativeDayLabel = (dateString?: string | null) => {
  const parsed = safeParseDate(dateString);
  if (!parsed) return null;
  const diff = differenceInDays(startOfDay(parsed), startOfDay(new Date()));
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff > 1) return `In ${diff} days`;
  return `${Math.abs(diff)}d ago`;
};

const StatusBadge = ({ status }: { status?: string }) => {
  const normalized = (status || 'pending').toLowerCase();
  const styles: Record<string, string> = {
    confirmed:
      'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
    completed:
      'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
    pending:
      'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800',
    cancelled:
      'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
  };
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[normalized] ||
        'border-gray-200 bg-gray-100 text-gray-600 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-400'
        }`}
    >
      {(normalized === 'confirmed' || normalized === 'completed') && <BsCheckCircle size={12} />}
      {normalized === 'pending' && <BsClock size={12} />}
      {normalized === 'cancelled' && <BsXCircle size={12} />}
      {label}
    </span>
  );
};

// ─── Component ───────────────────────────────────────────
const AppointmentsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const childId = searchParams.get('childId') || null;

  const [child, setChild] = useState<Child | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<AppointmentFilter>('ALL');

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_appointments_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const fetchAppointments = useCallback(
    async ({ silent = false, showToast = false } = {}) => {
      if (!childId) {
        if (mountedRef.current) {
          setChild(null);
          setAppointments([]);
          setLoading(false);
        }
        return;
      }

      const requestId = ++requestIdRef.current;
      if (!silent) setLoading(true);
      if (showToast) setRefreshing(true);

      try {
        const { data: childData, error: childError } = await supabase
          .from('children')
          .select('id, first_name, last_name')
          .eq('id', childId)
          .single();

        if (childError) throw childError;
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setChild(childData);

        const { data: appts, error: apptError } = await supabase
          .from('appointments')
          .select('*')
          .eq('child_id', childId)
          .order('scheduled_date', { ascending: true });

        if (apptError) throw apptError;
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setAppointments(appts || []);
        if (showToast) toast.success('Appointments refreshed');
      } catch (error: any) {
        if (mountedRef.current && requestId === requestIdRef.current) {
          console.error('Error fetching appointments:', error);
          toast.error('Failed to load appointments: ' + (error.message || 'Unknown error'));
        }
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [childId]
  );

  useEffect(() => {
    mountedRef.current = true;
    fetchAppointments({ silent: false });
    return () => {
      mountedRef.current = false;
    };
  }, [fetchAppointments]);

  useEffect(() => {
    if (!childId) return;
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments', filter: `child_id=eq.${childId}` },
        () => {
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchAppointments({ silent: true }), 400);
        }
      )
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [childId, fetchAppointments]);

  const filteredAppointments = useMemo(() => {
    const todayStart = startOfDay(new Date());
    return appointments.filter((appt) => {
      const status = (appt.status || '').toLowerCase();
      if (filter === 'UPCOMING') {
        const parsed = safeParseDate(appt.scheduled_date);
        return !!parsed && differenceInDays(startOfDay(parsed), todayStart) >= 0 && status !== 'cancelled';
      }
      if (filter === 'PENDING') return status === 'pending';
      if (filter === 'CONFIRMED') return status === 'confirmed';
      if (filter === 'CANCELLED') return status === 'cancelled';
      return true;
    });
  }, [appointments, filter]);

  const filterChips: { key: AppointmentFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'UPCOMING', label: 'Upcoming' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  const requestPath = childId ? `/parent/request-appointment?childId=${childId}` : '/parent/request-appointment';

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/parent/children')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
            aria-label="Back to children"
          >
            <BsArrowLeft size={18} />
          </button>
          {child && (
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <BsPersonCircle size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
                  Appointments
                </h2>
                <p className="text-sm text-body dark:text-gray-400">
                  {child.first_name} {child.last_name}
                </p>
              </div>
            </div>
          )}
          {!child && !loading && (
            <div>
              <h2 className="text-2xl font-bold text-black dark:text-white">Appointments</h2>
              <p className="text-sm text-body dark:text-gray-400">
                {childId ? 'Child not found' : 'Select a child to view appointments'}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {childId && (
            <button
              type="button"
              onClick={() => fetchAppointments({ silent: true, showToast: true })}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
              title="Refresh appointments"
            >
              <BsArrowRepeat size={15} className={refreshing ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(requestPath)}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-colors hover:bg-primary/90"
          >
            <BsPlusCircle size={18} />
            Request Appointment
          </button>
        </div>
      </div>

      {/* Missing childId state */}
      {!childId ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-14 text-center dark:border-strokedark dark:bg-boxdark">
          <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
          <h3 className="mt-3 text-lg font-semibold text-black dark:text-white">No child selected</h3>
          <p className="mt-1 text-sm text-body dark:text-gray-400">
            Choose a child from your profiles to view or request clinic visits.
          </p>
          <button
            type="button"
            onClick={() => navigate('/parent/children')}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            Go to My Children
          </button>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-16">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent" />
        </div>
      ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 text-center dark:border-strokedark dark:bg-boxdark">
          <BsCalendar2Check className="text-5xl text-gray-300 dark:text-gray-600" />
          <h3 className="mt-4 text-lg font-semibold text-black dark:text-white">No appointments</h3>
          <p className="text-sm text-body dark:text-gray-400">
            No upcoming or past appointments for this child.
          </p>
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

          {filteredAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stroke bg-white p-12 text-center dark:border-strokedark dark:bg-boxdark">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                No appointments match the selected filter.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full table-auto">
                  <thead className="border-b border-stroke bg-gray-50 dark:border-strokedark dark:bg-meta-4">
                    <tr>
                      <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                        Title
                      </th>
                      <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                        Advisor
                      </th>
                      <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stroke dark:divide-strokedark">
                    {filteredAppointments.map((appt) => {
                      const relLabel = getRelativeDayLabel(appt.scheduled_date);
                      return (
                        <tr key={appt.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-meta-4/50">
                          <td className="px-6 py-4 text-sm text-black dark:text-white">
                            <div>{formatDate(appt.scheduled_date)}</div>
                            {relLabel && (
                              <span className="text-[10px] text-bodydark2 dark:text-gray-400">
                                {relLabel}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
                            <div>{appt.title}</div>
                            {appt.type && (
                              <span className="text-[10px] font-medium text-primary">{appt.type}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-body dark:text-gray-300">
                            {appt.advisor_name || 'N/A'}
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge status={appt.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="flex flex-col gap-3 p-4 sm:hidden">
                {filteredAppointments.map((appt) => {
                  const relLabel = getRelativeDayLabel(appt.scheduled_date);
                  return (
                    <div
                      key={appt.id}
                      className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-black dark:text-white">
                          {formatDate(appt.scheduled_date)}
                          {relLabel && (
                            <span className="ml-1.5 font-normal text-gray-400">({relLabel})</span>
                          )}
                        </span>
                        <StatusBadge status={appt.status} />
                      </div>
                      <h4 className="text-sm font-bold text-black dark:text-white">{appt.title}</h4>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Advisor: {appt.advisor_name || 'N/A'}
                        {appt.type ? ` • ${appt.type}` : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AppointmentsPage;