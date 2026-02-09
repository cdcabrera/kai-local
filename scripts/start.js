#!/usr/bin/env node
/**
 * Single command: start containers (up) then pull the default/last-used model (non-interactive).
 * Does not drop into the ollama run interactive interface.
 * Run from orchestrator root.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { getModel, setLastModel } = require('./model-utils.js');

const ROOT = process.cwd();
const DEFAULT_COMPOSE_PATH = 'repo/kai_mcp_solution_server/tools/deploy/podman-compose.ollama-sqlite.yml';
const OLLAMA_PORT = 11434;
const MCP_PORT = 8000;
const MAX_WAIT_MS = 60000;
const POLL_MS = 2000;

function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

function ensureDataDirs() {
  const env = loadEnv();
  const composePath = path.join(ROOT, env.KAI_COMPOSE_YAML_PATH || process.env.KAI_COMPOSE_YAML_PATH || DEFAULT_COMPOSE_PATH);
  const composeDir = path.dirname(composePath);
  const kaiData = env.KAI_DATA_DIR || process.env.KAI_DATA_DIR;
  const ollamaData = env.OLLAMA_DATA_DIR || process.env.OLLAMA_DATA_DIR;
  const kaiDataDir = path.isAbsolute(kaiData || '') ? kaiData : path.join(composeDir, kaiData || 'kai-data');
  const ollamaDataDir = path.isAbsolute(ollamaData || '') ? ollamaData : path.join(composeDir, ollamaData || 'ollama-data');
  for (const dir of [kaiDataDir, ollamaDataDir]) {
    fs.mkdirSync(dir, { recursive: true });
    try {
      fs.chmodSync(dir, 0o777);
    } catch (_) {
      // ignore chmod errors (e.g. Windows)
    }
  }
}

function waitForMcpServer() {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    function tryOnce() {
      const req = http.get(`http://127.0.0.1:${MCP_PORT}/`, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start >= MAX_WAIT_MS) {
          reject(new Error('MCP server did not become ready in time. Run: podman ps -a (see if kai-mcp-server exited); podman logs kai-mcp-server (see why).'));
          return;
        }
        setTimeout(tryOnce, POLL_MS);
      });
      req.setTimeout(5000, () => {
        req.destroy();
        if (Date.now() - start >= MAX_WAIT_MS) {
          reject(new Error('MCP server did not become ready in time. Run: podman ps -a (see if kai-mcp-server exited); podman logs kai-mcp-server (see why).'));
        } else {
          setTimeout(tryOnce, POLL_MS);
        }
      });
    }
    tryOnce();
  });
}

function waitForOllama() {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    function tryOnce() {
      const req = http.get(`http://127.0.0.1:${OLLAMA_PORT}/api/tags`, (res) => {
        if (res.statusCode === 200) {
          resolve();
          return;
        }
        if (Date.now() - start >= MAX_WAIT_MS) {
          reject(new Error('Ollama did not become ready in time'));
          return;
        }
        setTimeout(tryOnce, POLL_MS);
      });
      req.on('error', () => {
        if (Date.now() - start >= MAX_WAIT_MS) {
          reject(new Error('Ollama did not become ready in time'));
          return;
        }
        setTimeout(tryOnce, POLL_MS);
      });
      req.setTimeout(5000, () => {
        req.destroy();
        if (Date.now() - start >= MAX_WAIT_MS) reject(new Error('Ollama did not become ready in time'));
        else setTimeout(tryOnce, POLL_MS);
      });
    }
    tryOnce();
  });
}

async function main() {
  ensureDataDirs();
  console.log('Starting Ollama...');
  execSync('node scripts/compose.js up -d ollama', { stdio: 'inherit', cwd: process.cwd() });
  console.log('Waiting for Ollama to be ready...');
  await waitForOllama();
  const MODEL = getModel();
  console.log('Pulling model:', MODEL, '(non-interactive, may take a while)');
  execSync(`podman exec kai-ollama ollama pull ${MODEL}`, { stdio: 'inherit' });
  setLastModel(MODEL);
  console.log('Starting MCP server (after Ollama is ready)...');
  execSync('node scripts/compose.js up -d kai-mcp-server', { stdio: 'inherit', cwd: process.cwd() });
  console.log('Waiting for MCP server to be ready...');
  await waitForMcpServer();
  console.log('Done. Server is up; model', MODEL, 'is ready and set as last-used default.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
