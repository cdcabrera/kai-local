#!/usr/bin/env node
/**
 * Pull the Ollama model (non-interactive). Uses MODEL from env, .last-model, or .env; defaults to last-used or llama3.2.
 * After pull, writes the model to .last-model and syncs .env so the server uses it.
 * Run from orchestrator root.
 */

const { execSync } = require('child_process');
const { getModel, setLastModel } = require('./model-utils.js');

function main() {
  const MODEL = getModel();
  console.log('Pulling model:', MODEL, '(non-interactive, may take a while)');
  execSync(`podman exec kai-ollama ollama pull ${MODEL}`, { stdio: 'inherit' });
  setLastModel(MODEL);
  console.log('Done. Model', MODEL, 'is now the last-used default.');
}

main();
