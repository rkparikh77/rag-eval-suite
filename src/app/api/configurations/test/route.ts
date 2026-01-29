import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { callRAGEndpoint, extractResponseData } from '@/lib/rag-adapters/generic-rest';

const testSchema = z.object({
  config_id: z.string().uuid().optional(),
  endpoint_url: z.string().url(),
  method: z.enum(['GET', 'POST', 'PUT']).default('POST'),
  headers: z.record(z.string(), z.string()).optional(),
  body_template: z.record(z.string(), z.any()).optional(),
  response_mapping: z.object({
    answer_path: z.string(),
    sources_path: z.string().optional(),
    metadata_path: z.string().optional(),
  }).optional(),
  query: z.string().min(1, 'Query is required'),
});

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validationResult = testSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const {
      endpoint_url,
      method,
      headers,
      body_template,
      response_mapping,
      query,
    } = validationResult.data;

    const startTime = Date.now();

    try {
      // Call the RAG endpoint
      const rawResponse = await callRAGEndpoint({
        endpoint_url,
        method,
        headers: headers || {},
        body_template: body_template || { query: '{{query}}' },
        query,
      });

      const latency = Date.now() - startTime;

      // Extract data using response mapping
      const extractedData = response_mapping
        ? extractResponseData(rawResponse, response_mapping)
        : { answer: JSON.stringify(rawResponse), sources: [] };

      return NextResponse.json({
        data: {
          success: true,
          latency_ms: latency,
          raw_response: rawResponse,
          extracted: extractedData,
        },
      });
    } catch (error) {
      const latency = Date.now() - startTime;
      return NextResponse.json({
        data: {
          success: false,
          latency_ms: latency,
          error: error instanceof Error ? error.message : 'Request failed',
        },
      });
    }
  } catch (error) {
    console.error('Error testing configuration:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
