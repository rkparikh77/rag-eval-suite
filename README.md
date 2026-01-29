# RAG Evaluation Suite

A production-ready web application for systematic testing and evaluation of Retrieval-Augmented Generation (RAG) systems.

## Features

- **Test Suite Management**: Create, import, and manage test cases for your RAG system
- **RAG Configuration**: Connect to any RAG endpoint with configurable request/response mappings
- **Automated Evaluation**: Run batch evaluations with retrieval and generation metrics
- **LLM-as-Judge**: Evaluate response quality using OpenAI or Anthropic models
- **Visualization**: Interactive charts and dashboards for evaluation insights
- **Real-time Updates**: Track evaluation progress with live status updates

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, TailwindCSS
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Authentication**: Supabase Auth
- **State Management**: Zustand (client), React Query (server)
- **Charts**: Recharts
- **AI Evaluation**: OpenAI API, Anthropic API

## Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (free tier works)
- OpenAI API key (for LLM-as-Judge evaluation)
- Anthropic API key (optional, alternative for LLM-as-Judge)

## Getting Started

### 1. Clone and Install

```bash
git clone <repository-url>
cd rag-eval-suite
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Project Settings > API** to get your project URL and anon key
3. Go to **SQL Editor** and run the migration file:

```sql
-- Copy and paste the contents of supabase/migrations/001_initial_schema.sql
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# LLM Evaluation (at least one required for LLM-as-Judge)
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key

# Optional: Your RAG system endpoint (for testing)
RAG_ENDPOINT=http://your-rag-api.com/query
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage Guide

### Creating a Test Suite

1. Navigate to **Test Suites** > **New Test Suite**
2. Enter a name and description
3. Add test cases manually or import from CSV

**CSV Format:**
```csv
question,expected_answer,expected_sources,category
"What is RAG?","Retrieval-Augmented Generation...","docs/rag-overview.md",concept
```

See `/public/examples/` for sample CSV files.

### Configuring RAG System

1. Navigate to **Configurations** > **Add Configuration**
2. Choose a preset or configure custom settings:
   - **Endpoint URL**: Your RAG API endpoint
   - **Method**: HTTP method (GET/POST)
   - **Headers**: Authentication and content type headers
   - **Request Body**: JSON template with `{{question}}` placeholder
   - **Response Path**: JSONPath to extract answer and sources

**Example Configuration:**
```json
{
  "endpoint": "https://api.your-rag.com/query",
  "method": "POST",
  "headers": {
    "Authorization": "Bearer {{API_KEY}}",
    "Content-Type": "application/json"
  },
  "request_body": {
    "query": "{{question}}",
    "max_results": 5
  },
  "response_answer_path": "data.answer",
  "response_sources_path": "data.sources[*].id"
}
```

### Running Evaluations

1. Navigate to **Evaluations** > **New Evaluation**
2. Select a test suite and RAG configuration
3. Choose evaluation metrics:
   - **Retrieval Metrics**: Precision@K, Recall@K, MRR, Hit Rate
   - **Generation Metrics**: Text similarity, faithfulness, relevance
   - **LLM-as-Judge**: Quality assessment using GPT-4 or Claude
4. Click **Start Evaluation**

### Viewing Results

- **Dashboard**: Overview of recent evaluations and key metrics
- **Evaluation Details**: Drill down into individual test case results
- **Reports**: Comparative analysis across multiple runs

## Evaluation Metrics

### Retrieval Metrics

| Metric | Description |
|--------|-------------|
| Precision@K | Proportion of retrieved documents that are relevant |
| Recall@K | Proportion of relevant documents that were retrieved |
| MRR | Mean Reciprocal Rank of first relevant result |
| Hit Rate | Percentage of queries with at least one relevant result |

### Generation Metrics

| Metric | Description |
|--------|-------------|
| Similarity | Text similarity between generated and expected answer |
| Faithfulness | Whether response is grounded in retrieved context |
| Relevance | How well the response addresses the question |
| Correctness | Factual accuracy compared to expected answer |

## API Reference

### Test Suites

- `GET /api/test-suites` - List all test suites
- `POST /api/test-suites` - Create new test suite
- `GET /api/test-suites/[id]` - Get test suite with cases
- `PUT /api/test-suites/[id]` - Update test suite
- `DELETE /api/test-suites/[id]` - Delete test suite

### Configurations

- `GET /api/configurations` - List all configurations
- `POST /api/configurations` - Create new configuration
- `GET /api/configurations/[id]` - Get configuration
- `PUT /api/configurations/[id]` - Update configuration
- `DELETE /api/configurations/[id]` - Delete configuration

### Evaluations

- `GET /api/evaluations` - List all evaluation runs
- `POST /api/evaluations` - Start new evaluation
- `GET /api/evaluations/[id]` - Get evaluation with results
- `DELETE /api/evaluations/[id]` - Delete evaluation

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel project settings
4. Deploy

### Environment Variables for Production

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
```

## Project Structure

```
rag-eval-suite/
├── src/
│   ├── app/
│   │   ├── (auth)/          # Login, signup pages
│   │   ├── (dashboard)/     # Main app pages
│   │   └── api/             # API routes
│   ├── components/
│   │   ├── ui/              # Base UI components
│   │   ├── forms/           # Form components
│   │   ├── charts/          # Visualization components
│   │   └── providers/       # Context providers
│   ├── hooks/               # Custom React hooks
│   ├── lib/
│   │   ├── supabase/        # Supabase client setup
│   │   ├── evaluation/      # Evaluation engine
│   │   └── rag-adapters/    # RAG system adapters
│   ├── stores/              # Zustand stores
│   └── types/               # TypeScript definitions
├── public/
│   └── examples/            # Example CSV files
└── supabase/
    └── migrations/          # Database schema
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m "Add my feature"`
4. Push to branch: `git push origin feature/my-feature`
5. Open a Pull Request

## License

MIT License - see LICENSE file for details.

## Support

For issues and feature requests, please open an issue on GitHub.
