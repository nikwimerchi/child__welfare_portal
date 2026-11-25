/* src/pages/parent/MeasurementsPage.tsx */
import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsCalendar3,
  BsPersonCircle,
  BsExclamationTriangle,
  BsCheckCircle,
  BsClock,
  BsActivity,
  BsPlusCircle,
  BsArrowRepeat,
  BsGraphUpArrow,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { format, parseISO, isValid } from 'date-fns';
import { toast } from 'react-hot-toast';

// ─── Types ───────────────────────────────────────────────
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
  age_months?: number;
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

interface Measurement {
  id: string;
  child_id?: string;
  recorded_at: string;
  weight: number | null;
  height: number | null;
  muac: number | null;
  whz_score: number | null;
  bmi_z_score?: number | null;
  age_months?: number | null;
  status?: NutritionStatus | string | null;
}

// ─── Constants & Helpers ─────────────────────────────────
const PAGE_SIZE = 20;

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

const safeParseDate = (dateString?: string | null): Date | null => {
  if (!dateString) return null;
  const parsed = parseISO(dateString);
  return isValid(parsed) ? parsed : null;
};

const formatDate = (dateString?: string | null) => {
  const parsed = safeParseDate(dateString);
  return parsed ? format(parsed, 'MMM d, yyyy') : 'N/A';
};

const getZDisplay = (m: Measurement) => {
  const isOver5 = (m.age_months ?? 0) >= 60;
  if (isOver5) {
    return {
      label: 'BAZ',
      value: m.bmi_z_score != null ? Number(m.bmi_z_score).toFixed(2) : '-',
    };
  }
  return {
    label: 'WHZ',
    value: m.whz_score != null ? Number(m.whz_score).toFixed(2) : '-',
  };
};

const StatusBadge = ({ status }: { status?: string | null }) => {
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

const SkeletonRow = () => (
  <div className="flex animate-pulse items-center gap-4 border-b border-stroke px-4 py-3 dark:border-strokedark">
    <div className="h-4 w-24 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-meta-4" />
  </div>
);

const MeasurementRow = ({ measurement, isMobile = false }: { measurement: Measurement; isMobile?: boolean }) => {
  const zMetric = getZDisplay(measurement);

  if (isMobile) {
    return (
      <div className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
        <div className="mb-3 flex items-center justify-between border-b border-stroke pb-2 dark:border-strokedark">
          <span className="text-xs font-bold text-bodydark2 dark:text-gray-400">
            {formatDate(measurement.recorded_at)}
          </span>
          <StatusBadge status={measurement.status} />
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">Weight</p>
            <p className="font-bold text-black dark:text-white">
              {measurement.weight != null ? `${Number(measurement.weight).toFixed(1)}kg` : '-'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">Height</p>
            <p className="font-bold text-black dark:text-white">
              {measurement.height != null ? `${Number(measurement.height).toFixed(1)}cm` : '-'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">MUAC</p>
            <p className="font-bold text-black dark:text-white">
              {measurement.muac != null ? `${Number(measurement.muac).toFixed(1)}cm` : '-'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">{zMetric.label}</p>
            <p className="font-bold text-black dark:text-white">{zMetric.value}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <tr className="transition-colors hover:bg-gray-50 dark:hover:bg-meta-4/50">
      <td className="px-6 py-4 text-sm text-body dark:text-gray-400">{formatDate(measurement.recorded_at)}</td>
      <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
        {measurement.weight != null ? `${Number(measurement.weight).toFixed(1)} kg` : '-'}
      </td>
      <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
        {measurement.height != null ? `${Number(measurement.height).toFixed(1)} cm` : '-'}
      </td>
      <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
        {measurement.muac != null ? `${Number(measurement.muac).toFixed(1)} cm` : '-'}
      </td>
      <td className="px-6 py-4 text-sm font-medium text-black dark:text-white">
        <span className="mr-1 text-[10px] font-bold uppercase text-bodydark2 dark:text-gray-400">
          {zMetric.label}:
        </span>
        {zMetric.value}
      </td>
      <td className="px-6 py-4">
        <StatusBadge status={measurement.status} />
      </td>
    </tr>
  );
};

// ─── Component ───────────────────────────────────────────
const MeasurementsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const isMounted = useRef(true);
  const requestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_measurements_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchData = useCallback(
    async ({ silent = false, showToast = false } = {}) => {
      if (!childId) {
        toast.error('No child selected. Please select a child first.');
        navigate('/parent/children');
        return;
      }

      const requestId = ++requestIdRef.current;
      if (!silent) {
        setLoading(true);
        setMeasurements([]);
        setChild(null);
      }
      if (showToast) setRefreshing(true);

      try {
        const { data: childData, error: childError } = await supabase
          .from('children')
          .select('id, first_name, last_name, dob, age_months')
          .eq('id', childId)
          .single();

        if (!isMounted.current || requestId !== requestIdRef.current) return;

        if (childError) {
          console.error('Child error:', childError);
          toast.error('Child not found. Please try again.');
          navigate('/parent/children');
          return;
        }
        setChild(childData);

        // Fetch PAGE_SIZE + 1 items to accurately detect whether another page exists
        const { data: measureData, error: measureError } = await supabase
          .from('measurements')
          .select('*')
          .eq('child_id', childId)
          .order('recorded_at', { ascending: false })
          .order('id', { ascending: false })
          .range(0, PAGE_SIZE);

        if (!isMounted.current || requestId !== requestIdRef.current) return;
        if (measureError) throw measureError;

        const rows = measureData || [];
        const hasMoreData = rows.length > PAGE_SIZE;
        setMeasurements(rows.slice(0, PAGE_SIZE));
        setHasMore(hasMoreData);
        setPage(0);
        if (showToast) toast.success('Measurements refreshed');
      } catch (err: any) {
        if (isMounted.current && requestId === requestIdRef.current) {
          console.error('Error fetching measurements:', err);
          toast.error('Failed to load measurements: ' + (err.message || 'Unknown error'));
        }
      } finally {
        if (isMounted.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [childId, navigate]
  );

  const loadMore = useCallback(async () => {
    if (!childId || loadingMore || !hasMore) return;
    const requestId = requestIdRef.current;
    setLoadingMore(true);

    try {
      const nextPage = page + 1;
      const from = nextPage * PAGE_SIZE;
      const to = from + PAGE_SIZE;

      const { data, error } = await supabase
        .from('measurements')
        .select('*')
        .eq('child_id', childId)
        .order('recorded_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to);

      if (!isMounted.current || requestId !== requestIdRef.current) return;
      if (error) throw error;

      const rows = data || [];
      if (rows.length > 0) {
        const hasMoreData = rows.length > PAGE_SIZE;
        setMeasurements((prev) => [...prev, ...rows.slice(0, PAGE_SIZE)]);
        setPage(nextPage);
        setHasMore(hasMoreData);
      } else {
        setHasMore(false);
      }
    } catch (err: any) {
      if (isMounted.current && requestId === requestIdRef.current) {
        console.error('Error loading more measurements:', err);
        toast.error('Failed to load more measurements.');
      }
    } finally {
      if (isMounted.current && requestId === requestIdRef.current) {
        setLoadingMore(false);
      }
    }
  }, [childId, page, hasMore, loadingMore]);

  useEffect(() => {
    fetchData({ silent: false });
  }, [fetchData]);

  useEffect(() => {
    if (!childId) return;
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'measurements', filter: `child_id=eq.${childId}` },
        () => {
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchData({ silent: true }), 400);
        }
      )
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [childId, fetchData]);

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
                  {child.first_name} {child.last_name}
                </h2>
                <p className="text-sm text-body dark:text-gray-400">Measurement History</p>
              </div>
            </div>
          )}
          {!child && !loading && (
            <div>
              <h2 className="text-2xl font-bold text-black dark:text-white">Measurements</h2>
              <p className="text-sm text-body dark:text-gray-400">Child not found</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {measurements.length > 0 && child && (
            <div className="flex items-center gap-2 text-sm">
              <span className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
                {measurements.length} record{measurements.length !== 1 ? 's' : ''}
              </span>
              <span className="rounded-full bg-meta-3/10 px-3 py-1 font-medium text-meta-3">
                Latest: {formatDate(measurements[0].recorded_at)}
              </span>
            </div>
          )}

          {childId && (
            <>
              <button
                type="button"
                onClick={() => fetchData({ silent: true, showToast: true })}
                disabled={loading || refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
                title="Refresh measurements"
              >
                <BsArrowRepeat size={15} className={refreshing ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/parent/growth?childId=${childId}`)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/10 px-3.5 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"
              >
                <BsGraphUpArrow size={15} />
                <span className="hidden sm:inline">Growth Chart</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/parent/add-measurement?childId=${childId}`)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90"
              >
                <BsPlusCircle size={15} />
                <span>Add</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 border-b border-stroke pb-3 dark:border-strokedark">
            <div className="h-4 w-32 rounded bg-gray-200 dark:bg-meta-4" />
          </div>
          {[...Array(4)].map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : measurements.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 text-center dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 rounded-full bg-gray-100 p-4 text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
            <BsCalendar3 size={48} />
          </div>
          <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">No records yet</h3>
          <p className="text-sm text-body dark:text-gray-400">
            Start tracking by recording a new measurement.
          </p>
          {childId && (
            <button
              type="button"
              onClick={() => navigate(`/parent/add-measurement?childId=${childId}`)}
              className="mt-4 flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
            >
              <BsActivity size={16} />
              Record First Measurement
            </button>
          )}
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
                    Weight
                  </th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                    Height
                  </th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                    MUAC
                  </th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                    Z-Score
                  </th>
                  <th className="px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-strokedark">
                {measurements.map((m) => (
                  <MeasurementRow key={m.id} measurement={m} />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-3 p-4 sm:hidden">
            {measurements.map((m) => (
              <MeasurementRow key={m.id} measurement={m} isMobile />
            ))}
          </div>

          {/* Pagination */}
          {hasMore && (
            <div className="border-t border-stroke p-4 text-center dark:border-strokedark">
              <button
                type="button"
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
          {!hasMore && measurements.length > 0 && (
            <div className="border-t border-stroke p-3 text-center text-xs text-body dark:text-gray-400 dark:border-strokedark">
              You've reached the end of the measurement history.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MeasurementsPage;