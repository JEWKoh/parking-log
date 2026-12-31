import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const flow = readFileSync(join(__dirname, '../../.maestro/main-flow.yaml'), 'utf8');

describe('Maestro flow in Part 3', () => {
  it('T-CI-030: the flow opens the Trends tab, sees the 4 weeks switch, taps 8 weeks and sees the usual-level section', () => {
    const lines = flow.split('\n').map((line) => line.trim());
    const at = (needle: string, from = 0): number => lines.findIndex((line, i) => i >= from && line === needle);

    const open = at('- tapOn: "Trends"');
    expect(open).toBeGreaterThan(0);
    const four = at('- assertVisible: "4 weeks"', open);
    expect(four).toBeGreaterThan(open);
    const eight = at('- tapOn: "8 weeks"', four);
    expect(eight).toBeGreaterThan(four);
    expect(at('- assertVisible: "Where you usually park"', eight)).toBeGreaterThan(eight);
    expect(lines.findIndex((line, i) => i > open && line.startsWith('- takeScreenshot: screenshots/${MODE}-'))).toBeGreaterThan(open);
  });
});
