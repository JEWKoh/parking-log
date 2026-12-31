import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export interface LintCase {
  code: string;
  /** Path the snippet pretends to have, relative to the repository root. */
  path: string;
}

interface CaseResult {
  parseError: string | null;
  errors: string[];
}

/**
 * Lints snippets with the repository's own ESLint config in a separate Node process.
 * Returns the error messages of each snippet. Import-resolution errors are ignored because the
 * examples import modules that may not exist. A snippet that does not parse throws.
 */
export function lintCases(cases: LintCase[]): string[][] {
  const run = spawnSync(process.execPath, [join(__dirname, 'run-eslint.cjs')], {
    input: JSON.stringify(cases),
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  if (run.status !== 0) throw new Error(`ESLint could not run: ${run.stderr}`);
  const results = JSON.parse(run.stdout) as CaseResult[];
  return results.map((result, index) => {
    if (result.parseError) throw new Error(`Example ${index} does not parse: ${result.parseError}`);
    return result.errors;
  });
}
