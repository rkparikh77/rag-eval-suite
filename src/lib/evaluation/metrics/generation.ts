/**
 * Simple text similarity using word overlap (Jaccard similarity)
 * Used as a fast baseline before LLM evaluation
 */
export function textSimilarity(text1: string, text2: string): number {
  if (!text1 || !text2) return 0;

  const words1 = new Set(
    text1
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
  );
  const words2 = new Set(
    text2
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
  );

  if (words1.size === 0 || words2.size === 0) return 0;

  const intersection = new Set([...words1].filter((w) => words2.has(w)));
  const union = new Set([...words1, ...words2]);

  return intersection.size / union.size;
}

/**
 * Check if answer contains key information from ground truth
 * Simple heuristic based on key phrase matching
 */
export function containsKeyInfo(answer: string, groundTruth: string): number {
  if (!answer || !groundTruth) return 0;

  const answerLower = answer.toLowerCase();
  const groundTruthWords = groundTruth
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3); // Only consider significant words

  if (groundTruthWords.length === 0) return 1;

  let matches = 0;
  for (const word of groundTruthWords) {
    if (answerLower.includes(word)) {
      matches++;
    }
  }

  return matches / groundTruthWords.length;
}

/**
 * Calculate answer length ratio
 * Useful for detecting overly brief or verbose responses
 */
export function lengthRatio(answer: string, groundTruth: string): number {
  if (!answer || !groundTruth) return 0;

  const answerLen = answer.split(/\s+/).length;
  const truthLen = groundTruth.split(/\s+/).length;

  if (truthLen === 0) return 1;

  // Return value between 0 and 1, where 1 means similar length
  const ratio = answerLen / truthLen;
  if (ratio >= 0.5 && ratio <= 2) {
    return 1 - Math.abs(1 - ratio) / 2;
  }
  return Math.max(0, 1 - Math.abs(1 - ratio));
}

/**
 * Quick heuristic scoring before LLM evaluation
 * Returns scores between 0 and 1
 */
export function quickScore(
  answer: string,
  groundTruth: string
): {
  similarity: number;
  key_info: number;
  length_ratio: number;
  combined: number;
} {
  const similarity = textSimilarity(answer, groundTruth);
  const keyInfo = containsKeyInfo(answer, groundTruth);
  const lengthScore = lengthRatio(answer, groundTruth);

  // Weighted combination
  const combined = similarity * 0.3 + keyInfo * 0.5 + lengthScore * 0.2;

  return {
    similarity,
    key_info: keyInfo,
    length_ratio: lengthScore,
    combined,
  };
}
