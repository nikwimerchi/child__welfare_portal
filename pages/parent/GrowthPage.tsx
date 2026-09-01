/* src/pages/parent/GrowthPage.tsx */
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsGraphUpArrow,
  BsPersonCircle,
  BsInfoCircle,
  BsCalendar3,
  BsActivity,
  BsRulers,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { GrowthChart } from '../../src/components/Charts/GrowthChart';
import RegistrationChart from '../../src/components/RegistrationChart';
import { format, parseISO, differenceInMonths } from 'date-fns';
import { toast } from 'react-hot-toast';

// --- Types ---
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  sex: 'M' | 'F';
  dob: string;
}

type NutritionStatus = 'SAM' | 'MAM' | 'NORMAL' | 'PENDING';

interface Measurement {
  id: string;
  recorded_at: string;
  weight: number;
  height: number;
  whz_score: number;
  waz_score: number;
  haz_score: number;
  age_months?: number;
}

// --- Sub-components ---
const SkeletonChart = () => (
  <div className="animate-pulse h-[250px] rounded-xl bg-gray-200 dark:bg-meta-4" />
);

const EmptyState = ({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-12 dark:border-strokedark dark:bg-boxdark">
    <div className="mb-4 rounded-full bg-gray-100 p-4 text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
      {icon}
    </div>
    <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">{title}</h3>
    <p className="text-sm text-body dark:text-gray-400">{description}</p>
  </div>
);

// --- Main Component ---
const GrowthPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState<'weight' | 'height'>('weight');

  // Refs for mount protection and race condition handling
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (!childId) {
      toast.error('No child selected. Please choose a child first.');
      navigate('/parent/children');
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    // Reset state to avoid showing stale data from another child
    setChild(null);
    setMeasurements([]);

    try {
      const { data: childData, error: childError } = await supabase
        .from('children')
        .select('id, first_name, last_name, sex, dob')
        .eq('id', childId)
        .single();

      if (childError) throw childError;
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setChild(childData);

      const { data: measureData, error: measureError } = await supabase
        .from('measurements')
        .select('*')
        .eq('child_id', childId)
        .order('recorded_at', { ascending: true });

      if (measureError) throw measureError;
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setMeasurements(measureData || []);
    } catch (error: any) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        console.error('Error fetching growth data:', error);
        toast.error('Failed to load growth data: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [childId, navigate]);

  useEffect(() => {
    mountedRef.current = true;
    fetchData();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchData]);

  // Chart data for RegistrationChart (trend)
  const chartData = useMemo(() => {
    if (measurements.length === 0) return [];
    return measurements.slice(-10).map(m => ({
      month: format(parseISO(m.recorded_at), 'MMM d'),
      children: m.weight || 0,
      families: m.height || 0,
      advisors: 0,
    }));
  }, [measurements]);

  // Formatted data for GrowthChart (Z-scores)
  const formattedGrowthData = useMemo(() => {
    return measurements.map(m => ({
      id: m.id,
      child_id: childId || '',
      recorded_at: m.recorded_at,
      weight: m.weight,
      height: m.height,
      whz_score: m.whz_score,
      waz_score: m.waz_score,
      haz_score: m.haz_score,
      age_months: m.age_months || 0,
      status: 'NORMAL', // placeholder; could be derived from WHZ if needed
      muac: 0,
      bmi: 0,
      recorded_by: '',
      notes: '',
      created_at: m.recorded_at,
      updated_at: m.recorded_at,
    }));
  }, [measurements, childId]);

  // Calculate age
  const ageInMonths = child?.dob ? differenceInMonths(new Date(), parseISO(child.dob)) : 0;
  const ageDisplay = ageInMonths < 24
    ? `${ageInMonths} months`
    : `${Math.floor(ageInMonths / 12)} years ${ageInMonths % 12} months`;

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header with Back Button & Child Info */}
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
                <p className="flex items-center gap-3 text-sm text-body dark:text-gray-400">
                  <span className="capitalize">{child.sex?.toLowerCase()}</span>
                  <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <span>{ageDisplay}</span>
                  <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <BsCalendar3 size={12} />
                  <span>DOB: {format(parseISO(child.dob), 'MMM d, yyyy')}</span>
                </p>
              </div>
            </div>
          )}
          {!child && !loading && (
            <div>
              <h2 className="text-2xl font-bold text-black dark:text-white">Growth Progress</h2>
              <p className="text-sm text-body dark:text-gray-400">Child not found</p>
            </div>
          )}
        </div>

        {/* Quick stats */}
        {measurements.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
              {measurements.length} records
            </span>
            <span className="rounded-full bg-meta-3/10 px-3 py-1 text-meta-3">
              Latest: {format(parseISO(measurements[measurements.length - 1].recorded_at), 'MMM d')}
            </span>
          </div>
        )}
      </div>

      {/* Charts Area */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-6">
            <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">Growth Trends</h3>
            <p className="mb-6 text-xs text-body dark:text-gray-400">Loading...</p>
            <SkeletonChart />
          </div>
          <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-6">
            <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">WHO Z-Scores</h3>
            <p className="mb-6 text-xs text-body dark:text-gray-400">Loading...</p>
            <SkeletonChart />
          </div>
        </div>
      ) : measurements.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <EmptyState
            icon={<BsGraphUpArrow size={48} />}
            title="No growth data"
            description="Record measurements to visualize growth patterns."
          />
          <EmptyState
            icon={<BsActivity size={48} />}
            title="No Z-scores available"
            description="Measurements are needed to calculate WHO Z-scores."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* 1. Trend Chart (Weight/Height over time) */}
          <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-shadow hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6">
            <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white">Growth Trends</h3>
                <p className="text-xs text-body dark:text-gray-400">Weight & Height progression</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-body dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-4 rounded-full bg-primary" /> Weight
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-4 rounded-full bg-meta-3" /> Height
                </span>
              </div>
            </div>
            <div className="h-[250px]">
              <RegistrationChart data={chartData} loading={false} />
            </div>
          </div>

          {/* 2. Z-Score Chart (WHO Standards) */}
          <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-shadow hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white">WHO Z-Scores</h3>
                <p className="text-xs text-body dark:text-gray-400">Standardized nutrition metrics</p>
              </div>

              <div className="flex rounded-lg bg-gray-100 p-1 dark:bg-meta-4">
                <button
                  onClick={() => setChartMode('weight')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                    chartMode === 'weight'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-bodydark2 hover:text-black dark:hover:text-white'
                  }`}
                  aria-label="Show Weight-for-Age Z-score"
                >
                  <BsActivity size={14} />
                  WAZ
                </button>
                <button
                  onClick={() => setChartMode('height')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                    chartMode === 'height'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-bodydark2 hover:text-black dark:hover:text-white'
                  }`}
                  aria-label="Show Height-for-Age Z-score"
                >
                  <BsRulers size={14} />
                  HAZ
                </button>
              </div>
            </div>

            <div className="h-[250px]">
              <GrowthChart
                data={formattedGrowthData}
                mode={chartMode}
                sex={child?.sex === 'M' ? 'male' : 'female'}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GrowthPage;