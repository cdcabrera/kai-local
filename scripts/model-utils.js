#!/usr/bin/env node
/**
 * Shared helpers: resolve current model (env > .last-model > .env file > default),
 * write last-used model, optionally sync .env KAI_LLM_PARAMS and MODEL.
 * Run from orchestrator root.
 */

const path = require('path');
const fs = require('fs');

const ROOT = process.cwd();
const ENV_FILE = path.join(ROOT, '.env');
const LAST_MODEL_FILE = path.join(ROOT, '.last-model');
const DEFAULT_MODEL = 'llama3.2';

/**
 * Resolve model name: process.env.MODEL > .last-model > .env MODEL= > default.
 */
function getModel() {
  if (process.env.MODEL && process.env.MODEL.trim()) {
    return process.env.MODEL.trim();
  }
  if (fs.existsSync(LAST_MODEL_FILE)) {
    const last = fs.readFileSync(LAST_MODEL_FILE, 'utf8').trim();
    if (last) return last;
  }
  if (fs.existsSync(ENV_FILE)) {
    const content = fs.readFileSync(ENV_FILE, 'utf8');
    for (const line of content.split('\n')) {
      const m = line.match(/^\s*MODEL\s*=\s*(.+)\s*$/);
      if (m) {
        const v = m[1].trim().replace(/^["']|["']$/g, '');
        if (v) return v;
      }
    }
  }
  return DEFAULT_MODEL;
}

/**
 * Write the last-used model to .last-model and optionally update .env MODEL= and KAI_LLM_PARAMS.
 */
function setLastModel(model) {
  fs.writeFileSync(LAST_MODEL_FILE, model.trim() + '\n', 'utf8');
  if (!fs.existsSync(ENV_FILE)) return;
  let content = fs.readFileSync(ENV_FILE, 'utf8');
  const escaped = model.trim();
  // Update MODEL= line
  if (content.match(/^\s*MODEL\s*=/m)) {
    content = content.replace(/^(\s*MODEL\s*=\s*).+$/m, `$1${escaped}`);
  } else {
    content = content.trimEnd() + (content.endsWith('\n') ? '' : '\n') + `MODEL=${escaped}\n`;
  }
  // Update KAI_LLM_PARAMS "model" field (match "model": "value" in that line)
  if (content.includes('KAI_LLM_PARAMS')) {
    content = content.replace(
      /("model"\s*:\s*")[^"]*(")/,
      `$1${escaped}$2`
    );
  }
  fs.writeFileSync(ENV_FILE, content, 'utf8');
}

module.exports = { getModel, setLastModel, DEFAULT_MODEL, LAST_MODEL_FILE };
