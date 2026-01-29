import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createConfigSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  endpoint_url: z.string().url('Invalid URL'),
  method: z.enum(['GET', 'POST', 'PUT']).default('POST'),
  headers: z.record(z.string(), z.string()).optional(),
  body_template: z.record(z.string(), z.any()).optional(),
  response_mapping: z.object({
    answer_path: z.string(),
    sources_path: z.string().optional(),
    metadata_path: z.string().optional(),
  }).optional(),
  parameters: z.record(z.string(), z.any()).optional(),
});

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: configs, error } = await supabase
      .from('rag_configurations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: configs });
  } catch (error) {
    console.error('Error fetching configurations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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
    const validationResult = createConfigSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const {
      name,
      endpoint_url,
      method,
      headers,
      body_template,
      response_mapping,
      parameters,
    } = validationResult.data;

    const { data: config, error } = await supabase
      .from('rag_configurations')
      .insert({
        user_id: user.id,
        name,
        endpoint_url,
        method,
        headers: headers || null,
        body_template: body_template || null,
        response_mapping: response_mapping || null,
        parameters: parameters || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: config }, { status: 201 });
  } catch (error) {
    console.error('Error creating configuration:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
