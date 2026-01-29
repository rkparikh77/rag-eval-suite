'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { useTestSuites } from '@/hooks/use-test-suites';
import { useConfigurations } from '@/hooks/use-configurations';
import {
  useCreateEvaluation,
  useStartEvaluation,
} from '@/hooks/use-evaluations';
import { ArrowLeft, Play, Loader2, AlertCircle } from 'lucide-react';

const METRICS_OPTIONS = [
  { value: 'llm_judge', label: 'LLM-as-Judge (Faithfulness, Relevance, Correctness)' },
  { value: 'retrieval', label: 'Retrieval Metrics (Precision, Recall, MRR)' },
  { value: 'text_similarity', label: 'Text Similarity' },
];

export default function NewEvaluationPage() {
  const router = useRouter();
  const { data: suites, isLoading: suitesLoading } = useTestSuites();
  const { data: configs, isLoading: configsLoading } = useConfigurations();
  const createMutation = useCreateEvaluation();
  const startMutation = useStartEvaluation();

  const [suiteId, setSuiteId] = useState('');
  const [configId, setConfigId] = useState('');
  const [evaluator, setEvaluator] = useState<'openai' | 'anthropic'>('openai');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['llm_judge']);
  const [error, setError] = useState<string | null>(null);

  const selectedSuite = suites?.find((s) => s.id === suiteId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!suiteId) {
      setError('Please select a test suite');
      return;
    }

    if (!configId) {
      setError('Please select a RAG configuration');
      return;
    }

    if (selectedMetrics.length === 0) {
      setError('Please select at least one metric');
      return;
    }

    try {
      // Create the evaluation run
      const run = await createMutation.mutateAsync({
        suite_id: suiteId,
        config_id: configId,
        settings: {
          evaluator,
          metrics: selectedMetrics,
          concurrency: 3,
        },
      });

      // Start the evaluation
      await startMutation.mutateAsync(run.id);

      // Navigate to the evaluation page
      router.push(`/dashboard/evaluations/${run.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create evaluation');
    }
  };

  const toggleMetric = (metric: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metric)
        ? prev.filter((m) => m !== metric)
        : [...prev, metric]
    );
  };

  const isLoading = suitesLoading || configsLoading;
  const isSubmitting = createMutation.isPending || startMutation.isPending;

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        href="/dashboard/evaluations"
        className="inline-flex items-center gap-2 text-sm text-[var(--gray-500)] hover:text-[var(--gray-700)] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Evaluations
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Run New Evaluation</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Test Suite Selection */}
              <div>
                <Select
                  id="suite"
                  label="Test Suite"
                  value={suiteId}
                  onChange={(e) => setSuiteId(e.target.value)}
                  options={[
                    { value: '', label: 'Select a test suite...' },
                    ...(suites?.map((s) => ({
                      value: s.id,
                      label: `${s.name} (${s.case_count} cases)`,
                    })) || []),
                  ]}
                />
                {suites?.length === 0 && (
                  <p className="text-xs text-[var(--gray-500)] mt-1">
                    No test suites available.{' '}
                    <Link
                      href="/dashboard/test-suites/new"
                      className="text-[var(--primary-500)] hover:underline"
                    >
                      Create one first
                    </Link>
                  </p>
                )}
              </div>

              {/* Configuration Selection */}
              <div>
                <Select
                  id="config"
                  label="RAG Configuration"
                  value={configId}
                  onChange={(e) => setConfigId(e.target.value)}
                  options={[
                    { value: '', label: 'Select a configuration...' },
                    ...(configs?.map((c) => ({
                      value: c.id,
                      label: c.name,
                    })) || []),
                  ]}
                />
                {configs?.length === 0 && (
                  <p className="text-xs text-[var(--gray-500)] mt-1">
                    No configurations available.{' '}
                    <Link
                      href="/dashboard/configurations/new"
                      className="text-[var(--primary-500)] hover:underline"
                    >
                      Create one first
                    </Link>
                  </p>
                )}
              </div>

              {/* Evaluator Selection */}
              <Select
                id="evaluator"
                label="LLM Evaluator"
                value={evaluator}
                onChange={(e) =>
                  setEvaluator(e.target.value as 'openai' | 'anthropic')
                }
                options={[
                  { value: 'openai', label: 'OpenAI (GPT-4o-mini)' },
                  { value: 'anthropic', label: 'Anthropic (Claude 3 Haiku)' },
                ]}
              />

              {/* Metrics Selection */}
              <div>
                <label className="block text-sm font-medium text-[var(--gray-700)] mb-2">
                  Evaluation Metrics
                </label>
                <div className="space-y-2">
                  {METRICS_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className="flex items-center gap-3 p-3 border border-[var(--border)] rounded-lg cursor-pointer hover:bg-[var(--gray-50)]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMetrics.includes(option.value)}
                        onChange={() => toggleMetric(option.value)}
                        className="rounded"
                      />
                      <span className="text-sm">{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Summary */}
              {suiteId && configId && (
                <div className="bg-[var(--gray-50)] rounded-lg p-4">
                  <h4 className="font-medium mb-2">Evaluation Summary</h4>
                  <ul className="text-sm text-[var(--gray-600)] space-y-1">
                    <li>
                      Test Suite: <strong>{selectedSuite?.name}</strong> (
                      {selectedSuite?.case_count} cases)
                    </li>
                    <li>
                      Configuration:{' '}
                      <strong>{configs?.find((c) => c.id === configId)?.name}</strong>
                    </li>
                    <li>
                      Evaluator:{' '}
                      <strong>
                        {evaluator === 'openai' ? 'OpenAI GPT-4o-mini' : 'Anthropic Claude 3 Haiku'}
                      </strong>
                    </li>
                    <li>Metrics: {selectedMetrics.join(', ')}</li>
                  </ul>
                </div>
              )}

              {/* Cost Warning */}
              {selectedMetrics.includes('llm_judge') && selectedSuite && (
                <div className="flex items-start gap-2 p-3 bg-[var(--accent-amber-light)] rounded-lg text-sm">
                  <AlertCircle className="w-5 h-5 text-[var(--accent-amber)] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-[var(--accent-amber)]">
                      API Cost Estimate
                    </p>
                    <p className="text-[var(--gray-600)]">
                      LLM evaluation for {selectedSuite.case_count} cases will make{' '}
                      {selectedSuite.case_count} API calls. Estimated cost: ~$
                      {((selectedSuite.case_count * 0.001)).toFixed(2)} (varies by response length)
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <p className="text-sm text-[var(--accent-red)]">{error}</p>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border)]">
                <Link href="/dashboard/evaluations">
                  <Button type="button" variant="secondary">
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  disabled={!suiteId || !configId || selectedMetrics.length === 0}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Evaluation
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
