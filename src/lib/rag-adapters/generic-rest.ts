import { RAGAdapterConfig, ResponseMapping, RAGResponse, Source } from './types';

/**
 * Replace template variables in a string or object
 * Supports {{variable}} syntax
 */
function replaceTemplateVars(
  template: unknown,
  variables: Record<string, string>
): unknown {
  if (typeof template === 'string') {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    }
    return result;
  }

  if (Array.isArray(template)) {
    return template.map((item) => replaceTemplateVars(item, variables));
  }

  if (typeof template === 'object' && template !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(template)) {
      result[key] = replaceTemplateVars(value, variables);
    }
    return result;
  }

  return template;
}

/**
 * Get a nested value from an object using a path string
 * Supports dot notation: "data.answer" or "results[0].text"
 */
function getNestedValue(obj: unknown, path: string): unknown {
  if (!path) return obj;

  const parts = path.split(/[.\[\]]/).filter(Boolean);
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

/**
 * Call a RAG endpoint with the given configuration
 */
export async function callRAGEndpoint(
  config: RAGAdapterConfig
): Promise<unknown> {
  const { endpoint_url, method, headers, body_template, query, parameters } = config;

  // Replace template variables
  const variables = { query, ...((parameters || {}) as Record<string, string>) };
  const processedBody = replaceTemplateVars(body_template, variables);

  // Build request options
  const requestOptions: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  // Add body for non-GET requests
  if (method !== 'GET' && processedBody) {
    requestOptions.body = JSON.stringify(processedBody);
  }

  // Make the request
  const response = await fetch(endpoint_url, requestOptions);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return response.json();
}

/**
 * Extract response data using mapping configuration
 */
export function extractResponseData(
  rawResponse: unknown,
  mapping: ResponseMapping
): RAGResponse {
  const answer = getNestedValue(rawResponse, mapping.answer_path);
  const sourcesRaw = mapping.sources_path
    ? getNestedValue(rawResponse, mapping.sources_path)
    : [];
  const metadata = mapping.metadata_path
    ? (getNestedValue(rawResponse, mapping.metadata_path) as Record<string, unknown>)
    : undefined;

  // Normalize sources
  let sources: Source[] = [];
  if (Array.isArray(sourcesRaw)) {
    sources = sourcesRaw.map((s: unknown) => {
      if (typeof s === 'object' && s !== null) {
        const source = s as Record<string, unknown>;
        return {
          id: source.id as string | undefined,
          title: source.title as string | undefined,
          content: (source.content || source.text || source.snippet) as string | undefined,
          url: source.url as string | undefined,
          score: source.score as number | undefined,
        };
      }
      return { content: String(s) };
    });
  }

  return {
    answer: typeof answer === 'string' ? answer : JSON.stringify(answer),
    sources,
    metadata,
  };
}

/**
 * Preset configurations for common RAG systems
 */
export const PRESETS = {
  openai_assistant: {
    name: 'OpenAI Assistant API',
    method: 'POST' as const,
    body_template: {
      model: 'gpt-4',
      messages: [{ role: 'user', content: '{{query}}' }],
    },
    response_mapping: {
      answer_path: 'choices[0].message.content',
      sources_path: '',
    },
  },
  generic_rag: {
    name: 'Generic RAG API',
    method: 'POST' as const,
    body_template: {
      query: '{{query}}',
      top_k: 5,
    },
    response_mapping: {
      answer_path: 'answer',
      sources_path: 'sources',
    },
  },
  langchain: {
    name: 'LangChain Server',
    method: 'POST' as const,
    body_template: {
      input: {
        question: '{{query}}',
      },
    },
    response_mapping: {
      answer_path: 'output.answer',
      sources_path: 'output.source_documents',
    },
  },
};
