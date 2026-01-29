'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useImportTestSuite } from '@/hooks/use-test-suites';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import Papa from 'papaparse';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedCase {
  query: string;
  ground_truth_answer?: string;
  expected_sources?: unknown[];
  metadata?: Record<string, unknown>;
}

export function ImportModal({ isOpen, onClose }: ImportModalProps) {
  const router = useRouter();
  const importMutation = useImportTestSuite();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cases, setCases] = useState<ParsedCase[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setError(null);

    const reader = new FileReader();

    reader.onload = (event) => {
      const content = event.target?.result as string;

      try {
        // Try JSON first
        if (file.name.endsWith('.json')) {
          const json = JSON.parse(content);

          if (Array.isArray(json)) {
            // Array of cases
            const parsedCases = json.map((item) => ({
              query: item.query || item.question || '',
              ground_truth_answer: item.ground_truth_answer || item.answer || item.expected_answer || '',
              expected_sources: item.expected_sources || item.sources || [],
              metadata: item.metadata || {},
            }));
            setCases(parsedCases);
            if (!name) setName(file.name.replace('.json', ''));
          } else if (json.cases) {
            // Object with cases array
            setCases(json.cases);
            if (json.name && !name) setName(json.name);
            if (json.description && !description) setDescription(json.description);
          } else {
            throw new Error('Invalid JSON format');
          }
        } else {
          // Parse CSV
          Papa.parse<Record<string, string>>(content, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
              const parsedCases = results.data.map((row) => {
                // Handle expected_sources - can be JSON array or comma-separated string
                let sources: unknown[] = [];
                if (row.expected_sources) {
                  try {
                    sources = JSON.parse(row.expected_sources);
                  } catch {
                    // If not valid JSON, split by comma
                    sources = row.expected_sources.split(',').map(s => s.trim()).filter(Boolean);
                  }
                }

                // Handle metadata - must be valid JSON
                let metadata: Record<string, unknown> = {};
                if (row.metadata) {
                  try {
                    metadata = JSON.parse(row.metadata);
                  } catch {
                    // If not valid JSON, store as category
                    metadata = { category: row.metadata };
                  }
                }

                // Also handle category column
                if (row.category && !metadata.category) {
                  metadata.category = row.category;
                }

                return {
                  query: row.query || row.question || '',
                  ground_truth_answer: row.ground_truth_answer || row.answer || row.expected_answer || '',
                  expected_sources: sources,
                  metadata,
                };
              });
              setCases(parsedCases.filter((c) => c.query));
              if (!name) setName(file.name.replace('.csv', ''));
            },
            error: () => {
              setError('Failed to parse CSV file');
            },
          });
        }
      } catch {
        setError('Failed to parse file. Please check the format.');
      }
    };

    reader.readAsText(file);
  }, [name, description]);

  const handleImport = async () => {
    if (!name.trim()) {
      setError('Please provide a name for the test suite');
      return;
    }

    if (cases.length === 0) {
      setError('No valid test cases found in the file');
      return;
    }

    try {
      const result = await importMutation.mutateAsync({
        name,
        description: description || undefined,
        cases,
      });
      onClose();
      router.push(`/dashboard/test-suites/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    }
  };

  const handleClose = () => {
    setName('');
    setDescription('');
    setCases([]);
    setError(null);
    setFileName(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Import Test Suite" size="lg">
      <div className="space-y-6">
        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-[var(--gray-700)] mb-2">
            Upload File
          </label>
          <div className="border-2 border-dashed border-[var(--border)] rounded-lg p-6 text-center">
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              {fileName ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="w-8 h-8 text-[var(--primary-500)]" />
                  <div className="text-left">
                    <p className="font-medium">{fileName}</p>
                    <p className="text-sm text-[var(--gray-500)]">
                      {cases.length} test cases found
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="w-10 h-10 mx-auto mb-2 text-[var(--gray-400)]" />
                  <p className="text-[var(--gray-600)]">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-sm text-[var(--gray-400)] mt-1">
                    CSV or JSON files supported
                  </p>
                </>
              )}
            </label>
          </div>
        </div>

        {/* Suite Details */}
        {cases.length > 0 && (
          <>
            <Input
              label="Suite Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter test suite name"
            />
            <Input
              label="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter description"
            />

            {/* Preview */}
            <div>
              <label className="block text-sm font-medium text-[var(--gray-700)] mb-2">
                Preview (first 3 cases)
              </label>
              <div className="bg-[var(--gray-50)] rounded-lg p-4 space-y-3 max-h-48 overflow-y-auto">
                {cases.slice(0, 3).map((c, i) => (
                  <div key={i} className="bg-white p-3 rounded border border-[var(--border)]">
                    <p className="text-sm font-medium">{c.query}</p>
                    {c.ground_truth_answer && (
                      <p className="text-xs text-[var(--gray-500)] mt-1 truncate">
                        Answer: {c.ground_truth_answer}
                      </p>
                    )}
                  </div>
                ))}
                {cases.length > 3 && (
                  <p className="text-sm text-[var(--gray-500)] text-center">
                    +{cases.length - 3} more cases
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 text-[var(--accent-red)] text-sm">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        {/* Format Help */}
        <details className="text-sm">
          <summary className="cursor-pointer text-[var(--gray-500)] hover:text-[var(--gray-700)]">
            Supported formats
          </summary>
          <div className="mt-2 p-3 bg-[var(--gray-50)] rounded-lg space-y-2 text-xs font-mono">
            <p className="font-sans text-[var(--gray-600)]">CSV columns:</p>
            <code>query, ground_truth_answer, expected_sources, metadata</code>
            <p className="font-sans text-[var(--gray-600)] mt-2">JSON format:</p>
            <code>{`[{"query": "...", "ground_truth_answer": "..."}]`}</code>
          </div>
        </details>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border)]">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={cases.length === 0}
            isLoading={importMutation.isPending}
          >
            Import {cases.length > 0 && `${cases.length} Cases`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
