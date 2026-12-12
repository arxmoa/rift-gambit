import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MAX_LINES = 300;
const root = process.cwd();

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

function checkLineBudget(files) {
  const violations = [];
  for (const file of files) {
    const ext = path.extname(file);
    if (!['.js', '.mjs', '.css', '.html', '.md'].includes(ext)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).length;
    if (lines > MAX_LINES) {
      violations.push(`${path.relative(root, file)}: ${lines} lines (>${MAX_LINES})`);
    }
  }
  return violations;
}

function checkSyntax(files) {
  const errors = [];
  for (const file of files) {
    if (!file.endsWith('.js') && !file.endsWith('.mjs')) continue;
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
      const stderr = err.stderr ? String(err.stderr).trim() : String(err.message);
      errors.push(`Syntax error in ${path.relative(root, file)}: ${stderr}`);
    }
  }
  return errors;
}

function checkSwAssets() {
  const swPath = path.join(root, 'sw.js');
  const src = fs.readFileSync(swPath, 'utf8');
  const match = src.match(/const STATIC_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  if (!match) return ['sw.js: STATIC_ASSETS array not found'];

  const missing = [];
  const itemRegex = /['"]\.\/([^'"]*)['"]/g;
  for (const m of match[1].matchAll(itemRegex)) {
    const rel = m[1];
    if (!rel) continue;
    if (!fs.existsSync(path.join(root, rel))) {
      missing.push(`sw.js references missing file: ${rel}`);
    }
  }
  return missing;
}

function checkDomIds(files) {
  const htmlPath = path.join(root, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const htmlIds = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]));

  const idCallRegex = new RegExp('getElementById\\(\\s*[\'"]([^\'"]+)[\'"]\\s*\\)', 'g');
  const missing = [];

  for (const file of files) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    if (!rel.startsWith('src/')) continue;
    if (!file.endsWith('.js') && !file.endsWith('.mjs')) continue;
    const code = fs.readFileSync(file, 'utf8');
    for (const m of code.matchAll(idCallRegex)) {
      const id = m[1];
      if (!htmlIds.has(id)) {
        missing.push(`${rel} references missing HTML id #${id}`);
      }
    }
  }
  return missing;
}

const allFiles = walk(root);
const errors = [
  ...checkLineBudget(allFiles),
  ...checkSyntax(allFiles),
  ...checkSwAssets(),
  ...checkDomIds(allFiles),
];

if (errors.length > 0) {
  console.error('[verify failed]\n' + errors.map((e) => `- ${e}`).join('\n'));
  process.exit(1);
}

console.log(`[verify ok] checked ${allFiles.length} files`);
