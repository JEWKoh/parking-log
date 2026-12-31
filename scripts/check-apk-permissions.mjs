#!/usr/bin/env node
// Checks an Android manifest (plain XML text, for example from "apkanalyzer manifest print").
// Usage: node scripts/check-apk-permissions.mjs --manifest <file.xml> [--release]
// It works from allow lists, so anything new fails until someone names it here with a reason:
//   1. Permissions: only the names in ALLOWED_PERMISSIONS, the app's own dynamic receiver
//      permission, and INTERNET when the build is not a release (Metro needs it).
//   2. The application must not be debuggable or allow cleartext traffic, and must reference
//      dataExtractionRules and fullBackupContent.
//   3. Only the components in ALLOWED_EXPORTED may be exported.
// Entries marked tools:node="remove" are ignored: they are not part of the built app.
import { readFileSync } from 'node:fs';

const PREFIX = 'android.permission.';

/**
 * The permissions of the app, each with its reason. "maxSdk" means the entry must carry exactly
 * that android:maxSdkVersion, so the permission does not exist on newer Android versions.
 */
const ALLOWED_PERMISSIONS = [
  { name: 'CAMERA', reason: 'Take a photo of the parking spot. The camera opens only when the user presses "Take photo".' },
  {
    name: 'WRITE_EXTERNAL_STORAGE',
    maxSdk: '32',
    reason: 'Android 12L and older need it to save a taken photo to the gallery. Android 13 and later do not.',
  },
];

/**
 * Components that may be exported. A name starting with "." (or the package name) is relative
 * to the app package. "launcher" requires a MAIN and LAUNCHER intent filter. "permission"
 * requires that android:permission value.
 */
const ALLOWED_EXPORTED = [
  { name: '.MainActivity', launcher: true, reason: 'The launcher activity; the only entry point of the app.' },
  {
    name: 'androidx.profileinstaller.ProfileInstallReceiver',
    permission: 'android.permission.DUMP',
    reason: 'Added by AndroidX. Only the system shell (DUMP) can send it a broadcast, to install baseline profiles.',
  },
];

const COMPONENT_TAGS = ['activity', 'activity-alias', 'service', 'receiver', 'provider'];

const args = process.argv.slice(2);
const manifestIndex = args.indexOf('--manifest');
const release = args.includes('--release');
const file = manifestIndex >= 0 ? args[manifestIndex + 1] : undefined;
if (!file) {
  console.error('usage: check-apk-permissions.mjs --manifest <file.xml> [--release]');
  process.exit(2);
}

const xml = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const problems = [];

function attribute(tag, name) {
  return new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag)?.[1];
}

const packageName = attribute(/<manifest\b[^>]*>/.exec(xml)?.[0] ?? '', 'package');

// 1. Permissions.
const allowedPermissions = new Set(ALLOWED_PERMISSIONS.map(({ name }) => `${PREFIX}${name}`));
const requiredMaxSdk = new Map(ALLOWED_PERMISSIONS.filter(({ maxSdk }) => maxSdk).map(({ name, maxSdk }) => [`${PREFIX}${name}`, maxSdk]));
if (packageName) allowedPermissions.add(`${packageName}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`);
if (!release) allowedPermissions.add(`${PREFIX}INTERNET`);
for (const [tag] of xml.matchAll(/<uses-permission(?:-sdk-23)?\b[^>]*>/g)) {
  const name = attribute(tag, 'android:name');
  if (!name || attribute(tag, 'tools:node') === 'remove') continue;
  if (!allowedPermissions.has(name)) {
    problems.push(`permission not on the allow list: ${name}`);
  } else if (requiredMaxSdk.has(name) && attribute(tag, 'android:maxSdkVersion') !== requiredMaxSdk.get(name)) {
    problems.push(`permission ${name} must have android:maxSdkVersion="${requiredMaxSdk.get(name)}"`);
  }
}

// 2. Application flags.
const application = /<application\b[^>]*>/.exec(xml)?.[0];
if (!application) {
  problems.push('no <application> element found');
} else {
  if (attribute(application, 'android:debuggable') === 'true') problems.push('application is debuggable');
  if (attribute(application, 'android:usesCleartextTraffic') === 'true') {
    problems.push('application allows cleartext traffic');
  }
  for (const name of ['dataExtractionRules', 'fullBackupContent']) {
    if (!attribute(application, `android:${name}`)) problems.push(`application has no android:${name} attribute`);
  }
}

// 3. Exported components.
function allowedExport(name, tag, body) {
  return ALLOWED_EXPORTED.some((entry) => {
    const matchesName = entry.name.startsWith('.')
      ? name === entry.name || (packageName !== undefined && name === `${packageName}${entry.name}`)
      : name === entry.name;
    if (!matchesName) return false;
    if (entry.launcher) {
      const launcher =
        body.includes('android:name="android.intent.action.MAIN"') &&
        body.includes('android:name="android.intent.category.LAUNCHER"');
      if (!launcher) return false;
    }
    if (entry.permission && attribute(tag, 'android:permission') !== entry.permission) return false;
    return true;
  });
}

const componentPattern = new RegExp(`<(${COMPONENT_TAGS.join('|')})\\b([^>]*?)(/?)>`, 'g');
for (const match of xml.matchAll(componentPattern)) {
  const [, element, attributes, selfClosing] = match;
  const tag = ` ${attributes}`;
  let body = '';
  if (!selfClosing) {
    const end = xml.indexOf(`</${element}>`, match.index + match[0].length);
    body = end >= 0 ? xml.slice(match.index + match[0].length, end) : '';
  }
  const exportedValue = attribute(tag, 'android:exported');
  const exported = exportedValue === undefined ? body.includes('<intent-filter') : exportedValue === 'true';
  const name = attribute(tag, 'android:name') ?? '(unnamed)';
  if (exported && !allowedExport(name, tag, body)) {
    problems.push(`exported ${element} not on the allow list: ${name}`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log('manifest OK');
