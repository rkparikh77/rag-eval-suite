import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createEvaluationSchema = z.object({
  suite_id: z.string().uuid(),
  config_id: z.string().uuid(),
  settings: z.object({
    evaluator: z.enum(['openai', 'anthropic']),
    model: z.string().optional(),
    metrics: z.array(z.string()),
    concurrency: z.number().min(1).max(10).optional(),
  }),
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

    const { data: runs, error } = await supabase
      .from('evaluation_runs')
      .select(`
        *,
        test_suites(name),
        rag_configurations(name)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Transform to include suite and config names
    const runsWithNames = runs?.map((run) => ({
      ...run,
      suite_name: run.test_suites?.name,
      config_name: run.rag_configurations?.name,
    }));

    return NextResponse.json({ data: runsWithNames });
  } catch (error) {
    console.error('Error fetching evaluations:', error);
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
    const validationResult = createEvaluationSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { suite_id, config_id, settings } = validationResult.data;

    // Verify suite ownership
    const { data: suite } = await supabase
      .from('test_suites')
      .select('id, test_cases(count)')
      .eq('id', suite_id)
      .eq('user_id', user.id)
      .single();

    if (!suite) {
      return NextResponse.json({ error: 'Test suite not found' }, { status: 404 });
    }

    // Verify config ownership
    const { data: config } = await supabase
      .from('rag_configurations')
      .select('id')
      .eq('id', config_id)
      .eq('user_id', user.id)
      .single();

    if (!config) {
      return NextResponse.json({ error: 'Configuration not found' }, { status: 404 });
    }

    const totalCases = suite.test_cases?.[0]?.count || 0;

    // Create evaluation run
    const { data: run, error } = await supabase
      .from('evaluation_runs')
      .insert({
        user_id: user.id,
        suite_id,
        config_id,
        status: 'pending',
        progress: 0,
        total_cases: totalCases,
        settings,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: run }, { status: 201 });
  } catch (error) {
    console.error('Error creating evaluation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
