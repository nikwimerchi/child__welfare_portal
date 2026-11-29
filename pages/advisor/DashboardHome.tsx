import { useEffect, useState, useCallback } from 'react';
import RegistrationChart from '../../src/components/RegistrationChart';
import {
  BsPeople,
  BsExclamationTriangle,
  BsCalendarCheck,
  BsArrowUpRight,
  BsClockHistory,
  BsArrowRight,
  BsArrowRepeat,
  BsPlus,
  BsCalendar2Week
} from 'react-icons/bs';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';
import { formatDistanceToNow, parseISO } from 'date-fns';

interface Child {
  id: string;
  created_at: string;
  sector: string;
  first_name: string;
  last_name: string;
  village: string;
}

interface Measurement {
  child_id: string;
  status: string | null;
  recorded_at: string;
}

interface ChartData {
  month: string;
  advisors: number;
  families: number;
  children: number;
}

const AdvisorDashboardHome = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, atRisk: 0, overdue: 0, newThisWeek: 0 });
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [recentChildren, setRecentChildren] = useState<(Child & { status: string | null })[]>([]);
  const [chartRange, setChartRange] = useState(6);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      let childrenQuery = supabase.from('children').select('id, created_at, sector, first_name, last_name, village');

      // Restrict to Advisor's Village or Sector
      if (profile?.village) {
        childrenQuery = childrenQuery.eq('village', profile.village);
      } else if (profile?.sector) {
        childrenQuery = childrenQuery.eq('sector', profile.sector);
      }

      const { data: children, error: childrenError } = await childrenQuery;
      if (childrenError) throw childrenError;
      const childrenList = (children || []) as Child[];

      const childIds = childrenList.map(c => c.id);
      let measurements: Measurement[] = [];

      if (childIds.length > 0) {
        const { data: mData, error: mError } = await supabase
          .from('measurements')
          .select('child_id, status, recorded_at')
          .in('child_id', childIds)
          .order('recorded_at', { ascending: false });

        if (mError) throw mError;
        measurements = (mData || []) as Measurement[];
      }

      const latestMap = new Map<string, Measurement>();
      measurements.forEach(m => {
        if (!latestMap.has(m.child_id)) latestMap.set(m.child_id, m);
      });

      const total = childrenList.length;
      const atRisk = [...latestMap.values()].filter(m =>
        ['SAM', 'MAM', 'Red', 'Yellow'].includes(m.status || '')
      ).length;

      const OVERDUE_DAYS = 90;
      const now = Date.now();
      const overdue = childrenList.filter(child => {
        const last = latestMap.get(child.id);
        if (!last) return true;
        const daysSince = (now - new Date(last.recorded_at).getTime()) / (1000 * 60 * 60 * 24);
        return daysSince > OVERDUE_DAYS;
      }).length;

      const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
      const newThisWeek = childrenList.filter(c => new Date(c.created_at).getTime() >= weekAgo).length;

      setStats({ total, atRisk, overdue, newThisWeek });

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const months = Array.from({ length: chartRange }, (_, i) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - (chartRange - 1 - i));
        return { month: monthNames[d.getMonth()], year: d.getFullYear(), monthIndex: d.getMonth() };
      });

      const chart: ChartData[] = months.map(({ month, year, monthIndex }) => ({
        month,
        advisors: 0,
        families: 0,
        children: childrenList.filter(child => {
          const d = new Date(child.created_at);
          return d.getFullYear() === year && d.getMonth() === monthIndex;
        }).length,
      }));
      setChartData(chart);

      const sorted = [...childrenList].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const recent = sorted.slice(0, 5).map(child => ({
        ...child,
        status: latestMap.get(child.id)?.status || null
      }));
      setRecentChildren(recent);

    } catch (error) {
      console.error('Error loading advisor dashboard:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [profile?.village, profile?.sector, chartRange]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const getStatusBadge = (status: string | null) => {
    if (!status) return <span className="rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-[10px] font-bold text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">No data</span>;
    const isHealthy = ['Normal', 'Green', 'NORMAL'].includes(status);
    const isAtRisk = ['SAM', 'MAM', 'Red', 'Yellow'].includes(status);
    if (isHealthy) return <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-800/30 dark:bg-emerald-900/20 dark:text-emerald-400">Healthy</span>;
    if (isAtRisk) return <span className="rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-400">At Risk</span>;
    return <span className="rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-[10px] font-bold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">{status}</span>;
  };

  const statCards = [
    { label: 'Total Children', value: stats.total, icon: BsPeople, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800/30', desc: profile?.village || profile?.sector || 'All assigned records' },
    { label: 'At Risk', value: stats.atRisk, icon: BsExclamationTriangle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800/30', desc: 'Needs follow-up' },
    { label: 'Overdue Checkups', value: stats.overdue, icon: BsCalendarCheck, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800/30', desc: '> 90 days old' },
    { label: 'New This Week', value: stats.newThisWeek, icon: BsArrowUpRight, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800/30', desc: 'Recent registrations' },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      <div className="relative mb-6 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-sm dark:border-strokedark dark:from-boxdark dark:via-boxdark dark:to-slate-900 md:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-900/20" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">Advisor Workspace</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white md:text-3xl">
              Welcome back, {profile?.full_name?.split(' ')[0] || 'Advisor'} 👋
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-gray-400">
              Overview of parents and children in {profile?.village || profile?.sector || 'your assigned area'}.
            </p>
          </div>
          <div className="relative grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-5">
            <button
              onClick={loadDashboard}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 disabled:opacity-50"
            >
              <BsArrowRepeat className={`${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={() => navigate('/advisor/parents')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-emerald-200 bg-white px-3 py-2.5 text-sm font-semibold text-emerald-600 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-emerald-50 dark:border-emerald-800/40 dark:bg-boxdark dark:text-emerald-400 dark:hover:bg-emerald-900/20"
            >
              <BsPeople size={18} />
              Parents
            </button>
            <button
              onClick={() => navigate('/advisor/children')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-blue-200 bg-white px-3 py-2.5 text-sm font-semibold text-blue-600 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-blue-50 dark:border-blue-800/40 dark:bg-boxdark dark:text-blue-400 dark:hover:bg-blue-900/20"
            >
              <BsPeople size={18} />
              Children
            </button>
            <button
              onClick={() => navigate('/advisor/measurements')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-primary/30 bg-white px-3 py-2.5 text-sm font-semibold text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/5 dark:border-primary/40 dark:bg-boxdark dark:text-primary/80 dark:hover:bg-primary/10"
            >
              <BsPlus size={18} />
              Records
            </button>
            <button
              onClick={() => navigate('/advisor/appointments')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-purple-200 bg-white px-3 py-2.5 text-sm font-semibold text-purple-600 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-purple-50 dark:border-purple-800/40 dark:bg-boxdark dark:text-purple-400 dark:hover:bg-purple-900/20"
            >
              <BsCalendar2Week size={18} />
              Appts
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 xl:grid-cols-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className={`group rounded-2xl border ${card.border} bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:bg-boxdark md:p-6`}
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.bg} ${card.color} transition-transform duration-300 group-hover:scale-110`}>
                <Icon size={24} />
              </div>
              <div className="mt-3">
                <h4 className="text-2xl font-bold text-black dark:text-white">
                  {loading ? '...' : card.value}
                </h4>
                <span className="block text-sm font-medium text-gray-500 dark:text-gray-400">
                  {card.label}
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {card.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-black dark:text-white">Growth Trend</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Registration volume over time</p>
              </div>
              <select
                value={chartRange}
                onChange={(e) => setChartRange(Number(e.target.value))}
                className="rounded-lg border border-stroke bg-gray-50 px-3 py-1.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
              >
                <option value={4}>Last 4 Months</option>
                <option value={6}>Last 6 Months</option>
                <option value={12}>Last Year</option>
              </select>
            </div>
            {loading ? (
              <div className="flex h-64 items-center justify-center text-gray-500">Loading chart...</div>
            ) : (
              <RegistrationChart data={chartData} loading={false} />
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-black dark:text-white">Recent Children</h3>
              <button
                onClick={() => navigate('/advisor/children')}
                className="flex items-center gap-1 text-sm text-primary transition-colors hover:text-primary/80"
              >
                View All <BsArrowRight size={14} />
              </button>
            </div>
            <div className="flex-1 space-y-3">
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
                </div>
              ) : recentChildren.length === 0 ? (
                <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-8">No recent children</div>
              ) : (
                recentChildren.map((child) => (
                  <div
                    key={child.id}
                    onClick={() => navigate(`/advisor/children/view/${child.id}`)}
                    className="group flex cursor-pointer items-center justify-between border-b border-stroke pb-3 last:border-0 hover:bg-gray-50 dark:border-strokedark dark:hover:bg-boxdark-2 p-2 rounded-lg transition-all"
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="font-medium text-sm text-black dark:text-white truncate">
                        {child.first_name} {child.last_name}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400">
                        <span>{child.village || child.sector}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <BsClockHistory size={10} /> {formatDistanceToNow(parseISO(child.created_at), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    {getStatusBadge(child.status)}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvisorDashboardHome;