/* src/pages/parent/DashboardHome.tsx */
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BsCalendar2Check,
    BsGraphUp,
    BsInfoCircle,
    BsArrowRight,
    BsStars,
    BsHeartPulse,
    BsPersonCircle,
    BsClock,
    BsChevronDown,
    BsChevronUp
} from 'react-icons/bs';
import RegistrationChart from '../../src/components/RegistrationChart';
import { supabase } from '../../utils/supabaseClient';
import { format, formatDistanceToNow, parseISO, addDays } from 'date-fns';

// --- Types ---
interface Child {
    id: string;
    first_name: string;
    last_name: string;
    dob: string;
    sex: 'M' | 'F';
    sector: string;
    district: string;
    village: string;
    parent_id: string;
}

interface Measurement {
    id: string;
    child_id: string;
    recorded_at: string;
    weight: number;
    height: number;
    muac: number;
    whz_score: number;
    status: string;
}

interface Appointment {
    id: string;
    child_id: string;
    scheduled_date: string;
    title: string;
    advisor_name: string;
    type: string;
    status: string;
}

// --- Sub-Components ---
const StatCard = ({ icon, color, label, value, subValue }: { icon: any; color: string; label: string; value: string | number; subValue?: string }) => (
    <div className="group rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-strokedark dark:bg-boxdark">
        <div className="flex items-center gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-opacity-10 ${color} transition-transform duration-300 group-hover:scale-110 dark:bg-opacity-20`}>
                <div className={`${color}`}>{icon}</div>
            </div>
            <div className="overflow-hidden">
                <p className="truncate text-[10px] font-bold uppercase tracking-widest text-bodydark2">{label}</p>
                <h4 className="text-xl font-bold text-black dark:text-white truncate">{value}</h4>
                {subValue && <p className="text-[10px] text-body dark:text-gray-400">{subValue}</p>}
            </div>
        </div>
    </div>
);

const AppointmentItem = ({ date, title, advisor, type }: any) => (
    <div className="flex items-center gap-4 border-b border-stroke pb-4 last:border-0 dark:border-strokedark">
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-meta-2 dark:bg-meta-4 border border-stroke dark:border-strokedark">
            <span className="text-[10px] font-bold text-primary uppercase leading-none">
                {typeof date === 'string' ? date.split(' ')[1] : format(date, 'MMM')}
            </span>
            <span className="text-lg font-bold text-black dark:text-white">
                {typeof date === 'string' ? date.split(' ')[0] : format(date, 'd')}
            </span>
        </div>
        <div className="flex-1 min-w-0">
            <h5 className="text-sm font-bold text-black dark:text-white truncate">{title}</h5>
            <p className="text-[10px] text-body dark:text-gray-500 truncate">
                Adv: {advisor || 'N/A'} • <span className="text-primary font-medium">{type || 'Routine'}</span>
            </p>
        </div>
    </div>
);

// --- Main Component ---
const ParentDashboardHome = () => {
    const navigate = useNavigate();

    // State
    const [loading, setLoading] = useState(true);
    const [parentProfile, setParentProfile] = useState<any>(null);
    const [children, setChildren] = useState<Child[]>([]);
    const [activeChildIndex, setActiveChildIndex] = useState(0);
    const [latestMeasurement, setLatestMeasurement] = useState<Measurement | null>(null);
    const [measurementHistory, setMeasurementHistory] = useState<Measurement[]>([]);
    const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);
    const [isChildSelectorOpen, setIsChildSelectorOpen] = useState(false);

    const currentChild = children[activeChildIndex];

    // --- Fetch Data ---
    const fetchDashboardData = useCallback(async () => {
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

            // 2. Fetch Children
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
    }, []);

    const fetchChildDetails = useCallback(async () => {
        if (!currentChild) return;

        // 1. Fetch Measurements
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

        // 2. Fetch Next Appointment
        const { data: appointments } = await supabase
            .from('appointments')
            .select('*')
            .eq('child_id', currentChild.id)
            .gte('scheduled_date', new Date().toISOString().split('T')[0])
            .order('scheduled_date', { ascending: true })
            .limit(1);

        if (appointments && appointments.length > 0) {
            setNextAppointment(appointments[0]);
        } else {
            // Fallback: if no appt, set it 2 weeks from latest measurement or today
            const baseDate = measurements?.[0]?.recorded_at ? parseISO(measurements[0].recorded_at) : new Date();
            setNextAppointment({
                id: 'fallback',
                child_id: currentChild.id,
                scheduled_date: addDays(baseDate, 14).toISOString(),
                title: 'Suggested Follow-up',
                advisor_name: 'System Auto-schedule',
                type: 'Routine',
                status: 'pending'
            });
        }
    }, [currentChild]);

    // --- Effects ---
    useEffect(() => { fetchDashboardData(); }, [fetchDashboardData]);
    useEffect(() => { fetchChildDetails(); }, [fetchChildDetails]);

    useEffect(() => {
        const channel = supabase
            .channel('parent_dashboard_changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, () => {
                fetchDashboardData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, () => {
                fetchChildDetails();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchDashboardData, fetchChildDetails]);

    // --- Chart Data ---
    const chartData = useMemo(() => {
        if (measurementHistory.length === 0) return [];
        // Get last 6 measurements and reverse to show oldest to newest
        return measurementHistory
            .slice(0, 6)
            .reverse()
            .map(m => ({
                month: format(parseISO(m.recorded_at), 'MMM d'),
                children: m.weight || 0,
                families: m.height || 0,
                advisors: 0
            }));
    }, [measurementHistory]);

    // --- Helpers ---
    const getStatusColor = (status?: string) => {
        if (!status || status === 'PENDING') return 'text-gray-400 bg-gray-100 dark:bg-gray-800/50';
        if (status === 'SAM') return 'text-red-500 bg-red-100 dark:bg-red-900/20';
        if (status === 'MAM') return 'text-orange-500 bg-orange-100 dark:bg-orange-900/20';
        return 'text-green-500 bg-green-100 dark:bg-green-900/20';
    };

    const unifiedCardClass = "rounded-2xl border border-stroke bg-white p-5 shadow-sm transition-shadow hover:shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6";
    const unifiedButtonClass = "flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary transition-all duration-200 hover:bg-primary hover:text-white dark:hover:text-white";

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-slate-50/60 p-4 dark:bg-transparent md:p-6 2xl:p-10">

            {/* Header Section */}
            <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-sm dark:border-strokedark dark:from-boxdark dark:via-boxdark dark:to-slate-900 md:p-7">
                <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-900/20" />
                <div className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl flex items-center gap-3">
                        Welcome back, {parentProfile?.full_name?.split(' ')[0] || 'Parent'}
                        <span className="hidden sm:inline-flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                        <span className="inline-flex items-center gap-1">
                            <BsPersonCircle /> {parentProfile?.sector || 'N/A'} Sector
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span>{children.length} Child{children.length !== 1 ? 'ren' : ''} registered</span>
                    </div>
                </div>

                {/* Mobile Dropdown & Desktop Tabs for Children */}
                <div className="relative z-10 w-full sm:w-auto">
                    {/* Mobile Selector */}
                    <div className="sm:hidden">
                        <button
                            onClick={() => setIsChildSelectorOpen(!isChildSelectorOpen)}
                            className="flex w-full items-center justify-between rounded-lg border border-stroke bg-white px-4 py-3 text-sm font-medium text-black dark:border-strokedark dark:bg-boxdark dark:text-white shadow-sm"
                        >
                            <span>Viewing: <span className="text-primary font-bold">{currentChild?.first_name}</span></span>
                            {isChildSelectorOpen ? <BsChevronUp /> : <BsChevronDown />}
                        </button>
                        {isChildSelectorOpen && (
                            <div className="absolute left-0 right-0 top-full mt-2 rounded-lg border border-stroke bg-white p-2 shadow-lg dark:border-strokedark dark:bg-boxdark">
                                {children.map((child, i) => (
                                    <button
                                        key={child.id}
                                        onClick={() => { setActiveChildIndex(i); setIsChildSelectorOpen(false); }}
                                        className={`block w-full rounded-md px-4 py-2 text-left text-sm font-medium transition-colors ${activeChildIndex === i ? 'bg-primary text-white' : 'text-black dark:text-white hover:bg-gray-100 dark:hover:bg-meta-4'}`}
                                    >
                                        {child.first_name} {child.last_name}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Desktop Tabs */}
                    <div className="hidden sm:flex flex-wrap gap-2 border border-stroke dark:border-strokedark rounded-lg p-1 bg-white dark:bg-boxdark shadow-sm">
                        {children.map((child, i) => (
                            <button
                                key={child.id}
                                onClick={() => setActiveChildIndex(i)}
                                className={`rounded-md px-4 py-1.5 text-sm font-bold transition-all ${activeChildIndex === i
                                    ? 'bg-primary text-white shadow-sm'
                                    : 'text-black dark:text-white hover:bg-gray-100 dark:hover:bg-meta-4'
                                    }`}
                            >
                                {child.first_name}
                            </button>
                        ))}
                    </div>
                </div>
                </div>
            </div>

            {/* Metrics Cards - Fully Responsive */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                    icon={<BsGraphUp size={22} />}
                    color="text-primary"
                    label="Nutrition Status"
                    value={latestMeasurement?.status || "Pending"}
                    subValue={`Last recorded ${latestMeasurement ? formatDistanceToNow(parseISO(latestMeasurement.recorded_at), { addSuffix: true }) : 'Never'}`}
                />

                {/* Dynamic Next Appointment */}
                <StatCard
                    icon={<BsCalendar2Check size={22} />}
                    color="text-meta-3"
                    label="Next Visit"
                    value={nextAppointment ? format(parseISO(nextAppointment.scheduled_date), 'MMM d, yyyy') : 'Not Scheduled'}
                    subValue={nextAppointment?.title || ''}
                />

                <StatCard
                    icon={<BsHeartPulse size={22} />}
                    color="text-meta-5"
                    label="Latest Readings"
                    value={`${latestMeasurement?.weight || 0}kg / ${latestMeasurement?.height || 0}cm`}
                    subValue={latestMeasurement ? `MUAC: ${latestMeasurement.muac || 'N/A'}cm` : ''}
                />
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">

                {/* Growth Progress Chart (xl: Col span 8) */}
                <div className={`${unifiedCardClass} col-span-1 xl:col-span-8`}>
                    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-xl font-semibold text-black dark:text-white">Growth Trends</h3>
                            <p className="text-xs text-body dark:text-gray-400">Tracking {currentChild?.first_name}'s development over time</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {/* CONSULT AI BUTTON */}
                            <button
                                onClick={() => navigate('/parent/wellness-ai', { state: { childId: currentChild?.id } })}
                                className={unifiedButtonClass}
                            >
                                <BsStars className="animate-pulse" size={16} />
                                <span className="hidden sm:inline">Consult AI</span>
                            </button>

                            <select className="rounded-md border border-stroke bg-transparent px-3 py-2 text-sm font-medium outline-none text-primary cursor-pointer dark:border-strokedark dark:text-primary focus:border-primary">
                                <option>Weight (kg)</option>
                                <option>Height (cm)</option>
                            </select>
                        </div>
                    </div>

                    <div className="h-[240px] sm:h-[300px]">
                        {chartData.length > 0 ? (
                            <RegistrationChart data={chartData} loading={false} />
                        ) : (
                            <div className="flex h-full items-center justify-center rounded-lg border-2 border-dashed border-stroke text-body italic dark:border-strokedark">
                                <div className="text-center">
                                    <BsInfoCircle className="mx-auto text-3xl text-gray-300 dark:text-gray-600" />
                                    <p className="mt-2 font-medium">No measurement history</p>
                                    <p className="text-xs">Visit a health facility to record the first reading.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Upcoming Visits Sidebar (xl: Col span 4) */}
                <div className={`${unifiedCardClass} col-span-1 xl:col-span-4 h-full flex flex-col`}>
                    <div className="mb-6 flex items-center justify-between">
                        <h3 className="text-xl font-semibold text-black dark:text-white">Upcoming Visits</h3>
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                            {nextAppointment ? '1 Upcoming' : 'None'}
                        </span>
                    </div>

                    <div className="flex flex-col gap-4 flex-grow">
                        {nextAppointment ? (
                            <AppointmentItem
                                date={nextAppointment.scheduled_date}
                                title={nextAppointment.title}
                                advisor={nextAppointment.advisor_name}
                                type={nextAppointment.type}
                            />
                        ) : (
                            <div className="py-6 text-center text-body dark:text-gray-500 text-sm italic bg-gray-50 dark:bg-meta-4 rounded-lg">
                                No upcoming visits scheduled.
                            </div>
                        )}
                    </div>

                    <button className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-primary p-3.5 font-medium text-white transition-all hover:bg-opacity-90 shadow-md">
                        Request Appointment <BsArrowRight size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ParentDashboardHome;