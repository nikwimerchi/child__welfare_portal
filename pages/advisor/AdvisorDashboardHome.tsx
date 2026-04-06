import React from 'react';
import RegistrationChart from '../../src/components/RegistrationChart';

interface StatCardProps {
    title: string;
    value: string;
    icon: React.ReactNode;
    trend: string;
}

interface ChildRowProps {
    name: string;
    status: string;
    sector: string;
}

const AdvisorDashboardHome = () => {
    const chartData = [
        { month: 'Jan', advisors: 5, families: 20, children: 45 },
        { month: 'Feb', advisors: 8, families: 25, children: 52 },
        { month: 'Mar', advisors: 12, families: 30, children: 68 },
        { month: 'Apr', advisors: 15, families: 35, children: 80 },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Total Children"
                    value="1,284"
                    icon={<span>📊</span>}
                    trend="+12%"
                />
                {/* You can now easily map or add more cards here */}
            </div>

            <div className="mt-4 grid grid-cols-12 gap-4">
                <div className="col-span-12 xl:col-span-8">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <h3 className="mb-4 text-xl font-semibold text-black dark:text-white">
                            Sector Growth Trend
                        </h3>
                        {/* The data and loading props are now correctly typed */}
                        <RegistrationChart data={chartData} loading={false} />
                    </div>
                </div>

                <div className="col-span-12 xl:col-span-4">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <h3 className="mb-4 text-xl font-semibold text-black dark:text-white">
                            Recent Registrations
                        </h3>
                        <div className="flex flex-col gap-2">
                            <ChildRow name="Aline M." status="Healthy" sector="Nyarugenge" />
                            <ChildRow name="Eric K." status="At Risk" sector="Kicukiro" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ title, value, icon, trend }: StatCardProps) => (
    <div className="rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-sm font-medium">{title}</p>
                <h4 className="text-2xl font-bold text-black dark:text-white">{value}</h4>
            </div>
            <div className="text-primary">{icon}</div>
        </div>
        <div className="mt-2 text-xs text-meta-3">{trend} since last month</div>
    </div>
);

const ChildRow = ({ name, status, sector }: ChildRowProps) => (
    <div className="flex items-center justify-between border-b border-stroke pb-2 last:border-0 dark:border-strokedark">
        <div>
            <p className="font-medium text-black dark:text-white">{name}</p>
            <p className="text-xs">{sector}</p>
        </div>
        <span className={`text-xs font-medium ${status === 'Healthy' ? 'text-meta-3' : 'text-danger'}`}>
            {status}
        </span>
    </div>
);

export default AdvisorDashboardHome;