#!/usr/bin/env node
/**
 * Run podman compose with compose file from repo (path from KAI_COMPOSE_YAML_PATH or default).
 * Injects KAI_CLIENTFILE_PATH into the compose content so the client dockerfile path is overridable.
 * Loads .env from orchestrator root (current working directory).
 * Usage: node scripts/compose.js [compose-args...]
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = process.cwd();
const DEFAULT_COMPOSE_PATH = 'repo/kai_mcp_solution_server/tools/deploy/podman-compose.ollama-sqlite.yml';
const COMPOSE_FILE = path.join(ROOT, process.env.KAI_COMPOSE_YAML_PATH || DEFAULT_COMPOSE_PATH);
const COMPOSE_DIR = path.dirname(COMPOSE_FILE);
const ENV_FILE = path.join(ROOT, '.env');
const GENERATED_COMPOSE = path.join(COMPOSE_DIR, '.podman-compose.ollama-sqlite.generated.yml');
const DEFAULT_CLIENTFILE_PATH = 'tools/deploy/Clientfile';

const args = process.argv.slice(2);

function main() {
  if (!fs.existsSync(COMPOSE_FILE)) {
    console.error('Compose file not found. Run: npm run build (clones KAI into repo/, then builds)');
    console.error('Expected:', COMPOSE_FILE);
    process.exit(1);
  }

  let content = fs.readFileSync(COMPOSE_FILE, 'utf8');
  content = content.replace(
    /dockerfile:\s*tools\/deploy\/Clientfile/,
    'dockerfile: ${KAI_CLIENTFILE_PATH:-' + DEFAULT_CLIENTFILE_PATH + '}'
  );
  fs.writeFileSync(GENERATED_COMPOSE, content);

  const projectName = process.env.COMPOSE_PROJECT_NAME || 'kai-local';
  const envFileArg = fs.existsSync(ENV_FILE) ? ['--env-file', path.relative(COMPOSE_DIR, ENV_FILE)] : [];
  const cmd = [
    'podman', 'compose',
    '-p', projectName,
    '-f', path.basename(GENERATED_COMPOSE),
    ...envFileArg,
    ...args
  ].join(' ');

  execSync(cmd, { stdio: 'inherit', cwd: COMPOSE_DIR });
}

main();
