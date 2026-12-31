/** Version range helpers for the Expo native module check. Handles the exact, ~ and ^ forms Expo uses. */

type Triple = [number, number, number];

function parse(version: string): Triple | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function compare(a: Triple, b: Triple): number {
  for (let i = 0; i < 3; i += 1) {
    if (a[i]! !== b[i]!) return a[i]! < b[i]! ? -1 : 1;
  }
  return 0;
}

/** True when version (plain x.y.z) is inside range (x.y.z, ~x.y.z or ^x.y.z). Anything else is false. */
export function satisfies(version: string, range: string): boolean {
  const actual = parse(version);
  if (!actual) return false;
  const operator = range.startsWith('~') || range.startsWith('^') ? range[0] : '';
  const base = parse(operator ? range.slice(1) : range);
  if (!base) return false;
  if (operator === '') return compare(actual, base) === 0;
  if (compare(actual, base) < 0) return false;
  let upper: Triple;
  if (operator === '~') upper = [base[0], base[1] + 1, 0];
  else if (base[0] > 0) upper = [base[0] + 1, 0, 0];
  else if (base[1] > 0) upper = [0, base[1] + 1, 0];
  else upper = [0, 0, base[2] + 1];
  return compare(actual, upper) < 0;
}

export interface LockFile {
  packages: Record<string, { version?: string }>;
}

/** Lists every package path in the lock (any depth) whose version is outside the range Expo lists. */
export function findMismatches(lock: LockFile, bundled: Record<string, string>): string[] {
  const problems: string[] = [];
  for (const [path, entry] of Object.entries(lock.packages)) {
    const match = /(?:^|\/)node_modules\/((?:@[^/]+\/)?[^/]+)$/.exec(path);
    const name = match?.[1];
    if (!name || !entry.version || !Object.prototype.hasOwnProperty.call(bundled, name)) continue;
    const range = bundled[name]!;
    if (!satisfies(entry.version, range)) problems.push(`${path} is ${entry.version}, Expo wants ${range}`);
  }
  return problems;
}
