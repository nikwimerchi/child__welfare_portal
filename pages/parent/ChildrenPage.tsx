/* src/pages/parent/ChildrenPage.tsx */
import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsPersonPlus,
  BsPersonCircle,
  BsSearch,
  BsInfoCircle,
  BsArrowRight,
  BsGraphUpArrow,
  BsClipboard2Heart,
  BsCalendarCheck,
  BsExclamationTriangle,
  BsCheckCircle,
  BsClock,
  BsPlusCircle, // Added for record measurement button
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, formatDistanceToNow, differenceInMonths, parseISO } from 'date-fns';

// --- Types ---
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
  sex: 'M' | 'F';
  sector: string;
  district: string;
  village: string;
  parent_id: string;
  created_at: string;
}

type NutritionStatus = 'SAM' | 'MAM' | 'NORMAL' | 'PENDING';

interface ChildWithStatus extends Child {
  latest_status: NutritionStatus;
  latest_measurement_date?: string;
}

// --- Sub-Components ---
const StatusBadge = ({ status }: { status?: NutritionStatus }) => {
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

const ChildCardSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-stroke bg-white dark:border-strokedark dark:bg-boxdark p-5">
    <div className="flex items-center gap-3">
      <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-meta-4" />
      <div className="flex-1">
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-meta-4" />
        <div className="mt-1 h-3 w-20 rounded bg-gray-200 dark:bg-meta-4" />
      </div>
    </div>
    <div className="mt-4 flex items-center justify-between border-t border-stroke dark:border-strokedark pt-3">
      <div className="h-3 w-24 rounded bg-gray-200 dark:bg-meta-4" />
      <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-meta-4" />
    </div>
  </div>
);

// --- Main Component ---
const ChildrenPage = () => {
  const navigate = useNavigate();
  const [children, setChildren] = useState<ChildWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Refs for mount protection and request cancellation
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  // --- Fetch Data ---
  const fetchChildren = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (mountedRef.current) {
          toast.error('You must be logged in.');
        }
        return;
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

      const childIds = childrenData.map(c => c.id);
      const { data: measurementsData, error: measureError } = await supabase
        .from('measurements')
        .select('child_id, status, recorded_at')
        .in('child_id', childIds)
        .order('recorded_at', { ascending: false });

      if (measureError) throw measureError;

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      // Build map for latest measurement per child
      const childMap = new Map<string, { status: NutritionStatus; recorded_at: string }>();
      if (measurementsData) {
        for (const m of measurementsData) {
          if (!childMap.has(m.child_id)) {
            childMap.set(m.child_id, {
              status: m.status as NutritionStatus,
              recorded_at: m.recorded_at,
            });
          }
        }
      }

      const enrichedChildren: ChildWithStatus[] = childrenData.map(child => ({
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
    fetchChildren();
    const channel = supabase
      .channel('parent_children_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, () => fetchChildren())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, () => fetchChildren())
      .subscribe();

    return () => {
      mountedRef.current = false;
      supabase.removeChannel(channel);
    };
  }, [fetchChildren]);

  // --- Filter ---
  const filteredChildren = children.filter(child => {
    const fullName = `${child.first_name} ${child.last_name}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase()) ||
      child.sector.toLowerCase().includes(searchTerm.toLowerCase()) ||
      child.village.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // --- Helpers ---
  const calculateAge = (dob: string) => {
    const birthDate = parseISO(dob);
    if (isNaN(birthDate.getTime())) return 'Age unknown';
    const months = differenceInMonths(new Date(), birthDate);
    if (months <= 0) return 'Newborn';
    if (months < 24) return `${months} months`;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return `${years} year${years > 1 ? 's' : ''}${remainingMonths > 0 ? ` ${remainingMonths}mo` : ''}`;
  };

  const navigateToChildDetails = (childId: string) => {
    navigate(`/parent/growth?childId=${childId}`);
  };

  // --- Render ---
  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl flex items-center gap-3">
            My Children
            <span className="text-sm font-normal text-bodydark2 dark:text-gray-400 bg-gray-200 dark:bg-meta-4 px-3 py-0.5 rounded-full">
              {children.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-body dark:text-gray-400">
            Manage profiles, view growth status, and track health records.
          </p>
        </div>

        <button
          onClick={() => navigate('/parent/add-child')}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto"
        >
          <BsPersonPlus size={18} />
          Add New Child
        </button>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
        <div className="relative w-full">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-bodydark2 dark:text-gray-400">
            <BsSearch size={18} />
          </span>
          <input
            type="text"
            placeholder="Search by name, sector, or village..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-stroke bg-transparent py-2.5 pl-12 pr-4 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary"
            aria-label="Search children"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => <ChildCardSkeleton key={i} />)}
        </div>
      ) : filteredChildren.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 dark:border-strokedark dark:bg-boxdark">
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
          {filteredChildren.map((child) => (
            <div
              key={child.id}
              className="group relative flex flex-col rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark"
            >
              {/* Quick Actions - visible on hover for desktop, always visible on mobile */}
              <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 md:opacity-0">
                <button
                  onClick={() => navigate(`/parent/add-measurement?childId=${child.id}`)}
                  className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-400"
                  title="Record Measurement"
                  aria-label="Record Measurement"
                >
                  <BsPlusCircle size={16} />
                </button>
                <button
                  onClick={() => navigate(`/parent/measurements?childId=${child.id}`)}
                  className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-400"
                  title="View Measurements"
                  aria-label="View Measurements"
                >
                  <BsClipboard2Heart size={16} />
                </button>
                <button
                  onClick={() => navigate(`/parent/growth?childId=${child.id}`)}
                  className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-400"
                  title="View Growth"
                  aria-label="View Growth"
                >
                  <BsGraphUpArrow size={16} />
                </button>
                <button
                  onClick={() => navigate(`/parent/appointments?childId=${child.id}`)}
                  className="rounded-md bg-gray-100 p-1.5 text-bodydark2 transition-colors hover:bg-primary hover:text-white dark:bg-meta-4 dark:text-gray-400"
                  title="View Appointments"
                  aria-label="View Appointments"
                >
                  <BsCalendarCheck size={16} />
                </button>
              </div>

              {/* Avatar & Name */}
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <BsPersonCircle size={28} />
                </div>
                <div className="overflow-hidden">
                  <button
                    onClick={() => navigateToChildDetails(child.id)}
                    className="text-lg font-bold text-black transition-colors hover:text-primary dark:text-white truncate"
                  >
                    {child.first_name} {child.last_name}
                  </button>
                  <p className="flex items-center gap-2 text-xs text-bodydark2 dark:text-gray-400">
                    <span className="capitalize">{child.sex?.toLowerCase()}</span>
                    <span>•</span>
                    <span>{calculateAge(child.dob)}</span>
                  </p>
                </div>
              </div>

              {/* Location & Status */}
              <div className="mt-auto flex items-center justify-between border-t border-stroke pt-3 dark:border-strokedark">
                <div className="text-[10px] text-bodydark2 dark:text-gray-400">
                  <p>{child.village || child.sector}</p>
                  <p className="uppercase tracking-wider">{child.sector} Sector</p>
                </div>

                <StatusBadge status={child.latest_status} />
              </div>

              {/* Last updated */}
              {child.latest_measurement_date && (
                <div className="mt-2 text-[10px] text-bodydark2 dark:text-gray-500">
                  Last recorded {formatDistanceToNow(parseISO(child.latest_measurement_date), { addSuffix: true })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChildrenPage;