#!/usr/bin/env node
/**
 * If the cloned repo does not have the ollama-sqlite compose file or Clientfile
 * in the deploy directory, copy them from this repo's compose/ (bundled fallback).
 * Upstream konveyor/kai may not include these files; this allows the standalone
 * build to work with the default clone URL.
 */

const path = require('path');
const fs = require('fs');

const ROOT = process.cwd();
const DEFAULT_COMPOSE_PATH = 'repo/kai_mcp_solution_server/tools/deploy/podman-compose.ollama-sqlite.yml';
const COMPOSE_YAML_PATH = process.env.KAI_COMPOSE_YAML_PATH || DEFAULT_COMPOSE_PATH;
const TARGET_DEPLOY = path.dirname(path.join(ROOT, COMPOSE_YAML_PATH));
const BUNDLE_DIR = path.join(ROOT, 'compose');
const FILES = [
  'podman-compose.ollama-sqlite.yml',
  'Clientfile'
];

function main() {
  if (!fs.existsSync(TARGET_DEPLOY)) {
    console.error('ensure-deploy-files: deploy directory not found. Run: npm run clone');
    console.error('Expected:', TARGET_DEPLOY);
    process.exit(1);
  }

  const composeYaml = path.join(TARGET_DEPLOY, 'podman-compose.ollama-sqlite.yml');
  if (fs.existsSync(composeYaml)) {
    return;
  }

  if (!fs.existsSync(path.join(BUNDLE_DIR, FILES[0]))) {
    console.error('ensure-deploy-files: bundled compose file not found at', path.join(BUNDLE_DIR, FILES[0]));
    process.exit(1);
  }

  for (const name of FILES) {
    const src = path.join(BUNDLE_DIR, name);
    const dest = path.join(TARGET_DEPLOY, name);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log('Copied', name, '->', TARGET_DEPLOY);
    }
  }
}

main();
