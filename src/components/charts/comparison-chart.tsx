'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface ComparisonData {
  metric: string;
  [key: string]: string | number;
}

interface ComparisonChartProps {
  data: ComparisonData[];
  runs: { id: string; name: string; color: string }[];
}

export function ComparisonChart({ data, runs }: ComparisonChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={data}>
        <PolarGrid stroke="var(--gray-200)" />
        <PolarAngleAxis
          dataKey="metric"
          tick={{ fontSize: 12, fill: 'var(--gray-600)' }}
        />
        <PolarRadiusAxis
          angle={30}
          domain={[0, 1]}
          tick={{ fontSize: 10, fill: 'var(--gray-400)' }}
          tickFormatter={(value: number) => `${(value * 100).toFixed(0)}%`}
        />
        {runs.map((run) => (
          <Radar
            key={run.id}
            name={run.name}
            dataKey={run.id}
            stroke={run.color}
            fill={run.color}
            fillOpacity={0.2}
          />
        ))}
        <Legend />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            fontSize: '12px',
          }}
          formatter={(value) => `${(Number(value) * 100).toFixed(1)}%`}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
