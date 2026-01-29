-- RAG Eval Suite Database Schema
-- Run this migration in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- test_suites: Container for test cases
CREATE TABLE test_suites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  tags TEXT[],
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- test_cases: Individual queries with ground truth
CREATE TABLE test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_id UUID REFERENCES test_suites(id) ON DELETE CASCADE NOT NULL,
  query TEXT NOT NULL,
  ground_truth_answer TEXT,
  expected_sources JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- rag_configurations: RAG system connection settings
CREATE TABLE rag_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(255) NOT NULL,
  endpoint_url TEXT NOT NULL,
  method VARCHAR(10) DEFAULT 'POST',
  headers JSONB,
  body_template JSONB,
  response_mapping JSONB,
  parameters JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- evaluation_runs: Container for evaluation results
CREATE TABLE evaluation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  suite_id UUID REFERENCES test_suites(id),
  config_id UUID REFERENCES rag_configurations(id),
  status VARCHAR(50) DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  total_cases INTEGER,
  settings JSONB,
  summary_metrics JSONB,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- evaluation_results: Per-query evaluation results
CREATE TABLE evaluation_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES evaluation_runs(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES test_cases(id),
  query TEXT NOT NULL,
  rag_response JSONB,
  metrics JSONB,
  latency_ms INTEGER,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_test_suites_user_id ON test_suites(user_id);
CREATE INDEX idx_test_cases_suite_id ON test_cases(suite_id);
CREATE INDEX idx_rag_configurations_user_id ON rag_configurations(user_id);
CREATE INDEX idx_evaluation_runs_user_id ON evaluation_runs(user_id);
CREATE INDEX idx_evaluation_runs_status ON evaluation_runs(status);
CREATE INDEX idx_evaluation_results_run_id ON evaluation_results(run_id);

-- Enable Row Level Security
ALTER TABLE test_suites ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for test_suites
CREATE POLICY "Users can view their own test suites"
  ON test_suites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own test suites"
  ON test_suites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own test suites"
  ON test_suites FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own test suites"
  ON test_suites FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for test_cases (through suite ownership)
CREATE POLICY "Users can view test cases in their suites"
  ON test_cases FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM test_suites
      WHERE test_suites.id = test_cases.suite_id
      AND test_suites.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create test cases in their suites"
  ON test_cases FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM test_suites
      WHERE test_suites.id = test_cases.suite_id
      AND test_suites.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update test cases in their suites"
  ON test_cases FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM test_suites
      WHERE test_suites.id = test_cases.suite_id
      AND test_suites.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete test cases in their suites"
  ON test_cases FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM test_suites
      WHERE test_suites.id = test_cases.suite_id
      AND test_suites.user_id = auth.uid()
    )
  );

-- RLS Policies for rag_configurations
CREATE POLICY "Users can view their own RAG configurations"
  ON rag_configurations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own RAG configurations"
  ON rag_configurations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own RAG configurations"
  ON rag_configurations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own RAG configurations"
  ON rag_configurations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for evaluation_runs
CREATE POLICY "Users can view their own evaluation runs"
  ON evaluation_runs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own evaluation runs"
  ON evaluation_runs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own evaluation runs"
  ON evaluation_runs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own evaluation runs"
  ON evaluation_runs FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for evaluation_results (through run ownership)
CREATE POLICY "Users can view results of their evaluation runs"
  ON evaluation_results FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM evaluation_runs
      WHERE evaluation_runs.id = evaluation_results.run_id
      AND evaluation_runs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create results for their evaluation runs"
  ON evaluation_results FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM evaluation_runs
      WHERE evaluation_runs.id = evaluation_results.run_id
      AND evaluation_runs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete results of their evaluation runs"
  ON evaluation_results FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM evaluation_runs
      WHERE evaluation_runs.id = evaluation_results.run_id
      AND evaluation_runs.user_id = auth.uid()
    )
  );

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for test_suites updated_at
CREATE TRIGGER update_test_suites_updated_at
  BEFORE UPDATE ON test_suites
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime for evaluation_runs (for progress tracking)
ALTER PUBLICATION supabase_realtime ADD TABLE evaluation_runs;
