import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createCaseSchema = z.object({
  query: z.string().min(1, 'Query is required'),
  ground_truth_answer: z.string().optional(),
  expected_sources: z.array(z.any()).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

const bulkCreateSchema = z.object({
  cases: z.array(createCaseSchema),
});

export async function GET(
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

    // Verify suite ownership
    const { data: suite } = await supabase
      .from('test_suites')
      .select('id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (!suite) {
      return NextResponse.json({ error: 'Test suite not found' }, { status: 404 });
    }

    const { data: cases, error } = await supabase
      .from('test_cases')
      .select('*')
      .eq('suite_id', id)
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: cases });
  } catch (error) {
    console.error('Error fetching test cases:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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

    // Verify suite ownership
    const { data: suite } = await supabase
      .from('test_suites')
      .select('id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (!suite) {
      return NextResponse.json({ error: 'Test suite not found' }, { status: 404 });
    }

    const body = await request.json();

    // Check if bulk create or single create
    if (body.cases) {
      const validationResult = bulkCreateSchema.safeParse(body);

      if (!validationResult.success) {
        return NextResponse.json(
          { error: validationResult.error.issues[0]?.message || 'Validation failed' },
          { status: 400 }
        );
      }

      const casesToInsert = validationResult.data.cases.map((c) => ({
        suite_id: id,
        query: c.query,
        ground_truth_answer: c.ground_truth_answer || null,
        expected_sources: c.expected_sources || null,
        metadata: c.metadata || null,
      }));

      const { data: cases, error } = await supabase
        .from('test_cases')
        .insert(casesToInsert)
        .select();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ data: cases }, { status: 201 });
    } else {
      const validationResult = createCaseSchema.safeParse(body);

      if (!validationResult.success) {
        return NextResponse.json(
          { error: validationResult.error.issues[0]?.message || 'Validation failed' },
          { status: 400 }
        );
      }

      const { query, ground_truth_answer, expected_sources, metadata } =
        validationResult.data;

      const { data: testCase, error } = await supabase
        .from('test_cases')
        .insert({
          suite_id: id,
          query,
          ground_truth_answer: ground_truth_answer || null,
          expected_sources: expected_sources || null,
          metadata: metadata || null,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ data: testCase }, { status: 201 });
    }
  } catch (error) {
    console.error('Error creating test case:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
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

    // Verify suite ownership
    const { data: suite } = await supabase
      .from('test_suites')
      .select('id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (!suite) {
      return NextResponse.json({ error: 'Test suite not found' }, { status: 404 });
    }

    // Get case IDs to delete from request body
    const body = await request.json();
    const { caseIds } = body;

    if (!caseIds || !Array.isArray(caseIds)) {
      return NextResponse.json(
        { error: 'caseIds array is required' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('test_cases')
      .delete()
      .eq('suite_id', id)
      .in('id', caseIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting test cases:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
