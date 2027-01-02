/* src/pages/admin/MeasurementsPage.tsx */
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../utils/supabaseClient';
import {
  BsSearch, BsX, BsFilter, BsArrowUpRight, BsArrowDownRight, BsDash,
  BsInfoCircle, BsClock, BsEye, BsChevronDown, BsChevronUp, BsChevronLeft,
  BsChevronRight, BsPersonCircle, BsHeartPulse, BsArrowRepeat,
  BsExclamationCircle, BsCheckCircle, BsExclamationTriangle, BsPlusCircle
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { GrowthChart } from '../../src/components/Charts/GrowthChart';

// ─── Types ───────────────────────────────────────────────
interface ExtendedChild {
  id: string;
  first_name: string;
  last_name: string;
  sector: string;
  district?: string;
  village?: string;
  sex: 'M' | 'F';
  age_months: number;
  dob: string;
}

interface GrowthTrend {
  deltaZ: number;
  direction: 'up' | 'down' | 'stable';
  color: string;
  label: string;
}

interface JoinedMeasurement {
  id: string;
  child_id: string;
  weight: number;
  height: number;
  muac: number;
  whz_score: number;
  waz_score: number;
  haz_score: number;
  bmi: number;
  bmi_z_score?: number;
  status?: string;
  recorded_at: string;
  age_months: number;
  fullHistory: any[];
  trend: GrowthTrend;
  children: ExtendedChild;
}

type TriageFilter = 'ALL' | 'SAM' | 'MAM' | 'NORMAL' | 'OTHER';

// Over-5 classifications produced by the assessment form
const OTHER_STATUSES = ['SEVERE_THINNESS', 'THINNESS', 'OVERWEIGHT', 'OBESE'];

const FETCH_PAGE_SIZE = 1000;

// ─── Helpers ─────────────────────────────────────────────
/** Z-score used for the trend: WHZ for under-5s, BMI-for-age for older children. */
const trendZ = (m: any): number =>
  (m.age_months ?? 0) >= 60 ? (m.bmi_z_score || 0) : (m.whz_score || 0);

const calculateTrend = (current: any, previous: any | null): GrowthTrend => {
  if (!previous) {
    return { deltaZ: 0, direction: 'stable', color: 'text-gray-400', label: 'First' };
  }
  const deltaZ = trendZ(current) - trendZ(previous);
  const direction = deltaZ > 0.1 ? 'up' : deltaZ < -0.1 ? 'down' : 'stable';
  const color = direction === 'up' ? 'text-green-500' : direction === 'down' ? 'text-red-500' : 'text-gray-400';
  const label = direction === 'up' ? 'Improving' : direction === 'down' ? 'Declining' : 'Stable';
  return { deltaZ, direction, color, label };
};

const STATUS_STYLES: Record<string, { label: string; style: string }> = {
  SAM: { label: 'SAM', style: 'text-red-500 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400' },
  SEVERE_THINNESS: { label: 'Severe Thinness', style: 'text-red-500 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400' },
  MAM: { label: 'MAM', style: 'text-orange-500 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/30 dark:text-orange-400' },
  THINNESS: { label: 'Thinness', style: 'text-orange-500 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/30 dark:text-orange-400' },
  NORMAL: { label: 'Normal', style: 'text-green-500 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800/30 dark:text-green-400' },
  OVERWEIGHT: { label: 'Overweight', style: 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800/30 dark:text-yellow-400' },
  OBESE: { label: 'Obese', style: 'text-red-500 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400' },
};

const StatusBadge = ({ status }: { status?: string }) => {
  const entry = status ? STATUS_STYLES[status] : undefined;
  const style = entry?.style || 'text-gray-500 bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:border-gray-700 dark:text-gray-400';
  const label = entry?.label || 'Pending';

  const icon =
    status === 'SAM' || status === 'SEVERE_THINNESS' ? <BsExclamationTriangle className="mr-1" size={10} /> :
      status === 'MAM' || status === 'THINNESS' ? <BsClock className="mr-1" size={10} /> :
        status === 'NORMAL' ? <BsCheckCircle className="mr-1" size={10} /> : null;

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-black ${style}`}>
      {icon}
      {label}
    </span>
  );
};

const getColorClasses = (color: string) => {
  const colors: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
    blue: { bg: 'bg-blue-100', text: 'text-blue-600', darkBg: 'dark:bg-blue-900/20', darkText: 'dark:text-blue-400' },
    green: { bg: 'bg-green-100', text: 'text-green-600', darkBg: 'dark:bg-green-900/20', darkText: 'dark:text-green-400' },
    orange: { bg: 'bg-orange-100', text: 'text-orange-600', darkBg: 'dark:bg-orange-900/20', darkText: 'dark:text-orange-400' },
    red: { bg: 'bg-red-100', text: 'text-red-600', darkBg: 'dark:bg-red-900/20', darkText: 'dark:text-red-400' },
    purple: { bg: 'bg-purple-100', text: 'text-purple-600', darkBg: 'dark:bg-purple-900/20', darkText: 'dark:text-purple-400' },
    gray: { bg: 'bg-gray-100', text: 'text-gray-600', darkBg: 'dark:bg-gray-800', darkText: 'dark:text-gray-400' },
  };
  return colors[color] || colors.blue;
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString();
};

const getTrendIcon = (trend: GrowthTrend) => {
  if (trend.deltaZ > 0.1) return <BsArrowUpRight className="text-green-500" />;
  if (trend.deltaZ < -0.1) return <BsArrowDownRight className="text-red-500" />;
  return <BsDash className="text-gray-400" />;
};

// ─── Component ───────────────────────────────────────────
const MeasurementsPage = () => {
  const navigate = useNavigate();

  const [data, setData] = useState<JoinedMeasurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<TriageFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [viewingChildId, setViewingChildId] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'weight' | 'height'>('weight');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [, setTick] = useState(0);

  const itemsPerPage = 10;
  const chartRef = useRef<HTMLDivElement>(null);
  const channelNameRef = useRef(`measurement_changes_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  // ─── Fetch ─────────────────────────────────────────────
  const fetchTriage = useCallback(async (showToast = false, silent = false) => {
    if (!silent) setLoading(true);

    try {
      // Supabase caps a single response (1000 rows by default), so read everything in pages.
      let rawData: any[] = [];
      let from = 0;
      while (true) {
        const { data: page, error } = await supabase
          .from('measurements')
          .select(`
            *,
            children (
              id, first_name, last_name, sector, district, village, sex, age_months, dob
            )
          `)
          .order('recorded_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, from + FETCH_PAGE_SIZE - 1);

        if (error) throw error;
        rawData = rawData.concat(page || []);
        if (!page || page.length < FETCH_PAGE_SIZE) break;
        from += FETCH_PAGE_SIZE;
      }

      if (rawData.length === 0) {
        setData([]);
        setLastUpdated(new Date());
        if (showToast) {
          toast('No measurements found.', { icon: '📊', duration: 5000 });
        }
        return;
      }

      const grouped = rawData.reduce((acc: Record<string, any[]>, curr: any) => {
        if (!acc[curr.child_id]) acc[curr.child_id] = [];
        acc[curr.child_id].push(curr);
        return acc;
      }, {});

      const processed = Object.values(grouped).map((history: any[]) => {
        const sortedHistory = [...history].sort(
          (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
        );
        const current = sortedHistory[sortedHistory.length - 1];
        const previous = sortedHistory.length > 1 ? sortedHistory[sortedHistory.length - 2] : null;

        return {
          ...current,
          fullHistory: sortedHistory,
          trend: calculateTrend(current, previous),
        } as JoinedMeasurement;
      });

      // Most recently checked first
      processed.sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());

      setData(processed);
      setLastUpdated(new Date());

      if (showToast) toast.success(`Loaded ${processed.length} child records`);
    } catch (err: any) {
      console.error('Error fetching measurements:', err);
      toast.error('Failed to load measurements: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTriage();

    // Realtime: refetch quietly (debounced) when measurements change
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase
      .channel(channelNameRef.current)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, () => {
        if (refetchTimer) clearTimeout(refetchTimer);
        refetchTimer = setTimeout(() => fetchTriage(false, true), 500);
      })
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchTriage]);

  // Keep the "Updated … ago" text fresh
  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  // ─── Derived data ──────────────────────────────────────
  const stats = useMemo(() => ({
    total: data.length,
    normal: data.filter(d => d.status === 'NORMAL').length,
    mam: data.filter(d => d.status === 'MAM').length,
    sam: data.filter(d => d.status === 'SAM').length,
    other: data.filter(d => d.status && OTHER_STATUSES.includes(d.status)).length,
    pending: data.filter(d => !d.status || d.status === 'PENDING').length,
  }), [data]);

  const filteredData = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return data.filter(item => {
      const fullName = `${item.children?.first_name || ''} ${item.children?.last_name || ''}`.toLowerCase();
      const searchMatch = !term ||
        fullName.includes(term) ||
        (item.children?.sector || '').toLowerCase().includes(term) ||
        (item.children?.district || '').toLowerCase().includes(term) ||
        (item.children?.village || '').toLowerCase().includes(term);

      const statusMatch =
        filterStatus === 'ALL' ||
        (filterStatus === 'OTHER' ? !!item.status && OTHER_STATUSES.includes(item.status) : item.status === filterStatus);

      return searchMatch && statusMatch;
    });
  }, [data, searchTerm, filterStatus]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const paginatedData = useMemo(() => {
    const from = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(from, from + itemsPerPage);
  }, [filteredData, currentPage]);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, filterStatus]);

  useEffect(() => {
    if (currentPage > 1 && currentPage > totalPages) setCurrentPage(Math.max(1, totalPages));
  }, [currentPage, totalPages]);

  // History shown in the chart is derived from fresh data, so it updates with realtime changes
  const viewingChildHistory = useMemo(
    () => (viewingChildId ? data.find(d => d.child_id === viewingChildId)?.fullHistory || null : null),
    [data, viewingChildId]
  );

  // ─── Handlers ──────────────────────────────────────────
  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const handleViewHistory = (childId: string) => {
    setViewingChildId(childId);
    setTimeout(() => chartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const handleRecord = (childId: string) => {
    navigate(`/admin/measurements/add?child=${childId}`);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
  };

  const getLastUpdatedText = () => {
    if (!lastUpdated) return '';
    const diff = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    return `${Math.floor(diff / 3600)} hours ago`;
  };

  const hasActiveFilters = !!searchTerm || filterStatus !== 'ALL';

  const statCards = [
    { label: 'Total', value: stats.total, icon: BsHeartPulse, color: 'blue' },
    { label: 'Healthy', value: stats.normal, icon: BsCheckCircle, color: 'green' },
    { label: 'MAM', value: stats.mam, icon: BsClock, color: 'orange' },
    { label: 'SAM', value: stats.sam, icon: BsExclamationCircle, color: 'red' },
    { label: 'Other', value: stats.other, icon: BsExclamationTriangle, color: 'purple' },
    { label: 'Pending', value: stats.pending, icon: BsInfoCircle, color: 'gray' },
  ];

  const filterChips: { key: TriageFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'SAM', label: 'SAM' },
    { key: 'MAM', label: 'MAM' },
    { key: 'NORMAL', label: 'Normal' },
    { key: 'OTHER', label: 'Other' },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-3 dark:bg-transparent sm:p-4 md:p-6 2xl:p-10">

      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Measurements</h2>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={() => fetchTriage(true)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 sm:px-4 sm:py-2.5"
          >
            <BsArrowRepeat size={16} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => navigate('/admin/measurements/add')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
          >
            <BsPlusCircle size={16} className="sm:size-[20]" />
            <span className="hidden sm:inline">New Assessment</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {statCards.map((stat, index) => {
          const colors = getColorClasses(stat.color);
          const Icon = stat.icon;
          return (
            <div key={index} className="rounded-2xl border border-stroke bg-white p-3 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText} sm:h-10 sm:w-10`}>
                  <Icon size={16} className="sm:size-[20]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-lg font-bold text-black dark:text-white sm:text-2xl">{stat.value}</h4>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400 sm:text-sm">{stat.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search and Filter */}
      <div className="mb-4 rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 sm:left-4">
              <BsSearch size={14} className="sm:size-[18]" />
            </span>
            <input
              type="text"
              placeholder="Search by name, sector, district..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-stroke bg-gray-50 py-2 pl-9 pr-9 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white dark:placeholder-gray-400 sm:py-2.5 sm:pl-11"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
              >
                <BsX size={18} />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1 text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 sm:flex">
              <BsFilter size={14} /> Status:
            </span>
            {filterChips.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilterStatus(key)}
                className={`rounded-full border px-3 py-1 text-[10px] font-bold transition-colors sm:px-4 sm:text-xs ${filterStatus === key
                  ? 'border-primary bg-primary text-white'
                  : 'border-stroke bg-white text-gray-500 hover:border-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400'
                  }`}
              >
                {label}
              </button>
            ))}
            <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-primary transition-colors dark:text-gray-400 sm:text-sm">
              Clear All
            </button>
          </div>
        </div>
      </div>

      {/* Growth Chart */}
      {viewingChildHistory && viewingChildHistory.length > 0 && (
        <div ref={chartRef} className="mb-4 rounded-2xl border border-stroke bg-white p-4 shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-black dark:text-white sm:text-xl">
                {viewingChildHistory[0]?.children?.first_name || 'Child'}'s Growth Trajectory
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>{viewingChildHistory.length} measurements recorded</span>
                <span className="hidden sm:inline">•</span>
                <span className="flex items-center gap-1">
                  <span className="inline-flex h-2 w-2 rounded-full bg-primary"></span>
                  Age: {viewingChildHistory[0]?.children?.age_months || 0} months
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-boxdark-2 sm:p-1">
                {(['weight', 'height'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setChartMode(m)}
                    className={`rounded-md px-2 py-0.5 text-[8px] font-black uppercase transition-colors sm:px-3 sm:py-1 sm:text-[10px] ${chartMode === m
                      ? 'bg-white text-primary shadow dark:bg-boxdark'
                      : 'text-gray-500 dark:text-gray-400'
                      }`}
                  >
                    {m === 'weight' ? 'WAZ' : 'HAZ'}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setViewingChildId(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500 transition-colors dark:hover:bg-boxdark-2 sm:p-2"
              >
                <BsX size={24} />
              </button>
            </div>
          </div>
          <div className="h-[200px] sm:h-[300px]">
            <GrowthChart
              data={viewingChildHistory}
              mode={chartMode}
              sex={viewingChildHistory[0]?.children?.sex === 'M' ? 'male' : 'female'}
            />
          </div>
        </div>
      )}

      {/* Results count */}
      <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
        <span>
          Showing {paginatedData.length} of {filteredData.length} children
          {lastUpdated && <span className="ml-2 text-gray-400">• Updated {getLastUpdatedText()}</span>}
        </span>
        {loading && <span>Loading...</span>}
      </div>

      {/* MOBILE VIEW */}
      <div className="space-y-2 sm:hidden">
        {loading && data.length === 0 ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark animate-pulse">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-white/10"></div>
                <div className="flex-1">
                  <div className="h-4 w-24 rounded bg-gray-200 dark:bg-white/10"></div>
                  <div className="mt-1 h-3 w-16 rounded bg-gray-200 dark:bg-white/10"></div>
                </div>
              </div>
            </div>
          ))
        ) : paginatedData.length === 0 ? (
          <div className="rounded-lg border border-stroke bg-white p-6 text-center dark:border-strokedark dark:bg-boxdark">
            <BsInfoCircle className="mx-auto text-2xl text-gray-300 dark:text-gray-600" />
            <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">No measurements found</p>
          </div>
        ) : (
          paginatedData.map((item) => {
            const isExpanded = expandedRows.has(item.id);
            return (
              <div key={item.id} className="rounded-lg border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
                <div className="flex items-start gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <BsPersonCircle size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <button onClick={() => handleViewHistory(item.child_id)} className="max-w-full text-left">
                      <h5 className="truncate text-sm font-bold text-black dark:text-white">
                        {item.children?.first_name} {item.children?.last_name}
                      </h5>
                    </button>
                    <p className="text-[10px] uppercase text-gray-500 dark:text-gray-400">
                      {item.children?.sector || 'N/A'}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleRow(item.id)}
                    className="mt-0.5 rounded-lg p-0.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-boxdark-2"
                    aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <StatusBadge status={item.status} />
                  <div className={`flex items-center gap-1 font-bold ${item.trend?.color || 'text-gray-400'}`}>
                    {getTrendIcon(item.trend)}
                    <span>{Math.abs(item.trend?.deltaZ || 0).toFixed(2)}</span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-2 space-y-1.5 border-t border-gray-200 pt-2 dark:border-strokedark">
                    <p className="text-xs text-gray-600 dark:text-gray-300">
                      <span className="font-medium">Village:</span> {item.children?.village || 'N/A'}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-300">
                      <span className="font-medium">Age:</span> {item.children?.age_months || 0} months
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500">
                      Last recorded: {item.recorded_at ? formatDate(item.recorded_at) : 'N/A'}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500">
                      {(item.age_months ?? 0) >= 60
                        ? `BAZ: ${item.bmi_z_score != null ? Number(item.bmi_z_score).toFixed(2) : 'N/A'}`
                        : `WHZ: ${item.whz_score != null ? Number(item.whz_score).toFixed(2) : 'N/A'}`}
                    </p>
                    <div className="flex gap-1.5 pt-1.5">
                      <button
                        onClick={() => handleRecord(item.child_id)}
                        className="flex-1 rounded-lg border border-primary py-1.5 text-xs font-medium text-primary hover:bg-primary hover:text-white transition-colors"
                      >
                        Record
                      </button>
                      <button
                        onClick={() => handleViewHistory(item.child_id)}
                        className="flex-1 rounded-lg bg-blue-500/10 py-1.5 text-xs font-medium text-blue-500 hover:bg-blue-500/20 transition-colors"
                      >
                        History
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* DESKTOP VIEW */}
      <div className="hidden rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark sm:block">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-50 dark:bg-boxdark-2">
                <th className="py-3 px-4 text-left text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Child</th>
                <th className="py-3 px-4 text-center text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Status</th>
                <th className="py-3 px-4 text-center text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Trend</th>
                <th className="py-3 px-4 text-center text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Last Checked</th>
                <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-strokedark">
              {loading && data.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3 px-4"><div className="h-10 w-40 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="mx-auto h-8 w-20 rounded-full bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="mx-auto h-8 w-16 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="mx-auto h-8 w-24 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                    <td className="py-3 px-4"><div className="ml-auto h-10 w-24 rounded-lg bg-gray-200 dark:bg-white/10"></div></td>
                  </tr>
                ))
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <BsInfoCircle className="text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="font-medium text-gray-500 dark:text-gray-400">No measurements found</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {hasActiveFilters ? 'Try adjusting your search or filters' : 'Click "New Assessment" to record the first measurement'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => (
                  <tr key={item.id} className="group hover:bg-gray-50 dark:hover:bg-boxdark-2 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleViewHistory(item.child_id)}
                        className="flex items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                          <BsPersonCircle size={22} />
                        </div>
                        <div className="min-w-0">
                          <h5 className="truncate font-bold text-black transition-colors group-hover:text-primary dark:text-white">
                            {item.children?.first_name} {item.children?.last_name}
                          </h5>
                          <p className="text-[10px] uppercase text-gray-500 dark:text-gray-400">
                            {item.children?.sector || 'N/A'}
                          </p>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <StatusBadge status={item.status} />
                        {(item.status === 'SAM' || item.status === 'SEVERE_THINNESS') && (
                          <span className="flex animate-pulse items-center gap-1 text-[8px] font-bold text-red-500">
                            <BsExclamationTriangle size={10} /> URGENT
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className={`inline-flex items-center gap-1 text-sm font-bold ${item.trend?.color || 'text-gray-400'}`}>
                        {getTrendIcon(item.trend)}
                        <span>{Math.abs(item.trend?.deltaZ || 0).toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center text-xs text-gray-500 dark:text-gray-400">
                      {item.recorded_at ? formatDate(item.recorded_at) : 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleRecord(item.child_id)}
                          className="rounded-lg border border-primary px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                        >
                          Record
                        </button>
                        <button
                          onClick={() => handleViewHistory(item.child_id)}
                          className="rounded-lg border border-stroke px-3 py-1.5 text-gray-500 hover:bg-gray-50 hover:text-primary transition-colors dark:border-strokedark dark:text-gray-400 dark:hover:bg-gray-800"
                          aria-label="View growth history"
                        >
                          <BsEye size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
            {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} children
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <BsChevronLeft size={16} />
            </button>
            {[...Array(Math.min(totalPages, 5))].map((_, i) => {
              let pageNum;
              if (totalPages <= 5) pageNum = i + 1;
              else if (currentPage <= 3) pageNum = i + 1;
              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = currentPage - 2 + i;

              return (
                <button
                  key={i}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`rounded-lg px-3 py-1 text-sm transition-colors ${currentPage === pageNum
                    ? 'bg-primary text-white'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                    }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <BsChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MeasurementsPage;