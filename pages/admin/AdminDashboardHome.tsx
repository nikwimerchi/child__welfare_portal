import { useEffect, useState, useCallback } from 'react';
import {
  BsPeople, BsPersonCheck, BsHeartPulse, BsShieldLock,
  BsArrowUp, BsArrowDown, BsClock, BsCalendar3,
  BsArrowRight, BsPlus, BsEye, BsArrowRepeat,
  BsPersonAdd, BsPersonPlus, BsGraphUp
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import RegistrationChart from '../../src/components/RegistrationChart';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

interface ChartData {
  month: string;
  advisors: number;
  families: number;
  children: number;
}

interface RecentFamily {
  id: string;
  full_name: string;
  created_at: string;
  village: string;
  email?: string;
  phone?: string;
}

interface DashboardStats {
  advisors: number;
  families: number;
  children: number;
  alerts: number;
  totalUsers: number;
  newThisMonth: number;
  growthRate: number;
}

interface StatCard {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  border: string;
  path: string;
  description?: string;
}

const AdminDashboardHome = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    advisors: 0,
    families: 0,
    children: 0,
    alerts: 0,
    totalUsers: 0,
    newThisMonth: 0,
    growthRate: 0,
  });
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [recentEntries, setRecentEntries] = useState<RecentFamily[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);

      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const firstDayOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const [
        advCount,
        famCount,
        childCount,
        { data: recent },
        { count: thisMonthCount },
        { count: lastMonthCount },
        { count: atRiskCount },
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'advisor'),
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'parent'),
        supabase
          .from('children')
          .select('*', { count: 'exact', head: true }),
        supabase
          .from('profiles')
          .select('id, full_name, created_at, village, email, phone')
          .eq('role', 'parent')
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', firstDayOfMonth.toISOString()),
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', firstDayOfLastMonth.toISOString())
          .lt('created_at', firstDayOfMonth.toISOString()),
        supabase
          .from('measurements')
          .select('*', { count: 'exact', head: true })
          .in('status', ['SAM', 'MAM', 'Red', 'Yellow']),
      ]);

      const totalUsers = (advCount.count || 0) + (famCount.count || 0);
      const newThisMonth = thisMonthCount || 0;
      const previousMonthCount = lastMonthCount || 0;

      const growthRate = previousMonthCount > 0
        ? ((newThisMonth - previousMonthCount) / previousMonthCount) * 100
        : newThisMonth > 0 ? 100 : 0;

      setStats({
        advisors: advCount.count || 0,
        families: famCount.count || 0,
        children: childCount.count || 0,
        alerts: atRiskCount || 0,
        totalUsers,
        newThisMonth,
        growthRate: Math.round(growthRate * 10) / 10,
      });

      setRecentEntries((recent as RecentFamily[]) || []);
      await generateChartData();
      setLastUpdated(new Date());

    } catch (error) {
      console.error('Error loading dashboard:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  const generateChartData = async () => {
    try {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
      sixMonthsAgo.setDate(1);
      sixMonthsAgo.setHours(0, 0, 0, 0);

      const { data: monthlyData, error } = await supabase
        .from('profiles')
        .select('role, created_at')
        .gte('created_at', sixMonthsAgo.toISOString())
        .order('created_at', { ascending: true });

      if (error || !monthlyData) {
        setChartData([
          { month: 'Jan', advisors: 0, families: 0, children: 0 },
          { month: 'Feb', advisors: 0, families: 0, children: 0 },
          { month: 'Mar', advisors: 0, families: 0, children: 0 },
          { month: 'Apr', advisors: 0, families: 0, children: 0 },
          { month: 'May', advisors: 0, families: 0, children: 0 },
          { month: 'Jun', advisors: 0, families: 0, children: 0 },
        ]);
        return;
      }

      const monthMap = new Map();
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      const currentMonth = new Date().getMonth();
      for (let i = 5; i >= 0; i--) {
        const monthIndex = (currentMonth - i + 12) % 12;
        const monthName = monthNames[monthIndex];
        monthMap.set(monthName, { advisors: 0, families: 0, children: 0 });
      }

      monthlyData.forEach(record => {
        const date = new Date(record.created_at);
        const monthName = monthNames[date.getMonth()];

        if (monthMap.has(monthName)) {
          const entry = monthMap.get(monthName);
          if (record.role === 'advisor') {
            entry.advisors += 1;
          } else if (record.role === 'parent') {
            entry.families += 1;
          }
        }
      });

      const { data: childrenData } = await supabase
        .from('children')
        .select('created_at')
        .gte('created_at', sixMonthsAgo.toISOString());

      if (childrenData) {
        childrenData.forEach(child => {
          const date = new Date(child.created_at);
          const monthName = monthNames[date.getMonth()];
          if (monthMap.has(monthName)) {
            monthMap.get(monthName).children += 1;
          }
        });
      }

      const sortedData: ChartData[] = [];
      for (let i = 5; i >= 0; i--) {
        const monthIndex = (currentMonth - i + 12) % 12;
        const monthName = monthNames[monthIndex];
        sortedData.push({
          month: monthName,
          ...monthMap.get(monthName)
        });
      }

      setChartData(sortedData);

    } catch (error) {
      console.error('Error generating chart data:', error);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const subscription = supabase
      .channel('dashboard_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          fetchDashboardData();
          toast.success('Dashboard updated with latest data', { icon: '🔄' });
        }
      )
      .subscribe();

    const childrenSubscription = supabase
      .channel('children_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'children' },
        () => fetchDashboardData()
      )
      .subscribe();

    const measurementsSubscription = supabase
      .channel('measurements_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'measurements' },
        () => fetchDashboardData()
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
      childrenSubscription.unsubscribe();
      measurementsSubscription.unsubscribe();
    };
  }, [fetchDashboardData]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const mainStatCards: StatCard[] = [
    {
      label: 'Advisors',
      value: stats.advisors,
      icon: <BsPersonCheck size={24} />,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-100 dark:bg-blue-900/20',
      border: 'border-blue-200 dark:border-blue-800/30',
      path: '/admin/advisors',
      description: 'View all advisors'
    },
    {
      label: 'Families',
      value: stats.families,
      icon: <BsPeople size={24} />,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-100 dark:bg-green-900/20',
      border: 'border-green-200 dark:border-green-800/30',
      path: '/admin/parents',
      description: 'View all families'
    },
    {
      label: 'Children',
      value: stats.children,
      icon: <BsHeartPulse size={24} />,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-100 dark:bg-red-900/20',
      border: 'border-red-200 dark:border-red-800/30',
      path: '/admin/children',
      description: 'View all children'
    },
    {
      label: 'Alerts',
      value: stats.alerts,
      icon: <BsShieldLock size={24} />,
      color: 'text-yellow-600 dark:text-yellow-400',
      bg: 'bg-yellow-100 dark:bg-yellow-900/20',
      border: 'border-yellow-200 dark:border-yellow-800/30',
      path: '/admin/measurements',
      description: 'View at‑risk children'
    },
  ];

  const additionalStatCards: StatCard[] = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      icon: <BsPeople size={24} />,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-100 dark:bg-purple-900/20',
      border: 'border-purple-200 dark:border-purple-800/30',
      path: '/admin/parents',
      description: 'View all parents'
    },
    {
      label: 'New This Month',
      value: stats.newThisMonth,
      icon: <BsCalendar3 size={24} />,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-100 dark:bg-indigo-900/20',
      border: 'border-indigo-200 dark:border-indigo-800/30',
      path: '/admin/dashboard',
      description: 'View monthly summary'
    },
    {
      label: 'Growth Rate',
      value: `${stats.growthRate}%`,
      icon: stats.growthRate >= 0 ?
        <BsArrowUp size={24} /> :
        <BsArrowDown size={24} />,
      color: stats.growthRate >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400',
      bg: stats.growthRate >= 0 ? 'bg-green-100 dark:bg-green-900/20' : 'bg-red-100 dark:bg-red-900/20',
      border: stats.growthRate >= 0 ? 'border-green-200 dark:border-green-800/30' : 'border-red-200 dark:border-red-800/30',
      path: '/admin/dashboard',
      description: 'Growth analytics'
    },
    {
      label: 'Last Updated',
      value: lastUpdated.toLocaleTimeString(),
      icon: <BsClock size={24} />,
      color: 'text-gray-600 dark:text-gray-400',
      bg: 'bg-gray-100 dark:bg-gray-700/30',
      border: 'border-gray-200 dark:border-gray-700/30',
      path: '#',
      description: 'Data last refreshed'
    },
  ];

  const quickStats = [
    { label: 'Advisors', value: stats.advisors, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/20', path: '/admin/advisors' },
    { label: 'Parents', value: stats.families, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20', path: '/admin/parents' },
    { label: 'Children', value: stats.children, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20', path: '/admin/children' },
    { label: 'Alerts', value: stats.alerts, color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-900/20', path: '/admin/measurements' },
    { label: 'Total Users', value: stats.totalUsers, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20', path: '/admin/parents' },
    { label: 'Growth', value: `${stats.growthRate}%`, color: stats.growthRate >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400', bg: stats.growthRate >= 0 ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20', path: '/admin/dashboard' },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">
      {/* Header with Welcome Message */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-sm dark:border-strokedark dark:from-boxdark dark:via-boxdark dark:to-slate-900 md:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-900/20" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">Operations center</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white md:text-3xl">
              Dashboard
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-gray-400">
              Welcome back! Here's what's happening with your child welfare programs.
            </p>
          </div>
          <div className="relative grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-5">
            {/* Refresh Button */}
            <button
              onClick={() => {
                fetchDashboardData();
                toast.success('Dashboard refreshed');
              }}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 disabled:opacity-50"
            >
              <BsArrowRepeat className={`${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            {/* Advisors Button */}
            <button
              onClick={() => navigate('/admin/advisors')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-blue-200 bg-white px-3 py-2.5 text-sm font-semibold text-blue-600 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-blue-50 dark:border-blue-800/40 dark:bg-boxdark dark:text-blue-400 dark:hover:bg-blue-900/20"
            >
              <BsPersonAdd size={18} />
              Advisors
            </button>

            {/* Parents Button */}
            <button
              onClick={() => navigate('/admin/parents')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-green-200 bg-white px-3 py-2.5 text-sm font-semibold text-green-600 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-green-50 dark:border-green-800/40 dark:bg-boxdark dark:text-green-400 dark:hover:bg-green-900/20"
            >
              <BsPersonPlus size={18} />
              Parents
            </button>

            {/* Add Child Button – icon size now 18 to match others */}
            <button
              onClick={() => navigate('/admin/children')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-primary/30 bg-white px-3 py-2.5 text-sm font-semibold text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/5 dark:border-primary/40 dark:bg-boxdark dark:text-primary/80 dark:hover:bg-primary/10"
            >
              <BsPlus size={18} />
              Child
            </button>

            {/* View Reports Button */}
            <button
              onClick={() => navigate('/admin/measurements')}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <BsEye size={18} />
              View Reports
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
        {quickStats.map((stat, index) => (
          <div
            key={index}
            onClick={() => stat.path && navigate(stat.path)}
            className={`group cursor-pointer rounded-xl border border-stroke ${stat.bg} p-3 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-md dark:border-strokedark dark:bg-boxdark`}
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {stat.label}
            </p>
            <p className={`text-xl font-bold ${stat.color}`}>
              {loading ? '...' : stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 xl:grid-cols-4">
        {mainStatCards.map((card, i) => (
          <div
            key={i}
            onClick={() => navigate(card.path)}
            className={`group cursor-pointer rounded-2xl border ${card.border} bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:bg-boxdark md:p-6`}
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.bg} ${card.color} transition-transform duration-300 group-hover:scale-110`}>
              {card.icon}
            </div>
            <div className="mt-3">
              <h4 className="text-2xl font-bold text-black dark:text-white">
                {loading ? '...' : card.value}
              </h4>
              <span className="block text-sm font-medium text-gray-500 dark:text-gray-400">
                {card.label}
              </span>
              <span className="text-xs text-gray-400 dark:text-gray-500">
                {card.description}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Additional Stats Cards */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 xl:grid-cols-4">
        {additionalStatCards.map((card, i) => (
          <div
            key={`extra-${i}`}
            onClick={() => card.path !== '#' && navigate(card.path)}
            className={`rounded-2xl border ${card.border} bg-white p-5 shadow-sm transition-all duration-300 ${card.path !== '#' ? 'cursor-pointer hover:-translate-y-1 hover:shadow-lg' : ''} dark:bg-boxdark md:p-6`}
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.bg} ${card.color}`}>
              {card.icon}
            </div>
            <div className="mt-3">
              <h4 className="text-2xl font-bold text-black dark:text-white">
                {loading ? '...' : card.value}
              </h4>
              <span className="block text-sm font-medium text-gray-500 dark:text-gray-400">
                {card.label}
              </span>
              <span className="text-xs text-gray-400 dark:text-gray-500">
                {card.description}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart and Recent Parents */}
      <div className="mt-6 grid grid-cols-12 gap-6">
        {/* Chart Section */}
        <div className="col-span-12 xl:col-span-8">
          <div className="rounded-xl border border-stroke bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md dark:border-strokedark dark:bg-boxdark">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-black dark:text-white">
                  Registrations Overview
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Last 6 months
                </p>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {loading ? 'Loading...' : `${chartData.length} months`}
              </span>
            </div>
            <div className="overflow-x-auto">
              {chartData.length > 0 ? (
                <RegistrationChart data={chartData} loading={loading} />
              ) : (
                <div className="flex items-center justify-center py-12">
                  <p className="text-gray-500 dark:text-gray-400">No registration data available</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Parents Section */}
        <div className="col-span-12 xl:col-span-4">
          <div className="rounded-xl border border-stroke bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md dark:border-strokedark dark:bg-boxdark">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-black dark:text-white">
                Recent Families
              </h3>
              <button
                onClick={() => navigate('/admin/parents')}
                className="flex items-center gap-1 text-sm text-primary transition-colors hover:text-primary/80"
              >
                View All
                <BsArrowRight size={14} />
              </button>
            </div>

            <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
                </div>
              ) : recentEntries.length > 0 ? (
                recentEntries.map((family) => (
                  <div
                    key={family.id}
                    onClick={() => navigate(`/admin/parents/${family.id}`)}
                    className="flex items-center justify-between border-b border-stroke pb-3 last:border-0 hover:bg-gray-50 dark:border-strokedark dark:hover:bg-gray-800/50 p-2 rounded-lg transition-all cursor-pointer"
                  >
                    <div className="flex-1 pr-2 min-w-0">
                      <h5 className="truncate text-sm font-medium text-black dark:text-white">
                        {family.full_name}
                      </h5>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {family.village || 'No Village'}
                        </p>
                        {family.email && (
                          <span className="text-[10px] text-gray-400 dark:text-gray-500">
                            • {family.email}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-[10px] text-gray-400 dark:text-gray-500">
                        {formatDate(family.created_at)}
                      </span>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500">
                        {new Date(family.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <BsPeople className="mb-2 text-4xl text-gray-300 dark:text-gray-600" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No recent family registrations
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-stroke pt-4 dark:border-strokedark sm:flex-row">
        <p className="text-xs text-gray-400 dark:text-gray-500">
          © 2026 CWPortal • All rights reserved
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500">
          Last updated: {lastUpdated.toLocaleString()}
        </p>
      </div>
    </div>
  );
};

export default AdminDashboardHome;