#!/usr/bin/env node
// Licence audit of every package in package-lock.json, direct and transitive (NF-CI-17).
// Usage: node scripts/licence-audit.mjs [package-lock.json] [exceptions.json]
// A package passes when its licence is allowed or when it is a recorded exception (scripts/licence-exceptions.json).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [lockFile = 'package-lock.json', exceptionsFile = join(here, 'licence-exceptions.json')] = process.argv.slice(2);

const ALLOWED = new Set(['MIT', 'MIT-0', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'BlueOak-1.0.0', 'CC0-1.0', 'Unlicense']);

/** True when an SPDX expression can be met with allowed licences. "OR" needs one side, "AND" needs both. */
function allowed(expression) {
  if (typeof expression !== 'string' || expression.trim() === '') return false;
  const tokens = expression.match(/\(|\)|[^\s()]+/g) ?? [];
  let at = 0;
  const atom = () => {
    const token = tokens[at++];
    if (token === '(') {
      const value = or();
      if (tokens[at++] !== ')') throw new Error('unbalanced');
      return value;
    }
    if (token === undefined || [')', 'AND', 'OR', 'WITH'].includes(token)) throw new Error('bad expression');
    if (tokens[at] === 'WITH') at += 2;
    return ALLOWED.has(token);
  };
  const and = () => {
    let value = atom();
    while (tokens[at] === 'AND') {
      at += 1;
      value = atom() && value;
    }
    return value;
  };
  const or = () => {
    let value = and();
    while (tokens[at] === 'OR') {
      at += 1;
      value = and() || value;
    }
    return value;
  };
  try {
    const value = or();
    return at === tokens.length && value;
  } catch {
    return false;
  }
}

const packages = Object.entries(JSON.parse(readFileSync(lockFile, 'utf8')).packages ?? {}).filter(([path, info]) => path !== '' && !info.link);
const exceptions = JSON.parse(readFileSync(exceptionsFile, 'utf8')).packages;
const problems = [];
if (packages.length === 0) problems.push(`${lockFile} lists no package`);
for (const [path, info] of packages) {
  const name = info.name ?? path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
  if (allowed(info.license)) continue;
  const exception = exceptions.find((entry) => entry.name === name || (entry.prefix !== undefined && name.startsWith(entry.prefix)));
  const label = `${name}@${info.version ?? '?'} licence ${JSON.stringify(info.license ?? 'none')}`;
  if (exception === undefined) problems.push(`${label} is not allowed`);
  else if ((info.license ?? null) !== exception.licence) problems.push(`${label} differs from the recorded ${JSON.stringify(exception.licence)}`);
  else if (exception.developmentOnly === true && info.dev !== true) problems.push(`${label} is recorded as development only but is not`);
}

if (problems.length > 0) {
  console.error(`Licence audit failed (${problems.length} problems):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log(`Licence audit OK: ${packages.length} packages.`);
