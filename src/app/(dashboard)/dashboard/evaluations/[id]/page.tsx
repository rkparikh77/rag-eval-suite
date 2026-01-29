'use client';

import { use } from 'react';
import Link from 'next/link';
import { useEvaluation } from '@/hooks/use-evaluations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils/date';
import { useState } from 'react';

const statusConfig = {
  pending: { icon: Clock, color: 'default', label: 'Pending' },
  running: { icon: Loader2, color: 'info', label: 'Running' },
  completed: { icon: CheckCircle, color: 'success', label: 'Completed' },
  failed: { icon: XCircle, color: 'error', label: 'Failed' },
  cancelled: { icon: AlertCircle, color: 'warning', label: 'Cancelled' },
};

function ScoreCell({ value }: { value: number | undefined }) {
  if (value === undefined) return <span className="text-[var(--gray-400)]">-</span>;

  const percentage = Math.round(value * 100);
  const colorClass =
    percentage >= 70
      ? 'text-[var(--accent-green)]'
      : percentage >= 50
        ? 'text-[var(--accent-amber)]'
        : 'text-[var(--accent-red)]';

  return <span className={`font-medium ${colorClass}`}>{percentage}%</span>;
}

export default function EvaluationResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: evaluation, isLoading, error } = useEvaluation(id);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const exportToCsv = () => {
    if (!evaluation?.results) return;

    const headers = [
      'Query',
      'Answer',
      'Faithfulness',
      'Relevance',
      'Correctness',
      'Latency (ms)',
      'Error',
    ];

    const rows = evaluation.results.map((r) => [
      `"${(r.query || '').replace(/"/g, '""')}"`,
      `"${(r.rag_response?.answer || '').replace(/"/g, '""')}"`,
      r.metrics?.faithfulness?.toFixed(2) || '',
      r.metrics?.relevance?.toFixed(2) || '',
      r.metrics?.correctness?.toFixed(2) || '',
      r.latency_ms?.toString() || '',
      r.error || '',
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evaluation-${id}.csv`;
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

  if (error || !evaluation) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-[var(--accent-red)]">
            {error?.message || 'Evaluation not found'}
          </p>
          <Link href="/dashboard/evaluations">
            <Button className="mt-4">Back to Evaluations</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const status = statusConfig[evaluation.status as keyof typeof statusConfig];
  const StatusIcon = status.icon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/evaluations"
          className="inline-flex items-center gap-2 text-sm text-[var(--gray-500)] hover:text-[var(--gray-700)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Evaluations
        </Link>
        {evaluation.status === 'completed' && (
          <Button variant="secondary" onClick={exportToCsv}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        )}
      </div>

      {/* Summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{evaluation.suite_name}</CardTitle>
            <p className="text-sm text-[var(--gray-500)] mt-1">
              Config: {evaluation.config_name}
            </p>
          </div>
          <Badge variant={status.color as 'default' | 'success' | 'warning' | 'error' | 'info'}>
            <StatusIcon
              className={`w-3 h-3 mr-1 ${
                evaluation.status === 'running' ? 'animate-spin' : ''
              }`}
            />
            {status.label}
          </Badge>
        </CardHeader>
        <CardContent>
          {/* Progress for running */}
          {evaluation.status === 'running' && (
            <div className="mb-6">
              <div className="flex items-center justify-between text-sm text-[var(--gray-500)] mb-2">
                <span>Progress</span>
                <span>
                  {evaluation.progress}% ({Math.round((evaluation.progress / 100) * evaluation.total_cases)} /{' '}
                  {evaluation.total_cases})
                </span>
              </div>
              <div className="h-3 bg-[var(--gray-200)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--primary-500)] transition-all duration-300"
                  style={{ width: `${evaluation.progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Summary Metrics */}
          {evaluation.summary_metrics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {evaluation.summary_metrics.avg_faithfulness !== undefined && (
                <MetricCard
                  label="Avg Faithfulness"
                  value={`${Math.round(evaluation.summary_metrics.avg_faithfulness * 100)}%`}
                  score={evaluation.summary_metrics.avg_faithfulness}
                />
              )}
              {evaluation.summary_metrics.avg_relevance !== undefined && (
                <MetricCard
                  label="Avg Relevance"
                  value={`${Math.round(evaluation.summary_metrics.avg_relevance * 100)}%`}
                  score={evaluation.summary_metrics.avg_relevance}
                />
              )}
              {evaluation.summary_metrics.avg_correctness !== undefined && (
                <MetricCard
                  label="Avg Correctness"
                  value={`${Math.round(evaluation.summary_metrics.avg_correctness * 100)}%`}
                  score={evaluation.summary_metrics.avg_correctness}
                />
              )}
              {evaluation.summary_metrics.avg_latency_ms !== undefined && (
                <MetricCard
                  label="Avg Latency"
                  value={`${evaluation.summary_metrics.avg_latency_ms}ms`}
                />
              )}
            </div>
          )}

          <div className="text-xs text-[var(--gray-400)] mt-4">
            {evaluation.started_at && (
              <span>Started: {formatDateTime(evaluation.started_at)}</span>
            )}
            {evaluation.completed_at && (
              <span> · Completed: {formatDateTime(evaluation.completed_at)}</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      {evaluation.results && evaluation.results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Individual Results</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th className="w-10"></th>
                    <th className="min-w-[200px]">Query</th>
                    <th className="w-24">Faithfulness</th>
                    <th className="w-24">Relevance</th>
                    <th className="w-24">Correctness</th>
                    <th className="w-20">Latency</th>
                    <th className="w-20">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluation.results.map((result) => (
                    <>
                      <tr
                        key={result.id}
                        className="cursor-pointer hover:bg-[var(--gray-50)]"
                        onClick={() =>
                          setExpandedRow(
                            expandedRow === result.id ? null : result.id
                          )
                        }
                      >
                        <td>
                          {expandedRow === result.id ? (
                            <ChevronUp className="w-4 h-4 text-[var(--gray-400)]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[var(--gray-400)]" />
                          )}
                        </td>
                        <td>
                          <p className="text-sm truncate max-w-xs">{result.query}</p>
                        </td>
                        <td>
                          <ScoreCell value={result.metrics?.faithfulness} />
                        </td>
                        <td>
                          <ScoreCell value={result.metrics?.relevance} />
                        </td>
                        <td>
                          <ScoreCell value={result.metrics?.correctness} />
                        </td>
                        <td className="text-sm text-[var(--gray-500)]">
                          {result.latency_ms ? `${result.latency_ms}ms` : '-'}
                        </td>
                        <td>
                          {result.error ? (
                            <Badge variant="error">Error</Badge>
                          ) : (
                            <Badge variant="success">OK</Badge>
                          )}
                        </td>
                      </tr>
                      {expandedRow === result.id && (
                        <tr>
                          <td colSpan={7} className="bg-[var(--gray-50)] p-4">
                            <div className="space-y-4">
                              <div>
                                <label className="text-xs font-medium text-[var(--gray-500)] uppercase">
                                  Query
                                </label>
                                <p className="mt-1 text-sm">{result.query}</p>
                              </div>
                              {result.rag_response?.answer && (
                                <div>
                                  <label className="text-xs font-medium text-[var(--gray-500)] uppercase">
                                    Answer
                                  </label>
                                  <p className="mt-1 text-sm bg-white p-3 rounded border border-[var(--border)]">
                                    {result.rag_response.answer}
                                  </p>
                                </div>
                              )}
                              {result.error && (
                                <div>
                                  <label className="text-xs font-medium text-[var(--accent-red)] uppercase">
                                    Error
                                  </label>
                                  <p className="mt-1 text-sm text-[var(--accent-red)]">
                                    {result.error}
                                  </p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  score,
}: {
  label: string;
  value: string;
  score?: number;
}) {
  const colorClass =
    score === undefined
      ? 'text-[var(--foreground)]'
      : score >= 0.7
        ? 'text-[var(--accent-green)]'
        : score >= 0.5
          ? 'text-[var(--accent-amber)]'
          : 'text-[var(--accent-red)]';

  return (
    <div className="bg-[var(--gray-50)] rounded-lg p-4">
      <p className="text-xs text-[var(--gray-500)] uppercase tracking-wider">
        {label}
      </p>
      <p className={`text-2xl font-bold mt-1 ${colorClass}`}>{value}</p>
    </div>
  );
}
