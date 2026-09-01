/* src/pages/parent/DashboardHome.tsx */
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BsCalendar2Check,
  BsGraphUp,
  BsInfoCircle,
  BsArrowRight,
  BsStars,
  BsHeartPulse,
  BsPersonCircle,
  BsChevronDown,
  BsChevronUp,
  BsArrowUp,
  BsArrowDown,
  BsPlusCircle,
} from 'react-icons/bs';
import RegistrationChart from '../../src/components/RegistrationChart';
import { supabase } from '../../utils/supabaseClient';
import { format, formatDistanceToNow, parseISO, differenceInDays } from 'date-fns';
import { toast } from 'react-hot-toast';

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
}

type NutritionStatus = 'SAM' | 'MAM' | 'NORMAL' | 'PENDING';

interface Measurement {
  id: string;
  child_id: string;
  recorded_at: string;
  weight: number;
  height: number;
  muac: number;
  whz_score: number;
  status: NutritionStatus;
}

interface Appointment {
  id: string;
  child_id: string;
  scheduled_date: string;
  title: string;
  advisor_name: string;
  type: string;
  status: string;
}

// --- Sub-Components ---
const StatCard = ({ icon, color, label, value, subValue, badge, trend }: 
  { icon: React.ReactNode; color: string; label: string; value: string | number; subValue?: string; badge?: React.ReactNode; trend?: { value: number; direction: 'up' | 'down' | 'neutral' } }) => (
  <div className="group relative rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark overflow-hidden">
    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-primary/10 to-transparent blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    <div className="flex items-start gap-4">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-opacity-10 ${color} transition-transform duration-300 group-hover:scale-110 dark:bg-opacity-20`}>
        <div className={`${color}`}>{icon}</div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="truncate text-[10px] font-bold uppercase tracking-widest text-bodydark2">{label}</p>
          {trend && (
            <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${trend.direction === 'up' ? 'text-green-500' : trend.direction === 'down' ? 'text-red-500' : 'text-gray-400'}`}>
              {trend.direction === 'up' && <BsArrowUp size={10} />}
              {trend.direction === 'down' && <BsArrowDown size={10} />}
              {trend.direction === 'neutral' && '—'}
              {trend.direction !== 'neutral' && trend.value}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <h4 className="text-xl font-bold text-black dark:text-white truncate">{value}</h4>
          {badge && <span className="shrink-0">{badge}</span>}
        </div>
        {subValue && <p className="text-[10px] text-body dark:text-gray-400 mt-0.5">{subValue}</p>}
      </div>
    </div>
  </div>
);

const AppointmentItem = ({ date, title, advisor, type, status }: { date: string; title: string; advisor?: string; type?: string; status?: string }) => {
  const parsedDate = parseISO(date);
  const daysUntil = differenceInDays(parsedDate, new Date());
  const isPast = daysUntil < 0;
  const isToday = daysUntil === 0;

  return (
    <div className={`flex items-center gap-4 border-b border-stroke pb-4 last:border-0 dark:border-strokedark ${isPast ? 'opacity-60' : ''}`}>
      <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${isToday ? 'bg-primary/10 border-primary' : 'bg-meta-2 dark:bg-meta-4'} border border-stroke dark:border-strokedark`}>
        <span className="text-[10px] font-bold text-primary uppercase leading-none">{format(parsedDate, 'MMM')}</span>
        <span className="text-lg font-bold text-black dark:text-white">{format(parsedDate, 'd')}</span>
        {isToday && <span className="text-[8px] font-bold text-primary">Today</span>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-bold text-black dark:text-white truncate">{title}</h5>
          {status && (
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
              status === 'pending' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' :
              status === 'confirmed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
              'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-400'
            }`}>
              {status}
            </span>
          )}
        </div>
        <p className="text-[10px] text-body dark:text-gray-500 truncate flex items-center gap-2">
          <span>Adv: {advisor || 'N/A'}</span>
          <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
          <span className="text-primary font-medium">{type || 'Routine'}</span>
          {!isPast && !isToday && (
            <span className="text-[10px] text-meta-3 font-medium">
              in {daysUntil} day{daysUntil !== 1 ? 's' : ''}
            </span>
          )}
        </p>
      </div>
    </div>
  );
};

const SkeletonLoader = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-8 w-1/3 rounded bg-gray-200 dark:bg-meta-4" />
    <div className="grid grid-cols-3 gap-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="h-24 rounded-2xl bg-gray-200 dark:bg-meta-4" />
      ))}
    </div>
    <div className="h-64 rounded-2xl bg-gray-200 dark:bg-meta-4" />
  </div>
);

// --- Main Component ---
const ParentDashboardHome = () => {
  const navigate = useNavigate();

  // State
  const [loading, setLoading] = useState(true);
  const [childDetailsLoading, setChildDetailsLoading] = useState(false);
  const [parentProfile, setParentProfile] = useState<any>(null);
  const [children, setChildren] = useState<Child[]>([]);
  const [activeChildIndex, setActiveChildIndex] = useState(0);
  const [latestMeasurement, setLatestMeasurement] = useState<Measurement | null>(null);
  const [measurementHistory, setMeasurementHistory] = useState<Measurement[]>([]);
  const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);
  const [isChildSelectorOpen, setIsChildSelectorOpen] = useState(false);

  // Refs for cancellation and mount protection
  const mountedRef = useRef(true);
  const currentRequestIdRef = useRef(0);

  const currentChild = children[activeChildIndex];

  // --- Fetch Dashboard Base Data ---
  const fetchDashboardData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (mountedRef.current) {
          toast.error('You must be logged in.');
        }
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, province, district, sector')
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
        setChildren(childrenData || []);
        // Reset active index if current index is out of bounds after refetch
        setActiveChildIndex(prev => (prev >= (childrenData?.length || 0) ? 0 : prev));
      }
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      if (mountedRef.current) {
        toast.error('Failed to load dashboard data: ' + (error.message || 'Unknown error'));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // --- Fetch Child Specific Details ---
  const fetchChildDetails = useCallback(async (childId: string) => {
    const requestId = ++currentRequestIdRef.current;
    setChildDetailsLoading(true);
    try {
      // Fetch latest measurements
      const { data: measurements, error: measureError } = await supabase
        .from('measurements')
        .select('*')
        .eq('child_id', childId)
        .order('recorded_at', { ascending: false });

      if (measureError) throw measureError;

      // Fetch next appointment
      const { data: appointments, error: apptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('child_id', childId)
        .gte('scheduled_date', new Date().toISOString().split('T')[0])
        .order('scheduled_date', { ascending: true })
        .limit(1);

      if (apptError) throw apptError;

      // Check if this request is still the latest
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

  // --- Effects ---
  useEffect(() => {
    mountedRef.current = true;
    fetchDashboardData();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (children.length > 0 && currentChild) {
      fetchChildDetails(currentChild.id);
    } else if (children.length === 0) {
      // Clear child-specific state when no children exist
      setLatestMeasurement(null);
      setMeasurementHistory([]);
      setNextAppointment(null);
    }
  }, [activeChildIndex, children, currentChild, fetchChildDetails]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('parent_dashboard_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, () => {
        fetchDashboardData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, (payload) => {
        // Only refetch if the changed measurement belongs to the current child
        if (currentChild && payload.new && (payload.new as any).child_id === currentChild.id) {
          fetchChildDetails(currentChild.id);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchDashboardData, fetchChildDetails, currentChild]);

  // --- Chart Data ---
  const chartData = useMemo(() => {
    if (measurementHistory.length === 0) return [];
    return measurementHistory
      .slice(0, 6)
      .reverse()
      .map(m => ({
        month: format(parseISO(m.recorded_at), 'MMM d'),
        children: m.weight || 0,
        families: m.height || 0,
        advisors: 0, // Placeholder – can be removed if not needed
      }));
  }, [measurementHistory]);

  // --- Helpers ---
  const getStatusColor = (status?: NutritionStatus) => {
    if (!status || status === 'PENDING') return 'text-gray-400 bg-gray-100 dark:bg-gray-800/50';
    if (status === 'SAM') return 'text-red-500 bg-red-100 dark:bg-red-900/20';
    if (status === 'MAM') return 'text-orange-500 bg-orange-100 dark:bg-orange-900/20';
    return 'text-green-500 bg-green-100 dark:bg-green-900/20';
  };

  const getStatusBadge = (status?: NutritionStatus) => {
    const color = getStatusColor(status);
    return (
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>
        {status || 'Pending'}
      </span>
    );
  };

  const unifiedCardClass = "rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">

      {/* Header Section */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-sm dark:border-strokedark dark:from-boxdark dark:via-boxdark dark:to-slate-900 md:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-900/20" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-blue-300 flex items-center justify-center text-2xl font-bold text-white shadow-lg ring-2 ring-white dark:ring-boxdark">
              {parentProfile?.full_name?.[0] || 'P'}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl flex items-center gap-3">
                Welcome back, {parentProfile?.full_name?.split(' ')[0] || 'Parent'} 👋
                <span className="hidden sm:inline-flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <BsPersonCircle /> {parentProfile?.sector || 'N/A'} Sector
                </span>
                <span className="hidden sm:inline">•</span>
                <span>{children.length} Child{children.length !== 1 ? 'ren' : ''} registered</span>
              </p>
            </div>
          </div>

          <div className="relative z-10 w-full sm:w-auto flex items-center gap-2">
            <div className="sm:hidden flex-1">
              <button
                onClick={() => setIsChildSelectorOpen(!isChildSelectorOpen)}
                className="flex w-full items-center justify-between rounded-lg border border-stroke bg-white px-4 py-3 text-sm font-medium text-black dark:border-strokedark dark:bg-boxdark dark:text-white shadow-sm"
                aria-expanded={isChildSelectorOpen}
              >
                <span>Viewing: <span className="text-primary font-bold">{currentChild?.first_name || 'No child'}</span></span>
                {isChildSelectorOpen ? <BsChevronUp /> : <BsChevronDown />}
              </button>
              {isChildSelectorOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-lg border border-stroke bg-white p-2 shadow-lg dark:border-strokedark dark:bg-boxdark z-20">
                  {children.map((child, i) => (
                    <button
                      key={child.id}
                      onClick={() => { setActiveChildIndex(i); setIsChildSelectorOpen(false); }}
                      className={`block w-full rounded-md px-4 py-2 text-left text-sm font-medium transition-colors ${activeChildIndex === i ? 'bg-primary text-white' : 'text-black dark:text-white hover:bg-gray-100 dark:hover:bg-meta-4'}`}
                    >
                      {child.first_name} {child.last_name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden sm:flex flex-wrap gap-2 border border-stroke dark:border-strokedark rounded-lg p-1 bg-white dark:bg-boxdark shadow-sm">
              {children.map((child, i) => (
                <button
                  key={child.id}
                  onClick={() => setActiveChildIndex(i)}
                  className={`rounded-md px-4 py-1.5 text-sm font-bold transition-all ${activeChildIndex === i
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-black dark:text-white hover:bg-gray-100 dark:hover:bg-meta-4'
                    }`}
                >
                  {child.first_name}
                </button>
              ))}
            </div>

            <button
              onClick={() => navigate('/parent/add-child')}
              className="hidden sm:flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-all hover:bg-primary hover:text-white"
            >
              <BsPlusCircle size={16} />
              <span className="hidden lg:inline">Add Child</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      {childDetailsLoading && !loading ? (
        <SkeletonLoader />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={<BsGraphUp size={22} />}
              color="text-primary"
              label="Nutrition Status"
              value={latestMeasurement?.status || "Pending"}
              subValue={`Last recorded ${latestMeasurement ? formatDistanceToNow(parseISO(latestMeasurement.recorded_at), { addSuffix: true }) : 'Never'}`}
              badge={getStatusBadge(latestMeasurement?.status)}
              trend={latestMeasurement?.status === 'SAM' ? { value: 0, direction: 'down' } : { value: 0, direction: 'neutral' }}
            />

            <StatCard
              icon={<BsCalendar2Check size={22} />}
              color="text-meta-3"
              label="Next Visit"
              value={nextAppointment ? format(parseISO(nextAppointment.scheduled_date), 'MMM d, yyyy') : 'Not Scheduled'}
              subValue={nextAppointment ? `${differenceInDays(parseISO(nextAppointment.scheduled_date), new Date())} days from now` : ''}
              badge={nextAppointment ? (
                <span className="inline-flex items-center rounded-full bg-meta-3/10 px-2 py-0.5 text-[10px] font-semibold text-meta-3">
                  Upcoming
                </span>
              ) : null}
            />

            <StatCard
              icon={<BsHeartPulse size={22} />}
              color="text-meta-5"
              label="Latest Readings"
              value={`${latestMeasurement?.weight || 0}kg / ${latestMeasurement?.height || 0}cm`}
              subValue={latestMeasurement ? `MUAC: ${latestMeasurement.muac || 'N/A'}cm` : ''}
              trend={latestMeasurement ? { value: 0, direction: 'neutral' } : undefined}
            />
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Growth Progress Chart */}
            <div className={`${unifiedCardClass} col-span-1 xl:col-span-8`}>
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-black dark:text-white">Growth Trends</h3>
                  <p className="text-xs text-body dark:text-gray-400">Tracking {currentChild?.first_name}'s development over time</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => navigate('/parent/wellness-ai', { state: { childId: currentChild?.id } })}
                    className="group relative flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-md transition-all hover:shadow-lg hover:scale-[1.02]"
                  >
                    <BsStars className="animate-pulse" size={16} />
                    <span className="hidden sm:inline">Consult AI</span>
                  </button>

                  <select className="rounded-md border border-stroke bg-transparent px-3 py-2 text-sm font-medium outline-none text-primary cursor-pointer dark:border-strokedark dark:text-primary focus:border-primary">
                    <option>Weight (kg)</option>
                    <option>Height (cm)</option>
                  </select>
                </div>
              </div>

              <div className="h-[240px] sm:h-[300px]">
                {chartData.length > 0 ? (
                  <RegistrationChart data={chartData} loading={false} />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-stroke text-body italic dark:border-strokedark">
                    <BsInfoCircle className="text-3xl text-gray-300 dark:text-gray-600" />
                    <p className="mt-2 font-medium">No measurement history</p>
                    <p className="text-xs">Visit a health facility to record the first reading.</p>
                    <button
                      onClick={() => navigate(`/parent/add-measurement?childId=${currentChild?.id}`)}
                      className="mt-3 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-colors"
                    >
                      + Record Measurement
                    </button>
                  </div>
                )}
              </div>

              {chartData.length > 0 && (
                <div className="mt-4 text-right">
                  <button
                    onClick={() => navigate(`/parent/measurements?childId=${currentChild?.id}`)}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    View Full History →
                  </button>
                </div>
              )}
            </div>

            {/* Upcoming Visits Sidebar */}
            <div className={`${unifiedCardClass} col-span-1 xl:col-span-4 h-full flex flex-col`}>
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold text-black dark:text-white">Upcoming Visits</h3>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                  {nextAppointment ? '1 Upcoming' : 'None'}
                </span>
              </div>

              <div className="flex flex-col gap-4 flex-grow">
                {nextAppointment ? (
                  <AppointmentItem
                    date={nextAppointment.scheduled_date}
                    title={nextAppointment.title}
                    advisor={nextAppointment.advisor_name}
                    type={nextAppointment.type}
                    status={nextAppointment.status}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-body dark:text-gray-500 text-sm bg-gray-50 dark:bg-meta-4 rounded-lg">
                    <BsCalendar2Check className="text-4xl text-gray-300 dark:text-gray-600 mb-2" />
                    <p className="font-medium">No upcoming visits scheduled.</p>
                    <p className="text-xs">Request an appointment to continue care.</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => navigate('/parent/appointments')}
                className="group mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-blue-600 p-3.5 font-medium text-white shadow-md transition-all hover:shadow-lg hover:scale-[1.02]"
              >
                Request Appointment
                <BsArrowRight className="transition-transform group-hover:translate-x-1" size={18} />
              </button>
            </div>
          </div>

          <div className="text-center text-[10px] text-gray-400 dark:text-gray-500 mt-2">
            Last updated: {format(new Date(), 'MMM d, yyyy h:mm a')}
          </div>
        </>
      )}
    </div>
  );
};

export default ParentDashboardHome;