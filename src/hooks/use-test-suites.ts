import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TestSuite, TestCase } from '@/types';

interface TestSuiteWithCount extends TestSuite {
  case_count: number;
}

interface TestSuiteWithCases extends TestSuite {
  test_cases: TestCase[];
}

// Fetch all test suites
export function useTestSuites() {
  return useQuery<TestSuiteWithCount[]>({
    queryKey: ['test-suites'],
    queryFn: async () => {
      const res = await fetch('/api/test-suites');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch test suites');
      return json.data;
    },
  });
}

// Fetch single test suite with cases
export function useTestSuite(id: string | undefined) {
  return useQuery<TestSuiteWithCases>({
    queryKey: ['test-suites', id],
    queryFn: async () => {
      const res = await fetch(`/api/test-suites/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch test suite');
      return json.data;
    },
    enabled: !!id,
  });
}

// Create test suite
export function useCreateTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { name: string; description?: string; tags?: string[] }) => {
      const res = await fetch('/api/test-suites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create test suite');
      return json.data as TestSuite;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-suites'] });
    },
  });
}

// Update test suite
export function useUpdateTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: { name?: string; description?: string; tags?: string[] };
    }) => {
      const res = await fetch(`/api/test-suites/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update test suite');
      return json.data as TestSuite;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['test-suites'] });
      queryClient.invalidateQueries({ queryKey: ['test-suites', id] });
    },
  });
}

// Delete test suite
export function useDeleteTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/test-suites/${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete test suite');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-suites'] });
    },
  });
}

// Add test cases to suite
export function useAddTestCases() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      suiteId,
      cases,
    }: {
      suiteId: string;
      cases: Array<{
        query: string;
        ground_truth_answer?: string;
        expected_sources?: unknown[];
        metadata?: Record<string, unknown>;
      }>;
    }) => {
      const res = await fetch(`/api/test-suites/${suiteId}/cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cases }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add test cases');
      return json.data as TestCase[];
    },
    onSuccess: (_, { suiteId }) => {
      queryClient.invalidateQueries({ queryKey: ['test-suites'] });
      queryClient.invalidateQueries({ queryKey: ['test-suites', suiteId] });
    },
  });
}

// Delete test cases
export function useDeleteTestCases() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ suiteId, caseIds }: { suiteId: string; caseIds: string[] }) => {
      const res = await fetch(`/api/test-suites/${suiteId}/cases`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete test cases');
      return json;
    },
    onSuccess: (_, { suiteId }) => {
      queryClient.invalidateQueries({ queryKey: ['test-suites'] });
      queryClient.invalidateQueries({ queryKey: ['test-suites', suiteId] });
    },
  });
}

// Import test suite (with cases)
export function useImportTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      description?: string;
      tags?: string[];
      cases: Array<{
        query: string;
        ground_truth_answer?: string;
        expected_sources?: unknown[];
        metadata?: Record<string, unknown>;
      }>;
    }) => {
      const res = await fetch('/api/test-suites/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to import test suite');
      return json.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-suites'] });
    },
  });
}
