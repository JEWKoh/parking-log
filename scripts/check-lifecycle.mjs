#!/usr/bin/env node
// Checks LIFECYCLE.md against the checklist in FRAMEWORK.md section 8. Project-independent: copy it unchanged.
// Usage: node scripts/check-lifecycle.mjs [--release] [--root <folder>]
// --release also fails when an item marked "must" is still open.
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const release = args.includes('--release');
const rootIndex = args.indexOf('--root');
const root = resolve(rootIndex >= 0 && args[rootIndex + 1] ? args[rootIndex + 1] : '.');

const ITEM = /^L-[A-Z]{3,5}-\d{2}$/;
const TEST_ID = /\bT-[A-Z][A-Z0-9]{1,4}-\d{2,4}\b/g;
const STATUSES = ['done', 'not needed', 'open'];
const SKIP = new Set(['node_modules', '.git', 'android', 'ios', 'dist', 'build', 'coverage', '.venv', '.expo', '.next']);
const SOURCE = /\.(?:[cm]?[jt]sx?|py|ya?ml|sh|rb|go|java|kt|swift|cs)$/;

/** The cells of a Markdown table row, or null for any other line. */
function cells(line) {
  const text = line.trim();
  if (!text.startsWith('|') || !text.endsWith('|')) return null;
  return text.slice(1, -1).split('|').map((cell) => cell.trim());
}

function read(name) {
  const path = join(root, name);
  if (!existsSync(path)) {
    console.error(`Lifecycle check failed: ${name} is missing.`);
    process.exit(1);
  }
  return readFileSync(path, 'utf8').replace(/^```[\s\S]*?^```/gm, '').split('\n');
}

/** Every T-ID that is written in a test file (a file under a folder or with a name that says test, spec, e2e or maestro). */
function testIds(folder, found = new Set()) {
  for (const name of readdirSync(folder)) {
    if (SKIP.has(name)) continue;
    const path = join(folder, name);
    const info = lstatSync(path);
    if (info.isSymbolicLink()) continue;
    if (info.isDirectory()) testIds(path, found);
    else if (SOURCE.test(name) && /test|spec|e2e|maestro/i.test(path.slice(root.length))) {
      for (const match of readFileSync(path, 'utf8').matchAll(TEST_ID)) found.add(match[0]);
    }
  }
  return found;
}

const items = new Map(); // id -> must
for (const line of read('FRAMEWORK.md')) {
  const row = cells(line);
  if (row && row.length === 3 && ITEM.test(row[0])) items.set(row[0], row[1] === 'must');
}

const problems = [];
if (items.size === 0) problems.push('FRAMEWORK.md has no lifecycle items (version 2 or newer is needed)');

const known = testIds(root);
const seen = new Map(); // id -> status
for (const line of read('LIFECYCLE.md')) {
  const row = cells(line);
  if (!row || !/^L-/.test(row[0])) continue;
  const [id, status, text = ''] = row;
  if (!items.has(id)) problems.push(`${id}: not an item of FRAMEWORK.md section 8`);
  if (seen.has(id)) problems.push(`${id}: listed twice`);
  seen.set(id, status);
  if (row.length !== 3) problems.push(`${id}: needs exactly three columns`);
  if (!STATUSES.includes(status)) problems.push(`${id}: status "${status}" is not one of ${STATUSES.join(', ')}`);
  if (text.length < 10) problems.push(`${id}: the proof or reason is missing`);
  if (status === 'not needed' && items.get(id)) problems.push(`${id}: a "must" item cannot be "not needed"`);
  if (status === 'open' && release && items.get(id)) problems.push(`${id}: still open, and a release needs it`);

  // Whatever a row names must exist, in every status.
  let proofs = 0;
  for (const [, path] of text.matchAll(/`([^`\s]+)`/g)) {
    if (!isAbsolute(path) && !path.split('/').includes('..') && existsSync(join(root, path))) proofs += 1;
    else if (/[/.]/.test(path)) problems.push(`${id}: ${path} does not exist`);
  }
  for (const [testId] of text.matchAll(TEST_ID)) {
    if (known.has(testId)) proofs += 1;
    else problems.push(`${id}: ${testId} is in no test file`);
  }
  if (/https:\/\/\S+/.test(text)) proofs += 1;
  if (status === 'done' && proofs === 0) problems.push(`${id}: done needs a file path in backticks, a T-ID or a link`);
}
for (const id of items.keys()) if (!seen.has(id)) problems.push(`${id}: missing from LIFECYCLE.md`);

if (problems.length > 0) {
  console.error(`Lifecycle check failed (${problems.length} problems):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
const count = (status) => [...seen.values()].filter((value) => value === status).length;
console.log(`Lifecycle OK: ${items.size} items, ${count('done')} done, ${count('not needed')} not needed, ${count('open')} open.`);
