/* src/pages/parent/ChildrenPage.tsx */
import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsPersonPlus,
  BsPersonCircle,
  BsSearch,
  BsArrowRight,
  BsGraphUpArrow,
  BsClipboard2Heart,
  BsCalendarCheck,
  BsExclamationTriangle,
  BsCheckCircle,
  BsClock,
  BsPlusCircle,
  BsX,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { formatDistanceToNow, differenceInMonths, parseISO, isValid } from 'date-fns';

// ─── Types ───────────────────────────────────────────────
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
  sex: 'M' | 'F';
  sector: string;
  district?: string;
  village?: string;
  parent_id: string;
  created_at: string;
}

type NutritionStatus =
  | 'SAM'
  | 'MAM'
  | 'NORMAL'
  | 'SEVERE_THINNESS'
  | 'THINNESS'
  | 'OVERWEIGHT'
  | 'OBESE'
  | 'PENDING';

interface ChildWithStatus extends Child {
  latest_status: NutritionStatus;
  latest_measurement_date?: string;
}

// ─── Constants & Helpers ─────────────────────────────────
const STATUS_STYLES: Record<string, { label: string; style: string }> = {
  SAM: {
    label: 'SAM',
    style: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  },
  SEVERE_THINNESS: {
    label: 'Severe Thinness',
    style: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  },
  OBESE: {
    label: 'Obese',
    style: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  },
  MAM: {
    label: 'MAM',
    style: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
  },
  THINNESS: {
    label: 'Thinness',
    style: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
  },
  OVERWEIGHT: {
    label: 'Overweight',
    style: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800',
  },
  NORMAL: {
    label: 'Normal',
    style: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
  },
  PENDING: {
    label: 'Awaiting',
    style: 'bg-gray-100 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700',
  },
};

const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

const StatusBadge = ({ status }: { status?: string }) => {
  const entry = status ? STATUS_STYLES[status] : undefined;
  const style = entry?.style || STATUS_STYLES.PENDING.style;
  const label = entry?.label || STATUS_STYLES.PENDING.label;

  const icon =
    status === 'SAM' || status === 'SEVERE_THINNESS' || status === 'OBESE' ? (
      <BsExclamationTriangle size={12} className="text-red-500 dark:text-red-400" />
    ) : status === 'MAM' || status === 'THINNESS' || status === 'OVERWEIGHT' ? (
      <BsClock size={12} className="text-orange-500 dark:text-orange-400" />
    ) : status === 'NORMAL' ? (
      <BsCheckCircle size={12} className="text-green-500 dark:text-green-400" />
    ) : null;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style}`}>
      {icon}
      {label}
    </span>
  );
};

const ChildCardSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-stroke bg-white p-5 dark:border-strokedark dark:bg-boxdark">
    <div className="flex items-center gap-3">
      <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-meta-4" />
      <div className="flex-1">
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-meta-4" />
        <div className="mt-1 h-3 w-20 rounded bg-gray-200 dark:bg-meta-4" />
      </div>
    </div>
    <div className="mt-4 flex items-center justify-between border-t border-stroke pt-3 dark:border-strokedark">
      <div className="h-3 w-24 rounded bg-gray-200 dark:bg-meta-4" />
      <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-meta-4" />
    </div>
  </div>
);

// ─── Component ───────────────────────────────────────────
const ChildrenPage = () => {
  const navigate = useNavigate();
  const [children, setChildren] = useState<ChildWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_children_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const fetchChildren = useCallback(async (silent = false) => {
    const requestId = ++requestIdRef.current;
    try {
      if (!silent) setLoading(true);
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

      const { data: childrenData, error: childError } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', user.id)
        .order('created_at', { ascending: false });

      if (childError) throw childError;

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      if (!childrenData || childrenData.length === 0) {
        setChildren([]);
        return;
      }

      const childIds = childrenData.map((c) => c.id);
      const { data: measurementsData, error: measureError } = await supabase
        .from('measurements')
        .select('child_id, status, recorded_at, id')
        .in('child_id', childIds)
        .order('recorded_at', { ascending: false })
        .order('id', { ascending: false });

      if (measureError) throw measureError;

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      const childMap = new Map<string, { status: NutritionStatus; recorded_at: string }>();
      if (measurementsData) {
        for (const m of measurementsData) {
          if (!childMap.has(m.child_id)) {
            childMap.set(m.child_id, {
              status: (m.status as NutritionStatus) || 'PENDING',
              recorded_at: m.recorded_at,
            });
          }
        }
      }

      const enrichedChildren: ChildWithStatus[] = childrenData.map((child) => ({
        ...child,
        latest_status: childMap.get(child.id)?.status || 'PENDING',
        latest_measurement_date: childMap.get(child.id)?.recorded_at,
      }));

      setChildren(enrichedChildren);
    } catch (error: any) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        console.error('Error fetching children:', error);
        toast.error('Failed to load children: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchChildren(false);

    let refetchTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleSilentRefresh = () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      refetchTimer = setTimeout(() => fetchChildren(true), 400);
    };

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'children',
          ...(userId ? { filter: `parent_id=eq.${userId}` } : {}),
        },
        scheduleSilentRefresh
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, scheduleSilentRefresh)
      .subscribe();

    return () => {
      mountedRef.current = false;
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchChildren, userId]);

  const term = searchTerm.trim().toLowerCase();
  const filteredChildren = children.filter((child) => {
    if (!term) return true;
    const fullName = `${child.first_name || ''} ${child.last_name || ''}`.toLowerCase();
    return (
      fullName.includes(term) ||
      (child.sector || '').toLowerCase().includes(term) ||
      (child.district || '').toLowerCase().includes(term) ||
      (child.village || '').toLowerCase().includes(term)
    );
  });

  const calculateAge = (dob: string) => {
    const birthDate = safeParseDate(dob);
    if (!birthDate) return 'Age unknown';
    const months = differenceInMonths(new Date(), birthDate);
    if (months <= 0) return 'Newborn';
    if (months < 24) return `${months} months`;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return `${years} year${years > 1 ? 's' : ''}${remainingMonths > 0 ? ` ${remainingMonths}mo` : ''}`;
  };

  const formatSex = (sex?: string) => {
    if (sex === 'M') return 'Male';
    if (sex === 'F') return 'Female';
    return 'N/A';
  };

  const navigateToChildDetails = (childId: string) => {
    navigate(`/parent/growth?childId=${childId}`);
  };

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-3 text-2xl font-bold text-black dark:text-white sm:text-3xl">
            <span>My Children</span>
            <span className="rounded-full bg-gray-200 px-3 py-0.5 text-sm font-normal text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
              {children.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-body dark:text-gray-400">
            Manage profiles, view growth status, and track health records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/parent/add-child')}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto"
        >
          <BsPersonPlus size={18} />
          Add New Child
        </button>
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
        <div className="relative w-full">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-bodydark2 dark:text-gray-400">
            <BsSearch size={18} />
          </span>
          <input
            type="text"
            placeholder="Search by name, sector, district, or village..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-stroke bg-transparent py-2.5 pl-12 pr-10 text-sm text-black outline-none placeholder:text-bodydark2 focus:border-primary dark:border-strokedark dark:text-white dark:placeholder:text-gray-400"
            aria-label="Search children"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-red-500"
              aria-label="Clear search"
            >
              <BsX size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <ChildCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredChildren.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 text-center dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 rounded-full bg-gray-100 p-4 text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
            <BsPersonCircle size={48} />
          </div>
          <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">
            {searchTerm ? 'No children found' : 'No children registered yet'}
          </h3>
          <p className="text-sm text-body dark:text-gray-400">
            {searchTerm
              ? 'Try adjusting your search terms.'
              : 'Click "Add New Child" to get started with tracking.'}
          </p>
          {!searchTerm && (
            <button
              type="button"
              onClick={() => navigate('/parent/add-child')}
              className="mt-4 flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
            >
              Add Your First Child
              <BsArrowRight size={14} />
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredChildren.map((child) => {
            const measuredAtDate = safeParseDate(child.latest_measurement_date);
            return (
              <div
                key={child.id}
                role="button"
                tabIndex={0}
                onClick={() => navigateToChildDetails(child.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigateToChildDetails(child.id);
                  }
                }}
                className="group relative flex cursor-pointer flex-col rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark"
              >
                {/* Quick Actions */}
                <div className="absolute right-3 top-3 z-10 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/parent/add-measurement?childId=${child.id}`);
                    }}
                    className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-300"
                    title="Record Measurement"
                    aria-label="Record Measurement"
                  >
                    <BsPlusCircle size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/parent/measurements?childId=${child.id}`);
                    }}
                    className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-300"
                    title="View Measurements"
                    aria-label="View Measurements"
                  >
                    <BsClipboard2Heart size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/parent/growth?childId=${child.id}`);
                    }}
                    className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-300"
                    title="View Growth"
                    aria-label="View Growth"
                  >
                    <BsGraphUpArrow size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/parent/appointments?childId=${child.id}`);
                    }}
                    className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-300"
                    title="View Appointments"
                    aria-label="View Appointments"
                  >
                    <BsCalendarCheck size={15} />
                  </button>
                </div>

                {/* Child Header */}
                <div className="mb-3 flex items-center gap-3 pr-20 md:pr-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <BsPersonCircle size={28} />
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="truncate text-lg font-bold text-black transition-colors group-hover:text-primary dark:text-white">
                      {child.first_name} {child.last_name}
                    </h3>
                    <p className="flex items-center gap-2 text-xs text-bodydark2 dark:text-gray-400">
                      <span>{formatSex(child.sex)}</span>
                      <span>•</span>
                      <span>{calculateAge(child.dob)}</span>
                    </p>
                  </div>
                </div>

                {/* Footer / Location & Status */}
                <div className="mt-auto flex items-center justify-between border-t border-stroke pt-3 dark:border-strokedark">
                  <div className="text-[10px] text-bodydark2 dark:text-gray-400">
                    <p>{child.village || child.sector || 'N/A'}</p>
                    <p className="uppercase tracking-wider">{child.sector || 'N/A'} Sector</p>
                  </div>

                  <StatusBadge status={child.latest_status} />
                </div>

                {measuredAtDate && (
                  <div className="mt-2 text-[10px] text-bodydark2 dark:text-gray-500">
                    Last recorded {formatDistanceToNow(measuredAtDate, { addSuffix: true })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ChildrenPage;