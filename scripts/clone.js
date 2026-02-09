#!/usr/bin/env node
/**
 * Clone konveyor/kai into ./repo if not already present.
 * Run from orchestrator root (directory containing package.json).
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const REPO_URL = process.env.KAI_REPO_URL || 'https://github.com/konveyor/kai.git';
const REPO_DIR = path.join(process.cwd(), 'repo');

function main() {
  if (fs.existsSync(path.join(REPO_DIR, '.git'))) {
    console.log('repo/ already exists; skipping clone. Pull latest with: cd repo && git pull');
    return;
  }
  if (fs.existsSync(REPO_DIR)) {
    console.error('repo/ exists but is not a git checkout. Remove or rename it and run again.');
    process.exit(1);
  }
  console.log('Cloning', REPO_URL, 'into repo/ ...');
  execSync(`git clone ${REPO_URL} repo`, { stdio: 'inherit', cwd: process.cwd() });
  console.log('Done. Run: npm run copy-compose (if using this repo) then npm run build && npm run up && npm run pull-model');
}

main();
