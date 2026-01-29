import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const startTime = Date.now()
  const checks: Record<string, { status: string; latency?: number; error?: string }> = {}

  // Check 1: Basic API responsiveness
  checks.api = { status: 'healthy' }

  // Check 2: Database connectivity
  try {
    const supabase = await createClient()
    const dbStart = Date.now()
    const { error } = await supabase.from('test_suites').select('count').limit(1)
    const dbLatency = Date.now() - dbStart

    if (error) {
      checks.database = { status: 'unhealthy', error: error.message, latency: dbLatency }
    } else {
      checks.database = { status: 'healthy', latency: dbLatency }
    }
  } catch (error) {
    checks.database = {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }

  // Check 3: Environment variables
  const requiredEnvVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ]

  const optionalEnvVars = [
    'OPENAI_API_KEY',
    'ANTHROPIC_API_KEY',
  ]

  const missingRequired = requiredEnvVars.filter(v => !process.env[v])
  const missingOptional = optionalEnvVars.filter(v => !process.env[v])

  if (missingRequired.length > 0) {
    checks.environment = {
      status: 'unhealthy',
      error: `Missing required: ${missingRequired.join(', ')}`
    }
  } else if (missingOptional.length > 0) {
    checks.environment = {
      status: 'degraded',
      error: `Missing optional: ${missingOptional.join(', ')}`
    }
  } else {
    checks.environment = { status: 'healthy' }
  }

  // Overall status
  const totalLatency = Date.now() - startTime
  const unhealthyChecks = Object.values(checks).filter(c => c.status === 'unhealthy')
  const degradedChecks = Object.values(checks).filter(c => c.status === 'degraded')

  let overallStatus: 'healthy' | 'degraded' | 'unhealthy'
  if (unhealthyChecks.length > 0) {
    overallStatus = 'unhealthy'
  } else if (degradedChecks.length > 0) {
    overallStatus = 'degraded'
  } else {
    overallStatus = 'healthy'
  }

  const response = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    latency: totalLatency,
    version: '1.0.0',
    checks,
  }

  const httpStatus = overallStatus === 'healthy' ? 200 : overallStatus === 'degraded' ? 200 : 503

  return NextResponse.json(response, { status: httpStatus })
}
