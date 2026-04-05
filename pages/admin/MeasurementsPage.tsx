import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { calculateTrend, Measurement, GrowthTrend } from '../../utils/growthLogic';
import AddMeasurementModal from '../../src/components/Modals/AddMeasurementModal';
import { BsPersonPlus, BsSearch } from 'react-icons/bs';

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

    useEffect(() => {
        fetchTriage();
    }, []);

    const fetchTriage = async () => {
        setLoading(true);
        const { data: rawData, error } = await supabase
            .from('measurements')
            .select(`*, children (id, first_name, last_name, sector, sex, age_months)`)
            .order('recorded_at', { ascending: false });

        if (error || !rawData) {
            setLoading(false);
            return;
        }

        const grouped = rawData.reduce((acc: Record<string, any[]>, curr: any) => {
            if (!acc[curr.child_id]) acc[curr.child_id] = [];
            if (acc[curr.child_id].length < 2) acc[curr.child_id].push(curr);
            return acc;
        }, {});

        const processed = Object.values(grouped).map((history) => {
            const current = history[0];
            const previous = history[1];
            return {
                ...current,
                trend: calculateTrend(current, previous)
            } as JoinedMeasurement;
        });

        setData(processed);
        setLoading(false);
    };

    const filteredData = useMemo(() => {
        return data.filter((item) => {
            const fullName = `${item.children?.first_name} ${item.children?.last_name}`.toLowerCase();
            return fullName.includes(searchTerm.toLowerCase()) ||
                item.children?.sector.toLowerCase().includes(searchTerm.toLowerCase());
        });
    }, [data, searchTerm]);

    const handleOpenModal = useCallback((childData: any = null) => {
        setSelectedChild(childData);
        setIsModalOpen(true);
    }, []);

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedChild(null);
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'SAM': return 'bg-red-500/10 text-red-500 border-red-500';
            case 'MAM': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500';
            default: return 'bg-green-500/10 text-green-500 border-green-500';
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-black dark:text-white">Measurements</h2>
                <button
                    type="button"
                    onClick={() => handleOpenModal(null)}
                    className="flex items-center gap-2 rounded bg-primary py-2 px-6 font-medium text-white hover:bg-opacity-90"
                >
                    <BsPersonPlus size={20} /> New
                </button>
            </div>

            <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-body">
                    <BsSearch />
                </span>
                <input
                    type="text"
                    placeholder="Search by name or sector..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 pl-11 pr-5 outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                />
            </div>

            <div className="rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark">
                <div className="max-w-full overflow-x-auto">
                    {loading ? (
                        <div className="p-8 text-center">Loading Sector Data...</div>
                    ) : filteredData.length === 0 ? (
                        <div className="p-8 text-center text-body italic">
                            No matching records found.
                        </div>
                    ) : (
                        <table className="w-full table-auto">
                            <thead>
                                <tr className="bg-gray-2 text-left dark:bg-meta-4">
                                    <th className="py-4 px-4 font-medium text-black dark:text-white">Child</th>
                                    <th className="py-4 px-4 font-medium text-black dark:text-white text-center">Status</th>
                                    <th className="py-4 px-4 font-medium text-black dark:text-white">Trend (WHZ)</th>
                                    <th className="py-4 px-4 font-medium text-black dark:text-white text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredData.map((item) => (
                                    <tr key={item.id} className="border-b border-[#eee] dark:border-strokedark">
                                        <td className="py-5 px-4">
                                            <h5 className="font-medium text-black dark:text-white">
                                                {item.children?.first_name} {item.children?.last_name}
                                            </h5>
                                            <p className="text-xs">{item.children?.sector}</p>
                                        </td>
                                        <td className="py-5 px-4 text-center">
                                            <span className={`inline-flex rounded-full border py-1 px-3 text-xs font-medium ${getStatusStyles(item.status)}`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="py-5 px-4">
                                            <div className={`flex items-center gap-1 font-bold ${item.trend.color}`}>
                                                <span className="text-xl">{item.trend.icon}</span>
                                                <span>{Math.abs(item.trend.deltaZ).toFixed(2)}</span>
                                            </div>
                                        </td>
                                        <td className="py-5 px-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenModal(item.children)}
                                                className="text-primary hover:underline text-sm font-medium"
                                            >
                                                Add Entry
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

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