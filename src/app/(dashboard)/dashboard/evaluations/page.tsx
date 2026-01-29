'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useEvaluations, useDeleteEvaluation } from '@/hooks/use-evaluations';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import {
  Plus,
  MoreVertical,
  Play,
  Trash2,
  Eye,
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { formatDistanceToNow } from '@/lib/utils/date';

const statusConfig = {
  pending: { icon: Clock, color: 'default', label: 'Pending' },
  running: { icon: Loader2, color: 'info', label: 'Running' },
  completed: { icon: CheckCircle, color: 'success', label: 'Completed' },
  failed: { icon: XCircle, color: 'error', label: 'Failed' },
  cancelled: { icon: AlertCircle, color: 'warning', label: 'Cancelled' },
};

export default function EvaluationsPage() {
  const { data: evaluations, isLoading, error } = useEvaluations();
  const deleteMutation = useDeleteEvaluation();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const handleDelete = async () => {
    if (deleteId) {
      await deleteMutation.mutateAsync(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--gray-900)]">Evaluations</h1>
          <p className="text-[var(--gray-500)] mt-1">
            Run and view evaluation results
          </p>
        </div>
        <Link href="/dashboard/evaluations/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Evaluation
          </Button>
        </Link>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-[var(--accent-red)]">Error loading evaluations</p>
          </CardContent>
        </Card>
      ) : evaluations?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Play className="w-12 h-12 mx-auto mb-4 text-[var(--gray-300)]" />
            <p className="text-[var(--gray-500)]">No evaluations yet</p>
            <Link href="/dashboard/evaluations/new">
              <Button className="mt-4">Run your first evaluation</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {evaluations?.map((run) => {
            const status = statusConfig[run.status as keyof typeof statusConfig];
            const StatusIcon = status.icon;

            return (
              <Card key={run.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/dashboard/evaluations/${run.id}`}
                        className="block"
                      >
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg hover:text-[var(--primary-500)] transition-colors">
                            {run.suite_name}
                          </h3>
                          <Badge variant={status.color as 'default' | 'success' | 'warning' | 'error' | 'info'}>
                            <StatusIcon
                              className={`w-3 h-3 mr-1 ${
                                run.status === 'running' ? 'animate-spin' : ''
                              }`}
                            />
                            {status.label}
                          </Badge>
                        </div>
                      </Link>
                      <p className="text-sm text-[var(--gray-500)] mt-1">
                        Config: {run.config_name}
                      </p>

                      {/* Progress bar for running evaluations */}
                      {run.status === 'running' && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs text-[var(--gray-500)] mb-1">
                            <span>Progress</span>
                            <span>{run.progress}%</span>
                          </div>
                          <div className="h-2 bg-[var(--gray-200)] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[var(--primary-500)] transition-all duration-300"
                              style={{ width: `${run.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Summary metrics for completed */}
                      {run.status === 'completed' && run.summary_metrics && (
                        <div className="flex flex-wrap gap-4 mt-3 text-sm">
                          {run.summary_metrics.avg_faithfulness !== undefined && (
                            <div>
                              <span className="text-[var(--gray-500)]">Faithfulness: </span>
                              <span className="font-medium">
                                {(run.summary_metrics.avg_faithfulness * 100).toFixed(0)}%
                              </span>
                            </div>
                          )}
                          {run.summary_metrics.avg_relevance !== undefined && (
                            <div>
                              <span className="text-[var(--gray-500)]">Relevance: </span>
                              <span className="font-medium">
                                {(run.summary_metrics.avg_relevance * 100).toFixed(0)}%
                              </span>
                            </div>
                          )}
                          {run.summary_metrics.avg_latency_ms !== undefined && (
                            <div>
                              <span className="text-[var(--gray-500)]">Avg Latency: </span>
                              <span className="font-medium">
                                {run.summary_metrics.avg_latency_ms}ms
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-[var(--gray-400)] mt-3">
                        {run.started_at
                          ? `Started ${formatDistanceToNow(run.started_at)}`
                          : `Created ${formatDistanceToNow(run.created_at)}`}
                        {' · '}
                        {run.total_cases} test cases
                      </p>
                    </div>

                    <div className="relative ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setOpenMenu(openMenu === run.id ? null : run.id)
                        }
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                      {openMenu === run.id && (
                        <>
                          <div
                            className="fixed inset-0 z-10"
                            onClick={() => setOpenMenu(null)}
                          />
                          <div className="absolute right-0 top-full mt-1 z-20 bg-white rounded-lg shadow-lg border border-[var(--border)] py-1 w-36">
                            <Link
                              href={`/dashboard/evaluations/${run.id}`}
                              className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--gray-50)]"
                              onClick={() => setOpenMenu(null)}
                            >
                              <Eye className="w-4 h-4" />
                              View Results
                            </Link>
                            <button
                              onClick={() => {
                                setDeleteId(run.id);
                                setOpenMenu(null);
                              }}
                              className="flex items-center gap-2 px-3 py-2 text-sm w-full text-[var(--accent-red)] hover:bg-[var(--gray-50)]"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Evaluation"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[var(--gray-600)]">
            Are you sure you want to delete this evaluation? All results will be
            permanently removed.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              isLoading={deleteMutation.isPending}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
