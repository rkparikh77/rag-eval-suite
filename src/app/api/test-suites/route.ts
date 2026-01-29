import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createSuiteSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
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

    const { data: suites, error } = await supabase
      .from('test_suites')
      .select(`
        *,
        test_cases(count)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Transform the count aggregation
    const suitesWithCount = suites?.map((suite) => ({
      ...suite,
      case_count: suite.test_cases?.[0]?.count || 0,
    }));

    return NextResponse.json({ data: suitesWithCount });
  } catch (error) {
    console.error('Error fetching test suites:', error);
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
    const validationResult = createSuiteSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { name, description, tags } = validationResult.data;

    const { data: suite, error } = await supabase
      .from('test_suites')
      .insert({
        user_id: user.id,
        name,
        description: description || null,
        tags: tags || [],
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: suite }, { status: 201 });
  } catch (error) {
    console.error('Error creating test suite:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
