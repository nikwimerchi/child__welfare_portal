/* src/pages/parent/ChildrenPage.tsx */
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BsPersonPlus,
    BsPersonCircle,
    BsSearch,
    BsInfoCircle,
    BsArrowRight,
    BsGraphUpArrow,
    BsClipboard2Heart,
    BsCalendarCheck,
    BsExclamationTriangle,
    BsCheckCircle,
    BsClock
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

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
    created_at: string;
}

interface ChildWithStatus extends Child {
    latest_status?: string;
    latest_measurement_date?: string;
}

// --- Sub-Components ---
const StatusBadge = ({ status }: { status?: string }) => {
    if (!status || status === 'PENDING') return null;

    const styles: Record<string, string> = {
        SAM: 'bg-red-500/20 text-red-400 border-red-500/30',
        MAM: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
        NORMAL: 'bg-green-500/20 text-green-400 border-green-500/30',
    };
    const style = styles[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30';

    const getStatusIcon = () => {
        if (status === 'SAM') return <BsExclamationTriangle size={12} className="text-red-400" />;
        if (status === 'MAM') return <BsClock size={12} className="text-orange-400" />;
        if (status === 'NORMAL') return <BsCheckCircle size={12} className="text-green-400" />;
        return null;
    };

    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style}`}>
            {getStatusIcon()}
            {status}
        </span>
    );
};

const ChildrenPage = () => {
    const navigate = useNavigate();
    const [children, setChildren] = useState<ChildWithStatus[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // --- Fetch Data ---
    const fetchChildren = useCallback(async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // 1. Fetch basic child data
            const { data: childrenData, error: childError } = await supabase
                .from('children')
                .select('*')
                .eq('parent_id', user.id)
                .order('created_at', { ascending: false });

            if (childError) throw childError;

            if (!childrenData || childrenData.length === 0) {
                setChildren([]);
                return;
            }

            // 2. Fetch the latest measurement status for each child efficiently
            const childIds = childrenData.map(c => c.id);
            const { data: measurementsData, error: measureError } = await supabase
                .from('measurements')
                .select('child_id, status, recorded_at')
                .in('child_id', childIds)
                .order('recorded_at', { ascending: false });

            if (measureError) throw measureError;

            // 3. Combine data (Map latest measurement to child)
            const childMap = new Map<string, { status: string; recorded_at: string }>();
            if (measurementsData) {
                for (const m of measurementsData) {
                    if (!childMap.has(m.child_id)) {
                        childMap.set(m.child_id, { status: m.status, recorded_at: m.recorded_at });
                    }
                }
            }

            const enrichedChildren = childrenData.map(child => ({
                ...child,
                latest_status: childMap.get(child.id)?.status,
                latest_measurement_date: childMap.get(child.id)?.recorded_at
            }));

            setChildren(enrichedChildren);

        } catch (error: any) {
            console.error('Error fetching children:', error);
            toast.error('Failed to load children: ' + error.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchChildren();
        const channel = supabase
            .channel('parent_children_changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, () => fetchChildren())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, () => fetchChildren())
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchChildren]);

    // --- Filter ---
    const filteredChildren = children.filter(child => {
        const fullName = `${child.first_name} ${child.last_name}`.toLowerCase();
        return fullName.includes(searchTerm.toLowerCase()) ||
            child.sector.toLowerCase().includes(searchTerm.toLowerCase()) ||
            child.village.toLowerCase().includes(searchTerm.toLowerCase());
    });

    // --- Helper Functions ---
    const calculateAge = (dob: string) => {
        const birthDate = new Date(dob);
        const today = new Date();
        let months = (today.getFullYear() - birthDate.getFullYear()) * 12;
        months -= birthDate.getMonth();
        months += today.getMonth();
        return months <= 0 ? 'Newborn' : `${months} months`;
    };

    const navigateToChildDetails = (childId: string) => {
        // Navigate to a detail page, or you can redirect to measurements or growth
        navigate(`/parent/growth?childId=${childId}`);
    };

    // --- Render ---
    return (
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-[#111923] p-3 sm:p-4 md:p-6 2xl:p-10">

            {/* Header Section */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white sm:text-3xl flex items-center gap-3">
                        My Children
                        <span className="text-sm font-normal text-[#8A99AF] bg-[#2C3B52] px-3 py-0.5 rounded-full">
                            {children.length}
                        </span>
                    </h2>
                    <p className="mt-1 text-sm text-[#8A99AF]">
                        Manage profiles, view growth status, and track health records.
                    </p>
                </div>

                <button
                    onClick={() => toast.success('Feature coming soon!')}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-all hover:-translate-y-0.5 hover:bg-blue-700 sm:w-auto"
                >
                    <BsPersonPlus size={18} />
                    Add New Child
                </button>
            </div>

            {/* Search Bar */}
            <div className="rounded-xl border border-[#2C3B52] bg-[#1A222C] p-4 shadow-sm">
                <div className="relative w-full">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A99AF]">
                        <BsSearch size={18} />
                    </span>
                    <input
                        type="text"
                        placeholder="Search by name, sector, or village..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-lg border border-[#2C3B52] bg-transparent py-2.5 pl-12 pr-4 text-sm text-white outline-none placeholder:text-[#8A99AF] focus:border-blue-500"
                    />
                </div>
            </div>

            {/* Content Area */}
            {loading ? (
                <div className="flex h-60 items-center justify-center">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue-600 border-t-transparent"></div>
                </div>
            ) : filteredChildren.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2C3B52] bg-[#1A222C] py-16">
                    <div className="mb-4 rounded-full bg-[#2C3B52] p-4 text-[#8A99AF]">
                        <BsPersonCircle size={48} />
                    </div>
                    <h3 className="mb-1 text-lg font-semibold text-white">
                        {searchTerm ? 'No children found' : 'No children registered yet'}
                    </h3>
                    <p className="text-sm text-[#8A99AF]">
                        {searchTerm
                            ? 'Try adjusting your search terms.'
                            : 'Click "Add New Child" to get started with tracking.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredChildren.map((child) => (
                        <div
                            key={child.id}
                            className="group relative flex flex-col rounded-2xl border border-[#2C3B52] bg-[#1A222C] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/10"
                        >
                            {/* Quick Action Buttons (Top Right) */}
                            <div className="absolute right-4 top-4 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                                <button
                                    onClick={() => navigate(`/parent/measurements?childId=${child.id}`)}
                                    className="rounded-md bg-[#2C3B52] p-1.5 text-[#8A99AF] transition-colors hover:bg-blue-600 hover:text-white"
                                    title="View Measurements"
                                >
                                    <BsCalendarCheck size={16} />
                                </button>
                                <button
                                    onClick={() => navigate(`/parent/growth?childId=${child.id}`)}
                                    className="rounded-md bg-[#2C3B52] p-1.5 text-[#8A99AF] transition-colors hover:bg-blue-600 hover:text-white"
                                    title="View Growth"
                                >
                                    <BsGraphUpArrow size={16} />
                                </button>
                            </div>

                            {/* Avatar & Name */}
                            <div className="mb-3 flex items-center gap-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#2C3B52] text-blue-500">
                                    <BsPersonCircle size={28} />
                                </div>
                                <div className="overflow-hidden">
                                    <button
                                        onClick={() => navigateToChildDetails(child.id)}
                                        className="text-lg font-bold text-white transition-colors hover:text-blue-500 truncate"
                                    >
                                        {child.first_name} {child.last_name}
                                    </button>
                                    <p className="flex items-center gap-2 text-xs text-[#8A99AF]">
                                        <span className="capitalize">{child.sex?.toLowerCase()}</span>
                                        <span>•</span>
                                        <span>{calculateAge(child.dob)}</span>
                                    </p>
                                </div>
                            </div>

                            {/* Location & Status Row */}
                            <div className="mt-auto flex items-center justify-between border-t border-[#2C3B52] pt-3">
                                <div className="text-[10px] text-[#8A99AF]">
                                    <p>{child.village || child.sector}</p>
                                    <p className="uppercase tracking-wider">{child.sector} Sector</p>
                                </div>

                                <StatusBadge status={child.latest_status} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ChildrenPage;