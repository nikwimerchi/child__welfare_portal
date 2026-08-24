/* src/pages/advisor/DashboardHome.tsx */
import { useEffect, useState } from 'react';
import RegistrationChart from '../../src/components/RegistrationChart'; 
import { 
  BsPeople, 
  BsExclamationTriangle, 
  BsCalendarCheck, 
  BsArrowUpRight 
} from 'react-icons/bs';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { supabase } from '../../utils/supabaseClient';
import { useAuth } from '../../src/hooks/useAuth';

const AdvisorDashboardHome = () => {
    const navigate = useNavigate();
    const { profile } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState([
        { title: 'Total Children', value: '0', icon: <BsPeople size={20} />, trend: 'Assigned sector', color: 'text-primary' },
        { title: 'At Risk', value: '0', icon: <BsExclamationTriangle size={20} />, trend: 'Latest assessments', color: 'text-danger' },
        { title: 'Due Checkups', value: '0', icon: <BsCalendarCheck size={20} />, trend: 'No recent assessment', color: 'text-warning' },
        { title: 'New This Week', value: '0', icon: <BsArrowUpRight size={20} />, trend: 'Recent registrations', color: 'text-meta-3' },
    ]);
    const [chartData, setChartData] = useState([
        { month: 'Jan', advisors: 0, families: 0, children: 0 },
        { month: 'Feb', advisors: 0, families: 0, children: 0 },
        { month: 'Mar', advisors: 0, families: 0, children: 0 },
        { month: 'Apr', advisors: 0, families: 0, children: 0 },
        { month: 'May', advisors: 0, families: 0, children: 0 },
        { month: 'Jun', advisors: 0, families: 0, children: 0 },
    ]);

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const sector = typeof profile?.sector === 'string' ? profile.sector.trim() : '';
                let childrenQuery = supabase.from('children').select('id, created_at, sector');
                if (sector) childrenQuery = childrenQuery.eq('sector', sector);
                const { data: children, error: childrenError } = await childrenQuery;
                if (childrenError) throw childrenError;

                const childIds = (children || []).map(child => child.id);
                const { data: measurements, error: measurementsError } = childIds.length
                    ? await supabase.from('measurements').select('child_id, status, recorded_at').in('child_id', childIds).order('recorded_at', { ascending: false })
                    : { data: [], error: null };
                if (measurementsError) throw measurementsError;

                const latest = new Map<string, { status: string | null; recorded_at: string }>();
                (measurements || []).forEach(measurement => {
                    if (!latest.has(measurement.child_id)) latest.set(measurement.child_id, measurement);
                });
                const atRisk = [...latest.values()].filter(measurement => ['SAM', 'MAM', 'Red', 'Yellow'].includes(measurement.status || '')).length;
                const dueCheckups = (children || []).filter(child => !latest.has(child.id)).length;
                const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
                const newThisWeek = (children || []).filter(child => new Date(child.created_at).getTime() >= weekAgo).length;

                setStats([
                    { title: 'Total Children', value: String(children?.length || 0), icon: <BsPeople size={20} />, trend: sector || 'All assigned records', color: 'text-primary' },
                    { title: 'At Risk', value: String(atRisk), icon: <BsExclamationTriangle size={20} />, trend: 'Needs follow-up', color: 'text-danger' },
                    { title: 'Due Checkups', value: String(dueCheckups), icon: <BsCalendarCheck size={20} />, trend: 'No assessment recorded', color: 'text-warning' },
                    { title: 'New This Week', value: String(newThisWeek), icon: <BsArrowUpRight size={20} />, trend: 'Recent registrations', color: 'text-meta-3' },
                ]);

                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const months = Array.from({ length: 6 }, (_, index) => {
                    const date = new Date();
                    date.setDate(1);
                    date.setMonth(date.getMonth() - (5 - index));
                    return { month: monthNames[date.getMonth()], year: date.getFullYear(), monthIndex: date.getMonth() };
                });
                setChartData(months.map(item => ({
                    month: item.month,
                    advisors: 0,
                    families: 0,
                    children: (children || []).filter(child => {
                        const date = new Date(child.created_at);
                        return date.getFullYear() === item.year && date.getMonth() === item.monthIndex;
                    }).length,
                })));
            } catch (error) {
                console.error('Error loading advisor dashboard:', error);
                toast.error('Failed to load advisor dashboard data');
            } finally {
                setLoading(false);
            }
        };
        loadDashboard();
    }, [profile?.sector]);

    return (
        <div className="flex flex-col gap-4">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat, idx) => (
                    <StatCard key={idx} {...stat} />
                ))}
            </div>

            <div className="mt-4 grid grid-cols-12 gap-4">
                {/* Main Growth Chart */}
                <div className="col-span-12 xl:col-span-8">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xl font-semibold text-black dark:text-white">
                                Sector Growth Trend
                            </h3>
                            <select className="bg-transparent text-sm font-medium outline-none">
                                <option value="">Last 4 Months</option>
                                <option value="">Yearly</option>
                            </select>
                        </div>
                        <RegistrationChart data={chartData} loading={false} />
                    </div>
                </div>

                {/* Right Sidebar: Recent Activity */}
                <div className="col-span-12 xl:col-span-4">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark h-full">
                        <h3 className="mb-4 text-xl font-semibold text-black dark:text-white">
                            Recent Registrations
                        </h3>
                        <div className="flex flex-col gap-4">
                            <ChildRow name="Aline M." status="Healthy" sector="Nyarugenge" date="2 hours ago" />
                            <ChildRow name="Eric K." status="At Risk" sector="Kicukiro" date="5 hours ago" />
                            <ChildRow name="Jean D." status="Healthy" sector="Gasabo" date="Yesterday" />
                            <ChildRow name="Marie L." status="Healthy" sector="Nyarugenge" date="Yesterday" />
                        </div>
                        <button onClick={() => navigate('/advisor/children')} className="mt-6 w-full rounded border border-primary py-2 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-all">
                            View All Records
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Sub-components
const StatCard = ({ title, value, icon, trend, color }: { title: string; value: string; icon: React.ReactNode; trend: string; color: string }) => (
    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-bodydark2">{title}</p>
                <h4 className="text-2xl font-bold text-black dark:text-white">{value}</h4>
            </div>
            <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-meta-2 dark:bg-meta-4 ${color}`}>
                {icon}
            </div>
        </div>
        <div className="mt-2 flex items-center gap-1 text-xs">
            <span className={trend.startsWith('+') ? 'text-meta-3' : 'text-danger'}>{trend}</span>
            <span className="text-bodydark2">since last month</span>
        </div>
    </div>
);

const ChildRow = ({ name, status, sector, date }: any) => (
    <div className="flex items-center justify-between border-b border-stroke pb-3 last:border-0 dark:border-strokedark">
        <div className="flex flex-col">
            <p className="font-medium text-black dark:text-white">{name}</p>
            <div className="flex gap-2 text-[10px] text-bodydark2 uppercase">
                <span>{sector}</span>
                <span>•</span>
                <span>{date}</span>
            </div>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            status === 'Healthy' ? 'bg-meta-3/10 text-meta-3' : 'bg-danger/10 text-danger'
        }`}>
            {status}
        </span>
    </div>
);

export default AdvisorDashboardHome;