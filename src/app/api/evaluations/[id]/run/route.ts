import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { runEvaluation } from '@/lib/evaluation/orchestrator';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get the evaluation run
    const { data: run, error: runError } = await supabase
      .from('evaluation_runs')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (runError || !run) {
      return NextResponse.json({ error: 'Evaluation not found' }, { status: 404 });
    }

    if (run.status === 'running') {
      return NextResponse.json(
        { error: 'Evaluation is already running' },
        { status: 400 }
      );
    }

    if (run.status === 'completed') {
      return NextResponse.json(
        { error: 'Evaluation has already completed' },
        { status: 400 }
      );
    }

    // Get test cases
    const { data: testCases, error: casesError } = await supabase
      .from('test_cases')
      .select('*')
      .eq('suite_id', run.suite_id);

    if (casesError || !testCases || testCases.length === 0) {
      return NextResponse.json(
        { error: 'No test cases found in the suite' },
        { status: 400 }
      );
    }

    // Get RAG configuration
    const { data: ragConfig, error: configError } = await supabase
      .from('rag_configurations')
      .select('*')
      .eq('id', run.config_id)
      .single();

    if (configError || !ragConfig) {
      return NextResponse.json(
        { error: 'RAG configuration not found' },
        { status: 404 }
      );
    }

    // Start evaluation in background
    // Note: In production, this should use a background job queue
    runEvaluation({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      runId: id,
      testCases,
      ragConfig,
      settings: run.settings,
    }).catch((error) => {
      console.error('Evaluation failed:', error);
      // Update run status to failed
      supabase
        .from('evaluation_runs')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', id)
        .then();
    });

    return NextResponse.json({ data: { status: 'started' } });
  } catch (error) {
    console.error('Error starting evaluation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
