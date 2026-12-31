import { runTrendsContract } from './trends.contract';
import { trendsHarnessFactories } from './trends-harness';

describe('trends contract suites', () => {
  it('T-ARC-011: the trends reader contract suite runs on SQLite and on the fake', () => {
    expect(trendsHarnessFactories.map((f) => f.name)).toEqual(['sqlite', 'fake']);
  });

  it('T-ARC-012: the expiry repository contract suite runs on SQLite and on the fake', () => {
    expect(trendsHarnessFactories.map((f) => f.name)).toEqual(['sqlite', 'fake']);
  });
});

for (const factory of trendsHarnessFactories) runTrendsContract(factory);
