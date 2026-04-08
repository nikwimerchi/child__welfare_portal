import React, { useEffect, useState, useMemo } from 'react';
import { BsCalendar2Check, BsGraphUp, BsInfoCircle, BsArrowRight } from 'react-icons/bs';
import RegistrationChart from '../../src/components/RegistrationChart';
import { supabase } from '../../utils/supabaseClient';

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
    const [latestMeasurement, setLatestMeasurement] = useState<any>(null);
    const [measurementHistory, setMeasurementHistory] = useState<any[]>([]);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data: profile } = await supabase
                    .from('profiles')
                    .select('full_name, province, district, sector')
                    .eq('id', user.id)
                    .single();
                setParentProfile(profile);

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

    useEffect(() => {
        const fetchChildDetails = async () => {
            const currentChild = children[activeChildIndex];
            if (!currentChild) return;

            const { data: measurements } = await supabase
                .from('measurements')
                .select('*')
                .eq('child_id', currentChild.id)
                .order('recorded_at', { ascending: false });

            if (measurements && measurements.length > 0) {
                setLatestMeasurement(measurements[0]);
                setMeasurementHistory(measurements);
            } else {
                setLatestMeasurement(null);
                setMeasurementHistory([]);
            }
        };
        fetchChildDetails();
    }, [activeChildIndex, children]);

    const chartData = useMemo(() => {
        if (measurementHistory.length === 0) return [];
        return measurementHistory
            .slice(0, 6)
            .reverse()
            .map(m => ({
                month: new Date(m.recorded_at).toLocaleString('default', { month: 'short' }),
                children: m.weight || 0,
                families: m.height || 0,
                advisors: 0
            }));
    }, [measurementHistory]);

    if (loading) {
        return <div className="flex h-screen items-center justify-center">Loading Health Summary...</div>;
    }

    const currentChild = children[activeChildIndex];

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white">
                        Welcome back, {parentProfile?.full_name?.split(' ')[0] || 'Parent'}
                    </h2>
                    <p className="text-sm text-body">
                        {parentProfile?.district} {parentProfile?.province} Dashboard
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {children.length > 0 ? children.map((child, i) => (
                        <button
                            key={child.id}
                            onClick={() => setActiveChildIndex(i)}
                            className={`rounded-full px-4 py-1.5 text-sm font-medium border transition-all ${activeChildIndex === i
                                ? 'bg-primary text-white border-primary shadow-md'
                                : 'bg-white text-black border-stroke dark:bg-meta-4 dark:text-white hover:border-primary'
                                }`}
                        >
                            {child.first_name || child.name}
                        </button>
                    )) : (
                        <span className="text-sm text-body italic">No children registered</span>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <StatCard
                    icon={<BsGraphUp size={20} />}
                    color="text-primary"
                    label="Nutritional Status"
                    value={latestMeasurement?.status || "Pending"}
                />
                <StatCard
                    icon={<BsCalendar2Check size={20} />}
                    color="text-meta-3"
                    label="Next Appointment"
                    value="April 15, 2026"
                />
                <StatCard
                    icon={<BsInfoCircle size={20} />}
                    color="text-meta-5"
                    label="Last Triage"
                    value={latestMeasurement ? new Date(latestMeasurement.recorded_at).toLocaleDateString() : "No Records"}
                />
            </div>

            <div className="grid grid-cols-12 gap-6">
                <div className="col-span-12 xl:col-span-8">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-xl font-semibold text-black dark:text-white">Growth Progress</h3>
                            <select className="bg-transparent text-sm font-medium outline-none text-primary cursor-pointer">
                                <option>Weight History</option>
                                <option>Height History</option>
                            </select>
                        </div>
                        {chartData.length > 0 ? (
                            <RegistrationChart data={chartData} loading={false} />
                        ) : (
                            <div className="flex h-60 items-center justify-center border-2 border-dashed border-stroke text-body italic ">
                                No growth data available for {currentChild?.first_name}
                            </div>
                        )}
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
                        <button className="mt-6 flex w-full items-center justify-center gap-2 rounded bg-primary p-3 font-medium text-white hover:bg-opacity-90 transition shadow-lg">
                            Request Appointment <BsArrowRight />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ icon, color, label, value }: { icon: any, color: string, label: string, value: string }) => (
    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center gap-4">
            <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-meta-2 dark:bg-meta-4 ${color}`}>
                {icon}
            </div>
            <div>
                <p className="text-xs font-bold uppercase text-body tracking-wider">{label}</p>
                <h4 className="text-xl font-bold text-black dark:text-white">{value}</h4>
            </div>
        </div>
    </div>
);

const AppointmentItem = ({ date, title, advisor, type }: AppointmentItemProps) => (
    <div className="flex items-center gap-4 border-b border-stroke pb-4 last:border-0 dark:border-strokedark">
        <div className="flex h-14 w-14 flex-col items-center justify-center rounded-lg bg-meta-2 dark:bg-meta-4 text-center border border-stroke dark:border-strokedark">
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