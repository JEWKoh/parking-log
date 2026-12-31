import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import makeConfig from '../../app.config';
import appJson from '../../app.json';

describe('Part 3 configuration', () => {
  it('T-SEC-055: Part 3 adds no permission and no package, and no chart library', () => {
    const config = makeConfig({ config: appJson.expo as never });
    expect([...(config.android?.permissions ?? [])].sort()).toEqual(['android.permission.CAMERA', 'android.permission.WRITE_EXTERNAL_STORAGE']);

    const pkg = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(Object.keys(pkg.dependencies).sort()).toEqual([
      'expo',
      'expo-build-properties',
      'expo-constants',
      'expo-crypto',
      'expo-file-system',
      'expo-image-manipulator',
      'expo-image-picker',
      'expo-linking',
      'expo-media-library',
      'expo-router',
      'expo-splash-screen',
      'expo-sqlite',
      'expo-status-bar',
      'expo-system-ui',
      'react',
      'react-native',
      'react-native-gesture-handler',
      'react-native-reanimated',
      'react-native-safe-area-context',
      'react-native-screens',
      'react-native-worklets',
    ]);
    const all = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.devDependencies)];
    expect(all.filter((name) => /chart|victory|skia|echarts|plot|react-native-svg|(^|[-/])d3([-/]|$)/i.test(name))).toEqual([]);
  });
});
