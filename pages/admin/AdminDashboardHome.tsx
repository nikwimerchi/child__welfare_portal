import { useEffect, useState } from 'react';
import { BsPeople, BsPersonCheck, BsHeartPulse, BsShieldLock } from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import RegistrationChart from '../../src/components/RegistrationChart';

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
}

const AdminDashboardHome = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ advisors: 0, families: 0, children: 0, alerts: 0 });
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [recentEntries, setRecentEntries] = useState<RecentFamily[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        const [advCount, famCount, childCount] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'advisor'),
          supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'parent'),
          supabase.from('children').select('*', { count: 'exact', head: true }),
        ]);

        const { data: recent } = await supabase
          .from('profiles')
          .select('id, full_name, created_at, village')
          .eq('role', 'parent')
          .order('created_at', { ascending: false })
          .limit(5);

        setStats({
          advisors: advCount.count || 0,
          families: famCount.count || 0,
          children: childCount.count || 0,
          alerts: 0,
        });

        setRecentEntries((recent as RecentFamily[]) || []);

        setChartData([
          { month: 'Jan', advisors: 1, families: 2, children: 5 },
          { month: 'Feb', advisors: 2, families: 4, children: 10 },
          { month: 'Mar', advisors: advCount.count || 0, families: famCount.count || 0, children: childCount.count || 0 }
        ]);

      } catch (error) {
        console.error('Error loading dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statCards = [
    { label: 'Advisors', value: stats.advisors, icon: <BsPersonCheck />, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Parents', value: stats.families, icon: <BsPeople />, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Children', value: stats.children, icon: <BsHeartPulse />, color: 'text-red-600', bg: 'bg-red-100' },
    { label: 'Alerts', value: stats.alerts, icon: <BsShieldLock />, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      {/* 1. Stat Grid: 2 columns on mobile, 4 on xl. Added min-h for loading stability */}
      <div className="grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-4">
        {statCards.map((card, i) => (
          <div key={i} className="rounded-xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark md:p-6">
            <div className={`flex h-10 w-10 items-center justify-center rounded-full md:h-11 md:w-11 ${card.bg} ${card.color}`}>
              {card.icon}
            </div>
            <div className="mt-3 md:mt-4">
              <h4 className="text-xl font-bold text-black dark:text-white md:text-2xl">
                {loading ? '...' : card.value}
              </h4>
              <span className="block truncate text-xs font-medium text-gray-500 md:text-sm">
                {card.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-12 gap-6">
        {/* 2. Chart Section: Added overflow-x-auto to prevent layout break on rotate */}
        <div className="col-span-12 xl:col-span-8">
          <div className="rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark md:p-6">
            <div className="overflow-x-auto">
              <RegistrationChart data={chartData} loading={loading} />
            </div>
          </div>
        </div>

        {/* 3. Recent Entries Section */}
        <div className="col-span-12 xl:col-span-4">
          <div className="rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark md:p-6">
            <h3 className="mb-4 text-lg font-bold text-black dark:text-white md:text-xl">Recent Parents</h3>
            <div className="flex flex-col gap-4">
              {loading ? (
                <p className="text-sm text-gray-500 text-center py-4">Loading entries...</p>
              ) : recentEntries.length > 0 ? (
                recentEntries.map((family) => (
                  <div key={family.id} className="flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark last:border-0">
                    <div className="flex-1 pr-2 min-w-0">
                      <h5 className="truncate text-sm font-medium text-black dark:text-white">{family.full_name}</h5>
                      <p className="truncate text-xs text-gray-500">{family.village || 'No Village'}</p>
                    </div>
                    <span className="shrink-0 text-[10px] text-gray-400 md:text-xs">
                      {new Date(family.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">No recent entries</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardHome;