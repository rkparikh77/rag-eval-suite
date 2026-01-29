import Anthropic from '@anthropic-ai/sdk';
import { JudgeInput, JudgeResult, JudgeConfig } from './types';

const EVALUATION_PROMPT = `You are an expert evaluator for RAG (Retrieval-Augmented Generation) systems. Evaluate the following response based on the criteria below.

Query: {{query}}

Generated Answer: {{answer}}

{{#if groundTruth}}
Ground Truth Answer: {{groundTruth}}
{{/if}}

{{#if sources}}
Retrieved Sources:
{{sources}}
{{/if}}

Evaluate the response on these criteria (score 0.0 to 1.0):

1. **Faithfulness** (0.0-1.0): Is the answer supported by the provided sources? Does it avoid hallucinating information not present in the sources?

2. **Relevance** (0.0-1.0): Does the answer directly address the user's query? Is it on-topic and helpful?

3. **Correctness** (0.0-1.0): Is the answer factually accurate? If a ground truth is provided, how well does it match?

Respond in JSON format only:
{
  "faithfulness": <score>,
  "relevance": <score>,
  "correctness": <score>,
  "reasoning": "<brief explanation of your scores>"
}`;

function buildPrompt(input: JudgeInput): string {
  let prompt = EVALUATION_PROMPT.replace('{{query}}', input.query).replace(
    '{{answer}}',
    input.answer
  );

  if (input.groundTruth) {
    prompt = prompt.replace(
      '{{#if groundTruth}}\nGround Truth Answer: {{groundTruth}}\n{{/if}}',
      `Ground Truth Answer: ${input.groundTruth}`
    );
  } else {
    prompt = prompt.replace(
      '{{#if groundTruth}}\nGround Truth Answer: {{groundTruth}}\n{{/if}}',
      ''
    );
  }

  if (input.sources && input.sources.length > 0) {
    const sourcesText = input.sources
      .map((s, i) => `[${i + 1}] ${s}`)
      .join('\n');
    prompt = prompt.replace(
      '{{#if sources}}\nRetrieved Sources:\n{{sources}}\n{{/if}}',
      `Retrieved Sources:\n${sourcesText}`
    );
  } else {
    prompt = prompt.replace(
      '{{#if sources}}\nRetrieved Sources:\n{{sources}}\n{{/if}}',
      ''
    );
  }

  return prompt;
}

export async function evaluateWithAnthropic(
  input: JudgeInput,
  config: JudgeConfig = {}
): Promise<JudgeResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set');
  }

  const anthropic = new Anthropic({ apiKey });

  const prompt = buildPrompt(input);

  try {
    const response = await anthropic.messages.create({
      model: config.model || 'claude-3-haiku-20240307',
      max_tokens: config.maxTokens || 500,
      messages: [{ role: 'user', content: prompt }],
      system:
        'You are an expert evaluator. Always respond with valid JSON only, no additional text.',
    });

    const content =
      response.content[0]?.type === 'text' ? response.content[0].text : '';
    if (!content) {
      throw new Error('Empty response from Anthropic');
    }

    // Extract JSON from response (Claude might include some text around it)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const result = JSON.parse(jsonMatch[0]);

    return {
      faithfulness: Math.max(0, Math.min(1, Number(result.faithfulness) || 0)),
      relevance: Math.max(0, Math.min(1, Number(result.relevance) || 0)),
      correctness: Math.max(0, Math.min(1, Number(result.correctness) || 0)),
      reasoning: result.reasoning || undefined,
    };
  } catch (error) {
    console.error('Anthropic evaluation error:', error);
    throw new Error(
      `Anthropic evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
