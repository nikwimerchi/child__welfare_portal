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
  BsInfoCircle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { format, parseISO } from 'date-fns';
import { toast } from 'react-hot-toast';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
}

type NutritionStatus = 'SAM' | 'MAM' | 'NORMAL' | 'PENDING';

interface Measurement {
  id: string;
  recorded_at: string;
  weight: number;
  height: number;
  muac: number;
  whz_score: number | null;
  status: NutritionStatus;
}

// --- Sub-components ---
const StatusBadge = ({ status }: { status?: string }) => {
  if (!status) return null;

  const styles: Record<string, string> = {
    SAM: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
    MAM: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    NORMAL: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
    PENDING: 'bg-gray-100 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700',
  };
  const style = styles[status] || styles.PENDING;

  const getStatusIcon = () => {
    if (status === 'SAM') return <BsExclamationTriangle size={12} className="text-red-500 dark:text-red-400" />;
    if (status === 'MAM') return <BsClock size={12} className="text-orange-500 dark:text-orange-400" />;
    if (status === 'NORMAL') return <BsCheckCircle size={12} className="text-green-500 dark:text-green-400" />;
    return null;
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style}`}>
      {getStatusIcon()}
      {status === 'PENDING' ? 'Awaiting' : status}
    </span>
  );
};

const SkeletonRow = () => (
  <div className="animate-pulse flex items-center gap-4 border-b border-stroke dark:border-strokedark py-3 px-4">
    <div className="h-4 w-24 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-4 w-12 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-meta-4" />
  </div>
);

const MeasurementRow = ({ measurement, isMobile = false }: { measurement: Measurement; isMobile?: boolean }) => {
  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'MMM d, yyyy');
    } catch {
      return 'N/A';
    }
  };

  if (isMobile) {
    return (
      <div className="rounded-xl border border-stroke bg-white p-4 dark:border-strokedark dark:bg-boxdark shadow-sm">
        <div className="mb-3 flex items-center justify-between border-b border-stroke pb-2 dark:border-strokedark">
          <span className="text-xs font-bold text-bodydark2 dark:text-gray-400">{formatDate(measurement.recorded_at)}</span>
          <StatusBadge status={measurement.status} />
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">Weight</p>
            <p className="font-bold text-black dark:text-white">{measurement.weight || '-'}kg</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">Height</p>
            <p className="font-bold text-black dark:text-white">{measurement.height || '-'}cm</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">MUAC</p>
            <p className="font-bold text-black dark:text-white">{measurement.muac || '-'}cm</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-bodydark2 dark:text-gray-400">WHZ</p>
            <p className="font-bold text-black dark:text-white">{measurement.whz_score ?? '-'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-meta-4/50 transition-colors">
      <td className="py-4 px-6 text-sm text-body dark:text-gray-400">{formatDate(measurement.recorded_at)}</td>
      <td className="py-4 px-6 text-sm font-medium text-black dark:text-white">{measurement.weight || '-'} kg</td>
      <td className="py-4 px-6 text-sm font-medium text-black dark:text-white">{measurement.height || '-'} cm</td>
      <td className="py-4 px-6 text-sm font-medium text-black dark:text-white">{measurement.muac || '-'} cm</td>
      <td className="py-4 px-6 text-sm font-medium text-black dark:text-white">{measurement.whz_score ?? '-'}</td>
      <td className="py-4 px-6">
        <StatusBadge status={measurement.status} />
      </td>
    </tr>
  );
};

// --- Main Component ---
const MeasurementsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    if (!childId) {
      toast.error('No child selected. Please select a child first.');
      navigate('/parent/children');
      return;
    }

    setLoading(true);
    // Reset measurements to avoid showing stale data from another child
    setMeasurements([]);
    setChild(null);
    setHasMore(true);
    setPage(0);

    try {
      const { data: childData, error: childError } = await supabase
        .from('children')
        .select('id, first_name, last_name, dob')
        .eq('id', childId)
        .single();

      if (!isMounted.current) return;

      if (childError) {
        console.error('Child error:', childError);
        toast.error('Child not found. Please try again.');
        navigate('/parent/children');
        return;
      }
      setChild(childData);

      // Fetch PAGE_SIZE + 1 to accurately determine hasMore
      const { data: measureData, error: measureError } = await supabase
        .from('measurements')
        .select('*')
        .eq('child_id', childId)
        .order('recorded_at', { ascending: false })
        .range(0, PAGE_SIZE);

      if (!isMounted.current) return;

      if (measureError) throw measureError;

      const hasMoreData = (measureData?.length || 0) > PAGE_SIZE;
      setMeasurements(measureData?.slice(0, PAGE_SIZE) || []);
      setHasMore(hasMoreData);
      setPage(0);
    } catch (err: any) {
      if (isMounted.current) {
        console.error('Error fetching measurements:', err);
        toast.error('Failed to load measurements: ' + (err.message || 'Unknown error'));
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [childId, navigate]);

  const loadMore = useCallback(async () => {
    if (!childId || loadingMore || !hasMore) return;
    setLoadingMore(true);

    try {
      const nextPage = page + 1;
      const from = nextPage * PAGE_SIZE;
      const to = from + PAGE_SIZE; // fetch one extra

      const { data, error } = await supabase
        .from('measurements')
        .select('*')
        .eq('child_id', childId)
        .order('recorded_at', { ascending: false })
        .range(from, to);

      if (!isMounted.current) return;

      if (error) throw error;

      if (data && data.length > 0) {
        const hasMoreData = data.length > PAGE_SIZE;
        setMeasurements(prev => [...prev, ...data.slice(0, PAGE_SIZE)]);
        setPage(nextPage);
        setHasMore(hasMoreData);
      } else {
        setHasMore(false);
      }
    } catch (err: any) {
      if (isMounted.current) {
        console.error('Error loading more measurements:', err);
        toast.error('Failed to load more measurements.');
      }
    } finally {
      if (isMounted.current) {
        setLoadingMore(false);
      }
    }
  }, [childId, page, hasMore, loadingMore]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'MMM d, yyyy');
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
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
              <p className="text-sm text-body dark:text-gray-400">Loading child data...</p>
            </div>
          )}
        </div>

        {measurements.length > 0 && child && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
              {measurements.length} records
            </span>
            <span className="rounded-full bg-meta-3/10 px-3 py-1 text-meta-3">
              Latest: {formatDate(measurements[0].recorded_at)}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 border-b border-stroke pb-3 dark:border-strokedark">
            <div className="h-4 w-32 rounded bg-gray-200 dark:bg-meta-4" />
          </div>
          {[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : measurements.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 dark:border-strokedark dark:bg-boxdark">
          <div className="mb-4 rounded-full bg-gray-100 p-4 text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
            <BsCalendar3 size={48} />
          </div>
          <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">No records yet</h3>
          <p className="text-sm text-body dark:text-gray-400">Start tracking by recording a new measurement.</p>
          {childId && (
            <button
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
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-gray-50 dark:bg-meta-4 border-b border-stroke dark:border-strokedark">
                <tr>
                  <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Date</th>
                  <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Weight</th>
                  <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Height</th>
                  <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">MUAC</th>
                  <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">WHZ</th>
                  <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-bodydark2 dark:text-gray-400">Status</th>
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

          {/* Load More */}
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
          {!hasMore && measurements.length > 0 && (
            <div className="border-t border-stroke dark:border-strokedark p-3 text-center text-xs text-body dark:text-gray-400">
              You've reached the end of the measurement history.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MeasurementsPage;