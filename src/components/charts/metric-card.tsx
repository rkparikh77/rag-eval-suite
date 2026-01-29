'use client';

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
  subtitle?: string;
  icon?: React.ReactNode;
}

export function MetricCard({
  title,
  value,
  change,
  trend,
  subtitle,
  icon,
}: MetricCardProps) {
  const getTrendColor = () => {
    if (trend === 'up') return 'text-[var(--accent-green)]';
    if (trend === 'down') return 'text-[var(--accent-red)]';
    return 'text-[var(--gray-500)]';
  };

  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-[var(--gray-500)]">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {(change !== undefined || subtitle) && (
              <div className="flex items-center gap-1 mt-1">
                {change !== undefined && (
                  <>
                    <TrendIcon className={`w-4 h-4 ${getTrendColor()}`} />
                    <span className={`text-sm ${getTrendColor()}`}>
                      {change > 0 ? '+' : ''}
                      {change}%
                    </span>
                  </>
                )}
                {subtitle && (
                  <span className="text-sm text-[var(--gray-500)]">{subtitle}</span>
                )}
              </div>
            )}
          </div>
          {icon && (
            <div className="w-10 h-10 rounded-lg bg-[var(--primary-100)] flex items-center justify-center text-[var(--primary-700)]">
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
