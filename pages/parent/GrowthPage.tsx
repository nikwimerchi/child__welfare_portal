/* src/pages/parent/GrowthPage.tsx */
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    BsArrowLeft,
    BsGraphUpArrow,
    BsPersonCircle,
    BsInfoCircle
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { GrowthChart } from '../../src/components/Charts/GrowthChart';
import RegistrationChart from '../../src/components/RegistrationChart';
import { format, parseISO } from 'date-fns';

interface Child {
    id: string;
    first_name: string;
    last_name: string;
    sex: 'M' | 'F';
    dob: string;
}


interface Measurement {
    id: string;
    recorded_at: string;
    weight: number;
    height: number;
    whz_score: number;
    waz_score: number;
    haz_score: number;
    age_months?: number;
}

const GrowthPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const childId = searchParams.get('childId');

    const [child, setChild] = useState<Child | null>(null);
    const [measurements, setMeasurements] = useState<Measurement[]>([]);
    const [loading, setLoading] = useState(true);
    const [chartMode, setChartMode] = useState<'weight' | 'height'>('weight');

    const fetchData = useCallback(async () => {
        if (!childId) return;
        setLoading(true);

        try {
            const { data: childData } = await supabase
                .from('children')
                .select('id, first_name, last_name, sex, dob')
                .eq('id', childId)
                .single();
            setChild(childData);

            const { data: measureData } = await supabase
                .from('measurements')
                .select('*')
                .eq('child_id', childId)
                .order('recorded_at', { ascending: true }); 

            setMeasurements(measureData || []);
        } catch (error) {
            console.error('Error fetching growth data:', error);
        } finally {
            setLoading(false);
        }
    }, [childId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Prepare data for RegistrationChart (Weight/Height over time)
    const chartData = useMemo(() => {
        if (measurements.length === 0) return [];
        return measurements.slice(-10).map(m => ({
            month: format(parseISO(m.recorded_at), 'MMM d'),
            children: m.weight || 0,
            families: m.height || 0,
            advisors: 0
        }));
    }, [measurements]);

    // 🚨 CRITICAL FIX: Map the data strictly for the GrowthChart component
    // This creates an exact match of the strict type that GrowthChart expects
    const formattedGrowthData = useMemo(() => {
        return measurements.map(m => ({
            id: m.id,
            child_id: childId || '',
            recorded_at: m.recorded_at,
            weight: m.weight,
            height: m.height,
            whz_score: m.whz_score,
            waz_score: m.waz_score,
            haz_score: m.haz_score,
            age_months: m.age_months || 0, // Force a fallback of 0 if undefined
            status: 'NORMAL', // Chart doesn't usually use this, but we supply a fallback
            muac: 0, // Supply a fallback
            bmi: 0,  // Supply a fallback
            recorded_by: '',
            notes: '',
            created_at: m.recorded_at,
            updated_at: m.recorded_at
        }));
    }, [measurements, childId]);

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
                        <p className="text-sm text-[#8A99AF]">Growth Progress Tracker</p>
                    </div>
                </div>
            </div>

            {/* Charts Area */}
            {loading ? (
                <div className="flex h-60 items-center justify-center">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue-600 border-t-transparent"></div>
                </div>
            ) : measurements.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2C3B52] bg-[#1A222C] py-16">
                    <div className="mb-4 rounded-full bg-[#2C3B52] p-4 text-[#8A99AF]">
                        <BsGraphUpArrow size={48} />
                    </div>
                    <h3 className="mb-1 text-lg font-semibold text-white">No growth data</h3>
                    <p className="text-sm text-[#8A99AF]">Record measurements to visualize growth patterns.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                    {/* 1. Trend Chart (Weight/Height over time) */}
                    <div className="rounded-2xl border border-[#2C3B52] bg-[#1A222C] p-5 shadow-lg shadow-black/10 sm:p-6">
                        <h3 className="mb-1 text-lg font-semibold text-white">Growth Trends</h3>
                        <p className="mb-6 text-xs text-[#8A99AF]">Weight & Height progression over time</p>
                        <div className="h-[250px]">
                            <RegistrationChart data={chartData} loading={false} />
                        </div>
                    </div>

                    {/* 2. Z-Score Chart (WHO Standards) */}
                    <div className="rounded-2xl border border-[#2C3B52] bg-[#1A222C] p-5 shadow-lg shadow-black/10 sm:p-6">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-semibold text-white">WHO Z-Scores</h3>
                                <p className="text-xs text-[#8A99AF]">Standardized nutrition metrics</p>
                            </div>

                            <div className="flex rounded-lg bg-[#161F2A] p-1 border border-[#2C3B52]">
                                {(['weight', 'height'] as const).map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => setChartMode(m)}
                                        className={`rounded-md px-3 py-1 text-[10px] font-bold uppercase transition-colors ${chartMode === m
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                            : 'text-[#8A99AF] hover:text-white'
                                            }`}
                                    >
                                        {m === 'weight' ? 'WAZ' : 'HAZ'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="h-[250px]">
                            {/* ✅ FIX: Using formattedGrowthData, NOT the raw measurements state */}
                            <GrowthChart
                                data={formattedGrowthData}
                                mode={chartMode}
                                sex={child?.sex === 'M' ? 'male' : 'female'}
                            />
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
};

export default GrowthPage;