// Environment variable validation
// This file validates that all required environment variables are set

interface EnvConfig {
  // Required - Supabase
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;

  // Optional - LLM API Keys (at least one required for LLM-as-Judge)
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
}

function getEnvVar(key: string, required: boolean = true): string {
  const value = process.env[key];

  if (required && !value) {
    throw new Error(
      `Missing required environment variable: ${key}\n` +
      `Please set this in your .env.local file.\n` +
      `See .env.example for reference.`
    );
  }

  return value || '';
}

function validateSupabaseUrl(url: string): void {
  if (!url.startsWith('https://') || !url.includes('.supabase.co')) {
    console.warn(
      `Warning: NEXT_PUBLIC_SUPABASE_URL doesn't look like a valid Supabase URL.\n` +
      `Expected format: https://your-project.supabase.co`
    );
  }
}

export function getEnvConfig(): EnvConfig {
  const supabaseUrl = getEnvVar('NEXT_PUBLIC_SUPABASE_URL');
  const supabaseAnonKey = getEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY');

  // Validate Supabase URL format
  if (supabaseUrl && supabaseUrl !== 'https://placeholder.supabase.co') {
    validateSupabaseUrl(supabaseUrl);
  }

  const openaiKey = getEnvVar('OPENAI_API_KEY', false);
  const anthropicKey = getEnvVar('ANTHROPIC_API_KEY', false);

  return {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
    OPENAI_API_KEY: openaiKey || undefined,
    ANTHROPIC_API_KEY: anthropicKey || undefined,
  };
}

export function hasLLMProvider(): boolean {
  const config = getEnvConfig();
  return !!(config.OPENAI_API_KEY || config.ANTHROPIC_API_KEY);
}

export function getLLMProvider(): 'openai' | 'anthropic' | null {
  const config = getEnvConfig();
  if (config.OPENAI_API_KEY && config.OPENAI_API_KEY !== 'your-openai-api-key') {
    return 'openai';
  }
  if (config.ANTHROPIC_API_KEY && config.ANTHROPIC_API_KEY !== 'your-anthropic-api-key') {
    return 'anthropic';
  }
  return null;
}
