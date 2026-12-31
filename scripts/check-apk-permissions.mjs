#!/usr/bin/env node
// Fails when an Android manifest (plain XML text) holds a permission the app must not have.
// Usage: node scripts/check-apk-permissions.mjs --manifest <file.xml> [--release]
// With --release, INTERNET is blocked too. The list matches ALWAYS_BLOCKED in app.config.ts.
import { readFileSync } from 'node:fs';

const PREFIX = 'android.permission.';
const ALWAYS_BLOCKED = [
  'RECORD_AUDIO',
  'ACCESS_FINE_LOCATION',
  'ACCESS_COARSE_LOCATION',
  'ACCESS_MEDIA_LOCATION',
  'READ_EXTERNAL_STORAGE',
  'READ_MEDIA_IMAGES',
  'READ_MEDIA_VIDEO',
  'READ_MEDIA_AUDIO',
  'READ_MEDIA_VISUAL_USER_SELECTED',
  'MANAGE_EXTERNAL_STORAGE',
  'MANAGE_MEDIA',
  'SYSTEM_ALERT_WINDOW',
].map((name) => `${PREFIX}${name}`);

const args = process.argv.slice(2);
const manifestIndex = args.indexOf('--manifest');
const release = args.includes('--release');
const file = manifestIndex >= 0 ? args[manifestIndex + 1] : undefined;
if (!file) {
  console.error('usage: check-apk-permissions.mjs --manifest <file.xml> [--release]');
  process.exit(2);
}

const xml = readFileSync(file, 'utf8');
const blocked = new Set(ALWAYS_BLOCKED);
if (release) blocked.add(`${PREFIX}INTERNET`);

const problems = [];
for (const [tag] of xml.matchAll(/<uses-permission(?:-sdk-23)?\b[^>]*>/g)) {
  const name = /android:name="([^"]+)"/.exec(tag)?.[1];
  if (!name) continue;
  if (blocked.has(name)) problems.push(`blocked permission present: ${name}`);
  if (name === `${PREFIX}WRITE_EXTERNAL_STORAGE`) {
    const max = /android:maxSdkVersion="(\d+)"/.exec(tag)?.[1];
    if (max === undefined || Number(max) > 32) problems.push(`${name} must have maxSdkVersion of 32 or lower`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log('permissions OK');
