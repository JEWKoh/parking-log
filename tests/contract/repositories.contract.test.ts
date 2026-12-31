import { runBuildingContract } from './buildings.contract';
import { harnessFactories } from './harness';
import { runParkingContract } from './parking.contract';

describe('repository contract suites', () => {
  it('T-ARC-003: the buildings contract suite runs on SQLite and on the fake', () => {
    expect(harnessFactories.map((f) => f.name)).toEqual(['sqlite', 'fake']);
  });

  it('T-ARC-004: the parking contract suite runs on SQLite and on the fake', () => {
    expect(harnessFactories.map((f) => f.name)).toEqual(['sqlite', 'fake']);
  });
});

for (const factory of harnessFactories) {
  runBuildingContract(factory);
  runParkingContract(factory);
}
