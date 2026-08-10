/* src/pages/admin/MeasurementsPage.tsx */
import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
    BsPersonPlus,
    BsSearch,
    BsX,
    BsFilter,
    BsArrowUpRight,
    BsArrowDownRight,
    BsDash,
    BsInfoCircle,
    BsClock,
    BsPlusCircle,
    BsEye,
    BsChevronDown,
    BsChevronUp,
    BsPersonCircle,
    BsHeartPulse,
    BsDownload,
    BsArrowRepeat,
    BsExclamationCircle
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import AddMeasurementModal from '../../src/components/Modals/AddMeasurementModal';
import { GrowthChart } from '../../src/components/Charts/GrowthChart';

// Types
interface Measurement {
    id: string;
    child_id: string;
    weight: number;
    height: number;
    muac: number;
    status: string;
    recorded_at: string;
    notes: string;
    recorded_by: string;
    created_at: string;
    whz_score?: number;
    bmi?: number;
    age_months?: number;
}

interface Child {
    id: string;
    first_name: string;
    last_name: string;
    sector: string;
    district?: string;
    village?: string;
    sex: 'M' | 'F';
    age_months: number;
    dob: string;
}

interface GrowthTrend {
    deltaZ: number;
    direction: 'up' | 'down' | 'stable';
    color: string;
    label: string;
}

interface JoinedMeasurement extends Omit<Measurement, 'status'> {
    id: string;
    status?: string;
    fullHistory: any[];
    trend: GrowthTrend;
    children: Child;
}

type TriageFilter = 'ALL' | 'SAM' | 'MAM' | 'NORMAL';

// Helper function to calculate trend
const calculateTrend = (current: any, previous: any | null): GrowthTrend => {
    if (!previous) {
        return { deltaZ: 0, direction: 'stable', color: 'text-gray-400', label: 'First' };
    }

    const deltaZ = (current.whz_score || 0) - (previous.whz_score || 0);
    const direction = deltaZ > 0.1 ? 'up' : deltaZ < -0.1 ? 'down' : 'stable';
    const color = direction === 'up' ? 'text-green-500' : direction === 'down' ? 'text-red-500' : 'text-gray-400';
    const label = direction === 'up' ? 'Improving' : direction === 'down' ? 'Declining' : 'Stable';

    return { deltaZ, direction, color, label };
};

// Status badge component
const StatusBadge = ({ status }: { status?: string }) => {
    const styles: Record<string, string> = {
        SAM: 'text-red-500 bg-red-50 border-red-200 dark:bg-red-900/20 dark:text-red-400',
        MAM: 'text-orange-500 bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400',
        NORMAL: 'text-green-500 bg-green-50 border-green-200 dark:bg-green-900/20 dark:text-green-400',
    };
    const style = (status && styles[status]) ? styles[status] : 'text-gray-500 bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:text-gray-400';
    return (
        <span className={`inline-flex rounded-full border py-1 px-3 text-[10px] font-black ${style}`}>
            {status || 'PENDING'}
        </span>
    );
};

const MeasurementsPage = () => {
    const [data, setData] = useState<JoinedMeasurement[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<TriageFilter>('ALL');
    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedChild, setSelectedChild] = useState<any>(null);
    const [viewingChildHistory, setViewingChildHistory] = useState<any[] | null>(null);
    const [chartMode, setChartMode] = useState<'weight' | 'height'>('weight');

    const fetchTriage = useCallback(async () => {
        setLoading(true);
        try {
            const { data: rawData, error } = await supabase
                .from('measurements')
                .select(`
          *,
          children!inner (
            id,
            first_name,
            last_name,
            sector,
            district,
            village,
            sex,
            age_months,
            dob
          )
        `)
                .order('recorded_at', { ascending: false });

            if (error) throw error;
            if (!rawData) {
                setData([]);
                setLoading(false);
                return;
            }

            // Group by child_id
            const grouped = rawData.reduce((acc: Record<string, any[]>, curr: any) => {
                if (!acc[curr.child_id]) acc[curr.child_id] = [];
                acc[curr.child_id].push(curr);
                return acc;
            }, {});

            // Process each child's measurements
            const processed = Object.values(grouped).map((history: any[]) => {
                const sortedHistory = [...history].sort(
                    (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
                );

                const current = sortedHistory[sortedHistory.length - 1];
                const previous = sortedHistory.length > 1 ? sortedHistory[sortedHistory.length - 2] : null;

                return {
                    ...current,
                    fullHistory: sortedHistory,
                    trend: calculateTrend(current, previous)
                } as JoinedMeasurement;
            });

            setData(processed);
        } catch (err: any) {
            console.error('Error fetching measurements:', err);
            toast.error('Failed to load measurements');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTriage();
    }, [fetchTriage]);

    const stats = useMemo(() => ({
        total: data.length,
        sam: data.filter(d => d.status === 'SAM').length,
        mam: data.filter(d => d.status === 'MAM').length,
        normal: data.filter(d => d.status === 'NORMAL').length,
    }), [data]);

    const filteredData = useMemo(() => {
        return data.filter(item => {
            const fullName = `${item.children?.first_name || ''} ${item.children?.last_name || ''}`.toLowerCase();
            const nameMatch = fullName.includes(searchTerm.toLowerCase()) ||
                (item.children?.sector || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.children?.district || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.children?.village || '').toLowerCase().includes(searchTerm.toLowerCase());

            const statusMatch = filterStatus === 'ALL' || item.status === filterStatus;
            return nameMatch && statusMatch;
        });
    }, [data, searchTerm, filterStatus]);

    const toggleRow = (id: string) => {
        setExpandedRows(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    const handleOpenModal = (child: any = null) => {
        setSelectedChild(child);
        setIsModalOpen(true);
    };

    const handleViewHistory = (history: any[]) => {
        setViewingChildHistory(history);
    };

    // Handle URL parameter for child ID
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const childId = params.get('child');
        if (childId && data.length > 0) {
            const childData = data.find(item => item.child_id === childId);
            if (childData) {
                handleViewHistory(childData.fullHistory);
            }
        }
    }, [data]);

    // Clear history when component unmounts
    useEffect(() => {
        return () => {
            setViewingChildHistory(null);
        };
    }, []);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - date.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString();
    };

    const getTrendIcon = (trend: GrowthTrend) => {
        if (trend.deltaZ > 0.1) return <BsArrowUpRight className="text-green-500" />;
        if (trend.deltaZ < -0.1) return <BsArrowDownRight className="text-red-500" />;
        return <BsDash className="text-gray-400" />;
    };

    return (
        <div className="mx-auto max-w-screen-2xl p-3 sm:p-4 md:p-6 2xl:p-10">
            {/* Header */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold text-black dark:text-white sm:text-2xl">Growth Triage</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Sector-wide monitoring for acute malnutrition
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 sm:gap-3">
                    <button
                        onClick={() => {
                            // Quick refresh
                            fetchTriage();
                            toast.success('Data refreshed', { icon: '🔄' });
                        }}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-stroke bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                        <BsArrowRepeat className={loading ? 'animate-spin' : ''} size={16} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button
                        onClick={() => handleOpenModal()}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors sm:px-4 sm:py-2.5"
                    >
                        <BsPersonPlus size={16} className="sm:size-[20]" />
                        <span className="hidden sm:inline">Record New Triage</span>
                        <span className="sm:hidden">Record</span>
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
                <div className="rounded-sm border border-stroke bg-white p-3 shadow-default dark:border-strokedark dark:bg-boxdark sm:p-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 sm:h-10 sm:w-10">
                            <BsHeartPulse size={14} className="sm:size-[20]" />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-black dark:text-white sm:text-2xl">{stats.total}</h4>
                            <p className="truncate text-[10px] text-gray-500 dark:text-gray-400 sm:text-sm">Total</p>
                        </div>
                    </div>
                </div>
                <div className="rounded-sm border border-stroke bg-white p-3 shadow-default dark:border-strokedark dark:bg-boxdark border-l-4 border-l-green-500 sm:p-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400 sm:h-10 sm:w-10">
                            <span className="text-sm font-bold sm:text-lg">{stats.normal}</span>
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-black dark:text-white sm:text-2xl">Normal</h4>
                            <p className="truncate text-[10px] text-gray-500 dark:text-gray-400 sm:text-sm">Healthy</p>
                        </div>
                    </div>
                </div>
                <div className="rounded-sm border border-stroke bg-white p-3 shadow-default dark:border-strokedark dark:bg-boxdark border-l-4 border-l-orange-500 sm:p-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400 sm:h-10 sm:w-10">
                            <BsClock size={14} className="sm:size-[20]" />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-black dark:text-white sm:text-2xl">{stats.mam}</h4>
                            <p className="truncate text-[10px] text-gray-500 dark:text-gray-400 sm:text-sm">MAM</p>
                        </div>
                    </div>
                </div>
                <div className="rounded-sm border border-stroke bg-white p-3 shadow-default dark:border-strokedark dark:bg-boxdark border-l-4 border-l-red-500 sm:p-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400 sm:h-10 sm:w-10">
                            <BsExclamationCircle size={14} className="sm:size-[20]" />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-black dark:text-white sm:text-2xl">{stats.sam}</h4>
                            <p className="truncate text-[10px] text-gray-500 dark:text-gray-400 sm:text-sm">SAM</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="mb-4 rounded-sm border border-stroke bg-white p-3 shadow-default dark:border-strokedark dark:bg-boxdark sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full sm:max-w-sm">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 sm:left-4">
                            <BsSearch size={14} className="sm:size-[18]" />
                        </span>
                        <input
                            type="text"
                            placeholder="Search name, sector, district..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full rounded-lg border border-stroke bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white sm:py-2.5 sm:pl-11 sm:pr-5"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="hidden text-[10px] font-bold uppercase text-gray-500 sm:flex sm:items-center sm:gap-1">
                            <BsFilter /> Priority:
                        </span>
                        {(['ALL', 'SAM', 'MAM', 'NORMAL'] as TriageFilter[]).map((s) => (
                            <button
                                key={s}
                                onClick={() => setFilterStatus(s)}
                                className={`rounded-full border px-3 py-1 text-[10px] font-bold transition-all sm:px-4 sm:text-xs ${filterStatus === s
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-stroke bg-white text-gray-500 hover:border-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400'
                                    }`}
                            >
                                {s === 'ALL' ? 'All' : s}
                            </button>
                        ))}
                        {filterStatus !== 'ALL' && (
                            <button
                                onClick={() => setFilterStatus('ALL')}
                                className="text-xs text-gray-400 hover:text-primary transition-colors"
                            >
                                <BsX size={14} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Growth Chart - When viewing history */}
            {viewingChildHistory && viewingChildHistory.length > 0 && (
                <div className="mb-4 rounded-sm border border-stroke bg-white p-4 shadow-lg dark:border-strokedark dark:bg-boxdark sm:p-6 animate-fade-in">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="text-base font-bold text-black dark:text-white sm:text-xl">
                                {viewingChildHistory[0]?.children?.first_name || 'Child'}'s Growth
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {viewingChildHistory.length} measurements recorded
                            </p>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-4">
                            <div className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-meta-4 sm:p-1">
                                {(['weight', 'height'] as const).map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => setChartMode(m)}
                                        className={`rounded-md px-2 py-0.5 text-[8px] font-black uppercase transition-all sm:px-3 sm:py-1 sm:text-[10px] ${chartMode === m
                                            ? 'bg-white text-primary shadow dark:bg-boxdark'
                                            : 'text-gray-500 dark:text-gray-400'
                                            }`}
                                    >
                                        {m === 'weight' ? 'WAZ' : 'LAZ'}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setViewingChildHistory(null)}
                                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-danger transition-colors sm:p-2"
                            >
                                <BsX size={20} className="sm:size-[28]" />
                            </button>
                        </div>
                    </div>
                    <div className="h-[200px] sm:h-[300px]">
                        <GrowthChart
                            data={viewingChildHistory}
                            mode={chartMode}
                            sex={viewingChildHistory[0]?.children?.sex === 'M' ? 'male' : 'female'}
                        />
                    </div>
                </div>
            )}

            {/* Results Count */}
            <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 sm:mb-3 sm:text-sm">
                <span>Showing {filteredData.length} of {data.length} children</span>
                {loading && <span>Loading...</span>}
            </div>

            {/* Table - Desktop */}
            <div className="hidden rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark sm:block overflow-x-auto">
                <table className="w-full table-auto">
                    <thead>
                        <tr className="bg-gray-50 text-left dark:bg-meta-4">
                            <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#1C2434] dark:text-white">Child</th>
                            <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#1C2434] dark:text-white text-center">Status</th>
                            <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#1C2434] dark:text-white text-center">Trend</th>
                            <th className="py-3 px-4 text-right text-xs font-bold uppercase tracking-wider text-[#1C2434] dark:text-white">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loading ? (
                            <tr>
                                <td colSpan={4} className="py-12 text-center">
                                    <div className="flex items-center justify-center">
                                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
                                        <span className="ml-3 text-gray-500 dark:text-gray-400">Loading measurements...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : filteredData.length > 0 ? (
                            filteredData.map((item) => (
                                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                    <td className="py-3 px-4">
                                        <button
                                            onClick={() => handleViewHistory(item.fullHistory)}
                                            className="flex items-center gap-3 text-left hover:text-primary transition-colors"
                                        >
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-meta-4">
                                                <BsPersonCircle size={20} />
                                            </div>
                                            <div>
                                                <h5 className="font-bold text-black dark:text-white">
                                                    {item.children?.first_name} {item.children?.last_name}
                                                </h5>
                                                <p className="text-[10px] uppercase text-gray-500 dark:text-gray-400">
                                                    {item.children?.sector || 'N/A'}
                                                </p>
                                            </div>
                                        </button>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <StatusBadge status={item.status} />
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <div className={`inline-flex items-center gap-1 text-sm font-bold ${item.trend?.color || 'text-gray-400'}`}>
                                            {getTrendIcon(item.trend)}
                                            <span>{Math.abs(item.trend?.deltaZ || 0).toFixed(2)}</span>
                                        </div>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                        <button
                                            onClick={() => {
                                                const childData = {
                                                    id: item.children?.id,
                                                    first_name: item.children?.first_name,
                                                    last_name: item.children?.last_name,
                                                    sector: item.children?.sector,
                                                    district: item.children?.district,
                                                    village: item.children?.village,
                                                    sex: item.children?.sex,
                                                    age_months: item.children?.age_months,
                                                    dob: item.children?.dob
                                                };
                                                handleOpenModal(childData);
                                            }}
                                            className="rounded-md border border-primary px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-all"
                                        >
                                            Record Triage
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="py-12 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <BsInfoCircle className="text-3xl text-gray-300 dark:text-gray-600" />
                                        <p className="font-medium text-gray-500 dark:text-gray-400">No records match your filters</p>
                                        <p className="text-sm text-gray-400 dark:text-gray-500">
                                            {searchTerm || filterStatus !== 'ALL' ?
                                                'Try adjusting your search or filters' :
                                                'No measurements recorded yet'}
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card View */}
            <div className="space-y-3 sm:hidden">
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="card p-4 animate-pulse">
                            <div className="flex items-center gap-3">
                                <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-white/10"></div>
                                <div className="flex-1">
                                    <div className="h-5 w-32 rounded bg-gray-200 dark:bg-white/10"></div>
                                    <div className="mt-1 h-4 w-24 rounded bg-gray-200 dark:bg-white/10"></div>
                                </div>
                            </div>
                        </div>
                    ))
                ) : filteredData.length === 0 ? (
                    <div className="card p-8 text-center">
                        <BsInfoCircle className="mx-auto text-3xl text-gray-300" />
                        <p className="mt-2 font-medium text-gray-500">No measurements found</p>
                    </div>
                ) : (
                    filteredData.map((item) => {
                        const isExpanded = expandedRows.has(item.id);
                        return (
                            <div key={item.id} className="card overflow-hidden p-4">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-meta-4">
                                        <BsPersonCircle size={28} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <button
                                            onClick={() => handleViewHistory(item.fullHistory)}
                                            className="text-left hover:text-primary transition-colors"
                                        >
                                            <p className="font-bold text-black dark:text-white">
                                                {item.children?.first_name} {item.children?.last_name}
                                            </p>
                                        </button>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-gray-500">
                                            <span className="text-[10px] uppercase">{item.children?.sector || 'N/A'}</span>
                                            <span>•</span>
                                            <StatusBadge status={item.status} />
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => toggleRow(item.id)}
                                        className="mt-1 rounded-lg p-1 text-gray-400 hover:bg-gray-100"
                                    >
                                        {isExpanded ? <BsChevronUp size={18} /> : <BsChevronDown size={18} />}
                                    </button>
                                </div>

                                <div className="mt-2 flex items-center justify-between text-sm">
                                    <div className={`flex items-center gap-1 font-bold ${item.trend?.color || 'text-gray-400'}`}>
                                        {getTrendIcon(item.trend)}
                                        <span>{Math.abs(item.trend?.deltaZ || 0).toFixed(2)}</span>
                                    </div>
                                    <button
                                        onClick={() => {
                                            const childData = {
                                                id: item.children?.id,
                                                first_name: item.children?.first_name,
                                                last_name: item.children?.last_name,
                                                sector: item.children?.sector,
                                                district: item.children?.district,
                                                village: item.children?.village,
                                                sex: item.children?.sex,
                                                age_months: item.children?.age_months,
                                                dob: item.children?.dob
                                            };
                                            handleOpenModal(childData);
                                        }}
                                        className="rounded-md border border-primary px-3 py-1 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-all"
                                    >
                                        Record
                                    </button>
                                </div>

                                {isExpanded && (
                                    <div className="mt-3 border-t border-stroke pt-3 dark:border-strokedark space-y-2">
                                        <p className="text-sm text-gray-600 dark:text-gray-300">
                                            <span className="font-medium">District:</span> {item.children?.district || 'N/A'}
                                        </p>
                                        <p className="text-sm text-gray-600 dark:text-gray-300">
                                            <span className="font-medium">Village:</span> {item.children?.village || 'N/A'}
                                        </p>
                                        <p className="text-sm text-gray-600 dark:text-gray-300">
                                            <span className="font-medium">Age:</span> {item.children?.age_months || 0} months
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            Last measurement: {item.recorded_at ? formatDate(item.recorded_at) : 'N/A'}
                                        </p>
                                        <button
                                            onClick={() => handleViewHistory(item.fullHistory)}
                                            className="mt-1 flex items-center gap-1 text-sm font-bold text-primary hover:underline"
                                        >
                                            <BsEye size={14} /> View History
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Modal */}
            <AddMeasurementModal
                isOpen={isModalOpen}
                child={selectedChild}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedChild(null);
                }}
                onSuccess={() => {
                    setIsModalOpen(false);
                    setSelectedChild(null);
                    fetchTriage();
                }}
            />
        </div>
    );
};

export default MeasurementsPage;