/* src/pages/MeasurementsPage.tsx */
import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { calculateTrend, Measurement, GrowthTrend } from '../../utils/growthLogic';
import AddMeasurementModal from '../../src/components/Modals/AddMeasurementModal';
import { BsPersonPlus, BsSearch, BsArrowUpRight, BsArrowDownRight, BsDash } from 'react-icons/bs';

interface JoinedMeasurement extends Measurement {
    id: string;
    child_id: string;
    status: string;
    children: {
        id: string;
        first_name: string;
        last_name: string;
        sector: string;
        sex: string;
        age_months: number;
    };
    trend: GrowthTrend;
}

const MeasurementsPage = () => {
    const [data, setData] = useState<JoinedMeasurement[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedChild, setSelectedChild] = useState<any>(null);

    const fetchTriage = useCallback(async () => {
        setLoading(true);
        try {
            const { data: rawData, error } = await supabase
                .from('measurements')
                .select(`
                    *,
                    children (id, first_name, last_name, sector, sex, age_months)
                `)
                .order('recorded_at', { ascending: false });

            if (error) throw error;
            if (!rawData) return;

            // Group by child_id and keep only the 2 most recent for trend calculation
            const grouped = rawData.reduce((acc: Record<string, any[]>, curr: any) => {
                if (!acc[curr.child_id]) acc[curr.child_id] = [];
                if (acc[curr.child_id].length < 2) acc[curr.child_id].push(curr);
                return acc;
            }, {});

            const processed = Object.values(grouped).map((history) => {
                const current = history[0];
                const previous = history[1]; // undefined if only 1 record exists
                return {
                    ...current,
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

    useEffect(() => {
        fetchTriage();
    }, [fetchTriage]);

    const filteredData = useMemo(() => {
        const query = searchTerm.toLowerCase();
        return data.filter((item) => {
            const fullName = `${item.children?.first_name} ${item.children?.last_name}`.toLowerCase();
            return fullName.includes(query) || item.children?.sector.toLowerCase().includes(query);
        });
    }, [data, searchTerm]);

    const handleOpenModal = (childData: any = null) => {
        setSelectedChild(childData);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedChild(null);
    };

    const getStatusStyles = (status: string) => {
        switch (status?.toUpperCase()) {
            case 'SAM': return 'bg-red-500/10 text-red-600 border-red-200 dark:border-red-500/20';
            case 'MAM': return 'bg-orange-500/10 text-orange-600 border-orange-200 dark:border-orange-500/20';
            default: return 'bg-green-500/10 text-green-600 border-green-200 dark:border-green-500/20';
        }
    };

    return (
        <div className="flex flex-col gap-6">
            {/* Header Area */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-black dark:text-white">Growth Triage</h2>
                    <p className="text-sm text-body">Monitoring the latest status per child</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 rounded-md bg-primary py-2.5 px-6 font-medium text-white transition hover:bg-opacity-90 shadow-md"
                >
                    <BsPersonPlus size={20} />
                    <span>Record New Triage</span>
                </button>
            </div>

            {/* Search Bar */}
            <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-body group-focus-within:text-primary">
                    <BsSearch />
                </span>
                <input
                    type="text"
                    placeholder="Search by name or sector..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-lg border-[1.5px] border-stroke bg-white py-3 pl-11 pr-5 outline-none transition focus:border-primary dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary shadow-sm"
                />
            </div>

            {/* Table Container */}
            <div className="rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark">
                <div className="max-w-full overflow-x-auto">
                    {loading ? (
                        <div className="flex h-60 items-center justify-center italic text-body">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mr-3"></div>
                            Loading triage data...
                        </div>
                    ) : filteredData.length === 0 ? (
                        <div className="p-20 text-center text-body italic">
                            No records found for "{searchTerm}".
                        </div>
                    ) : (
                        <table className="w-full table-auto">
                            <thead>
                                <tr className="bg-gray-2 text-left dark:bg-meta-4">
                                    <th className="min-w-[220px] py-4 px-4 font-semibold text-black dark:text-white">Child Details</th>
                                    <th className="py-4 px-4 font-semibold text-black dark:text-white text-center">Current Status</th>
                                    <th className="py-4 px-4 font-semibold text-black dark:text-white text-center">Trend (WHZ)</th>
                                    <th className="py-4 px-4 font-semibold text-black dark:text-white text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredData.map((item) => (
                                    <tr key={item.id} className="border-b border-[#eee] dark:border-strokedark hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                        <td className="py-5 px-4">
                                            <h5 className="font-bold text-black dark:text-white leading-tight">
                                                {item.children?.first_name} {item.children?.last_name}
                                            </h5>
                                            <div className="flex items-center gap-2 mt-1 text-xs text-body uppercase tracking-wider font-medium">
                                                <span className="bg-gray-100 dark:bg-meta-4 px-1.5 py-0.5 rounded">{item.children?.sector}</span>
                                                <span>•</span>
                                                <span>{item.children?.sex}</span>
                                            </div>
                                        </td>
                                        <td className="py-5 px-4 text-center">
                                            <span className={`inline-flex rounded-full border py-1 px-4 text-xs font-bold ${getStatusStyles(item.status)}`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="py-5 px-4">
                                            <div className={`flex flex-col items-center justify-center font-bold ${item.trend.color}`}>
                                                <div className="flex items-center gap-1">
                                                    <span className="text-lg">{item.trend.icon}</span>
                                                    <span>{Math.abs(item.trend.deltaZ).toFixed(2)}</span>
                                                </div>
                                                <span className="text-[10px] uppercase opacity-60">since last check</span>
                                            </div>
                                        </td>
                                        <td className="py-5 px-4 text-right">
                                            <button
                                                onClick={() => handleOpenModal(item.children)}
                                                className="inline-flex items-center justify-center rounded-md border border-primary py-1.5 px-4 text-center text-sm font-medium text-primary hover:bg-primary hover:text-white transition-all"
                                            >
                                                Add Measurement
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal - only rendered when open to ensure fresh child data */}
            {isModalOpen && (
                <AddMeasurementModal
                    isOpen={isModalOpen}
                    child={selectedChild}
                    onClose={handleCloseModal}
                    onSuccess={() => {
                        handleCloseModal();
                        fetchTriage();
                    }}
                />
            )}
        </div>
    );
};

export default MeasurementsPage;