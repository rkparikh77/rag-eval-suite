#!/usr/bin/env node
/**
 * RAG Evaluation Suite - Health Check Script
 *
 * Monitors the health of your deployment
 */

const https = require('https');
const http = require('http');

// Configuration
const DEPLOYMENT_URL = process.env.DEPLOYMENT_URL || process.argv[2];

if (!DEPLOYMENT_URL) {
  console.error('Usage: node health-check.js <deployment-url>');
  console.error('Or set DEPLOYMENT_URL environment variable');
  process.exit(1);
}

const ENDPOINTS = [
  { path: '/', name: 'Homepage', expectedStatus: [200] },
  { path: '/login', name: 'Login Page', expectedStatus: [200] },
  { path: '/signup', name: 'Signup Page', expectedStatus: [200] },
  { path: '/dashboard', name: 'Dashboard (Auth Required)', expectedStatus: [200, 307, 302] },
  { path: '/api/test-suites', name: 'API - Test Suites', expectedStatus: [200, 401] },
];

async function checkEndpoint(baseUrl, endpoint) {
  const url = new URL(endpoint.path, baseUrl);

  return new Promise((resolve) => {
    const client = url.protocol === 'https:' ? https : http;
    const startTime = Date.now();

    const req = client.get(url.toString(), { timeout: 10000 }, (res) => {
      const latency = Date.now() - startTime;
      const success = endpoint.expectedStatus.includes(res.statusCode);

      resolve({
        name: endpoint.name,
        path: endpoint.path,
        status: res.statusCode,
        latency,
        success,
        message: success ? 'OK' : `Unexpected status: ${res.statusCode}`,
      });
    });

    req.on('error', (error) => {
      resolve({
        name: endpoint.name,
        path: endpoint.path,
        status: 0,
        latency: Date.now() - startTime,
        success: false,
        message: error.message,
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        name: endpoint.name,
        path: endpoint.path,
        status: 0,
        latency: 10000,
        success: false,
        message: 'Timeout',
      });
    });
  });
}

async function runHealthCheck() {
  console.log('='.repeat(60));
  console.log('  RAG Evaluation Suite - Health Check');
  console.log('='.repeat(60));
  console.log(`\nTarget: ${DEPLOYMENT_URL}`);
  console.log(`Time: ${new Date().toISOString()}\n`);

  const results = [];

  for (const endpoint of ENDPOINTS) {
    const result = await checkEndpoint(DEPLOYMENT_URL, endpoint);
    results.push(result);

    const icon = result.success ? '✓' : '✗';
    const color = result.success ? '\x1b[32m' : '\x1b[31m';
    console.log(
      `${color}${icon}\x1b[0m ${result.name.padEnd(30)} ` +
      `Status: ${result.status.toString().padEnd(4)} ` +
      `Latency: ${result.latency}ms ` +
      `${result.success ? '' : `(${result.message})`}`
    );
  }

  // Summary
  const passed = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  const avgLatency = Math.round(results.reduce((sum, r) => sum + r.latency, 0) / results.length);

  console.log('\n' + '='.repeat(60));
  console.log('  Summary');
  console.log('='.repeat(60));
  console.log(`\nTotal Checks: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Average Latency: ${avgLatency}ms`);
  console.log(`Overall Status: ${failed === 0 ? '\x1b[32mHEALTHY\x1b[0m' : '\x1b[31mUNHEALTHY\x1b[0m'}`);

  // Output JSON for monitoring tools
  const report = {
    timestamp: new Date().toISOString(),
    target: DEPLOYMENT_URL,
    healthy: failed === 0,
    checks: results,
    summary: {
      total: results.length,
      passed,
      failed,
      avgLatency,
    },
  };

  // Save report
  const fs = require('fs');
  const path = require('path');
  const reportDir = path.join(__dirname, '..', 'health-reports');
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  const reportPath = path.join(reportDir, `health-${Date.now()}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\nReport saved: ${reportPath}`);

  // Exit with appropriate code
  process.exit(failed > 0 ? 1 : 0);
}

runHealthCheck().catch(console.error);
