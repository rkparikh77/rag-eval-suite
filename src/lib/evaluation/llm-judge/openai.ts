import OpenAI from 'openai';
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

Respond in JSON format:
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

export async function evaluateWithOpenAI(
  input: JudgeInput,
  config: JudgeConfig = {}
): Promise<JudgeResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }

  const openai = new OpenAI({ apiKey });

  const prompt = buildPrompt(input);

  try {
    const response = await openai.chat.completions.create({
      model: config.model || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are an expert evaluator. Always respond with valid JSON only.',
        },
        { role: 'user', content: prompt },
      ],
      max_tokens: config.maxTokens || 500,
      temperature: config.temperature || 0,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const result = JSON.parse(content);

    return {
      faithfulness: Math.max(0, Math.min(1, Number(result.faithfulness) || 0)),
      relevance: Math.max(0, Math.min(1, Number(result.relevance) || 0)),
      correctness: Math.max(0, Math.min(1, Number(result.correctness) || 0)),
      reasoning: result.reasoning || undefined,
    };
  } catch (error) {
    console.error('OpenAI evaluation error:', error);
    throw new Error(
      `OpenAI evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
