'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { useCreateConfiguration, useTestConfiguration } from '@/hooks/use-configurations';
import { ConnectionTester } from '@/components/forms/connection-tester';
import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { PRESETS } from '@/lib/rag-adapters/generic-rest';

export default function NewConfigurationPage() {
  const router = useRouter();
  const createMutation = useCreateConfiguration();
  const testMutation = useTestConfiguration();

  const [name, setName] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT'>('POST');
  const [headers, setHeaders] = useState('{\n  "Authorization": "Bearer YOUR_API_KEY"\n}');
  const [bodyTemplate, setBodyTemplate] = useState('{\n  "query": "{{query}}"\n}');
  const [answerPath, setAnswerPath] = useState('answer');
  const [sourcesPath, setSourcesPath] = useState('sources');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPreset = (presetKey: keyof typeof PRESETS) => {
    const preset = PRESETS[presetKey];
    setMethod(preset.method);
    setBodyTemplate(JSON.stringify(preset.body_template, null, 2));
    setAnswerPath(preset.response_mapping.answer_path);
    setSourcesPath(preset.response_mapping.sources_path || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (!endpointUrl.trim()) {
      setError('Endpoint URL is required');
      return;
    }

    try {
      const parsedHeaders = headers.trim() ? JSON.parse(headers) : {};
      const parsedBody = bodyTemplate.trim() ? JSON.parse(bodyTemplate) : {};

      const config = await createMutation.mutateAsync({
        name: name.trim(),
        endpoint_url: endpointUrl.trim(),
        method,
        headers: parsedHeaders,
        body_template: parsedBody,
        response_mapping: {
          answer_path: answerPath,
          sources_path: sourcesPath || undefined,
        },
      });
      router.push(`/dashboard/configurations/${config.id}`);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError('Invalid JSON in headers or body template');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to create configuration');
      }
    }
  };

  const handleTest = async (query: string) => {
    try {
      const parsedHeaders = headers.trim() ? JSON.parse(headers) : {};
      const parsedBody = bodyTemplate.trim() ? JSON.parse(bodyTemplate) : {};

      return await testMutation.mutateAsync({
        endpoint_url: endpointUrl.trim(),
        method,
        headers: parsedHeaders,
        body_template: parsedBody,
        response_mapping: {
          answer_path: answerPath,
          sources_path: sourcesPath || undefined,
        },
        query,
      });
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Test failed');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href="/dashboard/configurations"
        className="inline-flex items-center gap-2 text-sm text-[var(--gray-500)] hover:text-[var(--gray-700)] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Configurations
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>New RAG Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Presets */}
            <div>
              <label className="block text-sm font-medium text-[var(--gray-700)] mb-2">
                Quick Start with Preset
              </label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PRESETS).map(([key, preset]) => (
                  <Button
                    key={key}
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => applyPreset(key as keyof typeof PRESETS)}
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Basic Info */}
            <Input
              id="name"
              label="Configuration Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Production RAG API"
              required
            />

            <Input
              id="endpoint_url"
              label="Endpoint URL"
              value={endpointUrl}
              onChange={(e) => setEndpointUrl(e.target.value)}
              placeholder="https://api.example.com/query"
              required
            />

            <Select
              id="method"
              label="HTTP Method"
              value={method}
              onChange={(e) => setMethod(e.target.value as 'GET' | 'POST' | 'PUT')}
              options={[
                { value: 'POST', label: 'POST' },
                { value: 'GET', label: 'GET' },
                { value: 'PUT', label: 'PUT' },
              ]}
            />

            <Textarea
              id="headers"
              label="Headers (JSON)"
              value={headers}
              onChange={(e) => setHeaders(e.target.value)}
              rows={4}
              className="font-mono text-sm"
            />

            <Textarea
              id="body_template"
              label="Request Body Template (JSON)"
              value={bodyTemplate}
              onChange={(e) => setBodyTemplate(e.target.value)}
              rows={6}
              className="font-mono text-sm"
            />
            <p className="text-xs text-[var(--gray-500)] -mt-4">
              Use {"{{query}}"} as a placeholder for the query text
            </p>

            {/* Response Mapping */}
            <div className="border-t border-[var(--border)] pt-6">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-sm font-medium text-[var(--gray-700)] hover:text-[var(--gray-900)]"
              >
                Response Mapping
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showAdvanced && (
                <div className="mt-4 space-y-4">
                  <Input
                    id="answer_path"
                    label="Answer Path"
                    value={answerPath}
                    onChange={(e) => setAnswerPath(e.target.value)}
                    placeholder="e.g., data.answer or choices[0].message.content"
                  />
                  <p className="text-xs text-[var(--gray-500)] -mt-2">
                    JSONPath to extract the answer from the response
                  </p>

                  <Input
                    id="sources_path"
                    label="Sources Path (optional)"
                    value={sourcesPath}
                    onChange={(e) => setSourcesPath(e.target.value)}
                    placeholder="e.g., data.sources or context.documents"
                  />
                </div>
              )}
            </div>

            {error && <p className="text-sm text-[var(--accent-red)]">{error}</p>}

            {/* Test Connection */}
            {endpointUrl && (
              <div className="border-t border-[var(--border)] pt-6">
                <ConnectionTester
                  onTest={handleTest}
                  isLoading={testMutation.isPending}
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border)]">
              <Link href="/dashboard/configurations">
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" isLoading={createMutation.isPending}>
                Create Configuration
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
