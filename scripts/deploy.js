#!/usr/bin/env node
/**
 * RAG Evaluation Suite - Production Deployment Script
 *
 * This script automates the deployment process:
 * 1. Checks prerequisites
 * 2. Prompts for credentials
 * 3. Configures environment
 * 4. Runs database migrations
 * 5. Deploys to Vercel
 * 6. Runs smoke tests
 * 7. Generates deployment report
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logStep(step, message) {
  log(`\n[${'='.repeat(60)}]`, colors.cyan);
  log(`  Step ${step}: ${message}`, colors.bright);
  log(`[${'='.repeat(60)}]\n`, colors.cyan);
}

function logSuccess(message) {
  log(`✓ ${message}`, colors.green);
}

function logWarning(message) {
  log(`⚠ ${message}`, colors.yellow);
}

function logError(message) {
  log(`✗ ${message}`, colors.red);
}

function exec(command, options = {}) {
  try {
    return execSync(command, {
      encoding: 'utf8',
      stdio: options.silent ? 'pipe' : 'inherit',
      ...options
    });
  } catch (error) {
    if (!options.ignoreError) {
      throw error;
    }
    return null;
  }
}

function commandExists(command) {
  try {
    const isWindows = process.platform === 'win32';
    const checkCmd = isWindows ? `where ${command}` : `which ${command}`;
    execSync(checkCmd, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

async function prompt(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${colors.cyan}? ${question}${colors.reset} `, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function promptSecret(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    // Note: This doesn't hide input on Windows without additional packages
    rl.question(`${colors.cyan}? ${question}${colors.reset} `, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function confirm(question) {
  const answer = await prompt(`${question} (y/n)`);
  return answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes';
}

// Deployment state
const state = {
  projectDir: process.cwd(),
  credentials: {},
  deploymentUrl: null,
  errors: [],
  warnings: [],
  startTime: new Date(),
};

// Step 1: Check Prerequisites
async function checkPrerequisites() {
  logStep(1, 'Checking Prerequisites');

  const prerequisites = [
    { name: 'Node.js', command: 'node', version: 'node --version' },
    { name: 'npm', command: 'npm', version: 'npm --version' },
    { name: 'git', command: 'git', version: 'git --version' },
  ];

  let allPassed = true;

  for (const prereq of prerequisites) {
    if (commandExists(prereq.command)) {
      const version = exec(prereq.version, { silent: true })?.trim();
      logSuccess(`${prereq.name} installed: ${version}`);
    } else {
      logError(`${prereq.name} not found. Please install it first.`);
      allPassed = false;
    }
  }

  // Check Node.js version
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  if (majorVersion < 18) {
    logError(`Node.js 18+ required, found ${nodeVersion}`);
    allPassed = false;
  }

  if (!allPassed) {
    logError('\nPrerequisites check failed. Please install missing dependencies.');
    process.exit(1);
  }

  logSuccess('All prerequisites satisfied!');
}

// Step 2: Install CLIs
async function installCLIs() {
  logStep(2, 'Installing Required CLIs');

  // Check and install Vercel CLI
  if (!commandExists('vercel')) {
    log('Installing Vercel CLI...');
    exec('npm install -g vercel');
    logSuccess('Vercel CLI installed');
  } else {
    logSuccess('Vercel CLI already installed');
  }

  // Check and install Supabase CLI
  if (!commandExists('supabase')) {
    log('Installing Supabase CLI...');
    if (process.platform === 'win32') {
      log('On Windows, install Supabase CLI via scoop or npm:');
      log('  scoop bucket add supabase https://github.com/supabase/scoop-bucket.git');
      log('  scoop install supabase');
      log('Or use npx supabase instead.');
      state.warnings.push('Supabase CLI not installed - will use npx');
    } else {
      exec('npm install -g supabase');
      logSuccess('Supabase CLI installed');
    }
  } else {
    logSuccess('Supabase CLI already installed');
  }
}

// Step 3: Collect Credentials
async function collectCredentials() {
  logStep(3, 'Collecting Credentials');

  log('\n' + '='.repeat(60));
  log('MANUAL STEP REQUIRED: Create Supabase Project', colors.yellow);
  log('='.repeat(60));
  log(`
1. Go to https://supabase.com/dashboard
2. Click "New Project"
3. Fill in:
   - Project name: rag-eval-suite
   - Database password: (save this!)
   - Region: Choose closest to you
4. Wait for project to be created (~2 minutes)
5. Go to Project Settings > API
6. Copy the Project URL and anon key
`);
  log('='.repeat(60) + '\n');

  // Supabase credentials
  state.credentials.supabaseUrl = await prompt('Enter Supabase Project URL:');
  state.credentials.supabaseAnonKey = await promptSecret('Enter Supabase Anon Key:');

  // Validate Supabase URL
  if (!state.credentials.supabaseUrl.includes('supabase.co')) {
    logWarning('Supabase URL doesn\'t look valid. Make sure it\'s correct.');
  }

  log('\n' + '='.repeat(60));
  log('MANUAL STEP REQUIRED: Get LLM API Keys', colors.yellow);
  log('='.repeat(60));
  log(`
For OpenAI:
1. Go to https://platform.openai.com/api-keys
2. Click "Create new secret key"
3. Copy the key

For Anthropic (optional):
1. Go to https://console.anthropic.com/settings/keys
2. Click "Create Key"
3. Copy the key
`);
  log('='.repeat(60) + '\n');

  state.credentials.openaiKey = await promptSecret('Enter OpenAI API Key:');

  const useAnthropic = await confirm('Do you have an Anthropic API key?');
  if (useAnthropic) {
    state.credentials.anthropicKey = await promptSecret('Enter Anthropic API Key:');
  }

  logSuccess('Credentials collected');
}

// Step 4: Configure Environment
async function configureEnvironment() {
  logStep(4, 'Configuring Environment');

  const envContent = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=${state.credentials.supabaseUrl}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${state.credentials.supabaseAnonKey}

# LLM API Keys
OPENAI_API_KEY=${state.credentials.openaiKey}
${state.credentials.anthropicKey ? `ANTHROPIC_API_KEY=${state.credentials.anthropicKey}` : '# ANTHROPIC_API_KEY=your-key-here'}
`;

  const envPath = path.join(state.projectDir, '.env.local');
  fs.writeFileSync(envPath, envContent);
  logSuccess('Created .env.local');

  // Also create .env.production for Vercel
  const envProdPath = path.join(state.projectDir, '.env.production');
  fs.writeFileSync(envProdPath, envContent);
  logSuccess('Created .env.production');
}

// Step 5: Run Database Migrations
async function runMigrations() {
  logStep(5, 'Running Database Migrations');

  const migrationPath = path.join(state.projectDir, 'supabase', 'migrations', '001_initial_schema.sql');

  if (!fs.existsSync(migrationPath)) {
    logError('Migration file not found');
    state.errors.push('Migration file not found');
    return;
  }

  log('\n' + '='.repeat(60));
  log('MANUAL STEP REQUIRED: Run Database Migration', colors.yellow);
  log('='.repeat(60));
  log(`
1. Go to your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New Query"
4. Copy the contents of: supabase/migrations/001_initial_schema.sql
5. Paste into the query editor
6. Click "Run" (or press Ctrl+Enter)
7. Verify all tables are created (check Table Editor)
`);
  log('='.repeat(60) + '\n');

  // Read and display the migration file path
  log(`Migration file location: ${migrationPath}`);

  const migrationContent = fs.readFileSync(migrationPath, 'utf8');
  log(`\nMigration summary:`);
  log(`- Creates 5 tables: test_suites, test_cases, rag_configurations, evaluation_runs, evaluation_results`);
  log(`- Sets up Row Level Security policies`);
  log(`- Creates indexes for performance`);
  log(`- Enables realtime for evaluation_runs`);

  const migrationDone = await confirm('Have you run the database migration?');
  if (migrationDone) {
    logSuccess('Database migration completed');
  } else {
    state.warnings.push('Database migration not confirmed');
    logWarning('Please run the migration before using the app');
  }
}

// Step 6: Build and Test Locally
async function buildAndTest() {
  logStep(6, 'Building and Testing Locally');

  log('Installing dependencies...');
  exec('npm install');
  logSuccess('Dependencies installed');

  log('Running build...');
  try {
    exec('npm run build');
    logSuccess('Build successful');
  } catch (error) {
    logError('Build failed');
    state.errors.push('Build failed: ' + error.message);
    throw error;
  }
}

// Step 7: Deploy to Vercel
async function deployToVercel() {
  logStep(7, 'Deploying to Vercel');

  log('\n' + '='.repeat(60));
  log('Vercel Deployment', colors.yellow);
  log('='.repeat(60));
  log(`
If this is your first time deploying:
1. Run: vercel login
2. Follow the authentication prompts
`);
  log('='.repeat(60) + '\n');

  const isLoggedIn = await confirm('Are you logged into Vercel CLI?');
  if (!isLoggedIn) {
    log('Please run "vercel login" first, then re-run this script.');
    process.exit(1);
  }

  log('Deploying to Vercel...');
  log('This will prompt you for project configuration.\n');

  // Set environment variables for Vercel
  const envVars = [
    `NEXT_PUBLIC_SUPABASE_URL=${state.credentials.supabaseUrl}`,
    `NEXT_PUBLIC_SUPABASE_ANON_KEY=${state.credentials.supabaseAnonKey}`,
    `OPENAI_API_KEY=${state.credentials.openaiKey}`,
  ];

  if (state.credentials.anthropicKey) {
    envVars.push(`ANTHROPIC_API_KEY=${state.credentials.anthropicKey}`);
  }

  try {
    // First deployment - this will create the project
    log('Starting Vercel deployment...');
    log('When prompted:');
    log('  - Set up and deploy? Yes');
    log('  - Which scope? Select your account');
    log('  - Link to existing project? No');
    log('  - Project name? rag-eval-suite');
    log('  - Directory? ./');
    log('  - Override settings? No\n');

    // Run vercel with production flag
    const result = exec('vercel --prod', { silent: true });

    // Extract deployment URL from output
    const urlMatch = result?.match(/https:\/\/[^\s]+\.vercel\.app/);
    if (urlMatch) {
      state.deploymentUrl = urlMatch[0];
      logSuccess(`Deployed to: ${state.deploymentUrl}`);
    }

    // Set environment variables
    log('\nSetting environment variables...');
    for (const envVar of envVars) {
      const [key, value] = envVar.split('=');
      try {
        exec(`vercel env add ${key} production`, { input: value, silent: true });
      } catch {
        // May already exist, try to update
        exec(`echo "${value}" | vercel env add ${key} production --force`, { silent: true, ignoreError: true });
      }
    }
    logSuccess('Environment variables configured');

    // Redeploy with environment variables
    log('\nRedeploying with environment variables...');
    const finalResult = exec('vercel --prod', { silent: true });
    const finalUrlMatch = finalResult?.match(/https:\/\/[^\s]+\.vercel\.app/);
    if (finalUrlMatch) {
      state.deploymentUrl = finalUrlMatch[0];
    }

    logSuccess('Deployment complete!');
  } catch (error) {
    logError('Vercel deployment failed');
    state.errors.push('Vercel deployment failed: ' + error.message);

    log('\nManual deployment steps:', colors.yellow);
    log('1. Run: vercel');
    log('2. Follow the prompts');
    log('3. Run: vercel --prod');
    log('4. Set environment variables in Vercel dashboard');
  }
}

// Step 8: Run Smoke Tests
async function runSmokeTests() {
  logStep(8, 'Running Smoke Tests');

  if (!state.deploymentUrl) {
    state.deploymentUrl = await prompt('Enter your deployment URL:');
  }

  const tests = [
    { name: 'Homepage loads', path: '/' },
    { name: 'Login page loads', path: '/login' },
    { name: 'Signup page loads', path: '/signup' },
    { name: 'Dashboard redirects (auth)', path: '/dashboard' },
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      const url = `${state.deploymentUrl}${test.path}`;
      const response = await fetch(url);

      if (response.ok || response.status === 307) {
        logSuccess(`${test.name} - Status: ${response.status}`);
        passed++;
      } else {
        logError(`${test.name} - Status: ${response.status}`);
        failed++;
      }
    } catch (error) {
      logError(`${test.name} - Error: ${error.message}`);
      failed++;
    }
  }

  log(`\nSmoke Tests: ${passed} passed, ${failed} failed`);

  if (failed > 0) {
    state.warnings.push(`${failed} smoke tests failed`);
  }
}

// Step 9: Generate Deployment Report
async function generateReport() {
  logStep(9, 'Generating Deployment Report');

  const endTime = new Date();
  const duration = Math.round((endTime - state.startTime) / 1000);

  const report = {
    deployment: {
      timestamp: endTime.toISOString(),
      duration_seconds: duration,
      url: state.deploymentUrl,
      status: state.errors.length === 0 ? 'SUCCESS' : 'PARTIAL',
    },
    environment: {
      node_version: process.version,
      platform: process.platform,
      project_dir: state.projectDir,
    },
    configuration: {
      supabase_url: state.credentials.supabaseUrl?.replace(/\/\/[^@]+@/, '//***@'),
      has_openai_key: !!state.credentials.openaiKey,
      has_anthropic_key: !!state.credentials.anthropicKey,
    },
    errors: state.errors,
    warnings: state.warnings,
    next_steps: [
      'Verify database tables are created in Supabase',
      'Test user registration and login',
      'Create a test suite and run an evaluation',
      'Set up custom domain (optional)',
      'Configure monitoring (optional)',
    ],
    urls: {
      production: state.deploymentUrl,
      supabase_dashboard: state.credentials.supabaseUrl?.replace('.supabase.co', '.supabase.com'),
      vercel_dashboard: 'https://vercel.com/dashboard',
    },
  };

  const reportPath = path.join(state.projectDir, 'deployment-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  logSuccess(`Report saved to: ${reportPath}`);

  // Print summary
  log('\n' + '='.repeat(60), colors.cyan);
  log('  DEPLOYMENT SUMMARY', colors.bright);
  log('='.repeat(60), colors.cyan);

  log(`\nStatus: ${report.deployment.status}`, report.deployment.status === 'SUCCESS' ? colors.green : colors.yellow);
  log(`Duration: ${duration} seconds`);
  log(`URL: ${state.deploymentUrl || 'Not available'}`);

  if (state.errors.length > 0) {
    log(`\nErrors (${state.errors.length}):`, colors.red);
    state.errors.forEach(e => log(`  - ${e}`, colors.red));
  }

  if (state.warnings.length > 0) {
    log(`\nWarnings (${state.warnings.length}):`, colors.yellow);
    state.warnings.forEach(w => log(`  - ${w}`, colors.yellow));
  }

  log('\n' + '='.repeat(60), colors.cyan);
  log('  NEXT STEPS', colors.bright);
  log('='.repeat(60), colors.cyan);
  report.next_steps.forEach((step, i) => {
    log(`  ${i + 1}. ${step}`);
  });

  log('\n' + '='.repeat(60), colors.cyan);
  log('  USEFUL LINKS', colors.bright);
  log('='.repeat(60), colors.cyan);
  log(`  Production App: ${state.deploymentUrl || 'Not deployed'}`);
  log(`  Vercel Dashboard: https://vercel.com/dashboard`);
  log(`  Supabase Dashboard: ${report.urls.supabase_dashboard || 'Not configured'}`);

  log('\n');
}

// Main deployment function
async function deploy() {
  log('\n' + '='.repeat(60), colors.blue);
  log('  RAG EVALUATION SUITE - PRODUCTION DEPLOYMENT', colors.bright);
  log('='.repeat(60), colors.blue);
  log('\nThis script will guide you through deploying to production.\n');

  try {
    await checkPrerequisites();
    await installCLIs();
    await collectCredentials();
    await configureEnvironment();
    await runMigrations();
    await buildAndTest();
    await deployToVercel();
    await runSmokeTests();
    await generateReport();

    log('\n' + '='.repeat(60), colors.green);
    log('  DEPLOYMENT COMPLETE!', colors.bright);
    log('='.repeat(60), colors.green);

    if (state.deploymentUrl) {
      log(`\nYour app is live at: ${state.deploymentUrl}\n`, colors.green);
    }

  } catch (error) {
    logError(`\nDeployment failed: ${error.message}`);
    state.errors.push(error.message);
    await generateReport();
    process.exit(1);
  }
}

// Run deployment
deploy();
