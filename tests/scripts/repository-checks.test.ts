import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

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

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  overrides?: Record<string, string>;
}

const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as PackageJson;

describe('dependencies', () => {
  it('T-SEC-020: package.json has exact versions only and a lockfile exists', () => {
    const versions = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
      ...packageJson.overrides,
    };
    expect(Object.keys(versions).length).toBeGreaterThan(5);
    for (const [name, version] of Object.entries(versions)) {
      expect({ name, version }).toEqual({ name, version: expect.stringMatching(/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/) });
    }
    expect(existsSync(join(root, 'package-lock.json'))).toBe(true);
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as { lockfileVersion: number };
    expect(lock.lockfileVersion).toBeGreaterThanOrEqual(3);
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
      expect(text).not.toMatch(/:\s*write\b/);
      const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]!);
      for (const action of uses) {
        if (action.startsWith('./')) continue;
        expect({ action, pinned: /@[0-9a-f]{40}$/.test(action) }).toEqual({ action, pinned: true });
      }
    }
  });

  it('T-CI-004: dependabot.yml lists the npm and github-actions ecosystems', () => {
    const file = join(root, '.github', 'dependabot.yml');
    expect(existsSync(file)).toBe(true);
    const text = readFileSync(file, 'utf8');
    expect(text).toMatch(/package-ecosystem:\s*["']?npm["']?/);
    expect(text).toMatch(/package-ecosystem:\s*["']?github-actions["']?/);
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
    writeFileSync(
      clean,
      [
        '<manifest>',
        '  <uses-permission android:name="android.permission.CAMERA"/>',
        '  <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32"/>',
        '</manifest>',
      ].join('\n'),
    );
    const blocked = join(dir, 'blocked.xml');
    writeFileSync(
      blocked,
      '<manifest>\n  <uses-permission android:name="android.permission.READ_MEDIA_IMAGES"/>\n</manifest>\n',
    );
    const internet = join(dir, 'internet.xml');
    writeFileSync(internet, '<manifest>\n  <uses-permission android:name="android.permission.INTERNET"/>\n</manifest>\n');

    expect(run('check-apk-permissions.mjs', ['--manifest', clean, '--release']).status).toBe(0);

    const bad = run('check-apk-permissions.mjs', ['--manifest', blocked, '--release']);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('READ_MEDIA_IMAGES');

    expect(run('check-apk-permissions.mjs', ['--manifest', internet, '--release']).status).toBe(1);
    expect(run('check-apk-permissions.mjs', ['--manifest', internet]).status).toBe(0);
  });
});
