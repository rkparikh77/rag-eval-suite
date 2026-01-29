'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface TestCaseEditorProps {
  initialData?: {
    query: string;
    ground_truth_answer: string;
    expected_sources: string;
  };
  onSave: (data: {
    query: string;
    ground_truth_answer?: string;
    expected_sources?: string;
  }) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function TestCaseEditor({
  initialData,
  onSave,
  onCancel,
  isLoading,
}: TestCaseEditorProps) {
  const [query, setQuery] = useState(initialData?.query || '');
  const [groundTruth, setGroundTruth] = useState(
    initialData?.ground_truth_answer || ''
  );
  const [sources, setSources] = useState(initialData?.expected_sources || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!query.trim()) {
      setError('Query is required');
      return;
    }

    // Validate JSON if sources provided
    if (sources.trim()) {
      try {
        JSON.parse(sources);
      } catch {
        setError('Expected sources must be valid JSON');
        return;
      }
    }

    try {
      await onSave({
        query: query.trim(),
        ground_truth_answer: groundTruth.trim() || undefined,
        expected_sources: sources.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Textarea
        id="query"
        label="Query"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter the test query..."
        rows={3}
        required
      />

      <Textarea
        id="ground_truth"
        label="Ground Truth Answer"
        value={groundTruth}
        onChange={(e) => setGroundTruth(e.target.value)}
        placeholder="Enter the expected correct answer..."
        rows={4}
      />

      <Textarea
        id="sources"
        label="Expected Sources (JSON array)"
        value={sources}
        onChange={(e) => setSources(e.target.value)}
        placeholder='[{"id": "doc1", "title": "Source Title"}]'
        rows={4}
        className="font-mono text-sm"
      />

      {error && <p className="text-sm text-[var(--accent-red)]">{error}</p>}

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isLoading}>
          {initialData ? 'Update' : 'Add'} Case
        </Button>
      </div>
    </form>
  );
}
