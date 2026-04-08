/* src/pages/MeasurementsPage.tsx */
import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { calculateTrend, Measurement, GrowthTrend } from '../../utils/growthLogic';
import AddMeasurementModal from '../../src/components/Modals/AddMeasurementModal';
import { GrowthChart } from '../../src/components/Charts/GrowthChart';
import { BsPersonPlus, BsSearch, BsX, BsFilter } from 'react-icons/bs';

interface JoinedMeasurement extends Measurement {
    id: string;
    fullHistory: any[];
    trend: GrowthTrend;
    children: {
        id: string;
        first_name: string;
        last_name: string;
        sector: string;
        sex: 'M' | 'F';
        age_months: number;
    };
}

type TriageFilter = 'ALL' | 'SAM' | 'MAM' | 'NORMAL';

const MeasurementsPage = () => {
    const [data, setData] = useState<JoinedMeasurement[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<TriageFilter>('ALL');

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
                    children!inner (id, first_name, last_name, sector, sex, age_months)
                `)
                .order('recorded_at', { ascending: false });

            if (error) throw error;
            if (!rawData) return;

            // Group by child_id to find latest and previous for trends
            const grouped = rawData.reduce((acc: Record<string, any[]>, curr: any) => {
                if (!acc[curr.child_id]) acc[curr.child_id] = [];
                acc[curr.child_id].push(curr);
                return acc;
            }, {});

            const processed = Object.values(grouped).map((history) => {
                const current = history[0];
                const previous = history[1];
                return {
                    ...current,
                    fullHistory: history,
                    trend: calculateTrend(current, previous)
                } as JoinedMeasurement;
            });

            setData(processed);
        } catch (err) {
            console.error('Error fetching measurements:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchTriage(); }, [fetchTriage]);

    const stats = useMemo(() => ({
        total: data.length,
        sam: data.filter(d => d.status === 'SAM').length,
        mam: data.filter(d => d.status === 'MAM').length,
    }), [data]);

    const filteredData = useMemo(() => {
        return data.filter(item => {
            const nameMatch = `${item.children?.first_name} ${item.children?.last_name}`
                .toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
                item.children?.sector.toLowerCase().includes(searchTerm.toLowerCase());

            const statusMatch = filterStatus === 'ALL' || item.status === filterStatus;

            return nameMatch && statusMatch;
        });
    }, [data, searchTerm, filterStatus]);

    const handleOpenModal = (child: any = null) => {
        setSelectedChild(child);
        setIsModalOpen(true);
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white">Growth Triage</h2>
                    <p className="text-sm text-body">Active monitoring for acute malnutrition</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 rounded bg-primary py-2.5 px-6 font-medium text-white hover:bg-opacity-90 transition shadow-md"
                >
                    <BsPersonPlus size={20} /> Record New Triage
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark">
                    <h4 className="text-xs font-bold uppercase text-body">Total Monitored</h4>
                    <p className="mt-1 text-2xl font-black text-black dark:text-white">{stats.total}</p>
                </div>
                <div className="rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark border-l-4 border-l-red-500">
                    <h4 className="text-xs font-bold uppercase text-red-500">Active SAM Cases</h4>
                    <p className="mt-1 text-2xl font-black text-black dark:text-white">{stats.sam}</p>
                </div>
                <div className="rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark border-l-4 border-l-orange-500">
                    <h4 className="text-xs font-bold uppercase text-orange-500">Active MAM Cases</h4>
                    <p className="mt-1 text-2xl font-black text-black dark:text-white">{stats.mam}</p>
                </div>
            </div>

            {/* Filters Section */}
            <div className="flex flex-col gap-4 bg-white p-4 rounded-sm border border-stroke shadow-default dark:border-strokedark dark:bg-boxdark">
                <div className="relative flex-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-body">
                        <BsSearch />
                    </span>
                    <input
                        type="text"
                        placeholder="Search by name or sector..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-lg border border-stroke bg-gray-50 py-2.5 pl-11 pr-5 outline-none focus:border-primary dark:border-form-strokedark dark:bg-form-input"
                    />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-xs font-bold text-body flex items-center gap-1 whitespace-nowrap">
                        <BsFilter /> PRIORITY:
                    </span>
                    {(['ALL', 'SAM', 'MAM', 'NORMAL'] as TriageFilter[]).map((status) => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-4 py-1 rounded-full text-xs font-bold border transition-all whitespace-nowrap ${filterStatus === status
                                ? 'bg-primary border-primary text-white'
                                : 'bg-white border-stroke text-body hover:border-primary'
                                }`}
                        >
                            {status === 'ALL' ? 'Show All' : status}
                        </button>
                    ))}
                </div>
            </div>

            {/* History Chart (Conditional) */}
            {viewingChildHistory && (
                <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold text-black dark:text-white">
                                Growth Curve: {viewingChildHistory[0].children.first_name}
                            </h3>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex p-1 bg-gray-100 rounded-lg dark:bg-meta-4">
                                <button
                                    onClick={() => setChartMode('weight')}
                                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${chartMode === 'weight' ? 'bg-white shadow text-primary' : 'text-body'}`}
                                >WAZ</button>
                                <button
                                    onClick={() => setChartMode('height')}
                                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${chartMode === 'height' ? 'bg-white shadow text-success' : 'text-body'}`}
                                >LAZ</button>
                            </div>
                            <button onClick={() => setViewingChildHistory(null)} className="text-body hover:text-danger"><BsX size={28} /></button>
                        </div>
                    </div>
                    <GrowthChart
                        data={viewingChildHistory}
                        mode={chartMode}
                        sex={viewingChildHistory[0].children.sex === 'M' ? 'male' : 'female'}
                    />
                </div>
            )}

            {/* Table */}
            <div className="rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark overflow-hidden">
                <table className="w-full table-auto text-left">
                    <thead>
                        <tr className="bg-gray-2 dark:bg-meta-4">
                            <th className="py-4 px-4 font-semibold text-black dark:text-white">Child Details</th>
                            <th className="py-4 px-4 font-semibold text-black dark:text-white text-center">Triage Status</th>
                            <th className="py-4 px-4 font-semibold text-black dark:text-white text-center">Trend (WHZ)</th>
                            <th className="py-4 px-4 font-semibold text-black dark:text-white text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.length > 0 ? filteredData.map((item) => (
                            <tr key={item.id} className="border-b border-stroke dark:border-strokedark hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                <td className="py-4 px-4 cursor-pointer" onClick={() => setViewingChildHistory(item.fullHistory)}>
                                    <h5 className="font-bold text-black dark:text-white">{item.children?.first_name} {item.children?.last_name}</h5>
                                    <span className="text-xs text-body uppercase tracking-wider">{item.children?.sector}</span>
                                </td>
                                <td className="py-4 px-4 text-center">
                                    <span className={`inline-flex rounded-full border py-1 px-4 text-xs font-bold ${item.status === 'SAM' ? 'text-red-500 bg-red-50 border-red-200' :
                                        item.status === 'MAM' ? 'text-orange-500 bg-orange-50 border-orange-200' :
                                            'text-green-500 bg-green-50 border-green-200'
                                        }`}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className="py-4 px-4 text-center font-bold">
                                    <div className={item.trend.color}>
                                        {item.trend.icon} {Math.abs(item.trend.deltaZ).toFixed(2)}
                                    </div>
                                </td>
                                <td className="py-4 px-4 text-right">
                                    <button
                                        onClick={() => handleOpenModal(item.children)}
                                        className="rounded-md border border-primary py-1.5 px-4 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-all"
                                    >
                                        Add Measurement
                                    </button>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={4} className="py-10 text-center text-body italic">No records found matching current filters.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <AddMeasurementModal
                    isOpen={isModalOpen}
                    child={selectedChild}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        setIsModalOpen(false);
                        fetchTriage();
                    }}
                />
            )}
        </div>
    );
};

export default MeasurementsPage;