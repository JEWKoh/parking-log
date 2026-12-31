/**
 * Every link from outside the app opens the first tab and nothing else. A link cannot open the
 * add or edit form, fill a field or change data (NF-SEC-04).
 */
export function redirectSystemPath(_event: { path: string; initial: boolean }): string {
  return '/';
}
