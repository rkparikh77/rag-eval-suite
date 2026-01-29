export interface JudgeInput {
  query: string;
  answer: string;
  groundTruth?: string;
  sources?: string[];
  context?: string;
}

export interface JudgeResult {
  faithfulness: number; // 0-1: Is the answer supported by the sources?
  relevance: number; // 0-1: Does the answer address the query?
  correctness: number; // 0-1: Is the answer factually correct?
  reasoning?: string; // Optional explanation from the judge
}

export interface JudgeConfig {
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export type JudgeProvider = 'openai' | 'anthropic';
