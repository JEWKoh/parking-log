#!/usr/bin/env node
// Sets manual App Store signing in the generated iOS projects (F-STORE-09 R9).
// Usage: APPLE_TEAM_ID=... PROFILE_NAME=... node scripts/set-ios-signing.mjs <app project.pbxproj> <Pods project.pbxproj>
// A signing setting on the xcodebuild command line reaches every target, and Xcode refuses a
// provisioning profile on a Pods target. So the app target gets the profile here, and the Pods
// targets are not signed on their own: the app's signature covers what is built into it.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function quote(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/** Adds the settings to every build configuration for which `wanted` is true. Returns the text and the count. */
function addSettings(text, settings, wanted) {
  let count = 0;
  const result = text.replace(/(isa = XCBuildConfiguration;[\s\S]*?buildSettings = \{\n)([\s\S]*?)(\n\t\t\t\};)/g, (all, head, body, tail) => {
    if (!wanted(body)) return all;
    count += 1;
    return `${head}${settings.map((line) => `\t\t\t\t${line};\n`).join('')}${body}${tail}`;
  });
  return { text: result, count };
}

/** Signs the app target (the configurations that hold the bundle identifier) with the profile. */
export function signApp(text, { teamId, profileName }) {
  const settings = [
    'CODE_SIGN_STYLE = Manual',
    `DEVELOPMENT_TEAM = ${quote(teamId)}`,
    `PROVISIONING_PROFILE_SPECIFIER = ${quote(profileName)}`,
    'CODE_SIGN_IDENTITY = "Apple Distribution"',
    '"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "Apple Distribution"',
  ];
  const signed = addSettings(text, settings, (body) => /\bPRODUCT_BUNDLE_IDENTIFIER = /.test(body));
  if (signed.count === 0) throw new Error('no app target found in the app project');
  return signed.text;
}

/** Turns off separate signing for every Pods target. */
export function unsignPods(text) {
  const cleaned = text.replace(/^\s*"?CODE_SIGNING_ALLOWED"? = [^;]*;\n/gm, '');
  const done = addSettings(cleaned, ['CODE_SIGNING_ALLOWED = NO'], () => true);
  if (done.count === 0) throw new Error('no build configuration found in the Pods project');
  return done.text;
}

function main([appProject, podsProject]) {
  const teamId = process.env.APPLE_TEAM_ID;
  const profileName = process.env.PROFILE_NAME;
  if (!appProject || !podsProject || !teamId || !profileName) {
    console.error('usage: APPLE_TEAM_ID=... PROFILE_NAME=... set-ios-signing.mjs <app project.pbxproj> <Pods project.pbxproj>');
    return 2;
  }
  writeFileSync(appProject, signApp(readFileSync(appProject, 'utf8'), { teamId, profileName }));
  writeFileSync(podsProject, unsignPods(readFileSync(podsProject, 'utf8')));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)));
}
