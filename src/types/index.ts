// Database Types
export interface TestSuite {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  tags: string[] | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface TestCase {
  id: string;
  suite_id: string;
  query: string;
  ground_truth_answer: string | null;
  expected_sources: ExpectedSource[] | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface ExpectedSource {
  id?: string;
  title?: string;
  content?: string;
  url?: string;
}

export interface RAGConfiguration {
  id: string;
  user_id: string;
  name: string;
  endpoint_url: string;
  method: 'GET' | 'POST' | 'PUT';
  headers: Record<string, string> | null;
  body_template: Record<string, unknown> | null;
  response_mapping: ResponseMapping | null;
  parameters: RAGParameters | null;
  created_at: string;
}

export interface ResponseMapping {
  answer_path: string;
  sources_path?: string;
  metadata_path?: string;
}

export interface RAGParameters {
  top_k?: number;
  temperature?: number;
  max_tokens?: number;
  [key: string]: unknown;
}

export interface EvaluationRun {
  id: string;
  user_id: string;
  suite_id: string;
  config_id: string;
  status: EvaluationStatus;
  progress: number;
  total_cases: number;
  settings: EvaluationSettings | null;
  summary_metrics: SummaryMetrics | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export type EvaluationStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface EvaluationSettings {
  evaluator: 'openai' | 'anthropic';
  model?: string;
  metrics: string[];
  concurrency?: number;
}

export interface SummaryMetrics {
  avg_faithfulness?: number;
  avg_relevance?: number;
  avg_correctness?: number;
  precision_at_k?: number;
  recall_at_k?: number;
  mrr?: number;
  hit_rate?: number;
  avg_latency_ms?: number;
  total_tokens?: number;
  error_count?: number;
}

export interface EvaluationResult {
  id: string;
  run_id: string;
  case_id: string;
  query: string;
  rag_response: RAGResponse | null;
  metrics: ResultMetrics | null;
  latency_ms: number | null;
  error: string | null;
  created_at: string;
}

export interface RAGResponse {
  answer: string;
  sources?: Source[];
  metadata?: Record<string, unknown>;
}

export interface Source {
  id?: string;
  title?: string;
  content?: string;
  url?: string;
  score?: number;
}

export interface ResultMetrics {
  faithfulness?: number;
  relevance?: number;
  correctness?: number;
  precision?: number;
  recall?: number;
  [key: string]: number | undefined;
}

// UI Types
export interface NavItem {
  label: string;
  href: string;
  icon: string;
}

export interface MetricCardData {
  label: string;
  value: number | string;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
  sparkline?: number[];
}

// Form Types
export interface TestCaseFormData {
  query: string;
  ground_truth_answer: string;
  expected_sources: string;
  metadata: string;
}

export interface RAGConfigFormData {
  name: string;
  endpoint_url: string;
  method: 'GET' | 'POST' | 'PUT';
  headers: string;
  body_template: string;
  response_mapping: string;
  parameters: string;
}

// API Types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
