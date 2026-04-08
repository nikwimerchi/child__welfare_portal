/* src/components/Charts/GrowthChart.tsx */
import { useMemo } from 'react';
import {
    Chart as ChartJS,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
    ChartData,
    Point,
    ChartOptions
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend);

// WHO Weight-for-Age (WAZ) - Boys 0-24 Months
const WHO_BOYS_WAZ = {
    median: [3.3, 4.5, 5.6, 6.4, 7.0, 7.5, 7.9, 8.3, 8.6, 8.9, 9.2, 9.4, 9.6, 9.9, 10.1, 10.3, 10.5, 10.7, 10.9, 11.1, 11.3, 11.5, 11.8, 12.0, 12.2],
    minus2SD: [2.5, 3.4, 4.3, 5.0, 5.6, 6.0, 6.4, 6.7, 7.0, 7.2, 7.4, 7.6, 7.8, 8.0, 8.2, 8.4, 8.6, 8.8, 9.0, 9.2, 9.4, 9.6, 9.8, 10.0, 10.2],
    minus3SD: [2.1, 2.9, 3.8, 4.4, 4.9, 5.3, 5.6, 5.9, 6.1, 6.3, 6.5, 6.7, 6.9, 7.1, 7.3, 7.5, 7.7, 7.9, 8.1, 8.3, 8.5, 8.7, 8.9, 9.1, 9.3]
};

// WHO Weight-for-Age (WAZ) - Girls 0-24 Months
const WHO_GIRLS_WAZ = {
    median: [3.2, 4.2, 5.1, 5.8, 6.4, 6.9, 7.3, 7.6, 7.9, 8.2, 8.5, 8.7, 8.9, 9.2, 9.4, 9.6, 9.8, 10.0, 10.2, 10.4, 10.6, 10.9, 11.1, 11.3, 11.5],
    minus2SD: [2.4, 3.2, 3.9, 4.5, 5.0, 5.4, 5.7, 6.0, 6.3, 6.5, 6.7, 6.9, 7.0, 7.2, 7.4, 7.6, 7.7, 7.9, 8.1, 8.2, 8.4, 8.6, 8.7, 8.9, 9.1],
    minus3SD: [2.0, 2.7, 3.4, 3.9, 4.4, 4.7, 5.0, 5.3, 5.5, 5.7, 5.9, 6.1, 6.2, 6.4, 6.5, 6.7, 6.8, 7.0, 7.1, 7.3, 7.4, 7.6, 7.7, 7.9, 8.0]
};

// WHO Length-for-Age (LAZ) - Boys 0-24 Months
const WHO_BOYS_LAZ = {
    median: [49.9, 54.7, 58.4, 61.4, 63.9, 65.9, 67.6, 69.2, 70.6, 72.0, 73.3, 74.5, 75.7, 76.9, 78.0, 79.1, 80.2, 81.2, 82.3, 83.2, 84.2, 85.1, 86.0, 86.9, 87.8],
    minus2SD: [46.1, 50.8, 54.4, 57.3, 59.7, 61.7, 63.3, 64.8, 66.2, 67.5, 68.7, 69.9, 71.0, 72.1, 73.1, 74.1, 75.0, 76.0, 76.9, 77.8, 78.6, 79.4, 80.2, 81.0, 81.7],
    minus3SD: [44.2, 48.9, 52.4, 55.3, 57.6, 59.5, 61.2, 62.6, 64.0, 65.2, 66.4, 67.6, 68.6, 69.6, 70.6, 71.6, 72.5, 73.3, 74.2, 75.0, 75.8, 76.6, 77.4, 78.1, 78.8]
};

// WHO Length-for-Age (LAZ) - Girls 0-24 Months
const WHO_GIRLS_LAZ = {
    median: [49.1, 53.7, 57.1, 59.8, 62.1, 64.0, 65.7, 67.3, 68.7, 70.1, 71.4, 72.6, 73.8, 75.0, 76.1, 77.2, 78.3, 79.3, 80.3, 81.3, 82.2, 83.1, 84.1, 85.0, 85.9],
    minus2SD: [45.4, 49.8, 53.0, 55.6, 57.8, 59.6, 61.2, 62.7, 64.0, 65.3, 66.5, 67.7, 68.9, 70.0, 71.0, 72.0, 73.0, 74.0, 74.9, 75.8, 76.7, 77.5, 78.4, 79.2, 80.0],
    minus3SD: [43.6, 47.8, 51.0, 53.5, 55.6, 57.4, 58.9, 60.3, 61.7, 62.9, 64.1, 65.2, 66.3, 67.3, 68.3, 69.3, 70.3, 71.2, 72.1, 73.0, 73.9, 74.7, 75.5, 76.3, 77.1]
};

interface Measurement {
    age_months: number;
    weight: number;
    height?: number;
    recorded_at: string;
}

interface GrowthChartProps {
    data: Measurement[];
    mode: 'weight' | 'height';
    sex?: 'male' | 'female';
}

export const GrowthChart = ({ data, mode, sex = 'male' }: GrowthChartProps) => {
    const isWeight = mode === 'weight';
    const unit = isWeight ? 'kg' : 'cm';
    const labelPrefix = isWeight ? 'Weight' : 'Height';

    const standards = useMemo(() => {
        return isWeight
            ? (sex === 'male' ? WHO_BOYS_WAZ : WHO_GIRLS_WAZ)
            : (sex === 'male' ? WHO_BOYS_LAZ : WHO_GIRLS_LAZ);
    }, [isWeight, sex]);

    const chartData: ChartData<"line", Point[]> = useMemo(() => {
        const mapToPoints = (arr: number[]): Point[] =>
            arr.map((val, index) => ({ x: index, y: val }));

        return {
            datasets: [
                {
                    label: 'WHO Median',
                    data: mapToPoints(standards.median),
                    borderColor: 'rgba(16, 185, 129, 0.4)',
                    borderWidth: 2,
                    pointRadius: 0,
                },
                {
                    label: '-2 SD (MAM)',
                    data: mapToPoints(standards.minus2SD),
                    borderColor: 'rgba(245, 158, 11, 0.5)',
                    borderDash: [5, 5],
                    pointRadius: 0,
                },
                {
                    label: '-3 SD (SAM)',
                    data: mapToPoints(standards.minus3SD),
                    borderColor: 'rgba(239, 68, 68, 0.5)',
                    borderDash: [2, 2],
                    pointRadius: 0,
                },
                {
                    label: `Patient ${labelPrefix} (${unit})`,
                    data: data
                        .map((m: Measurement): Point => ({
                            x: m.age_months,
                            y: isWeight ? m.weight : (m.height || 0)
                        }))
                        .sort((a: Point, b: Point) => (a.x ?? 0) - (b.x ?? 0)),
                    borderColor: sex === 'male' ? '#3C50E0' : '#E03C9B',
                    backgroundColor: sex === 'male' ? '#3C50E0' : '#E03C9B',
                    pointRadius: 6,
                    tension: 0.3,
                }
            ],
        };
    }, [data, standards, isWeight, labelPrefix, unit, sex]);

    const options: ChartOptions<"line"> = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top' as const,
                labels: { usePointStyle: true, boxWidth: 6 }
            },
            tooltip: {
                callbacks: {
                    label: (context) => `${context.dataset.label}: ${context.parsed.y} ${unit}`
                }
            }
        },
        scales: {
            x: {
                type: 'linear' as const,
                title: { display: true, text: 'Age (Months)' },
                min: 0,
                max: 24,
                ticks: { stepSize: 2 }
            },
            y: {
                title: { display: true, text: `${labelPrefix} (${unit})` },
                beginAtZero: false,
                suggestedMax: isWeight ? 15 : 95,
                suggestedMin: isWeight ? 2 : 40
            }
        }
    }), [isWeight, labelPrefix, unit]);

    return (
        <div className="h-[400px] w-full bg-white p-4 rounded-xl border border-stroke dark:border-strokedark dark:bg-boxdark">
            <Line options={options} data={chartData} />
        </div>
    );
};