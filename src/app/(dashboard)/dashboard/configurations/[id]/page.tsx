'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import {
  useConfiguration,
  useUpdateConfiguration,
  useTestConfiguration,
} from '@/hooks/use-configurations';
import { ConnectionTester } from '@/components/forms/connection-tester';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';

export default function ConfigurationEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: config, isLoading, error } = useConfiguration(id);
  const updateMutation = useUpdateConfiguration();
  const testMutation = useTestConfiguration();

  const [name, setName] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT'>('POST');
  const [headers, setHeaders] = useState('{}');
  const [bodyTemplate, setBodyTemplate] = useState('{}');
  const [answerPath, setAnswerPath] = useState('');
  const [sourcesPath, setSourcesPath] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Load config data into form
  useEffect(() => {
    if (config) {
      setName(config.name);
      setEndpointUrl(config.endpoint_url);
      setMethod(config.method);
      setHeaders(config.headers ? JSON.stringify(config.headers, null, 2) : '{}');
      setBodyTemplate(
        config.body_template ? JSON.stringify(config.body_template, null, 2) : '{}'
      );
      setAnswerPath(config.response_mapping?.answer_path || '');
      setSourcesPath(config.response_mapping?.sources_path || '');
    }
  }, [config]);

  // Track changes
  useEffect(() => {
    if (config) {
      const originalHeaders = config.headers
        ? JSON.stringify(config.headers, null, 2)
        : '{}';
      const originalBody = config.body_template
        ? JSON.stringify(config.body_template, null, 2)
        : '{}';

      const changed =
        name !== config.name ||
        endpointUrl !== config.endpoint_url ||
        method !== config.method ||
        headers !== originalHeaders ||
        bodyTemplate !== originalBody ||
        answerPath !== (config.response_mapping?.answer_path || '') ||
        sourcesPath !== (config.response_mapping?.sources_path || '');

      setHasChanges(changed);
    }
  }, [config, name, endpointUrl, method, headers, bodyTemplate, answerPath, sourcesPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Name is required');
      return;
    }

    if (!endpointUrl.trim()) {
      setFormError('Endpoint URL is required');
      return;
    }

    try {
      const parsedHeaders = headers.trim() ? JSON.parse(headers) : {};
      const parsedBody = bodyTemplate.trim() ? JSON.parse(bodyTemplate) : {};

      await updateMutation.mutateAsync({
        id,
        data: {
          name: name.trim(),
          endpoint_url: endpointUrl.trim(),
          method,
          headers: parsedHeaders,
          body_template: parsedBody,
          response_mapping: {
            answer_path: answerPath,
            sources_path: sourcesPath || undefined,
          },
        },
      });
      setHasChanges(false);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setFormError('Invalid JSON in headers or body template');
      } else {
        setFormError(
          err instanceof Error ? err.message : 'Failed to update configuration'
        );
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary-500)]" />
      </div>
    );
  }

  if (error || !config) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-[var(--accent-red)]">
            {error?.message || 'Configuration not found'}
          </p>
          <Link href="/dashboard/configurations">
            <Button className="mt-4">Back to Configurations</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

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
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Edit Configuration</CardTitle>
          {hasChanges && (
            <span className="text-xs text-[var(--accent-amber)]">Unsaved changes</span>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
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
            <div className="border-t border-[var(--border)] pt-6 space-y-4">
              <h4 className="font-medium text-[var(--gray-900)]">Response Mapping</h4>

              <Input
                id="answer_path"
                label="Answer Path"
                value={answerPath}
                onChange={(e) => setAnswerPath(e.target.value)}
                placeholder="e.g., data.answer or choices[0].message.content"
              />

              <Input
                id="sources_path"
                label="Sources Path (optional)"
                value={sourcesPath}
                onChange={(e) => setSourcesPath(e.target.value)}
                placeholder="e.g., data.sources or context.documents"
              />
            </div>

            {formError && (
              <p className="text-sm text-[var(--accent-red)]">{formError}</p>
            )}

            {/* Test Connection */}
            <div className="border-t border-[var(--border)] pt-6">
              <ConnectionTester
                onTest={handleTest}
                isLoading={testMutation.isPending}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border)]">
              <Link href="/dashboard/configurations">
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                isLoading={updateMutation.isPending}
                disabled={!hasChanges}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
