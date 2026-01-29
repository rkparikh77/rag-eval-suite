'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ScoreDistributionProps {
  data: { range: string; count: number }[];
  title?: string;
}

export function ScoreDistribution({ data, title }: ScoreDistributionProps) {
  return (
    <div className="w-full">
      {title && (
        <h4 className="text-sm font-medium text-[var(--gray-700)] mb-4">{title}</h4>
      )}
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
          <XAxis
            dataKey="range"
            tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
            axisLine={{ stroke: 'var(--gray-200)' }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
            axisLine={{ stroke: 'var(--gray-200)' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Bar
            dataKey="count"
            fill="var(--primary-500)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// Helper function to create distribution data from scores
export function createDistribution(scores: number[]): { range: string; count: number }[] {
  const ranges = [
    { min: 0, max: 0.2, label: '0-20%' },
    { min: 0.2, max: 0.4, label: '20-40%' },
    { min: 0.4, max: 0.6, label: '40-60%' },
    { min: 0.6, max: 0.8, label: '60-80%' },
    { min: 0.8, max: 1, label: '80-100%' },
  ];

  return ranges.map(({ min, max, label }) => ({
    range: label,
    count: scores.filter((s) => s >= min && (max === 1 ? s <= max : s < max)).length,
  }));
}
