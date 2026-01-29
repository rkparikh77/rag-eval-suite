export interface RAGAdapterConfig {
  endpoint_url: string;
  method: 'GET' | 'POST' | 'PUT';
  headers: Record<string, string>;
  body_template: Record<string, unknown>;
  query: string;
  parameters?: Record<string, unknown>;
}

export interface ResponseMapping {
  answer_path: string;
  sources_path?: string;
  metadata_path?: string;
}

export interface RAGResponse {
  answer: string;
  sources: Source[];
  metadata?: Record<string, unknown>;
}

export interface Source {
  id?: string;
  title?: string;
  content?: string;
  url?: string;
  score?: number;
}

export interface TestResult {
  success: boolean;
  latency_ms: number;
  raw_response?: unknown;
  extracted?: RAGResponse;
  error?: string;
}
