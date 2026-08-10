/* src/pages/parent/DashboardHome.tsx */
import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BsCalendar2Check,
    BsGraphUp,
    BsInfoCircle,
    BsArrowRight,
    BsStars
} from 'react-icons/bs';
import RegistrationChart from '../../src/components/RegistrationChart';
import { supabase } from '../../utils/supabaseClient';

const ParentDashboardHome = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [parentProfile, setParentProfile] = useState<any>(null);
    const [children, setChildren] = useState<any[]>([]);
    const [activeChildIndex, setActiveChildIndex] = useState(0);
    const [latestMeasurement, setLatestMeasurement] = useState<any>(null);
    const [measurementHistory, setMeasurementHistory] = useState<any[]>([]);

    const currentChild = children[activeChildIndex];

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
                children: m.weight || 0, // Using 'children' key to map to Weight in your chart
                families: m.height || 0, // Using 'families' key to map to Height
                advisors: 0
            }));
    }, [measurementHistory]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
                <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {/* Header Section */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white">
                        Welcome back, {parentProfile?.full_name?.split(' ')[0] || 'Parent'}
                    </h2>
                    <p className="text-sm text-body">
                        Sector: <span className="font-medium text-primary">{parentProfile?.sector || 'N/A'}</span> • Viewing {currentChild?.first_name}'s Progress
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {children.map((child, i) => (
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
                    ))}
                </div>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <StatCard
                    icon={<BsGraphUp size={20} />}
                    color="text-primary"
                    label="Status"
                    value={latestMeasurement?.status || "Pending"}
                />
                <StatCard
                    icon={<BsCalendar2Check size={20} />}
                    color="text-meta-3"
                    label="Next Visit"
                    value="15 Apr 2026"
                />
                <StatCard
                    icon={<BsInfoCircle size={20} />}
                    color="text-meta-5"
                    label="Last Measured"
                    value={latestMeasurement ? new Date(latestMeasurement.recorded_at).toLocaleDateString() : "N/A"}
                />
            </div>

            <div className="grid grid-cols-12 gap-6">
                {/* Growth Progress Chart */}
                <div className="col-span-12 xl:col-span-8">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-xl font-semibold text-black dark:text-white">Growth Trends</h3>

                            <div className="flex items-center gap-3">
                                {/* CONSULT AI BUTTON */}
                                <button
                                    onClick={() => navigate('/parent/wellness-ai', { state: { childId: currentChild?.id } })}
                                    className="flex items-center gap-2 rounded-md bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-all duration-200"
                                >
                                    <BsStars className="animate-pulse" />
                                    Consult AI
                                </button>

                                <select className="bg-transparent text-sm font-medium outline-none text-primary cursor-pointer border border-stroke dark:border-strokedark rounded-md px-2 py-2">
                                    <option>Weight (kg)</option>
                                    <option>Height (cm)</option>
                                </select>
                            </div>
                        </div>

                        {chartData.length > 0 ? (
                            <RegistrationChart data={chartData} loading={false} />
                        ) : (
                            <div className="flex h-60 items-center justify-center border-2 border-dashed border-stroke text-body italic rounded-lg">
                                No measurement history for {currentChild?.first_name}
                            </div>
                        )}
                    </div>
                </div>

                {/* Upcoming Visits Sidebar */}
                <div className="col-span-12 xl:col-span-4">
                    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark h-full">
                        <h3 className="mb-5 text-xl font-semibold text-black dark:text-white">Upcoming Visits</h3>
                        <div className="flex flex-col gap-5">
                            <AppointmentItem date="15 Apr" title="Growth Check" advisor="Musa J." type="Routine" />
                            <AppointmentItem date="22 Apr" title="Vitamin A" advisor="Sarah K." type="Medical" />
                        </div>
                        <button className="mt-8 flex w-full items-center justify-center gap-2 rounded bg-primary p-3 font-medium text-white hover:bg-opacity-90 transition-all shadow-lg">
                            Request Appointment <BsArrowRight />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

/* Sub-components remained largely the same but with refined padding/colors */
const StatCard = ({ icon, color, label, value }: any) => (
    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center gap-4">
            <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-meta-2 dark:bg-meta-4 ${color}`}>
                {icon}
            </div>
            <div>
                <p className="text-[10px] font-bold uppercase text-bodydark2 tracking-widest">{label}</p>
                <h4 className="text-lg font-bold text-black dark:text-white leading-tight">{value}</h4>
            </div>
        </div>
    </div>
);

const AppointmentItem = ({ date, title, advisor, type }: any) => (
    <div className="flex items-center gap-4 border-b border-stroke pb-4 last:border-0 dark:border-strokedark">
        <div className="flex h-12 w-12 flex-col items-center justify-center rounded-lg bg-meta-2 dark:bg-meta-4 border border-stroke dark:border-strokedark">
            <span className="text-[10px] font-bold text-primary uppercase leading-none">{date.split(' ')[1]}</span>
            <span className="text-lg font-bold text-black dark:text-white">{date.split(' ')[0]}</span>
        </div>
        <div className="flex-1">
            <h5 className="text-sm font-bold text-black dark:text-white leading-snug">{title}</h5>
            <p className="text-[10px] text-body">Adv: {advisor} • <span className="text-primary font-medium">{type}</span></p>
        </div>
    </div>
);

export default ParentDashboardHome;