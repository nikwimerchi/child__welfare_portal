/* src/pages/parent/GrowthPage.tsx */
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  BsArrowLeft,
  BsGraphUpArrow,
  BsPersonCircle,
  BsCalendar3,
  BsActivity,
  BsRulers,
  BsClipboardData,
  BsPlusCircle,
  BsArrowRepeat,
} from 'react-icons/bs';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { supabase } from '../../utils/supabaseClient';
import { GrowthChart } from '@/components/Charts/GrowthChart';
import { format, parseISO, differenceInMonths, isValid } from 'date-fns';
import { toast } from 'react-hot-toast';

// ─── Types ───────────────────────────────────────────────
interface Child {
  id: string;
  first_name: string;
  last_name: string;
  sex: 'M' | 'F';
  dob: string;
  sector?: string;
  village?: string;
}

interface Measurement {
  id: string;
  child_id?: string;
  recorded_at: string;
  weight: number | null;
  height: number | null;
  whz_score: number | null;
  waz_score: number | null;
  haz_score: number | null;
  bmi?: number | null;
  bmi_z_score?: number | null;
  age_months?: number | null;
  muac?: number | null;
  status?: string | null;
  notes?: string | null;
  recorded_by?: string | null;
}

// ─── Helpers ─────────────────────────────────────────────
const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

function deriveStatus(m: Measurement): string {
  const scores = [m.whz_score, m.waz_score, m.haz_score, m.bmi_z_score].filter(
    (s): s is number => typeof s === 'number'
  );
  if (scores.length === 0) return 'PENDING';
  const worst = Math.min(...scores);
  if (worst < -3) return 'SAM';
  if (worst < -2) return 'MAM';
  return 'NORMAL';
}

const formatSex = (sex?: string) => {
  if (sex === 'M') return 'Male';
  if (sex === 'F') return 'Female';
  return 'N/A';
};

const SkeletonChart = () => (
  <div className="h-[250px] animate-pulse rounded-xl bg-gray-200 dark:bg-meta-4" />
);

const EmptyState = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-12 text-center dark:border-strokedark dark:bg-boxdark">
    <div className="mb-4 rounded-full bg-gray-100 p-4 text-bodydark2 dark:bg-meta-4 dark:text-gray-400">
      {icon}
    </div>
    <h3 className="mb-1 text-lg font-semibold text-black dark:text-white">{title}</h3>
    <p className="text-sm text-body dark:text-gray-400">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
      >
        <BsPlusCircle size={15} />
        {actionLabel}
      </button>
    )}
  </div>
);

const WEIGHT_COLOR = '#3C50E0';
const HEIGHT_COLOR = '#10B981';

const GrowthTrendChart = ({
  data,
}: {
  data: { date: string; weight: number | null; height: number | null }[];
}) => (
  <ResponsiveContainer width="100%" height="100%">
    <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
      <YAxis
        yAxisId="weight"
        tick={{ fontSize: 12 }}
        stroke={WEIGHT_COLOR}
        unit=" kg"
        width={56}
      />
      <YAxis
        yAxisId="height"
        orientation="right"
        tick={{ fontSize: 12 }}
        stroke={HEIGHT_COLOR}
        unit=" cm"
        width={56}
      />
      <Tooltip />
      <Line
        yAxisId="weight"
        type="monotone"
        dataKey="weight"
        name="Weight (kg)"
        stroke={WEIGHT_COLOR}
        strokeWidth={2}
        dot={{ r: 3 }}
        connectNulls
      />
      <Line
        yAxisId="height"
        type="monotone"
        dataKey="height"
        name="Height (cm)"
        stroke={HEIGHT_COLOR}
        strokeWidth={2}
        dot={{ r: 3 }}
        connectNulls
      />
    </LineChart>
  </ResponsiveContainer>
);

// ─── Component ───────────────────────────────────────────
const GrowthPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const childId = searchParams.get('childId');

  const [child, setChild] = useState<Child | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartMode, setChartMode] = useState<'weight' | 'height'>('weight');

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_growth_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const fetchData = useCallback(
    async ({ silent = false, showToast = false } = {}) => {
      if (!childId) {
        toast.error('No child selected. Please choose a child first.');
        navigate('/parent/children');
        return;
      }

      const requestId = ++requestIdRef.current;
      if (!silent) {
        setLoading(true);
        setChild(null);
        setMeasurements([]);
      }
      if (showToast) setRefreshing(true);

      try {
        const { data: childData, error: childError } = await supabase
          .from('children')
          .select('id, first_name, last_name, sex, dob, sector, village')
          .eq('id', childId)
          .single();

        if (childError) throw childError;
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setChild(childData);

        const { data: measureData, error: measureError } = await supabase
          .from('measurements')
          .select('*')
          .eq('child_id', childId)
          .order('recorded_at', { ascending: true })
          .order('id', { ascending: true });

        if (measureError) throw measureError;
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setMeasurements(measureData || []);
        if (showToast) toast.success('Growth data refreshed');
      } catch (error: any) {
        if (mountedRef.current && requestId === requestIdRef.current) {
          console.error('Error fetching growth data:', error);
          toast.error('Failed to load growth data: ' + (error.message || 'Unknown error'));
        }
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [childId, navigate]
  );

  useEffect(() => {
    mountedRef.current = true;
    fetchData({ silent: false });
    return () => {
      mountedRef.current = false;
    };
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'children', filter: `id=eq.${childId}` },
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

  const trendData = useMemo(
    () =>
      measurements.slice(-10).map((m) => {
        const parsed = safeParseDate(m.recorded_at);
        return {
          date: parsed ? format(parsed, 'MMM d') : 'N/A',
          weight: m.weight,
          height: m.height,
        };
      }),
    [measurements]
  );

  const formattedGrowthData = useMemo(() => {
    if (!child?.dob) return [];
    const dob = safeParseDate(child.dob);
    if (!dob) return [];

    const scoreKey = chartMode === 'weight' ? 'waz_score' : 'haz_score';

    return measurements
      .filter((m) => typeof m[scoreKey] === 'number')
      .map((m) => {
        const recDate = safeParseDate(m.recorded_at) || dob;
        const heightM = m.height ? m.height / 100 : 0;
        const computedAgeMonths =
          typeof m.age_months === 'number'
            ? m.age_months
            : Math.max(0, differenceInMonths(recDate, dob));

        return {
          id: m.id,
          child_id: childId || '',
          recorded_at: m.recorded_at,
          weight: m.weight ?? 0,
          height: m.height ?? 0,
          whz_score: m.whz_score ?? 0,
          waz_score: m.waz_score ?? 0,
          haz_score: m.haz_score ?? 0,
          bmi_z_score: m.bmi_z_score ?? 0,
          age_months: computedAgeMonths,
          status: m.status ?? deriveStatus(m),
          muac: m.muac ?? 0,
          bmi:
            typeof m.bmi === 'number'
              ? m.bmi
              : m.weight && heightM
                ? Number((m.weight / (heightM * heightM)).toFixed(1))
                : 0,
          recorded_by: m.recorded_by ?? '',
          notes: m.notes ?? '',
          created_at: m.recorded_at,
          updated_at: m.recorded_at,
        };
      });
  }, [measurements, child, childId, chartMode]);

  const dobDate = safeParseDate(child?.dob);
  const ageInMonths = dobDate ? Math.max(0, differenceInMonths(new Date(), dobDate)) : 0;
  const ageDisplay =
    ageInMonths < 24
      ? `${ageInMonths} months`
      : `${Math.floor(ageInMonths / 12)} year${Math.floor(ageInMonths / 12) > 1 ? 's' : ''} ${ageInMonths % 12 > 0 ? `${ageInMonths % 12}mo` : ''
        }`.trim();

  const latestMeasurement = measurements.length > 0 ? measurements[measurements.length - 1] : null;
  const latestDate = safeParseDate(latestMeasurement?.recorded_at);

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
                <p className="flex flex-wrap items-center gap-2 text-sm text-body dark:text-gray-400">
                  <span>{formatSex(child.sex)}</span>
                  <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <span>{ageDisplay}</span>
                  {dobDate && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                      <span className="inline-flex items-center gap-1">
                        <BsCalendar3 size={12} />
                        DOB: {format(dobDate, 'MMM d, yyyy')}
                      </span>
                    </>
                  )}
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

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {measurements.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
                {measurements.length} record{measurements.length !== 1 ? 's' : ''}
              </span>
              {latestDate && (
                <span className="rounded-full bg-meta-3/10 px-3 py-1 font-medium text-meta-3">
                  Latest: {format(latestDate, 'MMM d')}
                </span>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => fetchData({ silent: true, showToast: true })}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
            title="Refresh growth data"
          >
            <BsArrowRepeat size={15} className={refreshing ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/parent/add-measurement?childId=${childId}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-3.5 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
          >
            <BsPlusCircle size={15} />
            <span className="hidden sm:inline">Record</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/parent/measurements?childId=${childId}`)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90"
          >
            <BsClipboardData size={16} />
            View Measurements
          </button>
        </div>
      </div>

      {/* Charts / States */}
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
            actionLabel="Record Measurement"
            onAction={() => navigate(`/parent/add-measurement?childId=${childId}`)}
          />
          <EmptyState
            icon={<BsActivity size={48} />}
            title="No Z-scores available"
            description="Measurements are needed to calculate WHO Z-scores."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-shadow hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-black dark:text-white">Growth Trends</h3>
              <p className="text-xs text-body dark:text-gray-400">
                Weight (left axis) and height (right axis), last {Math.min(measurements.length, 10)}{' '}
                record{Math.min(measurements.length, 10) !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="h-[250px]">
              <GrowthTrendChart data={trendData} />
            </div>
          </div>

          <div className="rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-shadow hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white">WHO Z-Scores</h3>
                <p className="text-xs text-body dark:text-gray-400">Standardized nutrition metrics</p>
              </div>

              <div className="flex rounded-lg bg-gray-100 p-1 dark:bg-meta-4">
                <button
                  type="button"
                  onClick={() => setChartMode('weight')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${chartMode === 'weight'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-bodydark2 hover:text-black dark:hover:text-white'
                    }`}
                  aria-label="Show Weight-for-Age Z-score"
                >
                  <BsActivity size={14} />
                  WAZ
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('height')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${chartMode === 'height'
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
              {formattedGrowthData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-sm text-body dark:text-gray-400">
                  No {chartMode === 'weight' ? 'weight-for-age' : 'height-for-age'} Z-scores
                  recorded yet.
                </div>
              ) : (
                <GrowthChart
                  data={formattedGrowthData}
                  mode={chartMode}
                  sex={child?.sex === 'M' ? 'male' : 'female'}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GrowthPage;