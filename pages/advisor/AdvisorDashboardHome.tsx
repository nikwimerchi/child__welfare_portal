/* src/pages/advisor/DashboardHome.tsx */
import React from 'react';
import RegistrationChart from '../../src/components/RegistrationChart'; 
import { 
  BsPeople, 
  BsExclamationTriangle, 
  BsCalendarCheck, 
  BsArrowUpRight 
} from 'react-icons/bs';

const AdvisorDashboardHome = () => {
    // Mock data for the chart - eventually replaced by Supabase fetch
    const chartData = [
        { month: 'Jan', advisors: 5, families: 20, children: 45 },
        { month: 'Feb', advisors: 8, families: 25, children: 52 },
        { month: 'Mar', advisors: 12, families: 30, children: 68 },
        { month: 'Apr', advisors: 15, families: 35, children: 80 },
    ];

    const stats = [
        { title: "Total Children", value: "1,284", icon: <BsPeople size={20} />, trend: "+12%", color: "text-primary" },
        { title: "At Risk", value: "8", icon: <BsExclamationTriangle size={20} />, trend: "-2%", color: "text-danger" },
        { title: "Due Checkups", value: "42", icon: <BsCalendarCheck size={20} />, trend: "+5%", color: "text-warning" },
        { title: "New This Week", value: "12", icon: <BsArrowUpRight size={20} />, trend: "+18%", color: "text-meta-3" },
    ];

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
                        <button className="mt-6 w-full rounded border border-primary py-2 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-all">
                            View All Records
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Sub-components
const StatCard = ({ title, value, icon, trend, color }: any) => (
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