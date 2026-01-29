'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Settings,
  Play,
  TrendingUp,
  Clock,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useTestSuites } from '@/hooks/use-test-suites';
import { useConfigurations } from '@/hooks/use-configurations';
import { useEvaluations } from '@/hooks/use-evaluations';
import { formatDistanceToNow } from '@/lib/utils/date';

export default function DashboardPage() {
  const { data: suites, isLoading: suitesLoading } = useTestSuites();
  const { data: configs, isLoading: configsLoading } = useConfigurations();
  const { data: evaluations, isLoading: evalsLoading } = useEvaluations();

  const isLoading = suitesLoading || configsLoading || evalsLoading;

  // Calculate average score from completed evaluations
  const completedEvals = evaluations?.filter((e) => e.status === 'completed') || [];
  const avgScore = completedEvals.length > 0
    ? completedEvals.reduce((acc, e) => {
        const scores = [
          e.summary_metrics?.avg_faithfulness,
          e.summary_metrics?.avg_relevance,
          e.summary_metrics?.avg_correctness,
        ].filter((s): s is number => s !== undefined);
        return acc + (scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0);
      }, 0) / completedEvals.length
    : null;

  const recentEvals = evaluations?.slice(0, 5) || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--gray-900)]">Dashboard</h1>
        <p className="text-[var(--gray-500)] mt-1">
          Overview of your RAG evaluation activity
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Test Suites"
          value={isLoading ? '...' : String(suites?.length || 0)}
          icon={<FileText className="w-5 h-5" />}
          href="/dashboard/test-suites"
        />
        <StatCard
          title="Configurations"
          value={isLoading ? '...' : String(configs?.length || 0)}
          icon={<Settings className="w-5 h-5" />}
          href="/dashboard/configurations"
        />
        <StatCard
          title="Evaluations"
          value={isLoading ? '...' : String(evaluations?.length || 0)}
          icon={<Play className="w-5 h-5" />}
          href="/dashboard/evaluations"
        />
        <StatCard
          title="Avg. Score"
          value={isLoading ? '...' : avgScore !== null ? `${Math.round(avgScore * 100)}%` : '--'}
          icon={<TrendingUp className="w-5 h-5" />}
          href="/dashboard/reports"
        />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/dashboard/test-suites/new">
              <div className="p-4 rounded-lg border border-[var(--border)] hover:border-[var(--primary-500)] hover:bg-[var(--primary-100)] transition-colors cursor-pointer">
                <FileText className="w-6 h-6 text-[var(--primary-500)] mb-2" />
                <h3 className="font-medium">Create Test Suite</h3>
                <p className="text-sm text-[var(--gray-500)]">
                  Add queries and ground truth data
                </p>
              </div>
            </Link>
            <Link href="/dashboard/configurations/new">
              <div className="p-4 rounded-lg border border-[var(--border)] hover:border-[var(--primary-500)] hover:bg-[var(--primary-100)] transition-colors cursor-pointer">
                <Settings className="w-6 h-6 text-[var(--primary-500)] mb-2" />
                <h3 className="font-medium">Add RAG Configuration</h3>
                <p className="text-sm text-[var(--gray-500)]">
                  Connect your RAG endpoint
                </p>
              </div>
            </Link>
            <Link href="/dashboard/evaluations/new">
              <div className="p-4 rounded-lg border border-[var(--border)] hover:border-[var(--primary-500)] hover:bg-[var(--primary-100)] transition-colors cursor-pointer">
                <Play className="w-6 h-6 text-[var(--primary-500)] mb-2" />
                <h3 className="font-medium">Run Evaluation</h3>
                <p className="text-sm text-[var(--gray-500)]">
                  Evaluate your RAG system
                </p>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Recent Evaluations */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Recent Evaluations</CardTitle>
          <Link href="/dashboard/evaluations">
            <Button variant="ghost" size="sm">View All</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {evalsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
            </div>
          ) : recentEvals.length === 0 ? (
            <div className="text-center py-8 text-[var(--gray-500)]">
              <Clock className="w-12 h-12 mx-auto mb-4 text-[var(--gray-300)]" />
              <p>No evaluations yet</p>
              <p className="text-sm mt-1">Run your first evaluation to see results here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentEvals.map((evaluation) => (
                <Link
                  key={evaluation.id}
                  href={`/dashboard/evaluations/${evaluation.id}`}
                  className="block"
                >
                  <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--gray-50)] transition-colors">
                    <div className="flex items-center gap-3">
                      {evaluation.status === 'completed' ? (
                        <CheckCircle className="w-5 h-5 text-[var(--accent-green)]" />
                      ) : evaluation.status === 'running' ? (
                        <Loader2 className="w-5 h-5 text-[var(--primary-500)] animate-spin" />
                      ) : (
                        <Clock className="w-5 h-5 text-[var(--gray-400)]" />
                      )}
                      <div>
                        <p className="font-medium">{evaluation.suite_name}</p>
                        <p className="text-xs text-[var(--gray-500)]">
                          {evaluation.config_name}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {evaluation.status === 'completed' && evaluation.summary_metrics?.avg_faithfulness !== undefined ? (
                        <p className="font-medium text-[var(--accent-green)]">
                          {Math.round(evaluation.summary_metrics.avg_faithfulness * 100)}%
                        </p>
                      ) : (
                        <Badge
                          variant={
                            evaluation.status === 'running'
                              ? 'info'
                              : evaluation.status === 'failed'
                                ? 'error'
                                : 'default'
                          }
                        >
                          {evaluation.status}
                        </Badge>
                      )}
                      <p className="text-xs text-[var(--gray-400)] mt-1">
                        {formatDistanceToNow(evaluation.created_at)}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  href,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  href: string;
}) {
  return (
    <Link href={href}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--gray-500)]">{title}</p>
              <p className="text-2xl font-bold mt-1">{value}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[var(--primary-100)] flex items-center justify-center text-[var(--primary-700)]">
              {icon}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
