'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { useEvaluations } from '@/hooks/use-evaluations';
import { MetricCard } from '@/components/charts/metric-card';
import { ScoreDistribution, createDistribution } from '@/components/charts/score-distribution';
import { TrendLine } from '@/components/charts/trend-line';
import { ComparisonChart } from '@/components/charts/comparison-chart';
import { BarChart3, TrendingUp, Loader2, Download } from 'lucide-react';
import { formatDate } from '@/lib/utils/date';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function ReportsPage() {
  const { data: evaluations, isLoading } = useEvaluations();
  const [selectedRuns, setSelectedRuns] = useState<string[]>([]);

  const completedEvals = evaluations?.filter((e) => e.status === 'completed') || [];

  // Calculate overall metrics
  const totalEvaluations = completedEvals.length;
  const avgFaithfulness =
    completedEvals.length > 0
      ? completedEvals.reduce((acc, e) => acc + (e.summary_metrics?.avg_faithfulness || 0), 0) /
        completedEvals.filter((e) => e.summary_metrics?.avg_faithfulness !== undefined).length
      : 0;
  const avgRelevance =
    completedEvals.length > 0
      ? completedEvals.reduce((acc, e) => acc + (e.summary_metrics?.avg_relevance || 0), 0) /
        completedEvals.filter((e) => e.summary_metrics?.avg_relevance !== undefined).length
      : 0;
  const avgLatency =
    completedEvals.length > 0
      ? completedEvals.reduce((acc, e) => acc + (e.summary_metrics?.avg_latency_ms || 0), 0) /
        completedEvals.length
      : 0;

  // Create trend data
  const trendData = completedEvals
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((e) => ({
      date: formatDate(e.created_at),
      value: e.summary_metrics?.avg_faithfulness || 0,
    }));

  // Create score distribution
  const faithfulnessScores = completedEvals
    .map((e) => e.summary_metrics?.avg_faithfulness)
    .filter((s): s is number => s !== undefined);
  const distributionData = createDistribution(faithfulnessScores);

  // Comparison data for selected runs
  const comparisonRuns = selectedRuns
    .map((id, i) => {
      const run = completedEvals.find((e) => e.id === id);
      return run
        ? { id, name: run.suite_name || `Run ${i + 1}`, color: COLORS[i % COLORS.length] }
        : null;
    })
    .filter((r): r is { id: string; name: string; color: string } => r !== null);

  const comparisonData =
    comparisonRuns.length > 0
      ? [
          {
            metric: 'Faithfulness',
            ...Object.fromEntries(
              comparisonRuns.map((run) => [
                run.id,
                completedEvals.find((e) => e.id === run.id)?.summary_metrics?.avg_faithfulness || 0,
              ])
            ),
          },
          {
            metric: 'Relevance',
            ...Object.fromEntries(
              comparisonRuns.map((run) => [
                run.id,
                completedEvals.find((e) => e.id === run.id)?.summary_metrics?.avg_relevance || 0,
              ])
            ),
          },
          {
            metric: 'Correctness',
            ...Object.fromEntries(
              comparisonRuns.map((run) => [
                run.id,
                completedEvals.find((e) => e.id === run.id)?.summary_metrics?.avg_correctness || 0,
              ])
            ),
          },
        ]
      : [];

  const toggleRunSelection = (id: string) => {
    setSelectedRuns((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : prev.length < 5 ? [...prev, id] : prev
    );
  };

  const exportReport = () => {
    const report = {
      generated_at: new Date().toISOString(),
      summary: {
        total_evaluations: totalEvaluations,
        avg_faithfulness: avgFaithfulness,
        avg_relevance: avgRelevance,
        avg_latency_ms: avgLatency,
      },
      evaluations: completedEvals.map((e) => ({
        id: e.id,
        suite_name: e.suite_name,
        config_name: e.config_name,
        completed_at: e.completed_at,
        metrics: e.summary_metrics,
      })),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rag-eval-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--gray-900)]">Reports</h1>
          <p className="text-[var(--gray-500)] mt-1">
            Analytics and insights from your evaluations
          </p>
        </div>
        <Button variant="secondary" onClick={exportReport} disabled={completedEvals.length === 0}>
          <Download className="w-4 h-4 mr-2" />
          Export Report
        </Button>
      </div>

      {completedEvals.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BarChart3 className="w-12 h-12 mx-auto mb-4 text-[var(--gray-300)]" />
            <p className="text-[var(--gray-500)]">No completed evaluations yet</p>
            <p className="text-sm text-[var(--gray-400)] mt-1">
              Run some evaluations to see analytics here
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Evaluations"
              value={totalEvaluations}
              icon={<BarChart3 className="w-5 h-5" />}
            />
            <MetricCard
              title="Avg Faithfulness"
              value={`${Math.round(avgFaithfulness * 100)}%`}
              trend={avgFaithfulness >= 0.7 ? 'up' : avgFaithfulness >= 0.5 ? 'neutral' : 'down'}
              icon={<TrendingUp className="w-5 h-5" />}
            />
            <MetricCard
              title="Avg Relevance"
              value={`${Math.round(avgRelevance * 100)}%`}
              trend={avgRelevance >= 0.7 ? 'up' : avgRelevance >= 0.5 ? 'neutral' : 'down'}
              icon={<TrendingUp className="w-5 h-5" />}
            />
            <MetricCard
              title="Avg Latency"
              value={`${Math.round(avgLatency)}ms`}
              subtitle="per query"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Score Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Faithfulness Trend</CardTitle>
              </CardHeader>
              <CardContent>
                {trendData.length > 1 ? (
                  <TrendLine data={trendData} color="var(--primary-500)" />
                ) : (
                  <p className="text-sm text-[var(--gray-500)] text-center py-8">
                    Need more evaluations to show trend
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Score Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Score Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ScoreDistribution data={distributionData} />
              </CardContent>
            </Card>
          </div>

          {/* Comparison Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Compare Evaluations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <p className="text-sm text-[var(--gray-500)] mb-2">
                  Select up to 5 evaluations to compare
                </p>
                <div className="flex flex-wrap gap-2">
                  {completedEvals.slice(0, 10).map((evaluation) => (
                    <button
                      key={evaluation.id}
                      onClick={() => toggleRunSelection(evaluation.id)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                        selectedRuns.includes(evaluation.id)
                          ? 'bg-[var(--primary-500)] text-white'
                          : 'bg-[var(--gray-100)] text-[var(--gray-700)] hover:bg-[var(--gray-200)]'
                      }`}
                    >
                      {evaluation.suite_name}
                    </button>
                  ))}
                </div>
              </div>

              {comparisonRuns.length >= 2 ? (
                <ComparisonChart data={comparisonData} runs={comparisonRuns} />
              ) : (
                <p className="text-sm text-[var(--gray-500)] text-center py-8">
                  Select at least 2 evaluations to compare
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
