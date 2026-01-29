import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { EvaluationRun, EvaluationResult, EvaluationSettings } from '@/types';

interface EvaluationRunWithNames extends EvaluationRun {
  suite_name?: string;
  config_name?: string;
}

interface EvaluationRunWithResults extends EvaluationRun {
  suite_name?: string;
  suite_description?: string;
  config_name?: string;
  config_url?: string;
  results: EvaluationResult[];
}

// Fetch all evaluation runs
export function useEvaluations() {
  return useQuery<EvaluationRunWithNames[]>({
    queryKey: ['evaluations'],
    queryFn: async () => {
      const res = await fetch('/api/evaluations');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch evaluations');
      return json.data;
    },
  });
}

// Fetch single evaluation with results
export function useEvaluation(id: string | undefined) {
  return useQuery<EvaluationRunWithResults>({
    queryKey: ['evaluations', id],
    queryFn: async () => {
      const res = await fetch(`/api/evaluations/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch evaluation');
      return json.data;
    },
    enabled: !!id,
    refetchInterval: (query) => {
      // Refetch every 2 seconds while evaluation is running
      const data = query.state.data;
      if (data?.status === 'running' || data?.status === 'pending') {
        return 2000;
      }
      return false;
    },
  });
}

// Create evaluation run
export function useCreateEvaluation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      suite_id: string;
      config_id: string;
      settings: EvaluationSettings;
    }) => {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create evaluation');
      return json.data as EvaluationRun;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evaluations'] });
    },
  });
}

// Start evaluation run
export function useStartEvaluation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/evaluations/${id}/run`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to start evaluation');
      return json.data;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['evaluations'] });
      queryClient.invalidateQueries({ queryKey: ['evaluations', id] });
    },
  });
}

// Delete evaluation run
export function useDeleteEvaluation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/evaluations/${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete evaluation');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evaluations'] });
    },
  });
}
