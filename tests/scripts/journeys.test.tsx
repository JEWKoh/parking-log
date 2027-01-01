import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { addDays, formatDisplayDate, toLocalDate } from '@/shared/date';

import { readFlow, replay } from '../helpers/maestro';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

const root = join(__dirname, '..', '..');
const maestro = join(root, '.maestro');
const yamlIn = (folder: string) => readdirSync(join(maestro, folder)).filter((name) => name.endsWith('.yaml')).sort().map((name) => `${folder}/${name}`);
const functional = ['main-flow.yaml', ...yamlIn('functional')];
const technical = yamlIn('technical');
const today = toLocalDate(new Date());
const env = { MODE: 'light', TODAY: formatDisplayDate(today), YESTERDAY: formatDisplayDate(addDays(today, -1)) };

describe('end-to-end flows', () => {
  let dir = '';
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'journeys-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const makeData = () => spawnSync('node', [join(root, 'scripts', 'make-device-data.mjs'), dir, today], { encoding: 'utf8' });

  for (const file of [...functional, ...technical]) {
    it(`T-CI-035: ${file} fits the real screens from its first step to its last`, async () => {
      const databasePath = join(dir, 'parking-log.db');
      // What scripts/device-journeys.sh prepares before the flow.
      const seed = { 'technical/old-data.yaml': 'old.db', 'technical/many-records.yaml': 'many.db' }[file];
      if (seed) {
        expect(makeData().status).toBe(0);
        copyFileSync(join(dir, seed), databasePath);
      }
      if (file === 'technical/restored.yaml') await replay(join(maestro, 'shared/before-backup.yaml'), { databasePath, env });
      expect(await replay(join(maestro, file), { databasePath, env })).toBeGreaterThan(2);
    });
  }

  it('T-CI-036: the replay fails at a text that is not shown, a control that does not exist and a tap that fits two controls', async () => {
    const start = 'appId: x\n---\n- launchApp:\n    clearState: true\n';
    const attempt = (steps: string) => {
      const path = join(dir, 'sample.yaml');
      writeFileSync(path, start + steps);
      return replay(path, { databasePath: join(dir, 'parking-log.db') });
    };
    await expect(attempt('- assertVisible: "No parking saved yet."\n')).resolves.toBe(2);
    await expect(attempt('- assertVisible: "Welcome"\n')).rejects.toThrow('"Welcome" is not on the screen');
    await expect(attempt('- assertNotVisible: "Add parking"\n')).rejects.toThrow('"Add parking" is still on the screen');
    await expect(attempt('- tapOn: "Export"\n')).rejects.toThrow('"Export" fits 0 controls');
    await expect(attempt('- tapOn: "Parking|Trends"\n')).rejects.toThrow('fits 2 controls');
    await expect(attempt('- swipe: "left"\n')).rejects.toThrow('The command is not known here');
  });

  it('T-CI-037: every journey of UIUX.md has one flow, every flow has its own T-ID and nothing waits for a fixed time', () => {
    const idOf = (file: string) => /^(T-[A-Z]{3}-\d{3}): \S/.exec(readFlow(join(maestro, file)).header['name'] ?? '')?.[1];
    const journeyFlows = functional.map(idOf);
    const deviceFlows = technical.map(idOf);
    for (const id of journeyFlows) expect(id).toMatch(/^T-JNY-/);
    for (const id of deviceFlows) expect(id).toMatch(/^T-DEV-/);
    expect(new Set([...journeyFlows, ...deviceFlows]).size).toBe(functional.length + technical.length);

    const section = readFileSync(join(root, 'UIUX.md'), 'utf8').split(/^## 10\. /m)[1]!.split(/^## /m)[0]!;
    const journeys = section.split(/^### /m).slice(1);
    expect(journeys.map((text) => /T-JNY-\d{3}/.exec(text)?.[0]).sort()).toEqual([...journeyFlows].sort());
    for (const text of journeys) for (const part of ['Goal', 'Steps', 'Can go wrong', 'Test']) expect(text).toContain(`**${part}:**`);

    for (const file of [...functional, ...technical, ...yamlIn('shared')]) {
      expect(readFileSync(join(maestro, file), 'utf8')).not.toMatch(/^\s*- (?:waitForAnimationToEnd|swipe|evalScript|runScript|retry)\b|\bpoint:/m);
    }
  });

  it('T-CI-039: the device data holds the first tables with old records, and 600 parkings with 300 photos in the newest tables', () => {
    expect(makeData().status).toBe(0);
    const read = (name: string, sql: string) => {
      const db = new DatabaseSync(join(dir, name));
      const row = Object.values(db.prepare(sql).get() as Record<string, unknown>)[0];
      db.close();
      return row;
    };
    expect(read('old.db', 'PRAGMA user_version')).toBe(1);
    expect(read('old.db', `SELECT count(*) FROM parking WHERE parked_on < '${addDays(today, -60)}'`)).toBe(5);
    expect(read('many.db', 'SELECT count(*) FROM parking')).toBe(600);
    expect(read('many.db', `SELECT count(*) FROM parking WHERE parked_on < '${addDays(today, -60)}'`)).toBe(0);
    expect(read('many.db', `SELECT count(*) FROM parking_photo WHERE added_on >= '${addDays(today, -30)}'`)).toBe(300);
    expect(readFileSync(join(dir, 'photos.txt'), 'utf8').trim().split('\n')).toHaveLength(300);
    expect(spawnSync('node', [join(root, 'scripts', 'make-device-data.mjs')]).status).toBe(1);
  });

  describe('scripts/device-journeys.sh with stand-in adb and maestro', () => {
    function run(extra: Record<string, string> = {}) {
      const bin = join(dir, 'bin');
      mkdirSync(bin);
      const tool = (name: string, lines: string[]) => {
        writeFileSync(join(bin, name), `#!/bin/bash\n${lines.join('\n')}\n`);
        chmodSync(join(bin, name), 0o755);
      };
      tool('sleep', ['exit 0']);
      tool('node', [`exec "${process.execPath}" "$@"`]);
      tool('adb', [
        'echo "adb $*" >> "$FAKE_CALLS"',
        'case "$*" in',
        '  install*) [ -n "${FAKE_INSTALL_FAIL:-}" ] && exit 1 ;;',
        '  "shell date"*) echo "2027-01-01" ;;',
        '  "shell wm size") echo "Physical size: 768x1280" ;;',
        '  "shell stat"*) echo "u0_a99" ;;',
        '  "shell am start"*) printf "Status: ok\\nTotalTime: 812\\n" ;;',
        '  "shell bmgr backupnow"*) echo "Package io.github.jewkoh.parkinglog with result: ${FAKE_BACKUP:-Success}" ;;',
        'esac',
        'exit 0',
      ]);
      tool('maestro', [
        'echo "maestro $*" >> "$FAKE_CALLS"',
        'for flow; do :; done',
        // The head of a PNG: 1280 x 768, or 768 x 1280 when the screen did not turn.
        'if [ "$(basename "$flow")" = "landscape.yaml" ]; then for last in "$@"; do [ "$before" = "--test-output-dir" ] && mkdir -p "$last" && printf "\\211PNG\\r\\n\\032\\n\\0\\0\\0\\015IHDR${FAKE_SIZE:-\\0\\0\\005\\0\\0\\0\\003\\0}" > "$last/landscape-list.png"; before="$last"; done; fi',
        'while [ $# -gt 1 ]; do [ "$1" = "--output" ] && report="$2"; [ "$1" = "--test-output-dir" ] && mkdir -p "$2/T-JNY-007: name" && echo x > "$2/T-JNY-007: name/commands.json"; shift; done',
        'if [ "$(basename "$1")" = "${FAKE_FAIL:-none}" ]; then echo "<testsuite><failure>Assertion is false: X is visible</failure></testsuite>" > "$report"; exit 1; fi',
        'exit 0',
      ]);
      const work = join(dir, 'work');
      mkdirSync(work);
      for (const name of ['.maestro', 'scripts', 'src', 'assets']) spawnSync('ln', ['-s', join(root, name), join(work, name)]);
      const result = spawnSync('bash', ['scripts/device-journeys.sh'], {
        cwd: work,
        encoding: 'utf8',
        env: { NODE_ENV: 'test', PATH: `${bin}:/usr/bin:/bin`, FAKE_CALLS: join(dir, 'calls.txt'), ...extra },
      });
      const calls = readFileSync(join(dir, 'calls.txt'), 'utf8').split('\n');
      const flows = calls.filter((line) => line.startsWith('maestro')).map((line) => line.split(' ').at(-1)!);
      return { work, status: result.status, stdout: result.stdout, calls, flows, logs: (name: string) => existsSync(join(work, 'screenshots', `${name}-logcat.txt`)) };
    }

    it('T-CI-038: runs every flow once with the dates of the emulator, resets the screen and passes', () => {
      const result = run();
      expect(result.stdout).not.toContain('::error');
      expect(result.status).toBe(0);
      const expected = [...functional.slice(1), ...technical].map((file) => basename(file)).sort();
      expect(result.flows.map((file) => basename(file)).filter((name) => name !== 'before-backup.yaml').sort()).toEqual(expected);
      expect(result.calls.find((line) => line.endsWith('yesterday.yaml'))).toContain('TODAY=Fri 1 Jan 2027 -e YESTERDAY=Thu 31 Dec 2026');
      expect(result.stdout).toContain('812 ms');
      const at = (text: string) => result.calls.findIndex((line) => line.includes(text));
      expect(at('wm density 384')).toBeLessThan(at('small-screen.yaml'));
      expect(at('small-screen.yaml')).toBeLessThan(at('wm density reset'));
      expect(at('font_scale 2.0')).toBeLessThan(at('font_scale 1.0'));
      expect(at('user_rotation 1')).toBeLessThan(at('landscape.yaml'));
      expect(at('wm user-rotation lock 1')).toBeLessThan(at('landscape.yaml'));
      expect(at('landscape.yaml')).toBeLessThan(at('wm user-rotation lock 0'));
      expect(at('landscape.yaml')).toBeLessThan(at('wm fixed-to-user-rotation default'));
      expect(at('landscape.yaml')).toBeLessThan(at('user_rotation 0'));
      expect(at('old.db')).toBeLessThan(at('old-data.yaml'));
      expect(at('backupnow')).toBeLessThan(at('adb uninstall'));
      expect(at('adb uninstall')).toBeLessThan(at('restored.yaml'));
      for (const file of expected) expect(result.logs(basename(file, '.yaml'))).toBe(true);
      const paths = readdirSync(join(result.work, 'screenshots'), { recursive: true }).map(String);
      expect(paths.some((path) => path.endsWith('T-JNY-007- name/commands.json'))).toBe(true);
      expect(paths.filter((path) => path.includes(':'))).toEqual([]);
    });

    it('T-CI-038: a failed flow is named with its failed step, the others still run and the script fails', () => {
      const all = functional.length - 1 + technical.length;
      const result = run({ FAKE_FAIL: 'zones.yaml' });
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('::error title=zones::Assertion is false: X is visible');
      expect(result.stdout).toContain(`${all - 1} passed, 1 problems`);
      expect(readdirSync(join(result.work, 'screenshots'), { recursive: true }).map(String).filter((path) => path.includes(':'))).toEqual([]);
      expect(result.flows.filter((file) => !file.endsWith('before-backup.yaml'))).toHaveLength(all);
    });

    it('T-CI-038: a landscape flow whose pictures are in portrait is a failure, although the flow passed', () => {
      const result = run({ FAKE_SIZE: '\\0\\0\\003\\0\\0\\0\\005\\0' });
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('::error title=landscape::The screen was not in landscape');
      expect(result.calls.some((line) => line.includes('wm user-rotation lock 0'))).toBe(true);
    });

    it('T-CI-038: a backup that is refused is a failure', () => {
      const backup = run({ FAKE_BACKUP: 'Transport rejected package' });
      expect(backup.status).toBe(1);
      expect(backup.stdout).toContain('::error title=restored::The backup did not report success');
    });

    it('T-CI-038: an install that fails stops the script before the first flow', () => {
      const result = run({ FAKE_INSTALL_FAIL: '1' });
      expect(result.status).toBe(1);
      expect(result.flows).toEqual([]);
    });
  });

  it('T-CI-040: the workflow runs the journeys on a second emulator, also after a failure of the first, with no retry', () => {
    const workflow = readFileSync(join(root, '.github', 'workflows', 'device-check.yml'), 'utf8');
    const steps = workflow.split(/^ {6}- /m).filter((step) => step.includes('reactivecircus/android-emulator-runner@'));
    expect(steps).toHaveLength(2);
    expect(steps[0]).toContain('script: bash scripts/device-check.sh\n');
    expect(steps[1]).toContain('script: bash scripts/device-journeys.sh\n');
    expect(steps[1]).toContain("if: ${{ !cancelled() && hashFiles('parking-log-test.apk') != '' }}");
    const settings = (step: string) => /with:\n([\s\S]*?)\n\s+(?:#|script:)/.exec(step)![1]!.trim();
    expect(settings(steps[1]!)).toBe(settings(steps[0]!));
    expect(workflow.indexOf('device-journeys.sh')).toBeLessThan(workflow.indexOf('name: device-check-screenshots'));
  });
});
