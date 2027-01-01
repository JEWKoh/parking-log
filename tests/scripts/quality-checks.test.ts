import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');

function run(script: string, args: string[]) {
  return spawnSync('node', [join(root, 'scripts', script), ...args], { cwd: root, encoding: 'utf8' });
}

describe('quality checks', () => {
  let dir = '';
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'quality-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const FRAMEWORK = '| ID | Must | Item |\n|---|---|---|\n| L-AAA-01 | must | First |\n| L-AAA-02 | | Second |\n';
  /** Runs the lifecycle check on a small repository with these rows. */
  function lifecycle(rows: string[], ...args: string[]) {
    writeFileSync(join(dir, 'FRAMEWORK.md'), FRAMEWORK);
    mkdirSync(join(dir, 'tests'), { recursive: true });
    writeFileSync(join(dir, 'tests', 'a.test.ts'), `it('${['T-ABC', '001'].join('-')}: works', () => undefined);\n`);
    writeFileSync(join(dir, 'LIFECYCLE.md'), `| ID | Status | Proof or reason |\n|---|---|---|\n${rows.join('\n')}\n`);
    return run('check-lifecycle.mjs', ['--root', dir, ...args]);
  }
  const FIRST = '| L-AAA-01 | done | Shown by T-ABC-001 |';
  const SECOND = '| L-AAA-02 | not needed | There is no server |';

  it('T-CI-031: the lifecycle check passes on this repository and names every wrong row of a sample', () => {
    const real = run('check-lifecycle.mjs', []);
    expect({ status: real.status, stderr: real.stderr }).toEqual({ status: 0, stderr: '' });

    expect(lifecycle([FIRST, SECOND]).status).toBe(0);
    expect(lifecycle(['| L-AAA-01 | done | See `tests/a.test.ts` |', SECOND]).status).toBe(0);

    const wrong: [string[], string][] = [
      [[FIRST], 'L-AAA-02: missing'],
      [[FIRST, SECOND, SECOND], 'L-AAA-02: listed twice'],
      [[FIRST, SECOND, '| L-ZZZ-01 | done | Shown by T-ABC-001 |'], 'L-ZZZ-01: not an item'],
      [[FIRST, '| L-AAA-02 | maybe | There is no server |'], 'L-AAA-02: status "maybe"'],
      [[FIRST, '| L-AAA-02 | not needed | |'], 'L-AAA-02: the proof or reason is missing'],
      [['| L-AAA-01 | not needed | There is no server |', SECOND], 'L-AAA-01: a "must" item'],
      [['| L-AAA-01 | done | We did this carefully |', SECOND], 'L-AAA-01: done needs'],
      [['| L-AAA-01 | done | Shown by T-ABC-002 |', SECOND], 'L-AAA-01: T-ABC-002 is in no test file'],
      [['| L-AAA-01 | done | T-ABC-001 and `docs/NONE.md` |', SECOND], 'L-AAA-01: docs/NONE.md does not exist'],
    ];
    for (const [rows, message] of wrong) {
      const result = lifecycle(rows);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(message);
    }
  });

  it('T-CI-032: with --release an open "must" item fails, an open optional item does not', () => {
    const open = ['| L-AAA-01 | open | Nothing was measured |', SECOND];
    expect(lifecycle(open).status).toBe(0);
    const release = lifecycle(open, '--release');
    expect(release.status).toBe(1);
    expect(release.stderr).toContain('L-AAA-01: still open');
    expect(lifecycle([FIRST, '| L-AAA-02 | open | Nothing was measured |'], '--release').status).toBe(0);
  });

  it('T-CI-033: the licence audit passes on the lock file and names a package that is not allowed', () => {
    const real = run('licence-audit.mjs', []);
    expect({ status: real.status, stderr: real.stderr }).toEqual({ status: 0, stderr: '' });

    const audit = (info: object) => {
      const lock = join(dir, 'lock.json');
      const exceptions = join(dir, 'exceptions.json');
      writeFileSync(lock, JSON.stringify({ packages: { '': {}, 'node_modules/ok': { license: 'MIT' }, 'node_modules/tool': { version: '1.0.0', ...info } } }));
      writeFileSync(exceptions, JSON.stringify({ packages: [{ name: 'tool', licence: 'MPL-2.0', developmentOnly: true }] }));
      return run('licence-audit.mjs', [lock, exceptions]);
    };
    expect(audit({ license: '(MIT OR GPL-3.0)' }).status).toBe(0);
    expect(audit({ license: 'MPL-2.0', dev: true }).status).toBe(0);
    for (const bad of [{ license: 'GPL-3.0', dev: true }, { license: 'MIT AND GPL-3.0', dev: true }, { dev: true }, { license: 'MPL-2.0' }]) {
      const result = audit(bad);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('tool@1.0.0');
    }
  });

  it('T-CI-034: coverage has a limit for each layer and the three checks run in CI', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require('../../jest.config.js') as { coverageThreshold: Record<string, { lines: number }> };
    expect(config.coverageThreshold['./src/features/']!.lines).toBeGreaterThanOrEqual(90);
    expect(config.coverageThreshold['./src/shared/']!.lines).toBeGreaterThanOrEqual(80);
    expect(config.coverageThreshold['./src/screens/']!.lines).toBeGreaterThanOrEqual(70);

    const scripts = (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
    expect(scripts['test:coverage']).toBe('jest --coverage');
    const ci = readFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
    for (const step of ['npm run test:coverage', 'node scripts/check-lifecycle.mjs', 'node scripts/licence-audit.mjs']) {
      expect(ci).toMatch(new RegExp(`^      - run: ${step}$`, 'm'));
    }
  });
});
