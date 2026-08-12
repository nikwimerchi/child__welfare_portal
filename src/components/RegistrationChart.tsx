import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';

interface ChartData {
  month: string;
  advisors: number;
  families: number;
  children: number;
}

interface RegistrationChartProps {
  data: ChartData[];
  loading?: boolean;
}

const COLORS = {
  advisors: '#3B82F6',
  families: '#22C55E',
  children: '#EF4444'
};

const RegistrationChart: React.FC<RegistrationChartProps> = ({ data, loading = false }) => {
  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center text-gray-500 dark:text-gray-400">
        No data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart
        data={data}
        margin={{
          top: 20,
          right: 30,
          left: 20,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
        <XAxis
          dataKey="month"
          stroke="#6B7280"
          tick={{ fill: '#6B7280' }}
        />
        <YAxis
          stroke="#6B7280"
          tick={{ fill: '#6B7280' }}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--bg-boxdark)',
            border: '1px solid var(--border-strokedark)',
            borderRadius: '8px',
            color: 'white'
          }}
          cursor={{ fill: 'rgba(0,0,0,0.05)' }}
        />
        <Legend
          wrapperStyle={{
            color: '#6B7280'
          }}
        />
        <Bar
          dataKey="advisors"
          name="Advisors"
          fill={COLORS.advisors}
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="families"
          name="Families"
          fill={COLORS.families}
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="children"
          name="Children"
          fill={COLORS.children}
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default RegistrationChart;