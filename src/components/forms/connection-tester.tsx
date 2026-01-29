'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Play, CheckCircle, XCircle, Clock } from 'lucide-react';

interface TestResult {
  success: boolean;
  latency_ms: number;
  raw_response?: unknown;
  extracted?: {
    answer: string;
    sources: unknown[];
  };
  error?: string;
}

interface ConnectionTesterProps {
  onTest: (query: string) => Promise<TestResult>;
  isLoading?: boolean;
}

export function ConnectionTester({ onTest, isLoading }: ConnectionTesterProps) {
  const [query, setQuery] = useState('What is the capital of France?');
  const [result, setResult] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTest = async () => {
    setError(null);
    setResult(null);

    if (!query.trim()) {
      setError('Please enter a test query');
      return;
    }

    try {
      const testResult = await onTest(query);
      setResult(testResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test failed');
    }
  };

  return (
    <div className="space-y-4">
      <h4 className="font-medium text-[var(--gray-900)]">Test Connection</h4>

      <Textarea
        label="Test Query"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter a test query..."
        rows={2}
      />

      <Button onClick={handleTest} isLoading={isLoading} variant="secondary">
        <Play className="w-4 h-4 mr-2" />
        Run Test
      </Button>

      {error && (
        <div className="p-4 bg-[var(--accent-red-light)] rounded-lg">
          <div className="flex items-center gap-2 text-[var(--accent-red)]">
            <XCircle className="w-5 h-5" />
            <span className="font-medium">Error</span>
          </div>
          <p className="mt-1 text-sm text-[var(--accent-red)]">{error}</p>
        </div>
      )}

      {result && (
        <div
          className={`p-4 rounded-lg ${
            result.success
              ? 'bg-[var(--accent-green-light)]'
              : 'bg-[var(--accent-red-light)]'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {result.success ? (
                <CheckCircle className="w-5 h-5 text-[var(--accent-green)]" />
              ) : (
                <XCircle className="w-5 h-5 text-[var(--accent-red)]" />
              )}
              <span
                className={`font-medium ${
                  result.success
                    ? 'text-[var(--accent-green)]'
                    : 'text-[var(--accent-red)]'
                }`}
              >
                {result.success ? 'Success' : 'Failed'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--gray-500)]">
              <Clock className="w-4 h-4" />
              {result.latency_ms}ms
            </div>
          </div>

          {result.error && (
            <p className="text-sm text-[var(--accent-red)] mb-3">{result.error}</p>
          )}

          {result.extracted && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">
                  Extracted Answer
                </label>
                <p className="mt-1 text-sm text-[var(--gray-900)] bg-white p-2 rounded border border-[var(--border)]">
                  {result.extracted.answer || '(empty)'}
                </p>
              </div>

              {result.extracted.sources && result.extracted.sources.length > 0 && (
                <div>
                  <label className="text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">
                    Extracted Sources
                  </label>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant="info">
                      {result.extracted.sources.length} sources
                    </Badge>
                  </div>
                </div>
              )}
            </div>
          )}

          {result.raw_response !== undefined && (
            <details className="mt-3">
              <summary className="text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider cursor-pointer hover:text-[var(--gray-700)]">
                Raw Response
              </summary>
              <pre className="mt-2 text-xs bg-white p-2 rounded border border-[var(--border)] overflow-x-auto max-h-48">
                {JSON.stringify(result.raw_response, null, 2)}
              </pre>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
