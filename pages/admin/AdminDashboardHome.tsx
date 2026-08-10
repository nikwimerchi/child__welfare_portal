/* src/pages/admin/AdminDashboardHome.tsx */
import { useEffect, useState, useCallback } from 'react';
import {
  BsPeople, BsPersonCheck, BsHeartPulse, BsShieldLock,
  BsArrowUp, BsArrowDown, BsClock, BsCalendar3,
  BsArrowRight, BsPlus, BsEye, BsArrowRepeat
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import RegistrationChart from '../../src/components/RegistrationChart';
import { toast } from 'react-hot-toast';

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

const AdminDashboardHome = () => {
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

  // Fetch dashboard data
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
        { data: thisMonthUsers },
        { data: lastMonthUsers },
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
      ]);

      const totalUsers = (advCount.count || 0) + (famCount.count || 0);
      const newThisMonth = thisMonthUsers?.length || 0;
      const lastMonthCount = lastMonthUsers?.length || 0;

      const growthRate = lastMonthCount > 0
        ? ((newThisMonth - lastMonthCount) / lastMonthCount) * 100
        : newThisMonth > 0 ? 100 : 0;

      setStats({
        advisors: advCount.count || 0,
        families: famCount.count || 0,
        children: childCount.count || 0,
        alerts: 0,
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

  // Generate chart data from actual registrations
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

  // Set up real-time subscription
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

    return () => {
      subscription.unsubscribe();
      childrenSubscription.unsubscribe();
    };
  }, [fetchDashboardData]);

  const statCards = [
    {
      label: 'Advisors',
      value: stats.advisors,
      icon: <BsPersonCheck className="text-blue-600 dark:text-blue-400" size={24} />,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-100 dark:bg-blue-900/20',
    },
    {
      label: 'Families',
      value: stats.families,
      icon: <BsPeople className="text-green-600 dark:text-green-400" size={24} />,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-100 dark:bg-green-900/20',
    },
    {
      label: 'Children',
      value: stats.children,
      icon: <BsHeartPulse className="text-red-600 dark:text-red-400" size={24} />,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-100 dark:bg-red-900/20',
    },
    {
      label: 'Alerts',
      value: stats.alerts,
      icon: <BsShieldLock className="text-yellow-600 dark:text-yellow-400" size={24} />,
      color: 'text-yellow-600 dark:text-yellow-400',
      bg: 'bg-yellow-100 dark:bg-yellow-900/20',
    },
  ];

  const additionalStats = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      icon: <BsPeople className="text-purple-600 dark:text-purple-400" size={24} />,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-100 dark:bg-purple-900/20',
    },
    {
      label: 'New This Month',
      value: stats.newThisMonth,
      icon: <BsCalendar3 className="text-indigo-600 dark:text-indigo-400" size={24} />,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-100 dark:bg-indigo-900/20',
    },
    {
      label: 'Growth Rate',
      value: `${stats.growthRate}%`,
      icon: stats.growthRate >= 0 ?
        <BsArrowUp className="text-green-600 dark:text-green-400" size={24} /> :
        <BsArrowDown className="text-red-600 dark:text-red-400" size={24} />,
      color: stats.growthRate >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400',
      bg: stats.growthRate >= 0 ? 'bg-green-100 dark:bg-green-900/20' : 'bg-red-100 dark:bg-red-900/20',
    },
    {
      label: 'Last Updated',
      value: lastUpdated.toLocaleTimeString(),
      icon: <BsClock className="text-gray-600 dark:text-gray-400" size={24} />,
      color: 'text-gray-600 dark:text-gray-400',
      bg: 'bg-gray-100 dark:bg-gray-900/20',
    },
  ];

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

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      {/* Header with Actions */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black dark:text-white md:text-3xl">
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Welcome back! Here's what's happening with your child welfare programs.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => fetchDashboardData()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 disabled:opacity-50"
          >
            <BsArrowRepeat className={`${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => {/* Navigate to add child */ }}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
          >
            <BsPlus size={20} />
            Add Child
          </button>
          <button
            onClick={() => {/* Navigate to reports */ }}
            className="flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsEye size={18} />
            View Reports
          </button>
        </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-4">
        {statCards.map((card, i) => (
          <div key={i} className="card">
            <div className={`flex h-11 w-11 items-center justify-center rounded-full ${card.bg} ${card.color}`}>
              {card.icon}
            </div>
            <div className="mt-3 md:mt-4">
              <h4 className="text-2xl font-bold text-black dark:text-white">
                {loading ? '...' : card.value}
              </h4>
              <span className="block text-sm font-medium text-gray-500 dark:text-gray-400">
                {card.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Additional Stats Cards */}
      <div className="mt-4 grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-4">
        {additionalStats.map((card, i) => (
          <div key={`extra-${i}`} className="card">
            <div className={`flex h-11 w-11 items-center justify-center rounded-full ${card.bg} ${card.color}`}>
              {card.icon}
            </div>
            <div className="mt-3 md:mt-4">
              <h4 className="text-2xl font-bold text-black dark:text-white">
                {loading ? '...' : card.value}
              </h4>
              <span className="block text-sm font-medium text-gray-500 dark:text-gray-400">
                {card.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart and Recent Parents */}
      <div className="mt-6 grid grid-cols-12 gap-6">
        {/* Chart Section */}
        <div className="col-span-12 xl:col-span-8">
          <div className="card">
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
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-black dark:text-white">
                Recent Families
              </h3>
              <button
                onClick={() => {/* Navigate to parent list */ }}
                className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
              >
                View All
                <BsArrowRight size={14} />
              </button>
            </div>

            <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : recentEntries.length > 0 ? (
                recentEntries.map((family) => (
                  <div
                    key={family.id}
                    className="flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50 p-2 rounded-lg transition-all cursor-pointer"
                    onClick={() => {/* Navigate to family detail */ }}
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
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 block">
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
                  <BsPeople className="text-4xl text-gray-300 dark:text-gray-600 mb-2" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No recent family registrations
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardHome;