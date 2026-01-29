import { TestCase, EvaluationSettings, RAGConfiguration, EvaluationResult, RAGResponse, ResultMetrics, SummaryMetrics } from '@/types';
import { callRAGEndpoint, extractResponseData } from '@/lib/rag-adapters/generic-rest';
import { calculateRetrievalMetrics } from './metrics/retrieval';
import { quickScore } from './metrics/generation';
import { evaluateWithLLM, JudgeProvider } from './llm-judge';
import { createClient } from '@supabase/supabase-js';

interface OrchestratorConfig {
  supabaseUrl: string;
  supabaseKey: string;
  runId: string;
  testCases: TestCase[];
  ragConfig: RAGConfiguration;
  settings: EvaluationSettings;
  onProgress?: (progress: number, total: number) => void;
}

interface EvaluationCaseResult {
  case_id: string;
  query: string;
  rag_response: RAGResponse | null;
  metrics: ResultMetrics | null;
  latency_ms: number | null;
  error: string | null;
}

/**
 * Process a batch of items with concurrency control
 */
async function processBatch<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  concurrency: number
): Promise<R[]> {
  const results: R[] = [];
  const executing: Set<Promise<void>> = new Set();

  for (const item of items) {
    const promise = processor(item).then((result) => {
      results.push(result);
      executing.delete(promise);
    });
    executing.add(promise);

    if (executing.size >= concurrency) {
      await Promise.race(executing);
    }
  }

  await Promise.all(executing);
  return results;
}

/**
 * Evaluate a single test case
 */
async function evaluateTestCase(
  testCase: TestCase,
  ragConfig: RAGConfiguration,
  settings: EvaluationSettings
): Promise<EvaluationCaseResult> {
  const startTime = Date.now();

  try {
    // Call RAG endpoint
    const rawResponse = await callRAGEndpoint({
      endpoint_url: ragConfig.endpoint_url,
      method: ragConfig.method,
      headers: (ragConfig.headers as Record<string, string>) || {},
      body_template: (ragConfig.body_template as Record<string, unknown>) || { query: '{{query}}' },
      query: testCase.query,
      parameters: ragConfig.parameters as Record<string, unknown>,
    });

    const latency = Date.now() - startTime;

    // Extract response data
    const ragResponse = ragConfig.response_mapping
      ? extractResponseData(rawResponse, ragConfig.response_mapping as { answer_path: string; sources_path?: string })
      : { answer: JSON.stringify(rawResponse), sources: [] };

    // Calculate metrics
    const metrics: ResultMetrics = {};

    // Retrieval metrics (if we have expected sources)
    if (testCase.expected_sources && testCase.expected_sources.length > 0) {
      const retrievalMetrics = calculateRetrievalMetrics(
        ragResponse.sources || [],
        testCase.expected_sources,
        5
      );
      metrics.precision = retrievalMetrics.precision;
      metrics.recall = retrievalMetrics.recall;
    }

    // Quick generation metrics
    if (testCase.ground_truth_answer) {
      const genMetrics = quickScore(
        ragResponse.answer,
        testCase.ground_truth_answer
      );
      metrics.text_similarity = genMetrics.similarity;
      metrics.key_info_match = genMetrics.key_info;
    }

    // LLM-as-Judge evaluation
    if (settings.metrics.includes('llm_judge')) {
      try {
        const judgeResult = await evaluateWithLLM(
          {
            query: testCase.query,
            answer: ragResponse.answer,
            groundTruth: testCase.ground_truth_answer || undefined,
            sources: ragResponse.sources?.map((s) => s.content || s.title || ''),
          },
          settings.evaluator as JudgeProvider,
          { model: settings.model }
        );

        metrics.faithfulness = judgeResult.faithfulness;
        metrics.relevance = judgeResult.relevance;
        metrics.correctness = judgeResult.correctness;
      } catch (llmError) {
        console.error('LLM evaluation failed:', llmError);
        // Continue without LLM metrics
      }
    }

    return {
      case_id: testCase.id,
      query: testCase.query,
      rag_response: ragResponse,
      metrics,
      latency_ms: latency,
      error: null,
    };
  } catch (error) {
    const latency = Date.now() - startTime;
    return {
      case_id: testCase.id,
      query: testCase.query,
      rag_response: null,
      metrics: null,
      latency_ms: latency,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Calculate summary metrics from all results
 */
function calculateSummaryMetrics(results: EvaluationCaseResult[]): SummaryMetrics {
  const validResults = results.filter((r) => r.metrics && !r.error);

  if (validResults.length === 0) {
    return { error_count: results.length };
  }

  const sum = (key: keyof ResultMetrics) =>
    validResults.reduce((acc, r) => acc + (r.metrics?.[key] || 0), 0);

  const avg = (key: keyof ResultMetrics) =>
    validResults.filter((r) => r.metrics?.[key] !== undefined).length > 0
      ? sum(key) / validResults.filter((r) => r.metrics?.[key] !== undefined).length
      : undefined;

  const avgLatency =
    results.reduce((acc, r) => acc + (r.latency_ms || 0), 0) / results.length;

  return {
    avg_faithfulness: avg('faithfulness'),
    avg_relevance: avg('relevance'),
    avg_correctness: avg('correctness'),
    precision_at_k: avg('precision'),
    recall_at_k: avg('recall'),
    avg_latency_ms: Math.round(avgLatency),
    error_count: results.filter((r) => r.error).length,
  };
}

/**
 * Run evaluation for all test cases
 */
export async function runEvaluation(config: OrchestratorConfig): Promise<void> {
  const { supabaseUrl, supabaseKey, runId, testCases, ragConfig, settings, onProgress } = config;

  // Create Supabase client for server-side operations
  const supabase = createClient(supabaseUrl, supabaseKey);

  // Update run status to running
  await supabase
    .from('evaluation_runs')
    .update({
      status: 'running',
      started_at: new Date().toISOString(),
      total_cases: testCases.length,
    })
    .eq('id', runId);

  const concurrency = settings.concurrency || 3;
  const results: EvaluationCaseResult[] = [];
  let completed = 0;

  // Process test cases with progress tracking
  for (let i = 0; i < testCases.length; i += concurrency) {
    const batch = testCases.slice(i, i + concurrency);

    const batchResults = await Promise.all(
      batch.map((tc) => evaluateTestCase(tc, ragConfig, settings))
    );

    results.push(...batchResults);
    completed += batchResults.length;

    // Update progress
    await supabase
      .from('evaluation_runs')
      .update({ progress: Math.round((completed / testCases.length) * 100) })
      .eq('id', runId);

    // Store results
    await supabase.from('evaluation_results').insert(
      batchResults.map((r) => ({
        run_id: runId,
        case_id: r.case_id,
        query: r.query,
        rag_response: r.rag_response,
        metrics: r.metrics,
        latency_ms: r.latency_ms,
        error: r.error,
      }))
    );

    onProgress?.(completed, testCases.length);
  }

  // Calculate and store summary metrics
  const summaryMetrics = calculateSummaryMetrics(results);

  await supabase
    .from('evaluation_runs')
    .update({
      status: 'completed',
      progress: 100,
      completed_at: new Date().toISOString(),
      summary_metrics: summaryMetrics,
    })
    .eq('id', runId);
}
