import { Source, ExpectedSource } from '@/types';

/**
 * Calculate Precision@K
 * Measures the proportion of retrieved documents that are relevant
 */
export function precisionAtK(
  retrievedSources: Source[],
  expectedSources: ExpectedSource[],
  k: number
): number {
  if (retrievedSources.length === 0 || k === 0) return 0;

  const topK = retrievedSources.slice(0, k);
  const expectedIds = new Set(expectedSources.map((s) => s.id || s.title || s.content));

  let relevant = 0;
  for (const source of topK) {
    const sourceId = source.id || source.title || source.content;
    if (sourceId && expectedIds.has(sourceId)) {
      relevant++;
    }
  }

  return relevant / Math.min(k, topK.length);
}

/**
 * Calculate Recall@K
 * Measures the proportion of relevant documents that were retrieved
 */
export function recallAtK(
  retrievedSources: Source[],
  expectedSources: ExpectedSource[],
  k: number
): number {
  if (expectedSources.length === 0) return 1; // No expected sources = perfect recall
  if (retrievedSources.length === 0 || k === 0) return 0;

  const topK = retrievedSources.slice(0, k);
  const retrievedIds = new Set(topK.map((s) => s.id || s.title || s.content));

  let found = 0;
  for (const source of expectedSources) {
    const sourceId = source.id || source.title || source.content;
    if (sourceId && retrievedIds.has(sourceId)) {
      found++;
    }
  }

  return found / expectedSources.length;
}

/**
 * Calculate Mean Reciprocal Rank (MRR)
 * Measures how quickly the first relevant document appears
 */
export function meanReciprocalRank(
  retrievedSources: Source[],
  expectedSources: ExpectedSource[]
): number {
  if (retrievedSources.length === 0 || expectedSources.length === 0) return 0;

  const expectedIds = new Set(expectedSources.map((s) => s.id || s.title || s.content));

  for (let i = 0; i < retrievedSources.length; i++) {
    const source = retrievedSources[i];
    const sourceId = source.id || source.title || source.content;
    if (sourceId && expectedIds.has(sourceId)) {
      return 1 / (i + 1);
    }
  }

  return 0;
}

/**
 * Calculate Hit Rate
 * Binary measure: 1 if any expected source is in top-K, 0 otherwise
 */
export function hitRate(
  retrievedSources: Source[],
  expectedSources: ExpectedSource[],
  k: number
): number {
  if (expectedSources.length === 0) return 1;
  if (retrievedSources.length === 0 || k === 0) return 0;

  const topK = retrievedSources.slice(0, k);
  const retrievedIds = new Set(topK.map((s) => s.id || s.title || s.content));

  for (const source of expectedSources) {
    const sourceId = source.id || source.title || source.content;
    if (sourceId && retrievedIds.has(sourceId)) {
      return 1;
    }
  }

  return 0;
}

/**
 * Calculate all retrieval metrics at once
 */
export function calculateRetrievalMetrics(
  retrievedSources: Source[],
  expectedSources: ExpectedSource[],
  k: number = 5
): {
  precision: number;
  recall: number;
  mrr: number;
  hit_rate: number;
} {
  return {
    precision: precisionAtK(retrievedSources, expectedSources, k),
    recall: recallAtK(retrievedSources, expectedSources, k),
    mrr: meanReciprocalRank(retrievedSources, expectedSources),
    hit_rate: hitRate(retrievedSources, expectedSources, k),
  };
}
