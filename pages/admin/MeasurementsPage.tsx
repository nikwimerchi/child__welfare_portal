/* src/pages/MeasurementsPage.tsx */
import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { calculateTrend, Measurement, GrowthTrend } from '../../utils/growthLogic';
import AddMeasurementModal from '../../src/components/Modals/AddMeasurementModal';
import { GrowthChart } from '../../src/components/Charts/GrowthChart';
import { BsPersonPlus, BsSearch, BsX, BsFilter, BsArrowUpRight, BsArrowDownRight, BsDash } from 'react-icons/bs';

// Use Omit to allow status to be optional/undefined for the triage view
interface JoinedMeasurement extends Omit<Measurement, 'status'> {
    id: string;
    status?: string;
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

            const grouped = rawData.reduce((acc: Record<string, any[]>, curr: any) => {
                if (!acc[curr.child_id]) acc[curr.child_id] = [];
                acc[curr.child_id].push(curr);
                return acc;
            }, {});

            const processed = Object.values(grouped).map((history: any) => {
                const current = history[0];
                const previous = history[1] || null;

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
            const fullName = `${item.children?.first_name} ${item.children?.last_name}`.toLowerCase();
            const nameMatch = fullName.includes(searchTerm.toLowerCase()) ||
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
                    <p className="text-sm text-body">Sector-wide monitoring for acute malnutrition</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 rounded bg-primary py-2.5 px-6 font-medium text-white hover:bg-opacity-90 transition shadow-md"
                >
                    <BsPersonPlus size={20} /> Record New Triage
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <SummaryCard label="Total Monitored" value={stats.total} />
                <SummaryCard label="Active SAM Cases" value={stats.sam} color="border-l-red-500" labelColor="text-red-500" />
                <SummaryCard label="Active MAM Cases" value={stats.mam} color="border-l-orange-500" labelColor="text-orange-500" />
            </div>

            <div className="flex flex-col gap-4 bg-white p-4 rounded-sm border border-stroke shadow-default dark:border-strokedark dark:bg-boxdark">
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-body"><BsSearch /></span>
                    <input
                        type="text"
                        placeholder="Search name or sector..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-lg border border-stroke bg-gray-2 py-2.5 pl-11 pr-5 outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4"
                    />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[10px] font-bold text-body uppercase flex items-center gap-1">
                        <BsFilter /> Priority:
                    </span>
                    {(['ALL', 'SAM', 'MAM', 'NORMAL'] as TriageFilter[]).map((s) => (
                        <button
                            key={s}
                            onClick={() => setFilterStatus(s)}
                            className={`px-4 py-1 rounded-full text-xs font-bold border transition-all ${filterStatus === s ? 'bg-primary border-primary text-white' : 'bg-white border-stroke text-body hover:border-primary'
                                }`}
                        >
                            {s === 'ALL' ? 'Show All' : s}
                        </button>
                    ))}
                </div>
            </div>

            {viewingChildHistory && (
                <div className="rounded-sm border border-stroke bg-white p-6 shadow-lg dark:border-strokedark dark:bg-boxdark animate-fade-in">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold text-black dark:text-white">
                            History: {viewingChildHistory[0].children.first_name}
                        </h3>
                        <div className="flex items-center gap-4">
                            <div className="flex p-1 bg-gray-2 rounded-lg dark:bg-meta-4">
                                {(['weight', 'height'] as const).map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => setChartMode(m)}
                                        className={`px-3 py-1 rounded-md text-[10px] font-black uppercase transition-all ${chartMode === m ? 'bg-white shadow text-primary' : 'text-body'
                                            }`}
                                    >
                                        {m === 'weight' ? 'WAZ' : 'LAZ'}
                                    </button>
                                ))}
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

            <div className="rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark overflow-x-auto">
                <table className="w-full table-auto text-left">
                    <thead>
                        <tr className="bg-gray-2 dark:bg-meta-4">
                            <th className="py-4 px-4 font-semibold text-black dark:text-white">Child</th>
                            <th className="py-4 px-4 font-semibold text-black dark:text-white text-center">Status</th>
                            <th className="py-4 px-4 font-semibold text-black dark:text-white text-center">Trend</th>
                            <th className="py-4 px-4 font-semibold text-black dark:text-white text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.length > 0 ? filteredData.map((item) => (
                            <tr key={item.id} className="border-b border-stroke dark:border-strokedark hover:bg-gray-2 transition-colors">
                                <td className="py-4 px-4 cursor-pointer" onClick={() => setViewingChildHistory(item.fullHistory)}>
                                    <h5 className="font-bold text-black dark:text-white">{item.children?.first_name} {item.children?.last_name}</h5>
                                    <p className="text-[10px] text-body uppercase">{item.children?.sector}</p>
                                </td>
                                <td className="py-4 px-4 text-center">
                                    <StatusBadge status={item.status} />
                                </td>
                                <td className={`py-4 px-4 text-center font-bold text-sm ${item.trend?.color || 'text-body'}`}>
                                    <div className="flex items-center justify-center gap-1">
                                        {item.trend?.deltaZ > 0 ? <BsArrowUpRight /> : item.trend?.deltaZ < 0 ? <BsArrowDownRight /> : <BsDash />}
                                        {Math.abs(item.trend?.deltaZ || 0).toFixed(2)}
                                    </div>
                                </td>
                                <td className="py-4 px-4 text-right">
                                    <button
                                        onClick={() => handleOpenModal(item.children)}
                                        className="rounded-md border border-primary py-1.5 px-4 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-all"
                                    >
                                        Record Triage
                                    </button>
                                </td>
                            </tr>
                        )) : (
                            <tr><td colSpan={4} className="py-10 text-center text-body italic">No records match your filters.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <AddMeasurementModal
                isOpen={isModalOpen}
                child={selectedChild}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => { setIsModalOpen(false); fetchTriage(); }}
            />
        </div>
    );
};

const SummaryCard = ({ label, value, color = "", labelColor = "text-body" }: any) => (
    <div className={`rounded-sm border border-stroke bg-white p-4 shadow-default dark:border-strokedark dark:bg-boxdark border-l-4 ${color}`}>
        <h4 className={`text-[10px] font-bold uppercase ${labelColor}`}>{label}</h4>
        <p className="mt-1 text-2xl font-black text-black dark:text-white">{value}</p>
    </div>
);

// Accept optional status and provide fallback to fix TS error 2322
const StatusBadge = ({ status }: { status?: string }) => {
    const styles: Record<string, string> = {
        SAM: 'text-red-500 bg-red-50 border-red-200',
        MAM: 'text-orange-500 bg-orange-50 border-orange-200',
        NORMAL: 'text-green-500 bg-green-50 border-green-200',
    };
    const style = (status && styles[status]) ? styles[status] : 'text-body bg-gray-2 border-stroke';
    return <span className={`inline-flex rounded-full border py-1 px-4 text-[10px] font-black ${style}`}>{status || 'PENDING'}</span>;
};

export default MeasurementsPage;