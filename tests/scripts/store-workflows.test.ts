import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');
const workflows = join(root, '.github', 'workflows');

function read(name: string): string {
  const file = join(workflows, name);
  if (!existsSync(file)) return '';
  // Comment lines are documentation, not workflow content.
  return readFileSync(file, 'utf8').replace(/^\s*#.*\n/gm, '');
}

/** The text of each job under "jobs:", by job id. Jobs sit at two spaces of indentation. */
function jobs(text: string): Record<string, string> {
  const body = text.slice(text.indexOf('\njobs:') + 6);
  const parts = body.split(/^  ([a-z][\w-]*):\s*$/m);
  const result: Record<string, string> = {};
  for (let i = 1; i < parts.length; i += 2) result[parts[i]!] = parts[i + 1]!;
  return result;
}

/** The step blocks of a job text. A step starts with "      - ". */
function steps(job: string): string[] {
  return job.split(/^(?=      - )/m).filter((part) => part.startsWith('      - '));
}

const SECRETS = [
  'ANDROID_UPLOAD_KEYSTORE_BASE64',
  'ANDROID_UPLOAD_KEYSTORE_PASSWORD',
  'ANDROID_UPLOAD_KEY_ALIAS',
  'ANDROID_UPLOAD_KEY_PASSWORD',
  'APPLE_CERTIFICATE_P12_BASE64',
  'APPLE_CERTIFICATE_PASSWORD',
  'APPLE_PROVISIONING_PROFILE_BASE64',
  'APPLE_TEAM_ID',
];

const check = read('store-check.yml');
const release = read('store-release.yml');

describe('store-check workflow (F-STORE-08)', () => {
  it('T-STORE-021: runs on pull requests only, has read-only permissions, names no secret and pins every action', () => {
    expect(check).not.toBe('');
    expect(check).toMatch(/^on:\n\s+pull_request:\s*$/m);
    expect(check).not.toMatch(/^\s+(push|workflow_dispatch|schedule|pull_request_target):/m);
    expect(check).toMatch(/^permissions:\n\s+contents: read\s*$/m);
    expect(check).not.toMatch(/:\s*write\b/);
    expect(check).not.toMatch(/secrets\./);
    const uses = [...check.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]!);
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect({ action, pinned: /@[0-9a-f]{40}$/.test(action) }).toEqual({ action, pinned: true });
  });

  it('T-STORE-022: the Android job builds the .aab and .apk without a real key and checks both', () => {
    const android = jobs(check).android ?? '';
    expect(android).toMatch(/runs-on: ubuntu-latest/);
    expect(android).toContain('./gradlew bundleRelease assembleRelease');
    expect(android).toMatch(/STORE_BUILD_NUMBER: \$\{\{ github\.run_number \}\}/);
    expect(android).toContain('parking-log-store-check.aab');
    expect(android).toContain('parking-log-store-check.apk');
    expect(android).toMatch(/node scripts\/check-store-package\.mjs --manifest \S+ parking-log-store-check\.apk parking-log-store-check\.aab/);
    expect(android).toContain('apkanalyzer');
    expect(android).not.toMatch(/keystore|jarsigner|apksigner/i);
  });

  it('T-STORE-023: the iOS job runs on macOS 26, fails below Xcode 26 and builds the simulator app and an unsigned archive', () => {
    const ios = jobs(check).ios ?? '';
    expect(ios).toMatch(/runs-on: macos-26\b/);
    expect(ios).toContain('xcodebuild -version');
    expect(ios).toMatch(/-lt 26/);
    expect(ios).toMatch(/::error[^\n]*Xcode 26/);
    expect(ios).toContain('npx expo prebuild --platform ios');
    expect(ios).toMatch(/-sdk iphonesimulator/);
    expect(ios).toMatch(/xcodebuild[^\n]*archive|archive[^\n]*\\\n/);
    expect((ios.match(/CODE_SIGNING_ALLOWED=NO/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(ios.indexOf('-lt 26')).toBeLessThan(ios.indexOf('expo prebuild'));
  });
});

describe('store-release workflow (F-STORE-09)', () => {
  it('T-STORE-024: starts only by hand and every job runs in the environment store', () => {
    expect(release).not.toBe('');
    expect(release).toMatch(/^on:\n {2}workflow_dispatch:\n {4}inputs:/m);
    const triggers = release.slice(release.indexOf('\non:'), release.indexOf('\npermissions:'));
    expect(triggers).not.toMatch(/\b(push|pull_request|pull_request_target|schedule|workflow_run|release):/);
    const all = jobs(release);
    expect(Object.keys(all).sort()).toEqual(['android', 'check-secrets', 'ios', 'release']);
    for (const [name, job] of Object.entries(all)) expect({ name, environment: /^    environment: store\s*$/m.test(job) }).toEqual({ name, environment: true });
    expect(release).toMatch(/^permissions:\n\s+contents: read\s*$/m);
    // Only the release job may write, and only contents.
    expect(all.release).toMatch(/permissions:\n\s+contents: write/);
    expect([...release.matchAll(/^\s+([\w-]+):\s*write\b/gm)].map((m) => m[1])).toEqual(['contents']);
  });

  it('T-STORE-025: the first step checks all eight secrets by name and secrets are only passed through env', () => {
    const first = steps(jobs(release)['check-secrets'] ?? '')[0] ?? '';
    for (const name of SECRETS) {
      expect(first).toContain(`${name}: \${{ secrets.${name} }}`);
      expect(first).toContain(name);
    }
    expect(first).toMatch(/::error::Missing secret/);
    expect(first).toMatch(/exit 1/);
    // A release that exists already stops the run before any build (F-STORE-09 R5).
    const guard = jobs(release)['check-secrets'] ?? '';
    expect(guard).toMatch(/gh release view "v\$\{?VERSION\}?"/);
    expect(guard.indexOf('Missing secret')).toBeLessThan(guard.indexOf('gh release view'));
    expect(jobs(release).release).not.toMatch(/gh release view/);
    expect(jobs(release).android).toMatch(/needs: check-secrets/);
    expect(jobs(release).ios).toMatch(/needs: check-secrets/);

    // A secret appears only as "NAME: ${{ secrets.NAME }}" in an env block, never inside a script.
    const lines = release.split('\n').filter((line) => /secrets\./.test(line));
    for (const line of lines) {
      expect(line).toMatch(/^\s+[A-Z][A-Z_0-9]*: \$\{\{ secrets\.[A-Z][A-Z_0-9]* \}\}\s*$/);
    }
    // Nothing prints the environment or a secret value.
    expect(release).not.toMatch(/\bset -x\b|\bprintenv\b|^\s*(run: )?env\s*(\||$)|\bexport -p\b|\bdeclare -p\b/m);
    for (const line of release.split('\n').filter((l) => /\becho\b|::add-mask|\bcat\b|\bprintf\b/.test(l))) {
      for (const name of SECRETS) expect({ line, leaks: line.includes(name) && !/Missing secret/.test(line) }).toEqual({ line, leaks: false });
    }
    // The only echoes of a variable are the base64 inputs piped to a decoder.
    expect(release).not.toMatch(/--ks-pass pass:|-storepass [^:\s]|-keypass [^:\s]|--key-pass pass:/);
  });

  it('T-STORE-043: a platform can be released alone and only its own secrets are needed', () => {
    expect(release).toMatch(/platform:[\s\S]*?type: choice\s+options: \[android, ios, both\]\s+default: android/);
    const all = jobs(release);
    const first = steps(all['check-secrets'] ?? '')[0] ?? '';
    const script = first.slice(first.indexOf('run: |') + 6).replace(/^ {10}/gm, '');
    const android = Object.fromEntries(SECRETS.filter((name) => name.startsWith('ANDROID')).map((name) => [name, 'x']));
    const apple = Object.fromEntries(SECRETS.filter((name) => name.startsWith('APPLE')).map((name) => [name, 'x']));
    const run = (platform: string, secrets: Record<string, string>) =>
      spawnSync('bash', ['-e', '-c', script], { env: { PATH: process.env.PATH ?? '', PLATFORM: platform, ...secrets } as unknown as NodeJS.ProcessEnv, encoding: 'utf8' });
    expect(run('android', android).status).toBe(0);
    expect(run('ios', apple).status).toBe(0);
    expect(run('both', { ...android, ...apple }).status).toBe(0);
    expect(run('both', android).stdout).toContain('Missing secret APPLE_CERTIFICATE_P12_BASE64');
    expect(run('android', apple).stdout).toContain('Missing secret ANDROID_UPLOAD_KEYSTORE_BASE64');
    expect(run('ios', android).status).toBe(1);
    expect(all.android).toMatch(/^    if: inputs\.platform != 'ios'$/m);
    expect(all.ios).toMatch(/^    if: inputs\.platform != 'android'$/m);
    expect(all.release).toMatch(/needs\.android\.result == 'success' && needs\.ios\.result != 'failure'/);
  });

  it('T-STORE-044: the profile is set on the app target only, never on the xcodebuild command line', () => {
    expect(jobs(release).ios).toMatch(/node scripts\/set-ios-signing\.mjs/);
    expect(release).not.toMatch(/xcodebuild[^\n]*(PROVISIONING_PROFILE|CODE_SIGN_IDENTITY|CODE_SIGN_STYLE)/);

    const config = (body: string) =>
      `\t\tA /* Release */ = {\n\t\t\tisa = XCBuildConfiguration;\n\t\t\tbuildSettings = {\n${body}\n\t\t\t};\n\t\t\tname = Release;\n\t\t};\n`;
    const folder = mkdtempSync(join(tmpdir(), 'signing-'));
    try {
      const [app, pods] = [join(folder, 'app.pbxproj'), join(folder, 'pods.pbxproj')];
      writeFileSync(app, config('\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = "a.b";') + config('\t\t\t\tSDKROOT = iphoneos;'));
      writeFileSync(pods, config('\t\t\t\tCODE_SIGNING_ALLOWED = YES;\n\t\t\t\tSDKROOT = iphoneos;'));
      const script = join(root, 'scripts', 'set-ios-signing.mjs');
      execFileSync('node', [script, app, pods], { env: { ...process.env, APPLE_TEAM_ID: 'TEAM', PROFILE_NAME: 'My "store" profile' } });
      const [target, project] = readFileSync(app, 'utf8').split('SDKROOT');
      expect(target).toContain('PROVISIONING_PROFILE_SPECIFIER = "My \\"store\\" profile";');
      expect(target).toContain('DEVELOPMENT_TEAM = "TEAM";');
      expect((readFileSync(app, 'utf8').match(/CODE_SIGN_STYLE = Manual;/g) ?? []).length).toBe(1);
      expect(project).not.toContain('PROVISIONING_PROFILE');
      expect(readFileSync(pods, 'utf8').match(/CODE_SIGNING_ALLOWED = \w+/g)).toEqual(['CODE_SIGNING_ALLOWED = NO']);
      expect(spawnSync('node', [script, app, pods], { env: { PATH: process.env.PATH ?? '' } as unknown as NodeJS.ProcessEnv }).status).toBe(2);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('T-STORE-026: signs the aab, apk and ipa, uploads three artifacts, publishes the apk and an SBOM, never sends to a store', () => {
    const all = jobs(release);
    expect(all.android).toContain('./gradlew bundleRelease assembleRelease');
    expect(all.android).toMatch(/apksigner"? sign/);
    expect(all.android).toMatch(/jarsigner/);
    expect(all.android).toMatch(/--ks-pass env:ANDROID_UPLOAD_KEYSTORE_PASSWORD/);
    expect(all.android).toMatch(/-storepass:env ANDROID_UPLOAD_KEYSTORE_PASSWORD/);
    expect(all.android).toContain('check-store-package.mjs');
    expect(all.ios).toMatch(/-exportArchive/);
    expect(all.ios).toMatch(/Xcode 26/);

    const uploads = [...release.matchAll(/name: (parking-log-(?:aab|apk|ipa))\b/g)].map((m) => m[1]);
    expect(uploads.sort()).toEqual(['parking-log-aab', 'parking-log-apk', 'parking-log-ipa']);
    expect(release).toMatch(/gh release create "v\$\{?VERSION\}?"/);
    // The release stays a draft until the owner has run the manual checks, and says it is sideload only.
    expect(all.release).toMatch(/gh release create [^\n]*--draft/);
    expect(all.release).toMatch(/gh release create [^\n]*sideload only/i);
    // A re-run of the jobs changes run_attempt, not run_number (F-STORE-09 R7).
    for (const job of [all.android, all.ios]) {
      expect(job).toContain('GITHUB_RUN_NUMBER * 100 + GITHUB_RUN_ATTEMPT');
      expect(job).not.toMatch(/STORE_BUILD_NUMBER: \$\{\{ github\.run_number \}\}/);
    }
    expect(all.release).toMatch(/npm sbom --sbom-format cyclonedx/);
    expect(all.release).toMatch(/\.apk/);
    expect(all.release).not.toMatch(/\.aab|\.ipa/);

    const uses = [...release.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]!);
    for (const action of uses) expect({ action, pinned: /@[0-9a-f]{40}$/.test(action) }).toEqual({ action, pinned: true });
    expect(release).not.toMatch(/altool|notarytool|transporter|testflight|fastlane|r0adkll|upload-google-play|app-store-connect-api|supply\b|pilot\b|deliver\b/i);
  });

  it('T-STORE-027: an always() step deletes the keys, the keystore path comes from the environment and no key file is committed', () => {
    const all = jobs(release);
    for (const name of ['android', 'ios']) {
      const cleanup = steps(all[name] ?? '').filter((step) => /^\s*- name: Delete the key/m.test(step));
      expect({ name, count: cleanup.length }).toEqual({ name, count: 1 });
      expect(cleanup[0]).toMatch(/if: always\(\)/);
      expect(cleanup[0]).toMatch(/rm -f/);
    }
    expect(all.android).toMatch(/rm -f [^\n]*ANDROID_UPLOAD_KEYSTORE_PATH/);
    expect(all.ios).toMatch(/security delete-keychain/);
    expect(all.ios).toMatch(/rm -f [^\n]*mobileprovision/);
    // The path of the keystore is built from RUNNER_TEMP and handed over by the environment.
    expect(all.android).toMatch(/ANDROID_UPLOAD_KEYSTORE_PATH=\$RUNNER_TEMP\//);
    expect(release).not.toMatch(/^\s*(?:run:)?.*\/(?:[\w-]+)\.(?:jks|keystore|p12)\b/m);

    const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n');
    expect(tracked.filter((file) => /\.(jks|keystore|p12|pfx|mobileprovision|p8|pem)$/i.test(file))).toEqual([]);
  });
});

describe('workflow rules for Part 4 (NF-STORE-16, NF-STORE-17)', () => {
  it('T-STORE-041: only store-release.yml names a secret and no other workflow writes contents', () => {
    const files = readdirSync(workflows).filter((name) => /\.ya?ml$/.test(name));
    expect(files).toEqual(expect.arrayContaining(['ci.yml', 'device-check.yml', 'store-check.yml', 'store-release.yml']));
    for (const file of files) {
      const text = read(file);
      const named = [...text.matchAll(/secrets\.([A-Z_a-z0-9]+)/g)].map((m) => m[1]).filter((name) => name !== 'GITHUB_TOKEN');
      if (file === 'store-release.yml') expect(named.sort()).toEqual(expect.arrayContaining([...SECRETS].sort()));
      else expect({ file, named }).toEqual({ file, named: [] });
      if (file !== 'store-release.yml') expect({ file, contentsWrite: /contents:\s*write/.test(text) }).toEqual({ file, contentsWrite: false });
    }
    expect(release).not.toMatch(/secrets\.(?!GITHUB_TOKEN\b|ANDROID_UPLOAD_|APPLE_)/);
  });

  it('T-STORE-042: the job names of ci.yml are unchanged and device-check still builds the release variant', () => {
    expect(Object.keys(jobs(read('ci.yml')))).toEqual([
      'check',
      'test',
      'traceability',
      'build',
      'audit',
      'secret-scan',
      'mobsfscan',
      'codeql',
      'dependency-review',
    ]);
    expect(Object.keys(jobs(read('device-check.yml')))).toEqual(['device-check']);
    expect(read('device-check.yml')).toContain('./gradlew assembleRelease');
  });
});
