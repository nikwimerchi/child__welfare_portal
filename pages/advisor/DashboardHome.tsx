/* src/pages/advisor/DashboardHome.tsx */
import { useEffect, useState } from 'react';
import RegistrationChart from '../../src/components/RegistrationChart';
import {
  BsPeople,
  BsExclamationTriangle,
  BsCalendarCheck,
  BsArrowUpRight,
  BsClockHistory
} from 'react-icons/bs';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';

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

interface Stat {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
  color: string;
  bgGradient: string;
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
  const [stats, setStats] = useState<Stat[]>([
    { title: 'Total Children', value: '0', icon: <BsPeople size={24} />, trend: 'Loading...', color: 'text-white', bgGradient: 'from-blue-500 to-blue-600' },
    { title: 'At Risk', value: '0', icon: <BsExclamationTriangle size={24} />, trend: 'Needs follow-up', color: 'text-white', bgGradient: 'from-red-500 to-red-600' },
    { title: 'Overdue Checkups', value: '0', icon: <BsCalendarCheck size={24} />, trend: 'No recent assessment', color: 'text-white', bgGradient: 'from-amber-500 to-amber-600' },
    { title: 'New This Week', value: '0', icon: <BsArrowUpRight size={24} />, trend: 'Recent registrations', color: 'text-white', bgGradient: 'from-emerald-500 to-emerald-600' },
  ]);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [recentChildren, setRecentChildren] = useState<(Child & { status: string | null })[]>([]);
  const [chartRange, setChartRange] = useState(6);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const sector = typeof profile?.sector === 'string' ? profile.sector.trim() : '';

        let childrenQuery = supabase.from('children').select('id, created_at, sector, first_name, last_name, village');
        if (sector) childrenQuery = childrenQuery.eq('sector', sector);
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

        setStats([
          { title: 'Total Children', value: String(total), icon: <BsPeople size={24} />, trend: sector || 'All assigned records', color: 'text-white', bgGradient: 'from-blue-500 to-blue-600' },
          { title: 'At Risk', value: String(atRisk), icon: <BsExclamationTriangle size={24} />, trend: 'Needs follow-up', color: 'text-white', bgGradient: 'from-red-500 to-red-600' },
          { title: 'Overdue Checkups', value: String(overdue), icon: <BsCalendarCheck size={24} />, trend: `> ${OVERDUE_DAYS} days old`, color: 'text-white', bgGradient: 'from-amber-500 to-amber-600' },
          { title: 'New This Week', value: String(newThisWeek), icon: <BsArrowUpRight size={24} />, trend: 'Recent registrations', color: 'text-white', bgGradient: 'from-emerald-500 to-emerald-600' },
        ]);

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

        // Enrich recent children with their latest status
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
    };

    loadDashboard();
  }, [profile?.sector, chartRange]);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  const getStatusBadge = (status: string | null) => {
    if (!status) return <span className="text-xs text-gray-400">No data</span>;
    const isHealthy = ['Normal', 'Green'].includes(status);
    const isAtRisk = ['SAM', 'MAM', 'Red', 'Yellow'].includes(status);
    if (isHealthy) return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Healthy</span>;
    if (isAtRisk) return <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">At Risk</span>;
    return <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{status}</span>;
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${stat.bgGradient} p-6 shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-xl`}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-white/80">{stat.title}</p>
                <p className="text-3xl font-bold text-white">{stat.value}</p>
                <p className="text-xs text-white/70">{stat.trend}</p>
              </div>
              <div className="rounded-full bg-white/20 p-3 text-white backdrop-blur-sm">
                {stat.icon}
              </div>
            </div>
            {/* Decorative circle */}
            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/10"></div>
          </div>
        ))}
      </div>

      {/* Chart + Recent */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chart */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Sector Growth Trend</h3>
              <select
                value={chartRange}
                onChange={(e) => setChartRange(Number(e.target.value))}
                className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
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

        {/* Recent Registrations */}
        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md dark:border-gray-700 dark:bg-gray-800 h-full flex flex-col">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Recent Registrations</h3>
            <div className="flex-1 space-y-3">
              {loading ? (
                <div className="text-center text-sm text-gray-500">Loading...</div>
              ) : recentChildren.length === 0 ? (
                <div className="text-center text-sm text-gray-500">No recent children</div>
              ) : (
                recentChildren.map((child) => (
                  <div
                    key={child.id}
                    onClick={() => navigate(`/advisor/children/view/${child.id}`)}
                    className="group flex cursor-pointer items-center justify-between rounded-xl border border-gray-100 p-3 transition-all hover:bg-blue-50 dark:border-gray-700 dark:hover:bg-gray-700"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-gray-800 dark:text-white">
                        {child.first_name} {child.last_name}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{child.sector}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <BsClockHistory size={12} /> {timeAgo(child.created_at)}
                        </span>
                      </div>
                    </div>
                    {getStatusBadge(child.status)}
                  </div>
                ))
              )}
            </div>
            <button
              onClick={() => navigate('/advisor/children')}
              className="mt-4 w-full rounded-lg border border-blue-500 py-2 text-sm font-medium text-blue-500 transition-all hover:bg-blue-500 hover:text-white"
            >
              View All Records
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvisorDashboardHome;