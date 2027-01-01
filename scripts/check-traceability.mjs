#!/usr/bin/env node
// Checks the ID chain of a Part: requirement -> Gherkin scenario -> test.
// Usage: node scripts/check-traceability.mjs [--spec <dir>]... [--tests <dir>] [--flows <dir>]
// A test is a Jest test or a Maestro flow whose name starts with a T-ID. Without --tests the flows are read from .maestro.
// Without --spec every folder in .kiro/specs that holds a requirements.md is checked together, so
// a test of one Part is never reported as unlisted. The ID format is written at the top of each
// Part's requirements.md.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

function specDirectories() {
  const given = [];
  args.forEach((arg, index) => {
    if (arg === '--spec' && args[index + 1]) given.push(resolve(args[index + 1]));
  });
  if (given.length > 0) return given;
  const root = resolve('.kiro/specs');
  if (!existsSync(root)) return [resolve('.kiro/specs/part-1-records')];
  return readdirSync(root)
    .map((name) => join(root, name))
    .filter((path) => statSync(path).isDirectory() && existsSync(join(path, 'requirements.md')))
    .sort();
}

const specDirs = specDirectories();
const testsDir = resolve(option('--tests', 'tests'));
const flowsDir = option('--flows', args.includes('--tests') ? '' : '.maestro');
const errors = [];

function walk(dir, accept) {
  const found = [];
  if (!existsSync(dir)) return found;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...walk(path, accept));
    else if (accept(name)) found.push(path);
  }
  return found;
}

// 1. Requirements: "### F-XXX-nn: title", then "Scenarios:" and "Tests:" lines.
const requirements = [];
for (const specDir of specDirs) {
  const requirementsPath = join(specDir, 'requirements.md');
  if (!existsSync(requirementsPath)) {
    console.error(`Missing ${requirementsPath}`);
    process.exit(1);
  }
  readRequirements(requirementsPath);
}

function readRequirements(requirementsPath) {
  let current = null;
  for (const line of readFileSync(requirementsPath, 'utf8').split('\n')) {
    const heading = /^###\s+((?:N?F)-[A-Z]{2,5}-\d{2}):/.exec(line);
    if (heading) {
      current = { id: heading[1], scenarios: [], tests: [] };
      if (requirements.some((requirement) => requirement.id === current.id)) errors.push(`${current.id}: defined twice`);
      requirements.push(current);
      continue;
    }
    if (!current) continue;
    const scenarios = /^Scenarios:\s*(.*)$/.exec(line);
    const tests = /^Tests:\s*(.*)$/.exec(line);
    if (scenarios) current.scenarios.push(...ids(scenarios[1]));
    if (tests) current.tests.push(...ids(tests[1]));
}
}

function ids(text) {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

// 2. Gherkin: tags above each Scenario. Tags can sit on one line or several.
const scenarioTags = new Map(); // SC id -> Set of requirement tags
const featureFiles = specDirs.flatMap((specDir) => walk(join(specDir, 'features'), (name) => name.endsWith('.feature')));
for (const file of featureFiles) {
  let tags = [];
  for (const raw of readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('@')) {
      tags.push(...line.split(/\s+/).filter((tag) => tag.startsWith('@')).map((tag) => tag.slice(1)));
      continue;
    }
    if (/^Scenario( Outline)?:/.test(line)) {
      const scenarioId = tags.find((tag) => tag.startsWith('SC-'));
      const requirementIds = tags.filter((tag) => /^N?F-/.test(tag));
      if (!scenarioId) errors.push(`${file}: scenario "${line}" has no @SC- tag`);
      else if (requirementIds.length === 0) errors.push(`${file}: ${scenarioId} has no @F- or @NF- tag`);
      else if (scenarioTags.has(scenarioId)) errors.push(`${file}: duplicate scenario id ${scenarioId}`);
      else scenarioTags.set(scenarioId, new Set(requirementIds));
    }
    if (line !== '' && !line.startsWith('#')) tags = [];
  }
}

// 3. Tests: the name of each test starts with its T-ID.
const testFiles = walk(testsDir, (name) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(name) || /\.contract\.[jt]sx?$/.test(name));
const testIds = new Set();
for (const file of testFiles) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(/(?:it|test)\(\s*(['"`])(T-[A-Z]{2,5}-\d{3}):/g)) testIds.add(match[2]);
  const skipped = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\b(?:xit|xtest|xdescribe|fit|fdescribe)\(/.exec(source);
  if (skipped) errors.push(`${file}: ${skipped[0]} is not allowed`);
}
for (const file of flowsDir === '' ? [] : walk(resolve(flowsDir), (name) => name.endsWith('.yaml'))) {
  const name = /^name:\s*["']?(T-[A-Z]{2,5}-\d{3}):/m.exec(readFileSync(file, 'utf8'));
  if (!name) continue;
  if (testIds.has(name[1])) errors.push(`${file}: ${name[1]} is used twice`);
  testIds.add(name[1]);
}

// 4. Compare.
const listedScenarios = new Set();
const listedTests = new Set();
for (const requirement of requirements) {
  if (requirement.scenarios.length === 0) errors.push(`${requirement.id}: no scenario`);
  if (requirement.tests.length === 0) errors.push(`${requirement.id}: no test`);
  for (const scenarioId of requirement.scenarios) {
    listedScenarios.add(scenarioId);
    const tagged = scenarioTags.get(scenarioId);
    if (!tagged) errors.push(`${requirement.id}: scenario ${scenarioId} not found in a .feature file`);
    else if (!tagged.has(requirement.id)) errors.push(`${requirement.id}: scenario ${scenarioId} is not tagged @${requirement.id}`);
  }
  for (const testId of requirement.tests) {
    listedTests.add(testId);
    if (!testIds.has(testId)) errors.push(`${requirement.id}: test ${testId} not found in ${testsDir}`);
  }
}
for (const scenarioId of scenarioTags.keys()) {
  if (!listedScenarios.has(scenarioId)) errors.push(`scenario ${scenarioId} is not listed in requirements.md`);
}
for (const testId of testIds) {
  if (!listedTests.has(testId)) errors.push(`test ${testId} is not listed in requirements.md`);
}

if (errors.length > 0) {
  console.error(`Traceability check failed (${errors.length} problems):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(
  `Traceability OK: ${requirements.length} requirements, ${scenarioTags.size} scenarios, ${testIds.size} tests.`,
);
