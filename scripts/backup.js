#!/usr/bin/env node
/**
 * RAG Evaluation Suite - Database Backup Script
 *
 * Creates backups of your Supabase data
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Error: Supabase credentials not found in .env.local');
  process.exit(1);
}

const TABLES = [
  'test_suites',
  'test_cases',
  'rag_configurations',
  'evaluation_runs',
  'evaluation_results',
];

async function fetchTable(tableName) {
  const url = `${SUPABASE_URL}/rest/v1/${tableName}?select=*`;

  return new Promise((resolve, reject) => {
    const options = {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
      },
    };

    https.get(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Failed to parse response for ${tableName}`));
        }
      });
    }).on('error', reject);
  });
}

async function createBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(__dirname, '..', 'backups');
  const backupPath = path.join(backupDir, `backup-${timestamp}`);

  // Create backup directory
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  fs.mkdirSync(backupPath);

  console.log(`Creating backup at: ${backupPath}\n`);

  const backup = {
    timestamp: new Date().toISOString(),
    supabase_url: SUPABASE_URL,
    tables: {},
  };

  for (const table of TABLES) {
    try {
      console.log(`Backing up ${table}...`);
      const data = await fetchTable(table);
      backup.tables[table] = {
        count: data.length,
        data: data,
      };
      console.log(`  ✓ ${data.length} records`);
    } catch (error) {
      console.error(`  ✗ Error: ${error.message}`);
      backup.tables[table] = { error: error.message };
    }
  }

  // Save full backup
  const fullBackupPath = path.join(backupPath, 'full-backup.json');
  fs.writeFileSync(fullBackupPath, JSON.stringify(backup, null, 2));

  // Save individual table backups
  for (const [table, data] of Object.entries(backup.tables)) {
    if (data.data) {
      const tablePath = path.join(backupPath, `${table}.json`);
      fs.writeFileSync(tablePath, JSON.stringify(data.data, null, 2));
    }
  }

  // Create backup manifest
  const manifest = {
    timestamp: backup.timestamp,
    tables: Object.entries(backup.tables).map(([name, data]) => ({
      name,
      records: data.count || 0,
      status: data.error ? 'error' : 'success',
    })),
  };
  fs.writeFileSync(path.join(backupPath, 'manifest.json'), JSON.stringify(manifest, null, 2));

  console.log(`\n✓ Backup complete: ${backupPath}`);
  console.log(`\nManifest:`);
  console.log(JSON.stringify(manifest, null, 2));

  return backupPath;
}

// Run backup
createBackup().catch(console.error);
