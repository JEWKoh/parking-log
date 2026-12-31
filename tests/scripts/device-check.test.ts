import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildLevelOptions } from '@/features/parking';

const root = join(__dirname, '..', '..');

// ---------------------------------------------------------------------------------------------
// Source text: every string a user can see or a test tool can address.
// ---------------------------------------------------------------------------------------------

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** String and template literals of one source file. Comments are skipped. */
function literals(source: string): string[] {
  const found: string[] = [];
  let i = 0;
  while (i < source.length) {
    const char = source[i]!;
    if (char === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
    } else if (char === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end < 0 ? source.length : end + 2;
    } else if (char === "'" || char === '"' || char === '`') {
      let text = '';
      i += 1;
      let depth = 0;
      while (i < source.length) {
        const next = source[i]!;
        if (next === '\\') {
          text += source[i + 1] ?? '';
          i += 2;
          continue;
        }
        if (char === '`' && next === '$' && source[i + 1] === '{') {
          depth += 1;
          text += '${';
          i += 2;
          continue;
        }
        if (depth > 0) {
          if (next === '{') depth += 1;
          if (next === '}') depth -= 1;
          text += next;
          i += 1;
          continue;
        }
        if (next === char) break;
        if (next === '\n' && char !== '`') break;
        text += next;
        i += 1;
      }
      found.push(text);
      i += 1;
    } else {
      i += 1;
    }
  }
  return found;
}

/** Text written directly between JSX tags. */
function jsxText(source: string): string[] {
  return [...source.matchAll(/>\s*([A-Za-z][^<>{}=;\n]*?)\s*</g)].map((match) => match[1]!);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface SourceText {
  exact: Set<string>;
  /** Template literals as case-insensitive patterns, "${...}" standing for any text. */
  patterns: RegExp[];
}

function collectSourceText(): SourceText {
  const exact = new Set<string>();
  const patterns: RegExp[] = [];
  const texts = walk(join(root, 'src')).flatMap((file) => {
    const source = readFileSync(file, 'utf8');
    return [...literals(source), ...jsxText(source)];
  });
  for (const text of texts) {
    if (!text.includes('${')) {
      exact.add(text.toLowerCase());
      continue;
    }
    const parts = text.split(/\$\{[^}]*\}/);
    if (parts.join('').trim() === '') continue;
    patterns.push(new RegExp(`^${parts.map(escapeRegExp).join('.+')}$`, 'i'));
  }
  // Level rows are generated from a list, not written as literals.
  for (const option of buildLevelOptions(['B1'])) exact.add(option.label.toLowerCase());
  return { exact, patterns };
}

/** Maestro reads a selector as a case-insensitive regular expression. The flow only escapes characters. */
function literalOf(selector: string): string {
  return selector.replace(/\\(.)/g, '$1');
}

/** True when the shown text, or each part of a ", " joined line such as "Level 3A, Lot 12", is in src. */
function inSource(text: string, source: SourceText): boolean {
  const lower = text.toLowerCase();
  if (source.exact.has(lower) || source.patterns.some((pattern) => pattern.test(text))) return true;
  const parts = text.split(', ');
  return parts.length > 1 && parts.every((part) => inSource(part, source));
}

// ---------------------------------------------------------------------------------------------
// A reader for the small part of YAML that the flow uses.
// ---------------------------------------------------------------------------------------------

interface Step {
  command: string;
  /** The inline value, or the entries of a nested block. */
  value: string | Record<string, string>;
}

function unquote(text: string): string {
  const trimmed = text.trim();
  const quoted = /^"(.*)"$|^'(.*)'$/.exec(trimmed);
  return quoted ? (quoted[1] ?? quoted[2] ?? '') : trimmed;
}

function readFlow(text: string): { header: Record<string, string>; steps: Step[] } {
  const [headerText = '', stepsText = ''] = text.split(/^---\s*$/m);
  const header: Record<string, string> = {};
  for (const line of headerText.split('\n')) {
    const match = /^([A-Za-z]\w*):\s*(.*)$/.exec(line);
    if (match) header[match[1]!] = unquote(match[2]!);
  }
  const steps: Step[] = [];
  for (const line of stepsText.split('\n')) {
    if (/^\s*(#.*)?$/.test(line)) continue;
    const item = /^- ([A-Za-z]+):?\s*(.*)$/.exec(line);
    if (item) {
      const value = unquote(item[2]!);
      steps.push({ command: item[1]!, value: line.includes(':') && value === '' ? {} : value });
      continue;
    }
    const nested = /^\s+([A-Za-z]+):\s*(.*)$/.exec(line);
    const last = steps[steps.length - 1];
    if (nested && last && typeof last.value === 'object') last.value[nested[1]!] = unquote(nested[2]!);
    else throw new Error(`Unreadable line in the flow: ${line}`);
  }
  return { header, steps };
}

/** The texts and ids a step looks for on screen. */
function targetsOf(step: Step): { kind: 'text' | 'id'; value: string }[] {
  if (!['tapOn', 'assertVisible', 'scrollUntilVisible', 'extendedWaitUntil'].includes(step.command)) return [];
  if (typeof step.value === 'string') return [{ kind: 'text', value: step.value }];
  const out: { kind: 'text' | 'id'; value: string }[] = [];
  for (const [key, value] of Object.entries(step.value)) {
    if (key === 'text' || key === 'element' || (key === 'visible' && step.command === 'extendedWaitUntil')) out.push({ kind: 'text', value });
    if (key === 'id') out.push({ kind: 'id', value });
  }
  return out;
}

const flowText = readFileSync(join(root, '.maestro', 'main-flow.yaml'), 'utf8');
const flow = readFlow(flowText);
const source = collectSourceText();

describe('Maestro flow', () => {
  it('T-CI-012: starts clean, uses only text and ids that exist in src, runs the seven actions in order and names screenshots with MODE', () => {
    // The parser reads the flow.
    expect(flow.steps.length).toBeGreaterThan(20);

    // Started from an empty app, for the app in app.json.
    const appJson = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')) as { expo: { android: { package: string } } };
    expect(flow.header['appId']).toBe(appJson.expo.android.package);
    expect(flow.steps[0]).toEqual({ command: 'launchApp', value: { clearState: 'true' } });

    // Every selector exists in src.
    // Text typed earlier in the flow (the building name) is data, so it may also be looked for.
    const missing: string[] = [];
    const typedBefore = new Set<string>();
    for (const step of flow.steps) {
      for (const target of targetsOf(step)) {
        const text = literalOf(target.value);
        const known = typedBefore.has(text.toLowerCase());
        // android:id/button1 is the confirm button of an Android dialog. It comes from the platform,
        // not from src, so it is the only id that is allowed without being in src.
        const platformId = target.kind === 'id' && text === 'android:id/button1';
        if (platformId) continue;
        if (target.kind === 'id' ? !source.exact.has(text.toLowerCase()) : !known && !inSource(text, source)) {
          missing.push(`${step.command} ${target.kind} "${text}"`);
        }
      }
      if (step.command === 'inputText' && typeof step.value === 'string') typedBefore.add(step.value.toLowerCase());
    }
    expect(missing).toEqual([]);

    // Typed text goes into a labelled field that was tapped just before.
    const fieldLabels = new Set(
      walk(join(root, 'src')).flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/<TextField[^>]*?\blabel="([^"]+)"/gs)].map((match) => match[1]!.toLowerCase()),
      ),
    );
    expect(fieldLabels.has('filter buildings')).toBe(true);
    let lastTap: string | null = null;
    for (const step of flow.steps) {
      if (step.command === 'tapOn') lastTap = typeof step.value === 'string' ? literalOf(step.value) : null;
      if (step.command === 'inputText') {
        expect({ typedInto: lastTap, labelled: fieldLabels.has((lastTap ?? '').toLowerCase()) }).toEqual({
          typedInto: lastTap,
          labelled: true,
        });
        expect(step.value).not.toBe('');
      }
    }

    // The building is added by tapping the "Add <name>" action for the name that was typed.
    const typed = flow.steps.find((step) => step.command === 'inputText' && lastTapBefore(step) === 'Filter buildings');
    expect(typed).toBeDefined();
    const addAction = `Add ${String(typed?.value)}`;

    // The seven actions, in order.
    const order = [
      ['add a building', tapIndex(addAction)],
      ['choose a level', tapIndex('Choose level')],
      ['enter a lot', inputAfterTap('Lot number')],
      ['save', tapIndex('Save')],
      ['edit', visibleIndex('Edit parking')],
      ['delete', visibleIndex('Delete this parking?')],
      ['set Home', tapIndex('Set as Home')],
      ['delete all my data', tapIndex('Delete all my data')],
      ['confirm delete all', tapIndex('Delete everything')],
    ] as const;
    expect(order.filter(([, index]) => index < 0).map(([name]) => name)).toEqual([]);
    const indexes = order.map(([, index]) => index);
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
    expect(new Set(indexes).size).toBe(indexes.length);

    // Maestro 2.14 does not substitute ${MODE} in the flow name (CI run 52929904298 printed it as is).
    expect(flow.header['name']).toBeTruthy();
    expect(flow.header['name']).not.toContain('${');

    // The level sheet opens at "Open air" and the basements. Level 3 is below the first screen
    // (CI screenshot of the failed run), so the flow scrolls to it before tapping, and it does not
    // wait for the "Levels" heading, which is off screen at that point.
    const chooseLevel = tapIndex('Choose level');
    const tapThree = tapIndex('3');
    expect(tapThree).toBeGreaterThan(chooseLevel);
    const between = flow.steps.slice(chooseLevel + 1, tapThree);
    expect(between.some((step) => step.command === 'scrollUntilVisible' && typeof step.value === 'object' && step.value['element'] === '3')).toBe(true);
    // The row is centered, so it is not under the sheet's edge when it is tapped.
    const scroll = between.find((step) => step.command === 'scrollUntilVisible');
    expect(scroll?.value).toEqual({ element: '3', centerElement: 'true' });
    expect(flow.steps[tapThree - 1]).toBe(scroll);
    // The first row of the sheet is asserted, and it comes before the scroll.
    const openAir = visibleIndex('Open air');
    expect(openAir).toBeGreaterThan(chooseLevel);
    expect(openAir).toBeLessThan(flow.steps.indexOf(scroll!));
    expect(visibleIndex('Basement')).toBe(-1);

    // The delete dialog is confirmed by the id of its button. The form behind it also has a
    // "Delete" button, so a tap on the text would be ambiguous.
    const dialog = visibleIndex('Delete this parking?');
    const confirm = flow.steps[dialog + 1];
    expect(confirm).toEqual({ command: 'tapOn', value: { id: 'android:id/button1' } });
    const deleteTaps = flow.steps.filter((step) => step.command === 'tapOn' && step.value === 'Delete');
    expect(deleteTaps).toHaveLength(1);
    expect(flow.steps.indexOf(deleteTaps[0]!)).toBeLessThan(dialog);
    const platformIds = flow.steps.flatMap(targetsOf).filter((t) => t.kind === 'id' && !source.exact.has(t.value.toLowerCase()));
    expect(platformIds).toEqual([{ kind: 'id', value: 'android:id/button1' }]);
    expect(between.some((step) => step.command === 'assertVisible' && step.value === 'Levels')).toBe(false);

    // Screenshots carry the mode, so the light and dark runs keep separate files.
    const shots = flow.steps.filter((step) => step.command === 'takeScreenshot');
    expect(shots.length).toBeGreaterThanOrEqual(4);
    for (const shot of shots) expect(String(shot.value)).toContain('${MODE}');
    expect(new Set(shots.map((shot) => shot.value)).size).toBe(shots.length);
  });
});

describe('Maestro flow first wait', () => {
  it('T-CI-021: waits up to 90 seconds for the empty list right after launchApp, then asserts both texts', () => {
    expect(flow.steps[0]?.command).toBe('launchApp');
    expect(flow.steps[1]).toEqual({ command: 'extendedWaitUntil', value: { visible: 'No parking saved yet.', timeout: '90000' } });
    expect(flow.steps[2]).toEqual({ command: 'assertVisible', value: 'Parking' });
    expect(flow.steps[3]).toEqual({ command: 'assertVisible', value: 'No parking saved yet.' });
  });
});

function lastTapBefore(target: Step): string | null {
  let last: string | null = null;
  for (const step of flow.steps) {
    if (step === target) return last;
    if (step.command === 'tapOn' && typeof step.value === 'string') last = literalOf(step.value);
  }
  return last;
}

function tapIndex(text: string): number {
  return flow.steps.findIndex((step) => step.command === 'tapOn' && typeof step.value === 'string' && literalOf(step.value).toLowerCase() === text.toLowerCase());
}

function visibleIndex(text: string): number {
  return flow.steps.findIndex(
    (step) => step.command === 'assertVisible' && typeof step.value === 'string' && literalOf(step.value).toLowerCase() === text.toLowerCase(),
  );
}

function inputAfterTap(field: string): number {
  const tap = tapIndex(field);
  return tap >= 0 && flow.steps[tap + 1]?.command === 'inputText' ? tap + 1 : -1;
}

describe('device-check workflow', () => {
  const workflow = readFileSync(join(root, '.github', 'workflows', 'device-check.yml'), 'utf8');
  const scriptPath = join(root, 'scripts', 'device-check.sh');
  const deviceScript = existsSync(scriptPath) ? readFileSync(scriptPath, 'utf8') : '';

  it('T-CI-013: runs on pull_request and workflow_dispatch, uploads screenshots always and keeps the Gradle result', () => {
    expect(workflow).toMatch(/^on:\n\s+pull_request:/m);
    expect(workflow).toMatch(/^\s+workflow_dispatch:/m);
    expect(workflow).toMatch(/^name: Device check$/m);
    expect(workflow).toMatch(/^permissions:\s*\n\s+contents:\s*read\b/m);

    // Not a required check: no list of required checks in the repository names it.
    for (const file of ['.github/dependabot.yml', '.github/workflows/ci.yml']) {
      expect(readFileSync(join(root, file), 'utf8')).not.toMatch(/device-check/i);
    }
    expect(existsSync(join(root, '.github', 'rulesets'))).toBe(false);

    // Light and dark runs, then screenshots uploaded even after a failure.
    // The modes are run by scripts/device-check.sh, which the emulator step starts.
    expect(deviceScript).toMatch(/uimode night no[\s\S]*-e MODE="\$mode"/);
    expect(deviceScript).toMatch(/uimode night yes[\s\S]*-e MODE="\$mode"/);
    expect(deviceScript).toMatch(/for mode in light dark/);
    expect(workflow).toMatch(/if: always\(\)[^\n]*\n\s+with:\n\s+name: device-check-screenshots\n\s+path: screenshots/);

    // The Gradle step keeps its exit code, shows the error and uploads the log.
    expect(workflow).toContain('./gradlew assembleRelease');
    expect(workflow).toMatch(/code=\$\?/);
    expect(workflow).toContain('What went wrong');
    expect(workflow).toContain('::error');
    expect(workflow).toMatch(/exit "\$code"/);
    expect(workflow).toMatch(/if: always\(\)[^\n]*\n\s+with:\n\s+name: [\w-]*gradle-log\n\s+path: gradle-build\.log/);
    expect(workflow).not.toMatch(/\benv\b\s*(\||$)|\bprintenv\b|\bset -x\b/m);
  });

  it('T-CI-015: the Gradle output is shown live through tee and the exit code still comes from Gradle', () => {
    expect(workflow).toMatch(/set -o pipefail/);
    expect(workflow).toMatch(/\.\/gradlew assembleRelease[^\n]*2>&1 \| tee "\$LOG"/);
    expect(workflow).not.toMatch(/\.\/gradlew assembleRelease[^\n]*> "\$LOG"/);
  });
  it('T-CI-017: the Android command-line tools are updated before the emulator step', () => {
    const update = workflow.indexOf('- name: Update the Android command-line tools');
    const emulator = workflow.indexOf('reactivecircus/android-emulator-runner');
    expect(update).toBeGreaterThan(-1);
    expect(emulator).toBeGreaterThan(update);
    const step = workflow.slice(update, emulator);
    expect(step).toContain('cmdline-tools;19.0');
    expect(step).toContain('cmdline-tools;latest');
    expect(step).toContain('avdmanager');
    expect(step).toContain('GITHUB_PATH');
    // These are string checks. The real proof that the tools work is that the emulator starts in CI.
    // The new "latest" is the Android CLI and reports 1.1.x, so the step compares no sdkmanager version.
    expect(step).toContain('"$T/latest/bin/sdkmanager" --version');
    expect(step).toContain('df -h /');
    expect(step).toContain('test -x "$T/19.0/bin/avdmanager"');
    expect(step).not.toMatch(/sort -V/);
    expect(step).not.toMatch(/\bBEFORE=|\bAFTER=/);
    expect(step).not.toMatch(/\bV="\$\(/);
    expect(step).not.toMatch(/older than|did not take effect|still \$/);
    expect(step).not.toMatch(/\[ "[^\]]*" (?:!=|-lt|-ge|-gt|-le) [^\]]*\]/);
  });

  it('T-CI-019: the emulator uses the Nexus 4 profile and scripts/device-check.sh, Maestro analytics are off for the job, and there is no retry', () => {
    const emulator = workflow.slice(workflow.indexOf('reactivecircus/android-emulator-runner'));
    expect(emulator).toMatch(/with:\n(?:\s+[\w-]+: [^\n]*\n)*?\s+profile: Nexus 4\n/);
    expect(emulator).toMatch(/\n\s+cores: 4\n/);
    expect(emulator).toMatch(/\n\s+ram-size: 4096M\n/);
    expect(emulator).toMatch(/\n\s+disable-animations: true\n/);
    expect(emulator).toMatch(/\n\s+script: bash scripts\/device-check\.sh\n/);
    // No adb or maestro command stays inline in the workflow.
    expect(emulator).not.toMatch(/^\s+(?:adb|maestro) /m);
    const job = workflow.slice(workflow.indexOf('\n  device-check:'));
    const header = job.slice(0, job.indexOf('    steps:'));
    expect(header).toMatch(/\n    env:\n(?:\s+\w+: [^\n]*\n)*?\s+MAESTRO_CLI_NO_ANALYTICS: "1"\n/);
    expect(workflow).not.toContain('continue-on-error');
    expect(workflow).not.toMatch(/nick-fields\/retry|wretry|retry-action|max_attempts/i);
  });

  it('T-CI-020: the script hides system error dialogs before the first maestro test and checks the first start', () => {
    // The inline waits for sys.boot_completed, the package manager and the home key no longer exist.
    // The emulator action waits for boot itself before it runs the script, so the script is checked
    // for what it does now: the dialog setting, the first start and a log that is cleared per run.
    expect(deviceScript).not.toBe('');
    const first = deviceScript.indexOf('maestro test');
    expect(first).toBeGreaterThan(-1);
    const before = deviceScript.slice(0, first);
    expect(before).toMatch(/settings put global hide_error_dialogs 1/);
    expect(before).toMatch(/adb shell am start -W /);
    expect(before).toMatch(/pidof/);
    expect(deviceScript).toMatch(/adb logcat -c\n(?:[^\n]*\n)*?\s+maestro test/);
    expect(deviceScript).toMatch(/adb logcat -c\nadb shell am start -W/);
    expect(workflow).toContain('reactivecircus/android-emulator-runner');
    expect(workflow).not.toContain('continue-on-error');
    expect(deviceScript).not.toContain('continue-on-error');
    expect(deviceScript).not.toMatch(/\|\| true\b/);
  });

  it('T-CI-018: the device check stays optional, has no continue-on-error and keeps its screenshots', () => {
    expect(workflow).not.toContain('continue-on-error');
    expect(workflow).toMatch(/^on:\n\s+pull_request:/m);
    expect(workflow).toMatch(/name: device-check-screenshots/);
    for (const file of ['.github/dependabot.yml', '.github/workflows/ci.yml']) {
      expect(readFileSync(join(root, file), 'utf8')).not.toMatch(/device-check/i);
    }
    expect(existsSync(join(root, '.github', 'rulesets'))).toBe(false);
  });

  it('T-CI-022: the script runs light and dark in a loop, keeps going after a failure and ends with the failure flag', () => {
    expect(deviceScript).not.toBe('');
    const loop = /for mode in light dark; do\n([\s\S]*?)\ndone\n/.exec(deviceScript);
    expect(loop).not.toBeNull();
    const body = loop![1]!;
    expect(body).toContain('maestro test');
    expect(body).toMatch(/\|\| \{[\s\S]*failed=1[\s\S]*\}/);
    expect(body).not.toMatch(/\bexit\b|\bbreak\b|\breturn\b/);
    expect(deviceScript).not.toMatch(/^\s*set -[a-z]*e/m);
    expect(deviceScript.trimEnd().split('\n').pop()).toBe('exit "$failed"');
  });

  it('T-CI-022: each mode clears the open app and waits 5 seconds before the flow starts it', () => {
    expect(deviceScript).toMatch(/adb shell pm clear "\$APP" \|\| failed=1\n\s+sleep 5\n\s+maestro test/);
  });

  it('T-CI-023: the script is strict about unset names, saves three device logs and stops when the install fails', () => {
    expect(deviceScript).toMatch(/^set -uo pipefail$/m);
    expect(deviceScript).toContain('adb install parking-log-test.apk || exit 1');
    expect(deviceScript).toContain('first-start-logcat.txt');
    expect(deviceScript).toMatch(/adb logcat -d > "\$OUT\/first-start-logcat\.txt"/);
    expect(deviceScript).toMatch(/adb logcat -d > "\$OUT\/\$mode-logcat\.txt"/);
    expect(deviceScript).toMatch(/OUT="screenshots"/);
    expect(statSync(scriptPath).mode & 0o111).not.toBe(0);
    expect(spawnSync('bash', ['-n', scriptPath]).status).toBe(0);
  });

  describe('the script with stand-in adb and maestro', () => {
    let dir = '';
    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'device-check-'));
      const bin = join(dir, 'bin');
      mkdirSync(bin);
      const tool = (name: string, body: string) => {
        writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`);
        chmodSync(join(bin, name), 0o755);
      };
      tool('sleep', 'exit 0');
      tool(
        'adb',
        [
          'echo "adb $*" >> "$FAKE_CALLS"',
          'case "$1" in',
          '  install) [ -n "${FAKE_INSTALL_FAIL:-}" ] && exit 1 ;;',
          '  logcat) [ "$2" = "-d" ] && echo "device log" ;;',
          '  shell) [ "$2" = "pidof" ] && [ -z "${FAKE_NO_APP:-}" ] && echo "1234" ;;',
          'esac',
          'exit 0',
        ].join('\n'),
      );
      tool(
        'maestro',
        ['echo "maestro $*" >> "$FAKE_CALLS"', 'case "$*" in *"MODE=${FAKE_FAIL_MODE:-none}"*) exit 1 ;; esac', 'exit 0'].join('\n'),
      );
    });
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    function run(env: Record<string, string>) {
      const result = spawnSync('bash', [scriptPath], {
        cwd: dir,
        encoding: 'utf8',
        env: { NODE_ENV: 'test', PATH: `${join(dir, 'bin')}:/usr/bin:/bin`, FAKE_CALLS: join(dir, 'calls.txt'), ...env },
      });
      const calls = existsSync(join(dir, 'calls.txt')) ? readFileSync(join(dir, 'calls.txt'), 'utf8') : '';
      return { status: result.status, stdout: result.stdout, calls };
    }

    it('T-CI-024: exits 0 when everything passes, runs both modes and saves three logs', () => {
      const result = run({});
      expect(result.status).toBe(0);
      expect(result.calls).toContain('MODE=light');
      expect(result.calls).toContain('MODE=dark');
      const steps = result.calls.split('\n').filter((line) => /pm clear|^maestro/.test(line));
      expect(steps.map((line) => (line.startsWith('maestro') ? 'flow' : line))).toEqual([
        'adb shell pm clear io.github.jewkoh.parkinglog',
        'flow',
        'adb shell pm clear io.github.jewkoh.parkinglog',
        'flow',
      ]);
      for (const name of ['first-start', 'light', 'dark']) {
        expect(existsSync(join(dir, 'screenshots', `${name}-logcat.txt`))).toBe(true);
      }
    });

    it('T-CI-024: still runs dark and exits 1 when light fails', () => {
      const result = run({ FAKE_FAIL_MODE: 'light' });
      expect(result.status).toBe(1);
      expect(result.calls).toContain('MODE=light');
      expect(result.calls).toContain('MODE=dark');
      expect(result.stdout).toContain('::error::The flow failed in light mode.');
    });

    it('T-CI-024: exits 1 and prints an error annotation when the app is not running after the first start', () => {
      const result = run({ FAKE_NO_APP: '1' });
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('::error::The app is not running after its first start');
      expect(existsSync(join(dir, 'screenshots', 'first-start-logcat.txt'))).toBe(true);
    });

    it('T-CI-024: exits 1 without running a flow when the install fails', () => {
      const result = run({ FAKE_INSTALL_FAIL: '1' });
      expect(result.status).toBe(1);
      expect(result.calls).not.toContain('maestro');
    });
  });
});
