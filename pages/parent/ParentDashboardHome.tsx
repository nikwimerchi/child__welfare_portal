/* src/pages/parent/ParentDashboardHome.tsx */
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsCalendar2Check, BsGraphUp, BsInfoCircle, BsArrowRight, BsStars,
  BsHeartPulse, BsPersonCircle, BsChevronDown, BsChevronUp, BsArrowUp,
  BsArrowDown, BsPlusCircle, BsExclamationTriangle, BsClock, BsCheckCircle,
  BsArrowRepeat,
} from 'react-icons/bs';
import RegistrationChart from '../../src/components/RegistrationChart';
import { supabase } from '../../utils/supabaseClient';
import { format, formatDistanceToNow, parseISO, differenceInDays, startOfDay, isValid } from 'date-fns';
import { toast } from 'react-hot-toast';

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
  child_id: string;
  recorded_at: string;
  weight: number;
  height: number;
  muac: number;
  whz_score: number;
  bmi_z_score?: number;
  age_months?: number;
  status?: NutritionStatus | string;
}

interface Appointment {
  id: string;
  child_id: string;
  scheduled_date: string;
  title: string;
  advisor_name?: string;
  type?: string;
  status?: string;
}

type ChartMetric = 'weight' | 'height';

// ─── Constants & Helpers ─────────────────────────────────
const STATUS_STYLES: Record<string, { label: string; badgeClass: string }> = {
  SAM: {
    label: 'SAM',
    badgeClass: 'text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400',
  },
  SEVERE_THINNESS: {
    label: 'Severe Thinness',
    badgeClass: 'text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400',
  },
  OBESE: {
    label: 'Obese',
    badgeClass: 'text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400',
  },
  MAM: {
    label: 'MAM',
    badgeClass: 'text-orange-600 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/30 dark:text-orange-400',
  },
  THINNESS: {
    label: 'Thinness',
    badgeClass: 'text-orange-600 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/30 dark:text-orange-400',
  },
  OVERWEIGHT: {
    label: 'Overweight',
    badgeClass: 'text-yellow-700 bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800/30 dark:text-yellow-400',
  },
  NORMAL: {
    label: 'Normal',
    badgeClass: 'text-green-600 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800/30 dark:text-green-400',
  },
};

const safeParseDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
};

const StatusBadge = ({ status }: { status?: string }) => {
  const entry = status ? STATUS_STYLES[status] : undefined;
  const badgeClass =
    entry?.badgeClass ||
    'text-gray-500 bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:border-gray-700 dark:text-gray-400';
  const label = entry?.label || 'Pending';

  const icon =
    status === 'SAM' || status === 'SEVERE_THINNESS' || status === 'OBESE' ? (
      <BsExclamationTriangle className="mr-1" size={10} />
    ) : status === 'MAM' || status === 'THINNESS' || status === 'OVERWEIGHT' ? (
      <BsClock className="mr-1" size={10} />
    ) : status === 'NORMAL' ? (
      <BsCheckCircle className="mr-1" size={10} />
    ) : null;

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-black ${badgeClass}`}>
      {icon}
      {label}
    </span>
  );
};

const StatCard = ({
  icon,
  color,
  label,
  value,
  subValue,
  badge,
  trend,
}: {
  icon: React.ReactNode;
  color: string;
  label: string;
  value: string | number;
  subValue?: string;
  badge?: React.ReactNode;
  trend?: { value: number; direction: 'up' | 'down' | 'neutral' };
}) => (
  <div className="group relative overflow-hidden rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark">
    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-primary/10 to-transparent blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    <div className="flex items-start gap-4">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-opacity-10 transition-transform duration-300 group-hover:scale-110 dark:bg-opacity-20 ${color}`}>
        <div className={color}>{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] font-bold uppercase tracking-widest text-bodydark2">{label}</p>
          {trend && (
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-bold ${trend.direction === 'up'
                  ? 'text-green-500'
                  : trend.direction === 'down'
                    ? 'text-red-500'
                    : 'text-gray-400'
                }`}
            >
              {trend.direction === 'up' && <BsArrowUp size={10} />}
              {trend.direction === 'down' && <BsArrowDown size={10} />}
              {trend.direction === 'neutral' && '—'}
              {trend.direction !== 'neutral' && trend.value.toFixed(2)}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <h4 className="truncate text-xl font-bold text-black dark:text-white">{value}</h4>
          {badge && <span className="shrink-0">{badge}</span>}
        </div>
        {subValue && <p className="mt-0.5 truncate text-[10px] text-body dark:text-gray-400">{subValue}</p>}
      </div>
    </div>
  </div>
);

const AppointmentItem = ({
  date,
  title,
  advisor,
  type,
  status,
}: {
  date: string;
  title: string;
  advisor?: string;
  type?: string;
  status?: string;
}) => {
  const parsedDate = safeParseDate(date);
  if (!parsedDate) return null;

  const daysUntil = differenceInDays(startOfDay(parsedDate), startOfDay(new Date()));
  const isPast = daysUntil < 0;
  const isToday = daysUntil === 0;

  const normalizedStatus = (status || 'pending').toLowerCase();

  return (
    <div className={`flex items-center gap-4 border-b border-stroke pb-4 last:border-0 dark:border-strokedark ${isPast ? 'opacity-60' : ''}`}>
      <div
        className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border ${isToday
            ? 'border-primary bg-primary/10'
            : 'border-stroke bg-meta-2 dark:border-strokedark dark:bg-meta-4'
          }`}
      >
        <span className="text-[10px] font-bold uppercase leading-none text-primary">{format(parsedDate, 'MMM')}</span>
        <span className="text-lg font-bold text-black dark:text-white">{format(parsedDate, 'd')}</span>
        {isToday && <span className="text-[8px] font-bold text-primary">Today</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h5 className="truncate text-sm font-bold text-black dark:text-white">{title}</h5>
          {status && (
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${normalizedStatus === 'pending'
                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                  : normalizedStatus === 'confirmed' || normalizedStatus === 'completed'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-400'
                }`}
            >
              {status}
            </span>
          )}
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 truncate text-[10px] text-body dark:text-gray-400">
          <span>Adv: {advisor || 'N/A'}</span>
          <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
          <span className="font-medium text-primary">{type || 'Routine'}</span>
          {!isPast && !isToday && (
            <>
              <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
              <span className="font-medium text-meta-3">
                in {daysUntil} day{daysUntil !== 1 ? 's' : ''}
              </span>
            </>
          )}
        </p>
      </div>
    </div>
  );
};

const SkeletonLoader = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-8 w-1/3 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="h-24 rounded-2xl bg-gray-200 dark:bg-meta-4" />
      ))}
    </div>
    <div className="h-64 rounded-2xl bg-gray-200 dark:bg-meta-4" />
  </div>
);

// ─── Component ───────────────────────────────────────────
const ParentDashboardHome = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [childDetailsLoading, setChildDetailsLoading] = useState(false);
  const [parentProfile, setParentProfile] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [children, setChildren] = useState<Child[]>([]);
  const [activeChildIndex, setActiveChildIndex] = useState(0);
  const [latestMeasurement, setLatestMeasurement] = useState<Measurement | null>(null);
  const [measurementHistory, setMeasurementHistory] = useState<Measurement[]>([]);
  const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);
  const [isChildSelectorOpen, setIsChildSelectorOpen] = useState(false);
  const [chartMetric, setChartMetric] = useState<ChartMetric>('weight');

  const mountedRef = useRef(true);
  const currentRequestIdRef = useRef(0);
  const channelNameRef = useRef(`parent_dashboard_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const currentChild = children[activeChildIndex] || null;

  const fetchDashboardData = useCallback(async (showToast = false) => {
    if (showToast) setRefreshing(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await (supabase.auth as any).getUser();

      if (authError) throw authError;

      if (!user) {
        if (mountedRef.current) {
          setUserId(null);
          toast.error('You must be logged in.');
        }
        return;
      }

      if (mountedRef.current) setUserId(user.id);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, province, district, sector, updated_at')
        .eq('id', user.id)
        .single();

      if (profileError) throw profileError;
      if (mountedRef.current) setParentProfile(profile);

      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', user.id)
        .order('created_at', { ascending: true });

      if (childrenError) throw childrenError;
      if (mountedRef.current) {
        const list = childrenData || [];
        setChildren(list);
        setActiveChildIndex((prev) => (prev >= list.length ? 0 : prev));
        if (showToast) toast.success('Dashboard updated');
      }
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      if (mountedRef.current) {
        toast.error('Failed to load dashboard data: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const fetchChildDetails = useCallback(async (childId: string) => {
    const requestId = ++currentRequestIdRef.current;
    setChildDetailsLoading(true);
    try {
      const { data: measurements, error: measureError } = await supabase
        .from('measurements')
        .select('*')
        .eq('child_id', childId)
        .order('recorded_at', { ascending: false })
        .order('id', { ascending: false });

      if (measureError) throw measureError;

      const todayStr = new Date().toISOString().split('T')[0];
      const { data: appointments, error: apptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('child_id', childId)
        .gte('scheduled_date', todayStr)
        .order('scheduled_date', { ascending: true })
        .limit(1);

      if (apptError) throw apptError;

      if (mountedRef.current && requestId === currentRequestIdRef.current) {
        if (measurements && measurements.length > 0) {
          setLatestMeasurement(measurements[0]);
          setMeasurementHistory(measurements);
        } else {
          setLatestMeasurement(null);
          setMeasurementHistory([]);
        }

        setNextAppointment(appointments && appointments.length > 0 ? appointments[0] : null);
      }
    } catch (error: any) {
      console.error('Error fetching child details:', error);
      if (mountedRef.current && requestId === currentRequestIdRef.current) {
        toast.error('Failed to load child data: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current && requestId === currentRequestIdRef.current) {
        setChildDetailsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchDashboardData();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (currentChild) {
      fetchChildDetails(currentChild.id);
    } else {
      setLatestMeasurement(null);
      setMeasurementHistory([]);
      setNextAppointment(null);
    }
  }, [currentChild, fetchChildDetails]);

  useEffect(() => {
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;
    const activeChildId = currentChild?.id;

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
        () => {
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchDashboardData(false), 400);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'measurements',
          ...(activeChildId ? { filter: `child_id=eq.${activeChildId}` } : {}),
        },
        () => {
          if (!activeChildId) return;
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchChildDetails(activeChildId), 400);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
          ...(activeChildId ? { filter: `child_id=eq.${activeChildId}` } : {}),
        },
        () => {
          if (!activeChildId) return;
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => fetchChildDetails(activeChildId), 400);
        }
      )
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchDashboardData, fetchChildDetails, currentChild?.id, userId]);

  const zTrend = useMemo(() => {
    if (measurementHistory.length < 2) return undefined;
    const curr = measurementHistory[0];
    const prev = measurementHistory[1];
    const getZ = (m: Measurement) =>
      (m.age_months ?? currentChild?.dob ? 0 : 0) >= 60 ? (m.bmi_z_score ?? 0) : (m.whz_score ?? 0);
    const delta = getZ(curr) - getZ(prev);
    const direction: 'up' | 'down' | 'neutral' =
      delta > 0.1 ? 'up' : delta < -0.1 ? 'down' : 'neutral';
    return { value: Math.abs(delta), direction };
  }, [measurementHistory, currentChild]);

  const chartData = useMemo(() => {
    if (measurementHistory.length === 0) return [];
    return measurementHistory
      .slice(0, 6)
      .reverse()
      .map((m) => {
        const parsed = safeParseDate(m.recorded_at);
        return {
          month: parsed ? format(parsed, 'MMM d') : 'N/A',
          children: chartMetric === 'weight' ? (m.weight ?? 0) : (m.height ?? 0),
          families: chartMetric === 'weight' ? (m.height ?? 0) : (m.weight ?? 0),
          advisors: 0,
        };
      });
  }, [measurementHistory, chartMetric]);

  const isUrgentStatus =
    latestMeasurement?.status === 'SAM' ||
    latestMeasurement?.status === 'SEVERE_THINNESS' ||
    latestMeasurement?.status === 'OBESE';

  const latestRecordedDate = safeParseDate(latestMeasurement?.recorded_at);
  const nextVisitDate = safeParseDate(nextAppointment?.scheduled_date);
  const profileUpdatedDate = safeParseDate(parentProfile?.updated_at);

  const unifiedCardClass =
    'rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6';

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-sm dark:border-strokedark dark:from-boxdark dark:via-boxdark dark:to-slate-900 md:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-900/20" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-400 text-2xl font-bold text-white shadow-lg ring-2 ring-white dark:ring-boxdark">
              {parentProfile?.full_name?.[0]?.toUpperCase() || 'P'}
            </div>
            <div>
              <h2 className="flex items-center gap-3 text-2xl font-bold text-black dark:text-white sm:text-3xl">
                <span>Welcome back, {parentProfile?.full_name?.split(' ')[0] || 'Parent'} 👋</span>
                <span className="hidden h-2 w-2 animate-pulse rounded-full bg-green-500 sm:inline-flex" />
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <BsPersonCircle /> {parentProfile?.sector || 'N/A'} Sector
                </span>
                <span className="hidden sm:inline">•</span>
                <span>
                  {children.length} Child{children.length !== 1 ? 'ren' : ''} registered
                </span>
              </p>
            </div>
          </div>

          <div className="relative z-10 flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {/* Mobile Child Selector */}
            <div className="relative flex-1 sm:hidden">
              <button
                type="button"
                onClick={() => setIsChildSelectorOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg border border-stroke bg-white px-4 py-3 text-sm font-medium text-black shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white"
                aria-expanded={isChildSelectorOpen}
              >
                <span>
                  Viewing:{' '}
                  <span className="font-bold text-primary">
                    {currentChild?.first_name || 'No child'}
                  </span>
                </span>
                {isChildSelectorOpen ? <BsChevronUp /> : <BsChevronDown />}
              </button>
              {isChildSelectorOpen && (
                <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-lg border border-stroke bg-white p-2 shadow-lg dark:border-strokedark dark:bg-boxdark">
                  {children.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-gray-400">No children registered yet.</p>
                  ) : (
                    children.map((child, i) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => {
                          setActiveChildIndex(i);
                          setIsChildSelectorOpen(false);
                        }}
                        className={`block w-full rounded-md px-4 py-2 text-left text-sm font-medium transition-colors ${activeChildIndex === i
                            ? 'bg-primary text-white'
                            : 'text-black hover:bg-gray-100 dark:text-white dark:hover:bg-meta-4'
                          }`}
                      >
                        {child.first_name} {child.last_name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Desktop Child Tabs */}
            {children.length > 0 && (
              <div className="hidden flex-wrap gap-1.5 rounded-lg border border-stroke bg-white p-1 shadow-sm dark:border-strokedark dark:bg-boxdark sm:flex">
                {children.map((child, i) => (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => setActiveChildIndex(i)}
                    className={`rounded-md px-3.5 py-1.5 text-sm font-bold transition-all ${activeChildIndex === i
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-black hover:bg-gray-100 dark:text-white dark:hover:bg-meta-4'
                      }`}
                  >
                    {child.first_name}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
              title="Refresh dashboard"
            >
              <BsArrowRepeat size={15} className={refreshing ? 'animate-spin' : ''} />
              <span className="hidden lg:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/parent/add-child')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3.5 py-2.5 text-sm font-medium text-primary transition-all hover:bg-primary hover:text-white"
            >
              <BsPlusCircle size={16} />
              <span>Add Child</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {children.length === 0 ? (
        <div className={`${unifiedCardClass} py-12 text-center`}>
          <BsPersonCircle className="mx-auto text-5xl text-gray-300 dark:text-gray-600" />
          <h3 className="mt-3 text-lg font-bold text-black dark:text-white">No Child Profile Registered Yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
            Add your child's profile to track nutrition status, growth measurements, and upcoming clinic visits.
          </p>
          <button
            type="button"
            onClick={() => navigate('/parent/add-child')}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white shadow transition-colors hover:bg-primary/90"
          >
            <BsPlusCircle size={16} /> Add Child Profile
          </button>
        </div>
      ) : childDetailsLoading && !loading ? (
        <SkeletonLoader />
      ) : (
        <>
          {/* Urgent Triage Alert Banner */}
          {isUrgentStatus && (
            <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800/40 dark:bg-red-900/20 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3 sm:items-center">
                <BsExclamationTriangle className="mt-0.5 shrink-0 animate-pulse text-red-600 dark:text-red-400 sm:mt-0" size={20} />
                <div>
                  <p className="text-sm font-bold">
                    Priority Nutrition Attention for {currentChild?.first_name}
                  </p>
                  <p className="text-xs opacity-90">
                    Latest classification is <span className="font-bold">{latestMeasurement?.status}</span>. Please consult a community health advisor or visit the nearest health post promptly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/parent/appointments')}
                className="shrink-0 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700"
              >
                Book Visit
              </button>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={<BsGraphUp size={22} />}
              color="text-primary"
              label="Nutrition Status"
              value={latestMeasurement?.status ? STATUS_STYLES[latestMeasurement.status]?.label || latestMeasurement.status : 'Pending'}
              subValue={
                latestRecordedDate
                  ? `Last recorded ${formatDistanceToNow(latestRecordedDate, { addSuffix: true })}`
                  : 'Never recorded'
              }
              badge={<StatusBadge status={latestMeasurement?.status} />}
              trend={zTrend}
            />

            <StatCard
              icon={<BsCalendar2Check size={22} />}
              color="text-meta-3"
              label="Next Visit"
              value={nextVisitDate ? format(nextVisitDate, 'MMM d, yyyy') : 'Not Scheduled'}
              subValue={
                nextVisitDate
                  ? (() => {
                    const days = differenceInDays(startOfDay(nextVisitDate), startOfDay(new Date()));
                    if (days === 0) return 'Scheduled for today';
                    return `${days} day${days !== 1 ? 's' : ''} from now`;
                  })()
                  : 'No upcoming appointment'
              }
              badge={
                nextVisitDate ? (
                  <span className="inline-flex items-center rounded-full bg-meta-3/10 px-2 py-0.5 text-[10px] font-semibold text-meta-3">
                    Upcoming
                  </span>
                ) : null
              }
            />

            <StatCard
              icon={<BsHeartPulse size={22} />}
              color="text-meta-5"
              label="Latest Readings"
              value={
                latestMeasurement
                  ? `${Number(latestMeasurement.weight ?? 0).toFixed(1)} kg / ${Number(latestMeasurement.height ?? 0).toFixed(1)} cm`
                  : 'No readings'
              }
              subValue={
                latestMeasurement
                  ? `MUAC: ${latestMeasurement.muac != null ? `${Number(latestMeasurement.muac).toFixed(1)} cm` : 'N/A'}`
                  : 'Record a measurement to view anthropometrics'
              }
            />
          </div>

          {/* Chart & Upcoming Visits Grid */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className={`${unifiedCardClass} col-span-1 xl:col-span-8`}>
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-black dark:text-white">Growth Trends</h3>
                  <p className="text-xs text-body dark:text-gray-400">
                    Tracking {currentChild?.first_name}'s development over time
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/parent/wellness-ai', { state: { childId: currentChild?.id } })}
                    className="group relative flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-md transition-all hover:scale-[1.02] hover:shadow-lg"
                  >
                    <BsStars className="animate-pulse" size={16} />
                    <span>Consult AI</span>
                  </button>

                  <select
                    aria-label="Growth metric"
                    value={chartMetric}
                    onChange={(e) => setChartMetric(e.target.value as ChartMetric)}
                    className="cursor-pointer rounded-md border border-stroke bg-transparent px-3 py-2 text-sm font-medium text-primary outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark"
                  >
                    <option value="weight">Weight (kg)</option>
                    <option value="height">Height (cm)</option>
                  </select>
                </div>
              </div>

              <div className="h-[240px] sm:h-[300px]">
                {chartData.length > 0 ? (
                  <RegistrationChart data={chartData} loading={false} />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-stroke italic text-body dark:border-strokedark">
                    <BsInfoCircle className="text-3xl text-gray-300 dark:text-gray-600" />
                    <p className="mt-2 font-medium">No measurement history</p>
                    <p className="text-xs">Visit a health facility to record the first reading.</p>
                    <button
                      type="button"
                      onClick={() => navigate(`/parent/add-measurement?childId=${currentChild?.id}`)}
                      className="mt-3 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium not-italic text-primary transition-colors hover:bg-primary hover:text-white"
                    >
                      + Record Measurement
                    </button>
                  </div>
                )}
              </div>

              {chartData.length > 0 && (
                <div className="mt-4 text-right">
                  <button
                    type="button"
                    onClick={() => navigate(`/parent/measurements?childId=${currentChild?.id}`)}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    View Full History →
                  </button>
                </div>
              )}
            </div>

            <div className={`${unifiedCardClass} col-span-1 flex h-full flex-col xl:col-span-4`}>
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold text-black dark:text-white">Upcoming Visits</h3>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                  {nextAppointment ? '1 Upcoming' : 'None'}
                </span>
              </div>

              <div className="flex flex-grow flex-col gap-4">
                {nextAppointment ? (
                  <AppointmentItem
                    date={nextAppointment.scheduled_date}
                    title={nextAppointment.title}
                    advisor={nextAppointment.advisor_name}
                    type={nextAppointment.type}
                    status={nextAppointment.status}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-lg bg-gray-50 py-8 text-center text-sm text-body dark:bg-meta-4 dark:text-gray-400">
                    <BsCalendar2Check className="mb-2 text-4xl text-gray-300 dark:text-gray-600" />
                    <p className="font-medium">No upcoming visits scheduled.</p>
                    <p className="text-xs">Request an appointment to continue care.</p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => navigate('/parent/appointments')}
                className="group mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-blue-600 p-3.5 font-medium text-white shadow-md transition-all hover:scale-[1.02] hover:shadow-lg"
              >
                Request Appointment
                <BsArrowRight className="transition-transform group-hover:translate-x-1" size={18} />
              </button>
            </div>
          </div>

          <div className="mt-2 text-center text-[10px] text-gray-400 dark:text-gray-500">
            Last updated:{' '}
            {profileUpdatedDate ? format(profileUpdatedDate, 'MMM d, yyyy h:mm a') : 'N/A'}
          </div>
        </>
      )}
    </div>
  );
};

export default ParentDashboardHome;