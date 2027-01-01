import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { findMismatches, satisfies, type LockFile } from '../helpers/expo-versions';

const root = join(__dirname, '..', '..');

function run(script: string, args: string[]) {
  return spawnSync(process.execPath, [join(root, 'scripts', script), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

function walk(dir: string, accept: (file: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path, accept);
    return accept(path) ? [path] : [];
  });
}

type Overrides = { [name: string]: string | Overrides };

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  overrides?: Overrides;
}

const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as PackageJson;

/** Every override as the path of package names to it and its version. */
function overrideList(overrides: Overrides = {}, path: string[] = []): { path: string[]; version: string }[] {
  return Object.entries(overrides).flatMap(([name, value]) =>
    typeof value === 'string' ? [{ path: [...path, name], version: value }] : overrideList(value, [...path, name]),
  );
}

/** The version of `name` that a package at `from` in the lockfile gets, looked up the way Node does. */
function resolvedVersion(packages: Record<string, { version?: string }>, from: string, name: string): string | undefined {
  for (let base = from; ; base = base.slice(0, Math.max(0, base.lastIndexOf('/node_modules/')))) {
    const found = packages[`${base === '' ? '' : `${base}/`}node_modules/${name}`];
    if (found || base === '') return found?.version;
    if (!base.includes('/node_modules/')) return packages[`node_modules/${name}`]?.version;
  }
}

describe('dependencies', () => {
  it('T-SEC-020: package.json has exact versions only and a lockfile exists', () => {
    const versions = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
      ...Object.fromEntries(overrideList(packageJson.overrides).map(({ path, version }) => [path.join(' > '), version])),
    };
    expect(Object.keys(versions).length).toBeGreaterThan(5);
    for (const [name, version] of Object.entries(versions)) {
      expect({ name, version }).toEqual({ name, version: expect.stringMatching(/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/) });
    }
    expect(existsSync(join(root, 'package-lock.json'))).toBe(true);
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as { lockfileVersion: number };
    expect(lock.lockfileVersion).toBeGreaterThanOrEqual(3);
  });

  it('T-SEC-020: the lockfile uses every override, and no override is left without its package', () => {
    const { packages } = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as {
      packages: Record<string, { version?: string }>;
    };
    for (const { path, version } of overrideList(packageJson.overrides)) {
      const name = path[path.length - 1]!;
      const owner = path[path.length - 2];
      if (owner === undefined) {
        const copies = Object.keys(packages).filter((key) => key.endsWith(`node_modules/${name}`));
        expect({ name, versions: [...new Set(copies.map((key) => packages[key]!.version))] }).toEqual({ name, versions: [version] });
        continue;
      }
      // An owner can be limited to a major version: test-exclude@7.
      const [, ownerName, major] = /^(@?[^@]+)(?:@(\d+))?$/.exec(owner)!;
      const owners = Object.keys(packages).filter(
        (key) =>
          key.endsWith(`node_modules/${ownerName}`) &&
          (major === undefined || packages[key]!.version!.split('.')[0] === major),
      );
      expect({ owner, found: owners.length > 0 }).toEqual({ owner, found: true });
      for (const key of owners) {
        expect({ key, name, version: resolvedVersion(packages, key, name) }).toEqual({ key, name, version });
      }
    }
  });

  it('T-SEC-021: no dependency name matches the analytics, ads or crash-reporting deny list', () => {
    const deny = /sentry|firebase|crashlytics|analytics|amplitude|mixpanel|bugsnag|admob|mobile-ads|appsflyer|datadog|instabug|posthog|onesignal|appcenter|rollbar|facebook-sdk|react-native-fbsdk|adjust-sdk/i;
    const names = Object.keys({ ...packageJson.dependencies, ...packageJson.devDependencies });
    expect(names.filter((name) => deny.test(name))).toEqual([]);
    expect(deny.test('@sentry/react-native')).toBe(true);
  });
});

describe('source rules', () => {
  const colour = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\(/;

  it('T-UI-005: no raw colour literal exists outside src/shared/theme', () => {
    const files = walk(join(root, 'src'), (file) => /\.(ts|tsx)$/.test(file) && !file.endsWith('.d.ts'));
    const outside = files.filter((file) => !relative(join(root, 'src'), file).startsWith(join('shared', 'theme')));
    const offenders = outside.filter((file) => colour.test(readFileSync(file, 'utf8')));
    expect(offenders.map((file) => relative(root, file))).toEqual([]);
    expect(colour.test("const c = { backgroundColor: '#1F4E9C' };")).toBe(true);
    expect(colour.test("const c = 'rgba(0, 0, 0, 0.5)';")).toBe(true);
    expect(colour.test('const issue = "see #12 for details";')).toBe(false);
  });
});

describe('type sizes', () => {
  const literalSize = /\bfontSize:\s*\d/;

  it('T-UI-014: no font size number is written outside src/shared/theme', () => {
    const files = walk(join(root, 'src'), (file) => /\.(ts|tsx)$/.test(file) && !file.endsWith('.d.ts'));
    const outside = files.filter((file) => !relative(join(root, 'src'), file).startsWith(join('shared', 'theme')));
    const offenders = outside.filter((file) => literalSize.test(readFileSync(file, 'utf8')));
    expect(offenders.map((file) => relative(root, file))).toEqual([]);
    expect(literalSize.test('const style = { fontSize: 16 };')).toBe(true);
    expect(literalSize.test('const style = { fontSize: type.body.fontSize };')).toBe(false);
  });
});

describe('CI files', () => {
  it('T-CI-001: each workflow file has read-only permissions and no unpinned action', () => {
    const dir = join(root, '.github', 'workflows');
    const files = walk(dir, (file) => /\.ya?ml$/.test(file));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect({ file, topLevelPermissions: /^permissions:\s*\n\s+contents:\s*read\b/m.test(text) }).toEqual({
        file,
        topLevelPermissions: true,
      });
      // Writes are allowed only where Part 4 needs them: the release job (contents) and Pages (pages, id-token).
      const writes = [...text.matchAll(/^\s+([\w-]+):\s*write\b/gm)].map((m) => m[1]);
      const allowedWrites: Record<string, string[]> = {
        'store-release.yml': ['contents'],
        'pages.yml': ['pages', 'id-token'],
      };
      expect({ file, writes: writes.filter((name) => !(allowedWrites[file.split(/[\\/]/).pop()!] ?? []).includes(name!)) }).toEqual({ file, writes: [] });
      const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]!);
      for (const action of uses) {
        if (action.startsWith('./')) continue;
        expect({ action, pinned: /@[0-9a-f]{40}$/.test(action) }).toEqual({ action, pinned: true });
      }
    }
  });

  it('T-CI-004: dependabot.yml covers npm and github-actions in one group for each kind of update and leaves Expo-managed versions alone', () => {
    const file = join(root, '.github', 'dependabot.yml');
    expect(existsSync(file)).toBe(true);
    const text = readFileSync(file, 'utf8');
    const sections = text.split(/^\s*- package-ecosystem:\s*/m).slice(1);
    const npm = sections.find((section) => /^["']?npm["']?\s/.test(section)) ?? '';
    const actions = sections.find((section) => /^["']?github-actions["']?\s/.test(section)) ?? '';
    for (const section of [npm, actions]) {
      expect(section).toMatch(/groups:\s+[\w-]+:\s+patterns:\s*\["\*"\]/);
      // A group without applies-to is for version updates only.
      expect(section).toMatch(/[\w-]+:\s+applies-to:\s*security-updates\s+patterns:\s*\["\*"\]/);
    }

    const rules = [...npm.matchAll(/- dependency-name:\s*"([^"]+)"\s+update-types:\s*\[([^\]]*)\]/g)].map((m) => ({
      name: new RegExp(`^${m[1]!.replace(/[.+?^${}()|[\]\\/]/g, '\\$&').replace(/\*/g, '.*')}$`),
      types: [...m[2]!.matchAll(/version-update:semver-(patch|minor|major)/g)].map((t) => t[1]!),
    }));
    const ignored = (name: string) =>
      [...new Set(rules.filter((rule) => rule.name.test(name)).flatMap((rule) => rule.types))].sort();

    const bundled = JSON.parse(
      readFileSync(join(root, 'node_modules', 'expo', 'bundledNativeModules.json'), 'utf8'),
    ) as Record<string, string>;
    const direct = Object.keys({ ...packageJson.dependencies, ...packageJson.devDependencies });
    const managed = direct.filter((name) => name === 'expo' || name in bundled);
    expect(managed).toEqual(expect.arrayContaining(['expo', 'react', 'react-native', 'react-native-worklets']));
    for (const name of managed) {
      expect({ name, ignored: ignored(name) }).toEqual({ name, ignored: ['major', 'minor', 'patch'] });
    }
    expect(ignored('eslint')).toEqual(['major']);
    expect(ignored('typescript')).toEqual(['major', 'minor']);
    expect(ignored('pngjs')).toEqual([]);
  });

  it('T-CI-004: every codeql-action step uses the same commit', () => {
    const text = readFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
    const refs = [...text.matchAll(/uses:\s*github\/codeql-action\/[\w-]+@(\S+)/g)].map((m) => m[1]!);
    expect(refs.length).toBeGreaterThanOrEqual(2);
    expect(new Set(refs).size).toBe(1);
  });
});

describe('Expo native module versions', () => {
  it('T-CI-005: every locked package that Expo names is inside its range, and the three native packages are exact direct dependencies', () => {
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as LockFile;
    const bundled = JSON.parse(
      readFileSync(join(root, 'node_modules', 'expo', 'bundledNativeModules.json'), 'utf8'),
    ) as Record<string, string>;
    expect(Object.keys(lock.packages).length).toBeGreaterThan(100);
    expect(findMismatches(lock, bundled)).toEqual([]);

    const direct = packageJson.dependencies ?? {};
    for (const name of ['react-native-worklets', 'react-native-reanimated', 'react-native-gesture-handler']) {
      expect({ name, version: direct[name] }).toEqual({ name, version: expect.stringMatching(/^\d+\.\d+\.\d+$/) });
    }
  });

  it('T-CI-006: the range check accepts exact, tilde and caret matches and rejects versions outside them', () => {
    expect(satisfies('0.13.3', '0.13.3')).toBe(true);
    expect(satisfies('0.15.0', '0.13.3')).toBe(false);
    expect(satisfies('3.3.0', '~3.3.0')).toBe(true);
    expect(satisfies('3.3.9', '~3.3.0')).toBe(true);
    expect(satisfies('3.5.2', '~3.3.0')).toBe(false);
    expect(satisfies('3.2.9', '~3.3.0')).toBe(false);
    expect(satisfies('2.4.1', '^2.2.0')).toBe(true);
    expect(satisfies('3.0.0', '^2.2.0')).toBe(false);
    expect(satisfies('2.1.9', '^2.2.0')).toBe(false);
    expect(satisfies('0.4.9', '^0.4.1')).toBe(true);
    expect(satisfies('0.5.0', '^0.4.1')).toBe(false);
    expect(satisfies('4.9.0-rc.1', '4.7.1')).toBe(false);

    const lock: LockFile = {
      packages: {
        '': {},
        'node_modules/react-native-worklets': { version: '0.13.3' },
        'node_modules/react-native-reanimated': { version: '4.9.0' },
        'node_modules/a/node_modules/react-native-reanimated': { version: '4.7.1' },
        'node_modules/@scope/pkg/node_modules/@expo/thing': { version: '2.0.0' },
        'node_modules/other': { version: '1.0.0' },
      },
    };
    const problems = findMismatches(lock, {
      'react-native-worklets': '0.13.3',
      'react-native-reanimated': '4.7.1',
      '@expo/thing': '^1.0.0',
    });
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain('node_modules/react-native-reanimated is 4.9.0');
    expect(problems[1]).toContain('@expo/thing');
  });
});

const PACKAGE = 'com.example.parkinglog';

interface ManifestOptions {
  permissions?: string[];
  permissionsSdk23?: string[];
  removed?: string[];
  /** Attribute overrides on <application>. A null value removes the attribute. */
  application?: Record<string, string | null>;
  components?: string[];
  /** Set false to leave the MainActivity without the launcher intent filter. */
  launcher?: boolean;
}

/** Builds a manifest in the shape "apkanalyzer manifest print" gives, with safe defaults. */
function manifestXml(options: ManifestOptions): string {
  const attributes: Record<string, string | null> = {
    'android:allowBackup': 'true',
    'android:dataExtractionRules': '@xml/data_extraction_rules',
    'android:fullBackupContent': '@xml/backup_rules',
    'android:usesCleartextTraffic': 'false',
    ...options.application,
  };
  const applicationAttributes = Object.entries(attributes)
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `${name}="${value}"`)
    .join(' ');
  const launcher =
    options.launcher === false
      ? ''
      : '<intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>';
  return [
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${PACKAGE}">`,
    ...(options.permissions ?? []).map((name) => `  <uses-permission android:name="${name}"/>`),
    ...(options.permissionsSdk23 ?? []).map((name) => `  <uses-permission-sdk-23 android:name="${name}"/>`),
    ...(options.removed ?? []).map((name) => `  <uses-permission android:name="${name}" tools:node="remove"/>`),
    `  <application ${applicationAttributes}>`,
    ...(options.launcher === false ? [] : [`    <activity android:name="${PACKAGE}.MainActivity" android:exported="true">${launcher}</activity>`]),
    ...(options.components ?? []).map((component) => `    ${component}`),
    '  </application>',
    '</manifest>',
    '',
  ].join('\n');
}

function job(text: string, name: string): string {
  const match = new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=^  [a-z-]+:\\n|(?![\\s\\S]))`, 'm').exec(text);
  return match ? match[0] : '';
}

describe('CI build diagnostics', () => {
  const ci = readFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'utf8');

  it('T-CI-010: the Gradle step keeps the exit code, emits an error annotation and the log is uploaded', () => {
    const build = job(ci, 'build');
    expect(build).toContain('./gradlew assembleRelease');
    expect(build).toMatch(/PIPESTATUS\[0\]|status=\$\?|code=\$\?/);
    expect(build).toContain('What went wrong');
    expect(build).toContain('::error');
    expect(build).toMatch(/exit "?\$\{?\w+\}?"?/);
    expect(build).toMatch(/gradle[\w.-]*\.log/);
    expect(build).not.toMatch(/\benv\b\s*(\||$)|\bprintenv\b|\bset -x\b/m);
    expect(build).toMatch(/if: (always\(\)|failure\(\))[^\n]*\n\s+with:\n\s+name: gradle-log/);
  });

  it('T-CI-014: the Gradle output is shown live through tee and the exit code still comes from Gradle', () => {
    const step = job(ci, 'build');
    expect(step).toMatch(/set -o pipefail/);
    expect(step).toMatch(/\.\/gradlew assembleRelease[^\n]*2>&1 \| tee "\$LOG"/);
    expect(step).not.toMatch(/\.\/gradlew assembleRelease[^\n]*> "\$LOG"/);
  });

  it('T-CI-016: the build job checks the generated MainActivity.kt for the recents privacy call', () => {
    const build = job(ci, 'build');
    const prebuild = build.indexOf('expo prebuild');
    const grep = build.search(/grep[^\n]*setRecentsScreenshotEnabled\(false\)[^\n]*MainActivity\.kt|grep[^\n]*MainActivity\.kt[^\n]*setRecentsScreenshotEnabled\(false\)/);
    expect(prebuild).toBeGreaterThan(-1);
    expect(grep).toBeGreaterThan(prebuild);
    expect(build.indexOf('./gradlew assembleRelease')).toBeGreaterThan(grep);
  });

  it('T-CI-011: the mobsfscan job generates the Android project and scans it with a pinned mobsfscan', () => {
    const mobsf = job(ci, 'mobsfscan');
    expect(mobsf).toContain('npx expo prebuild --platform android --no-install');
    expect(mobsf).toMatch(/mobsfscan --type android [^\n]*android/);
    expect(mobsf).toMatch(/pip install mobsfscan==\d+\.\d+\.\d+/);
    expect(mobsf).toContain('npm ci');
    expect(mobsf.indexOf('expo prebuild')).toBeLessThan(mobsf.indexOf('mobsfscan --type'));
  });
});

describe('check scripts', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'parking-log-script-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function sample(testName: string | null) {
    const spec = join(dir, 'spec');
    mkdirSync(join(spec, 'features'), { recursive: true });
    mkdirSync(join(dir, 'tests'), { recursive: true });
    writeFileSync(
      join(spec, 'requirements.md'),
      '### F-ABC-01: Sample   (Part 1)\n\n- R1. Text.\n\nScenarios: SC-ABC-01a\nTests: T-ABC-001\n',
    );
    writeFileSync(
      join(spec, 'features', 'abc.feature'),
      'Feature: Sample\n\n  @F-ABC-01 @SC-ABC-01a\n  Scenario: Works\n    Given a sample\n',
    );
    writeFileSync(
      join(dir, 'tests', 'abc.test.ts'),
      testName ? `it('${testName}: works', () => {});\n` : "it('plain test', () => {});\n",
    );
    return ['--spec', spec, '--tests', join(dir, 'tests')];
  }

  it('T-CI-002: the traceability script passes on this repository and fails on a sample with a missing test', () => {
    const real = run('check-traceability.mjs', []);
    expect({ status: real.status, stderr: real.stderr }).toEqual({ status: 0, stderr: '' });

    expect(run('check-traceability.mjs', sample('T-ABC-001')).status).toBe(0);

    const missing = run('check-traceability.mjs', sample(null));
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('T-ABC-001');
    expect(missing.stderr).toContain('F-ABC-01');
  });

  it('T-CI-003: the APK check fails on a manifest with a blocked permission and passes on a clean one', () => {
    const clean = join(dir, 'clean.xml');
    writeFileSync(clean, manifestXml({}));
    const blocked = join(dir, 'blocked.xml');
    writeFileSync(blocked, manifestXml({ permissions: ['android.permission.READ_MEDIA_IMAGES'] }));
    const internet = join(dir, 'internet.xml');
    writeFileSync(internet, manifestXml({ permissions: ['android.permission.INTERNET'] }));

    expect(run('check-apk-permissions.mjs', ['--manifest', clean, '--release']).status).toBe(0);

    const bad = run('check-apk-permissions.mjs', ['--manifest', blocked, '--release']);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('READ_MEDIA_IMAGES');

    expect(run('check-apk-permissions.mjs', ['--manifest', internet, '--release']).status).toBe(1);
    expect(run('check-apk-permissions.mjs', ['--manifest', internet]).status).toBe(0);
  });

  function check(options: ManifestOptions, extra: string[] = ['--release']) {
    const file = join(dir, 'manifest.xml');
    writeFileSync(file, manifestXml(options));
    return run('check-apk-permissions.mjs', ['--manifest', file, ...extra]);
  }

  it('T-CI-007: the APK check fails on a permission off the allow list and ignores removed entries', () => {
    expect(check({}).status).toBe(0);
    for (const name of [
      'android.permission.VIBRATE',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.ACCESS_NETWORK_STATE',
    ]) {
      const result = check({ permissions: [name] });
      expect({ name, status: result.status }).toEqual({ name, status: 1 });
      expect(result.stderr).toContain(name);
    }
    const sdk23 = check({ permissionsSdk23: ['android.permission.VIBRATE'] });
    expect(sdk23.status).toBe(1);
    expect(sdk23.stderr).toContain('VIBRATE');

    expect(check({ removed: ['android.permission.VIBRATE', 'android.permission.INTERNET'] }).status).toBe(0);
    expect(check({ permissions: [`${PACKAGE}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`] }).status).toBe(0);
    const foreign = check({ permissions: ['com.other.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'] });
    expect(foreign.status).toBe(1);
    expect(foreign.stderr).toContain('com.other.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION');
  });

  it('T-CI-008: the APK check fails on debuggable, cleartext or a missing backup rule reference', () => {
    expect(check({ application: { 'android:debuggable': 'true' } }).stderr).toContain('debuggable');
    expect(check({ application: { 'android:usesCleartextTraffic': 'true' } }).stderr).toContain('cleartext');
    expect(check({ application: { 'android:dataExtractionRules': null } }).stderr).toContain('dataExtractionRules');
    expect(check({ application: { 'android:fullBackupContent': null } }).stderr).toContain('fullBackupContent');
    const bad: Array<Record<string, string | null>> = [
      { 'android:debuggable': 'true' },
      { 'android:usesCleartextTraffic': 'true' },
      { 'android:dataExtractionRules': null },
      { 'android:fullBackupContent': null },
    ];
    for (const application of bad) expect(check({ application }).status).toBe(1);
    expect(check({ application: { 'android:debuggable': 'false', 'android:usesCleartextTraffic': 'false' } }).status).toBe(0);
  });

  it('T-CI-009: the APK check fails on an exported component that is not on the allow list and passes on the launcher', () => {
    const exportedService = '<service android:name="com.example.SyncService" android:exported="true"/>';
    const result = check({ components: [exportedService] });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('com.example.SyncService');

    const implicit =
      '<receiver android:name="com.example.BootReceiver"><intent-filter><action android:name="x.BOOT"/></intent-filter></receiver>';
    const implicitResult = check({ components: [implicit] });
    expect(implicitResult.status).toBe(1);
    expect(implicitResult.stderr).toContain('com.example.BootReceiver');

    const provider = '<provider android:name="com.example.Files" android:exported="true" android:authorities="a.b"/>';
    expect(check({ components: [provider] }).status).toBe(1);
    const alias = '<activity-alias android:name="com.example.Alias" android:exported="true" android:targetActivity=".MainActivity"/>';
    expect(check({ components: [alias] }).status).toBe(1);
    const otherActivity = '<activity android:name="com.example.OtherActivity" android:exported="true"/>';
    expect(check({ components: [otherActivity] }).status).toBe(1);

    const hidden = [
      '<service android:name="com.example.Hidden" android:exported="false"/>',
      '<receiver android:name="com.example.Quiet"/>',
      '<provider android:name="com.example.Private" android:exported="false" android:authorities="c.d"/>',
    ];
    expect(check({ components: hidden }).status).toBe(0);
    const profile = (permission: string) =>
      `<receiver android:name="androidx.profileinstaller.ProfileInstallReceiver"${permission} android:exported="true"><intent-filter><action android:name="androidx.profileinstaller.action.INSTALL_PROFILE"/></intent-filter></receiver>`;
    expect(check({ components: [profile(' android:permission="android.permission.DUMP"')] }).status).toBe(0);
    expect(check({ components: [profile('')] }).status).toBe(1);
    expect(check({ components: [profile(' android:permission="android.permission.READ_LOGS"')] }).status).toBe(1);
    // MainActivity is exported in the default sample and passes, so it is on the allow list.
    expect(check({}).status).toBe(0);
    const notLauncher = '<activity android:name="com.example.parkinglog.MainActivity" android:exported="true"/>';
    expect(check({ launcher: false, components: [notLauncher] }).status).toBe(1);
  });
});
