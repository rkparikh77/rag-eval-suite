'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface TrendLineProps {
  data: { date: string; value: number }[];
  title?: string;
  color?: string;
  valueFormatter?: (value: number) => string;
}

export function TrendLine({
  data,
  title,
  color = 'var(--primary-500)',
  valueFormatter = (v) => `${(v * 100).toFixed(0)}%`,
}: TrendLineProps) {
  return (
    <div className="w-full">
      {title && (
        <h4 className="text-sm font-medium text-[var(--gray-700)] mb-4">{title}</h4>
      )}
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
            axisLine={{ stroke: 'var(--gray-200)' }}
          />
          <YAxis
            domain={[0, 1]}
            tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
            axisLine={{ stroke: 'var(--gray-200)' }}
            tickFormatter={(value) => valueFormatter(value)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(value) => [valueFormatter(Number(value)), 'Score']}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ fill: color, strokeWidth: 0, r: 4 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
