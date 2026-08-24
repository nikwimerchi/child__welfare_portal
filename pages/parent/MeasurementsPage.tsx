/* src/pages/parent/MeasurementsPage.tsx */
import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    BsArrowLeft,
    BsCalendar3,
    BsPersonCircle,
    BsExclamationTriangle,
    BsCheckCircle,
    BsClock,
    BsInfoCircle
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { format, parseISO } from 'date-fns';

interface Child {
    id: string;
    first_name: string;
    last_name: string;
    dob: string;
}

interface Measurement {
    id: string;
    recorded_at: string;
    weight: number;
    height: number;
    muac: number;
    whz_score: number;
    status: string;
}

const MeasurementsPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const childId = searchParams.get('childId');

    const [child, setChild] = useState<Child | null>(null);
    const [measurements, setMeasurements] = useState<Measurement[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        if (!childId) return;
        setLoading(true);

        try {
            // 1. Fetch Child Info
            const { data: childData } = await supabase
                .from('children')
                .select('id, first_name, last_name, dob')
                .eq('id', childId)
                .single();
            setChild(childData);

            // 2. Fetch Measurements
            const { data: measureData, error } = await supabase
                .from('measurements')
                .select('*')
                .eq('child_id', childId)
                .order('recorded_at', { ascending: false });

            if (error) throw error;
            setMeasurements(measureData || []);

        } catch (error) {
            console.error('Error fetching measurements:', error);
        } finally {
            setLoading(false);
        }
    }, [childId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Helper: Strip time for clean date display
    const formatDate = (dateString: string) => {
        try {
            return format(parseISO(dateString), 'MMM d, yyyy');
        } catch {
            return 'N/A';
        }
    };

    const getStatusColor = (status: string) => {
        if (!status || status === 'PENDING') return 'bg-[#2C3B52] text-[#8A99AF]';
        if (status === 'SAM') return 'bg-red-500/20 text-red-400';
        if (status === 'MAM') return 'bg-orange-500/20 text-orange-400';
        return 'bg-green-500/20 text-green-400';
    };

    return (
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 bg-[#111923] p-3 sm:p-4 md:p-6 2xl:p-10">

            {/* Header / Back Button */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/parent/children')}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2C3B52] bg-[#1A222C] text-[#8A99AF] transition-colors hover:bg-[#2C3B52] hover:text-white"
                    >
                        <BsArrowLeft size={18} />
                    </button>
                    <div>
                        <h2 className="text-2xl font-bold text-white sm:text-3xl">
                            {child?.first_name} {child?.last_name}
                        </h2>
                        <p className="text-sm text-[#8A99AF]">Measurement History</p>
                    </div>
                </div>
            </div>

            {/* Measurements Content */}
            {loading ? (
                <div className="flex h-60 items-center justify-center">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue-600 border-t-transparent"></div>
                </div>
            ) : measurements.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2C3B52] bg-[#1A222C] py-16">
                    <div className="mb-4 rounded-full bg-[#2C3B52] p-4 text-[#8A99AF]">
                        <BsCalendar3 size={48} />
                    </div>
                    <h3 className="mb-1 text-lg font-semibold text-white">No records yet</h3>
                    <p className="text-sm text-[#8A99AF]">Start tracking by recording a new measurement.</p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-[#2C3B52] bg-[#1A222C] shadow-lg shadow-black/10">
                    {/* Desktop Table */}
                    <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full table-auto">
                            <thead className="bg-[#161F2A] border-b border-[#2C3B52]">
                                <tr>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-[#8A99AF]">Date</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-[#8A99AF]">Weight</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-[#8A99AF]">Height</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-[#8A99AF]">MUAC</th>
                                    <th className="py-3 px-6 text-left text-[10px] font-bold uppercase tracking-wider text-[#8A99AF]">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2C3B52]">
                                {measurements.map((m) => (
                                    <tr key={m.id} className="hover:bg-[#2C3B52]/30 transition-colors">
                                        <td className="py-4 px-6 text-sm text-[#8A99AF]">{formatDate(m.recorded_at)}</td>
                                        <td className="py-4 px-6 text-sm font-medium text-white">{m.weight || '-'} kg</td>
                                        <td className="py-4 px-6 text-sm font-medium text-white">{m.height || '-'} cm</td>
                                        <td className="py-4 px-6 text-sm font-medium text-white">{m.muac || '-'} cm</td>
                                        <td className="py-4 px-6">
                                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${getStatusColor(m.status)}`}>
                                                {m.status || 'PENDING'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="flex flex-col gap-3 p-4 sm:hidden">
                        {measurements.map((m) => (
                            <div key={m.id} className="rounded-xl border border-[#2C3B52] bg-[#161F2A] p-4 shadow-sm">
                                <div className="mb-3 flex items-center justify-between border-b border-[#2C3B52] pb-2">
                                    <span className="text-xs font-bold text-[#8A99AF]">{formatDate(m.recorded_at)}</span>
                                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${getStatusColor(m.status)}`}>
                                        {m.status || 'PENDING'}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-center">
                                    <div>
                                        <p className="text-[10px] uppercase text-[#8A99AF]">Weight</p>
                                        <p className="font-bold text-white">{m.weight || '-'}kg</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase text-[#8A99AF]">Height</p>
                                        <p className="font-bold text-white">{m.height || '-'}cm</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase text-[#8A99AF]">MUAC</p>
                                        <p className="font-bold text-white">{m.muac || '-'}cm</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MeasurementsPage;