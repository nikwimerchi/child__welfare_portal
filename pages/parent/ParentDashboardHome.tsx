/* src/pages/parent/ParentDashboardHome.tsx */
import React, { useEffect, useState } from 'react';
import { BsCalendar2Check, BsGraphUp, BsInfoCircle, BsArrowRight } from 'react-icons/bs';
import RegistrationChart from '../../src/components/RegistrationChart';
import { supabase } from '../../utils/supabaseClient'; // Ensure your client is exported here

interface AppointmentItemProps {
    date: string;
    title: string;
    advisor: string;
    type: string;
}

const ParentDashboardHome = () => {
    const [loading, setLoading] = useState(true);
    const [parentProfile, setParentProfile] = useState<any>(null);
    const [children, setChildren] = useState<any[]>([]);
    const [activeChildIndex, setActiveChildIndex] = useState(0);

    // Mock chart data placeholder - ideally fetched from a 'measurements' table
    const chartData = [
        { month: 'Jan', advisors: 0, families: 1, children: 2 },
        { month: 'Feb', advisors: 0, families: 1, children: 2 },
        { month: 'Mar', advisors: 0, families: 1, children: 2 },
        { month: 'Apr', advisors: 0, families: 1, children: 2 },
    ];

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                // 1. Fetch Parent Profile
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('full_name, province, district, sector')
                    .eq('id', user.id)
                    .single();

                setParentProfile(profile);

                // 2. Fetch Linked Children
                const { data: childrenData } = await supabase
                    .from('children')
                    .select('*')
                    .eq('parent_id', user.id);

                if (childrenData) setChildren(childrenData);

            } catch (error) {
                console.error('Error fetching dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    if (loading) {
        return <div className="flex h-screen items-center justify-center">Loading Health Summary...</div>;
    }

    const currentChild = children[activeChildIndex];

    return (
        <div className="flex flex-col gap-6">
            {/* 1. Header & Quick Switcher */}
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white">
                        Welcome back, {parentProfile?.full_name?.split(' ')[0] || 'Parent'}
                    </h2>
                    <p className="text-sm text-body">
                        {parentProfile?.district}, {parentProfile?.province} • Health summary
                    </p>
                </div>
                <div className="flex gap-2">
                    {children.length > 0 ? children.map((child, i) => (
                        <button
                            key={child.id}
                            onClick={() => setActiveChildIndex(i)}
                            className={`rounded-full px-4 py-1 text-sm font-medium border transition ${activeChildIndex === i
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white text-black border-stroke dark:bg-meta-4 dark:text-white'
                                }`}
                        >
                            {child.name}
                        </button>
                    )) : (
                        <span className="text-sm text-body italic">No children registered</span>
                    )}
                </div>
            </div>

            {/* 2. Key Stats Row */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <StatCard
                    icon={<BsGraphUp size={20} />}
                    color="text-primary"
                    label="Current Status"
                    value={currentChild?.status || "N/A"}
                />
                <StatCard
                    icon={<BsCalendar2Check size={20} />}
                    color="text-meta-3"
                    label="Next Appointment"
                    value="April 15, 2026" // Placeholder for actual appointment logic
                />
                <StatCard
                    icon={<BsInfoCircle size={20} />}
                    color="text-meta-5"
                    label="Last Triage"
                    value="2 Weeks Ago"
                />
            </div>

            {/* 3. Growth Chart & Appointments List */}
            <div className="grid grid-cols-12 gap-6">
                <div className="col-span-12 xl:col-span-8">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-xl font-semibold text-black dark:text-white">Growth Progress</h3>
                            <select className="bg-transparent text-sm outline-none">
                                <option>Weight-for-Age</option>
                                <option>Height-for-Age</option>
                            </select>
                        </div>
                        <RegistrationChart data={chartData} loading={false} />
                    </div>
                </div>

                <div className="col-span-12 xl:col-span-4">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <h3 className="mb-5 text-xl font-semibold text-black dark:text-white">Upcoming Visits</h3>
                        <div className="flex flex-col gap-5">
                            <AppointmentItem
                                date="15 Apr"
                                title="Monthly Growth Check"
                                advisor="Musa J."
                                type="Routine"
                            />
                            <AppointmentItem
                                date="22 Apr"
                                title="Vitamin A Supplement"
                                advisor="Sarah K."
                                type="Medical"
                            />
                        </div>
                        <button className="mt-6 flex w-full items-center justify-center gap-2 rounded bg-primary p-3 font-medium text-white hover:bg-opacity-90 transition">
                            Request Appointment <BsArrowRight />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Reusable Stat Card to keep main component clean
const StatCard = ({ icon, color, label, value }: { icon: any, color: string, label: string, value: string }) => (
    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center gap-4">
            <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-meta-2 dark:bg-meta-4 ${color}`}>
                {icon}
            </div>
            <div>
                <p className="text-sm font-medium">{label}</p>
                <h4 className="text-xl font-bold text-black dark:text-white">{value}</h4>
            </div>
        </div>
    </div>
);

const AppointmentItem = ({ date, title, advisor, type }: AppointmentItemProps) => (
    <div className="flex items-center gap-4 border-b border-stroke pb-4 last:border-0 dark:border-strokedark">
        <div className="flex h-14 w-14 flex-col items-center justify-center rounded-lg bg-meta-2 dark:bg-meta-4 text-center">
            <span className="text-xs font-bold text-primary uppercase">{date.split(' ')[1]}</span>
            <span className="text-lg font-bold text-black dark:text-white leading-none">{date.split(' ')[0]}</span>
        </div>
        <div className="flex-1">
            <h5 className="font-bold text-black dark:text-white">{title}</h5>
            <p className="text-xs text-body">Advisor: {advisor} • <span className="text-primary font-medium">{type}</span></p>
        </div>
    </div>
);

export default ParentDashboardHome;