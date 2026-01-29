# RAG Evaluation Suite - Production Deployment Guide

This guide walks you through deploying the RAG Evaluation Suite to production using Supabase and Vercel.

## Quick Start (Automated)

Run the deployment script:

```bash
cd rag-eval-suite
node scripts/deploy.js
```

The script will guide you through the entire process.

---

## Manual Deployment Steps

### Step 1: Create Supabase Project

1. **Go to Supabase Dashboard**
   - Visit [https://supabase.com/dashboard](https://supabase.com/dashboard)
   - Sign in or create an account

2. **Create New Project**
   - Click "New Project"
   - Fill in the details:
     - **Organization**: Select or create one
     - **Project name**: `rag-eval-suite`
     - **Database password**: Generate a strong password (save this!)
     - **Region**: Choose the region closest to your users
   - Click "Create new project"
   - Wait ~2 minutes for setup

3. **Get API Credentials**
   - Go to **Project Settings** (gear icon) > **API**
   - Copy these values:
     - **Project URL**: `https://xxxxx.supabase.co`
     - **anon/public key**: `eyJhbGc...`

4. **Run Database Migration**
   - Go to **SQL Editor** in the sidebar
   - Click **New Query**
   - Open `supabase/migrations/001_initial_schema.sql` from your project
   - Copy the entire contents
   - Paste into the SQL Editor
   - Click **Run** (or Ctrl+Enter)
   - Verify in **Table Editor** that 5 tables were created:
     - `test_suites`
     - `test_cases`
     - `rag_configurations`
     - `evaluation_runs`
     - `evaluation_results`

---

### Step 2: Get LLM API Keys

#### OpenAI API Key (Required for LLM-as-Judge)

1. Go to [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click **Create new secret key**
4. Name it: `RAG Eval Suite`
5. Copy the key (starts with `sk-`)
6. **Important**: Save this key securely - you won't see it again!

#### Anthropic API Key (Optional)

1. Go to [https://console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
2. Sign in or create an account
3. Click **Create Key**
4. Copy the key (starts with `sk-ant-`)

---

### Step 3: Configure Environment Variables

Create `.env.local` in your project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# LLM API Keys
OPENAI_API_KEY=sk-your-openai-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key
```

---

### Step 4: Test Locally

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Start development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and verify:
- [ ] Homepage loads
- [ ] Can create account
- [ ] Can log in
- [ ] Dashboard accessible after login

---

### Step 5: Deploy to Vercel

#### Option A: Using Vercel CLI (Recommended)

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   vercel --prod
   ```

4. **Configure Environment Variables**
   ```bash
   # Add each variable
   vercel env add NEXT_PUBLIC_SUPABASE_URL production
   vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
   vercel env add OPENAI_API_KEY production
   vercel env add ANTHROPIC_API_KEY production  # if using
   ```

5. **Redeploy with Environment Variables**
   ```bash
   vercel --prod
   ```

#### Option B: Using Vercel Dashboard

1. Go to [https://vercel.com/new](https://vercel.com/new)
2. Import your Git repository
3. Configure project:
   - Framework: Next.js
   - Build Command: `npm run build`
   - Output Directory: Leave default
4. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENAI_API_KEY`
   - `ANTHROPIC_API_KEY` (optional)
5. Click **Deploy**

---

### Step 6: Configure Custom Domain (Optional)

1. In Vercel Dashboard, go to your project
2. Click **Settings** > **Domains**
3. Add your domain
4. Follow DNS configuration instructions

---

### Step 7: Set Up Monitoring

#### Health Checks

Run the health check script:
```bash
node scripts/health-check.js https://your-app.vercel.app
```

Set up a cron job or use a service like UptimeRobot:
- URL: `https://your-app.vercel.app`
- Interval: 5 minutes
- Alert: Email/Slack when down

#### Error Tracking (Optional - Sentry)

1. Create account at [sentry.io](https://sentry.io)
2. Create a new Next.js project
3. Install Sentry:
   ```bash
   npm install @sentry/nextjs
   npx @sentry/wizard@latest -i nextjs
   ```
4. Add `SENTRY_DSN` to environment variables

---

### Step 8: Backup Setup

Create a scheduled backup:

```bash
# Run backup
node scripts/backup.js
```

For automated backups, set up a cron job:
```bash
# Run daily at 2 AM
0 2 * * * cd /path/to/rag-eval-suite && node scripts/backup.js
```

---

## Deployment Checklist

### Pre-Deployment
- [ ] Supabase project created
- [ ] Database migration run
- [ ] API keys obtained (OpenAI, optionally Anthropic)
- [ ] Environment variables configured
- [ ] Local build succeeds
- [ ] Local testing passes

### Deployment
- [ ] Vercel CLI installed and logged in
- [ ] Project deployed to Vercel
- [ ] Environment variables set in Vercel
- [ ] Redeployed with environment variables

### Post-Deployment
- [ ] Production URL accessible
- [ ] Can create account
- [ ] Can log in
- [ ] Can create test suite
- [ ] Can add configuration
- [ ] Can run evaluation (if APIs configured)
- [ ] Monitoring set up
- [ ] Backup script tested

---

## Troubleshooting

### Build Fails

```bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run build
```

### Database Connection Issues

1. Check Supabase project is active (not paused)
2. Verify URL and key are correct
3. Check RLS policies are configured
4. Verify tables exist in Table Editor

### API Key Errors

1. Verify keys are correct (no extra spaces)
2. Check API key has sufficient credits
3. Ensure environment variables are set in Vercel

### Vercel Deployment Issues

1. Check build logs in Vercel dashboard
2. Verify all environment variables are set
3. Try redeploying: `vercel --prod --force`

---

## Support

For issues:
1. Check this troubleshooting guide
2. Review Vercel build logs
3. Check Supabase logs in Dashboard > Logs
4. Open an issue on GitHub

---

## Security Notes

1. **Never commit `.env.local`** to version control
2. **Rotate API keys** periodically
3. **Enable 2FA** on Supabase and Vercel accounts
4. **Review RLS policies** to ensure data isolation
5. **Monitor usage** to detect anomalies

---

## Cost Estimation

### Supabase (Free Tier)
- 500 MB database
- 1 GB file storage
- 2 GB bandwidth
- 50,000 monthly active users

### Vercel (Free Tier)
- 100 GB bandwidth
- Serverless function executions
- Automatic HTTPS

### OpenAI (Pay-as-you-go)
- GPT-4o-mini: ~$0.15 per 1M input tokens
- Typical evaluation: ~$0.001 per query

### Anthropic (Pay-as-you-go)
- Claude 3 Haiku: ~$0.25 per 1M input tokens
- Similar cost to OpenAI for evaluations
