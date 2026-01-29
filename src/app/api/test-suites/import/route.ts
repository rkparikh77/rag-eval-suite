import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const importSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  cases: z.array(
    z.object({
      query: z.string().min(1, 'Query is required'),
      ground_truth_answer: z.string().optional(),
      expected_sources: z.array(z.any()).optional(),
      metadata: z.record(z.string(), z.any()).optional(),
    })
  ),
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
    const validationResult = importSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: validationResult.error.issues[0]?.message || 'Validation failed',
          details: validationResult.error.issues,
        },
        { status: 400 }
      );
    }

    const { name, description, tags, cases } = validationResult.data;

    // Create the test suite
    const { data: suite, error: suiteError } = await supabase
      .from('test_suites')
      .insert({
        user_id: user.id,
        name,
        description: description || null,
        tags: tags || [],
      })
      .select()
      .single();

    if (suiteError) {
      return NextResponse.json({ error: suiteError.message }, { status: 500 });
    }

    // Create test cases if provided
    if (cases.length > 0) {
      const casesToInsert = cases.map((c) => ({
        suite_id: suite.id,
        query: c.query,
        ground_truth_answer: c.ground_truth_answer || null,
        expected_sources: c.expected_sources || null,
        metadata: c.metadata || null,
      }));

      const { error: casesError } = await supabase
        .from('test_cases')
        .insert(casesToInsert);

      if (casesError) {
        // Rollback: delete the created suite
        await supabase.from('test_suites').delete().eq('id', suite.id);
        return NextResponse.json({ error: casesError.message }, { status: 500 });
      }
    }

    // Return the suite with case count
    return NextResponse.json(
      {
        data: {
          ...suite,
          case_count: cases.length,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error importing test suite:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
