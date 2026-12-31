import { lintCases } from './helpers';

jest.setTimeout(120_000);

const TRENDS = 'src/features/trends/service.ts';

describe('trends module borders', () => {
  it('T-ARC-010: the trends module imports no other feature module, not even through its index, and may use src/shared', () => {
    const results = lintCases([
      { code: "import { createSqliteParkingRepository } from '@/features/parking';\nexport const make = createSqliteParkingRepository;\n", path: TRENDS },
      { code: "import type { ParkingRepository } from '@/features/parking';\nexport type Repo = ParkingRepository;\n", path: TRENDS },
      { code: "import { createBuildingService } from '../buildings';\nexport const make = createBuildingService;\n", path: TRENDS },
      { code: "import { createFilePhotoStore } from '@/features/photos';\nexport const make = createFilePhotoStore;\n", path: 'src/features/trends/sqlite-reader.ts' },
      { code: "import { addDays } from '@/shared/date';\nexport const next = addDays;\n", path: TRENDS },
      { code: "import { rank } from './rules';\nexport const first = rank;\n", path: TRENDS },
    ]);
    for (const bad of results.slice(0, 4)) expect(bad).not.toEqual([]);
    expect(results[4]).toEqual([]);
    expect(results[5]).toEqual([]);
  });

  it('T-ARC-013: Expo packages and screens fail in the trends module, and the rest of src reaches it only through its index', () => {
    const results = lintCases([
      { code: "import * as FileSystem from 'expo-file-system';\nexport const files = FileSystem;\n", path: TRENDS },
      { code: "import { StyleSheet } from 'react-native';\nexport const styles = StyleSheet;\n", path: 'src/features/trends/hooks.ts' },
      { code: "import { Trends } from '@/screens/trends';\nexport default Trends;\n", path: TRENDS },
      { code: "import { rank } from '@/features/trends/rules';\nexport default rank;\n", path: 'src/screens/trends.tsx' },
      { code: "import { createTrendsService } from '@/features/trends';\nexport default createTrendsService;\n", path: 'src/screens/trends.tsx' },
    ]);
    for (const bad of results.slice(0, 4)) expect(bad).not.toEqual([]);
    expect(results[4]).toEqual([]);
  });
});
