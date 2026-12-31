#!/usr/bin/env node
// Checks a store package (.apk or .aab) before it goes anywhere (F-STORE-06).
// Usage: node scripts/check-store-package.mjs --manifest <manifest.xml> <package>...
// The manifest is plain XML text, for example from "apkanalyzer manifest print app.apk". The same
// manifest is used for every package named, so pass the packages of one build together. The rules:
//   1. Target SDK of at least TARGET_SDK_MIN.
//   2. Every 64-bit native library (.so) has ELF segments aligned to at least PAGE_SIZE_MIN. In an
//      .apk the stored library must also start at a multiple of PAGE_SIZE_MIN in the zip.
//   3. Permissions only from ALLOWED_PERMISSIONS, never INTERNET, and WRITE_EXTERNAL_STORAGE only
//      with android:maxSdkVersion="32".
//   4. A semver version name and a version code of 1 or more.
//   5. The file is at most MAX_APK_MB (.apk) or MAX_AAB_MB (.aab). The size rule line and the line of a passing file give the size in MB.
// 32-bit libraries are skipped: the 16 KB page size rule is for 64-bit devices.
// Every failure is printed as "<file>: <rule>" and the exit code is 1. It signs and uploads nothing.
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';

/** Play needs target API 36 or higher (SPEC 13.1). */
const TARGET_SDK_MIN = 36;
/** Native libraries must support 16 KB pages. */
const PAGE_SIZE_MIN = 16384;
/** Our own size limits per file type, not store limits (D-53). An .apk holds the native code of four processor types. */
const MAX_APK_MB = 112;
const MAX_AAB_MB = 76;

const PREFIX = 'android.permission.';
/** Permissions that must carry this android:maxSdkVersion, as in check-apk-permissions.mjs. */
const REQUIRED_MAX_SDK = new Map([[`${PREFIX}WRITE_EXTERNAL_STORAGE`, '32']]);
/** Keep in step with ALLOWED_PERMISSIONS in check-apk-permissions.mjs. */
const ALLOWED_PERMISSIONS = ['CAMERA', 'WRITE_EXTERNAL_STORAGE'].map((name) => `${PREFIX}${name}`);

const SEMVER = /^\d+\.\d+\.\d+$/;

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

/** Lists the entries of a zip: name, method, sizes and the offset where the data starts. */
function readZip(buffer) {
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 65535); i -= 1) {
    if (buffer.readUInt32LE(i) === END_SIGNATURE) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('not a zip file');
  const count = buffer.readUInt16LE(end + 10);
  let pointer = buffer.readUInt32LE(end + 16);
  const entries = [];
  for (let n = 0; n < count; n += 1) {
    if (buffer.readUInt32LE(pointer) !== CENTRAL_SIGNATURE) throw new Error('broken zip directory');
    const method = buffer.readUInt16LE(pointer + 10);
    const compressedSize = buffer.readUInt32LE(pointer + 20);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    const localOffset = buffer.readUInt32LE(pointer + 42);
    const name = buffer.toString('utf8', pointer + 46, pointer + 46 + nameLength);
    if (buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) throw new Error('broken zip entry');
    const dataOffset = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
    entries.push({ name, method, compressedSize, dataOffset });
    pointer += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function entryData(buffer, entry) {
  const raw = buffer.subarray(entry.dataOffset, entry.dataOffset + entry.compressedSize);
  return entry.method === 8 ? inflateRawSync(raw) : raw;
}

/** The smallest p_align of the PT_LOAD segments of a 64-bit little-endian ELF, or null if it is not one. */
function smallestLoadAlignment(elf) {
  if (elf.length < 64 || elf.readUInt32BE(0) !== 0x7f454c46 || elf[4] !== 2 || elf[5] !== 1) return null;
  const headerOffset = Number(elf.readBigUInt64LE(0x20));
  const headerSize = elf.readUInt16LE(0x36);
  const headerCount = elf.readUInt16LE(0x38);
  let smallest = Infinity;
  for (let n = 0; n < headerCount; n += 1) {
    const at = headerOffset + n * headerSize;
    if (at + 0x38 > elf.length) break;
    if (elf.readUInt32LE(at) === 1) smallest = Math.min(smallest, Number(elf.readBigUInt64LE(at + 0x30)));
  }
  return smallest;
}

function attribute(tag, name) {
  return new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag)?.[1];
}

/** The rules that read the manifest text. Returns a list of problems. */
export function checkManifest(xml) {
  const problems = [];
  const text = xml.replace(/<!--[\s\S]*?-->/g, '');
  const manifest = /<manifest\b[^>]*>/.exec(text)?.[0] ?? '';
  const packageName = attribute(manifest, 'package');

  const target = attribute(/<uses-sdk\b[^>]*>/.exec(text)?.[0] ?? '', 'android:targetSdkVersion');
  if (target === undefined) problems.push('target SDK is missing');
  else if (!(Number(target) >= TARGET_SDK_MIN)) problems.push(`target SDK ${target} is below ${TARGET_SDK_MIN}`);

  const allowed = new Set(ALLOWED_PERMISSIONS);
  if (packageName) allowed.add(`${packageName}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`);
  for (const [tag] of text.matchAll(/<uses-permission(?:-sdk-23)?\b[^>]*>/g)) {
    const name = attribute(tag, 'android:name');
    if (!name || attribute(tag, 'tools:node') === 'remove') continue;
    if (name === `${PREFIX}INTERNET`) problems.push(`${name} must not be present`);
    else if (!allowed.has(name)) problems.push(`permission not on the allow list: ${name}`);
    else if (REQUIRED_MAX_SDK.has(name) && attribute(tag, 'android:maxSdkVersion') !== REQUIRED_MAX_SDK.get(name)) {
      problems.push(`permission ${name} must have android:maxSdkVersion="${REQUIRED_MAX_SDK.get(name)}"`);
    }
  }

  const versionName = attribute(manifest, 'android:versionName');
  if (versionName === undefined) problems.push('version name is missing');
  else if (!SEMVER.test(versionName)) problems.push(`version name "${versionName}" is not semver (major.minor.patch)`);

  const versionCode = attribute(manifest, 'android:versionCode');
  if (versionCode === undefined) problems.push('version code is missing');
  else if (!/^[0-9]+$/.test(versionCode) || Number(versionCode) < 1) {
    problems.push(`version code "${versionCode}" is not a whole number of 1 or more`);
  }
  return problems;
}

/** A size in MB with one decimal. */
function megabytes(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

/** The rules that read the package itself: size and native libraries. */
export function checkPackage(file) {
  const problems = [];
  const size = statSync(file).size;
  const isApk = file.toLowerCase().endsWith('.apk');
  const limit = isApk ? MAX_APK_MB : MAX_AAB_MB;
  if (size > limit * 1024 * 1024) problems.push(`size is ${megabytes(size)} MB, above the ${limit} MB limit`);
  const buffer = readFileSync(file);
  for (const entry of readZip(buffer)) {
    if (!entry.name.endsWith('.so')) continue;
    const elf = entryData(buffer, entry);
    const alignment = smallestLoadAlignment(elf);
    // null: not a 64-bit ELF, so the 16 KB rule does not apply.
    if (alignment === null) continue;
    if (isApk && entry.method === 0 && entry.dataOffset % PAGE_SIZE_MIN !== 0) {
      problems.push(`${entry.name} is not ${PAGE_SIZE_MIN} byte aligned in the zip`);
    }
    if (alignment < PAGE_SIZE_MIN) {
      problems.push(`${entry.name} has an ELF segment aligned to ${alignment}, below ${PAGE_SIZE_MIN}`);
    }
  }
  return problems;
}

function main(args) {
  const manifestIndex = args.indexOf('--manifest');
  const manifestFile = manifestIndex >= 0 ? args[manifestIndex + 1] : undefined;
  const files = args.filter((_, i) => i !== manifestIndex && i !== manifestIndex + 1);
  if (!manifestFile || files.length === 0) {
    console.error('usage: check-store-package.mjs --manifest <manifest.xml> <package.apk|package.aab>...');
    return 2;
  }
  const manifestProblems = checkManifest(readFileSync(manifestFile, 'utf8'));
  let failed = false;
  for (const file of files) {
    let problems;
    try {
      problems = [...manifestProblems, ...checkPackage(file)];
    } catch (error) {
      problems = [`cannot read the package: ${error instanceof Error ? error.message : String(error)}`];
    }
    if (problems.length === 0) console.log(`${file}: ok, ${megabytes(statSync(file).size)} MB`);
    for (const problem of problems) console.error(`${file}: ${problem}`);
    if (problems.length > 0) failed = true;
  }
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)));
}
