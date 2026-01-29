import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RAGConfiguration } from '@/types';

// Fetch all configurations
export function useConfigurations() {
  return useQuery<RAGConfiguration[]>({
    queryKey: ['configurations'],
    queryFn: async () => {
      const res = await fetch('/api/configurations');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch configurations');
      return json.data;
    },
  });
}

// Fetch single configuration
export function useConfiguration(id: string | undefined) {
  return useQuery<RAGConfiguration>({
    queryKey: ['configurations', id],
    queryFn: async () => {
      const res = await fetch(`/api/configurations/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch configuration');
      return json.data;
    },
    enabled: !!id,
  });
}

// Create configuration
export function useCreateConfiguration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      endpoint_url: string;
      method?: 'GET' | 'POST' | 'PUT';
      headers?: Record<string, string>;
      body_template?: Record<string, unknown>;
      response_mapping?: {
        answer_path: string;
        sources_path?: string;
        metadata_path?: string;
      };
      parameters?: Record<string, unknown>;
    }) => {
      const res = await fetch('/api/configurations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create configuration');
      return json.data as RAGConfiguration;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['configurations'] });
    },
  });
}

// Update configuration
export function useUpdateConfiguration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: {
        name?: string;
        endpoint_url?: string;
        method?: 'GET' | 'POST' | 'PUT';
        headers?: Record<string, string>;
        body_template?: Record<string, unknown>;
        response_mapping?: {
          answer_path: string;
          sources_path?: string;
          metadata_path?: string;
        };
        parameters?: Record<string, unknown>;
      };
    }) => {
      const res = await fetch(`/api/configurations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update configuration');
      return json.data as RAGConfiguration;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['configurations'] });
      queryClient.invalidateQueries({ queryKey: ['configurations', id] });
    },
  });
}

// Delete configuration
export function useDeleteConfiguration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/configurations/${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete configuration');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['configurations'] });
    },
  });
}

// Test configuration
export function useTestConfiguration() {
  return useMutation({
    mutationFn: async (data: {
      endpoint_url: string;
      method?: 'GET' | 'POST' | 'PUT';
      headers?: Record<string, string>;
      body_template?: Record<string, unknown>;
      response_mapping?: {
        answer_path: string;
        sources_path?: string;
        metadata_path?: string;
      };
      query: string;
    }) => {
      const res = await fetch('/api/configurations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to test configuration');
      return json.data as {
        success: boolean;
        latency_ms: number;
        raw_response?: unknown;
        extracted?: {
          answer: string;
          sources: unknown[];
        };
        error?: string;
      };
    },
  });
}
