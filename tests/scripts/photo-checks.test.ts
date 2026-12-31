import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { findMismatches, satisfies, type LockFile } from '../helpers/expo-versions';

const root = join(__dirname, '..', '..');
const PACKAGE = 'com.example.parkinglog';
const PREFIX = 'android.permission.';

function manifestXml(permissions: Array<{ name: string; maxSdk?: string }>): string {
  return [
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${PACKAGE}">`,
    ...permissions.map(
      ({ name, maxSdk }) => `  <uses-permission android:name="${name}"${maxSdk ? ` android:maxSdkVersion="${maxSdk}"` : ''}/>`,
    ),
    '  <application android:allowBackup="true" android:dataExtractionRules="@xml/data_extraction_rules" android:fullBackupContent="@xml/backup_rules" android:usesCleartextTraffic="false">',
    `    <activity android:name="${PACKAGE}.MainActivity" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity>`,
    '  </application>',
    '</manifest>',
    '',
  ].join('\n');
}

describe('APK permission allow list for Part 2', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'parking-log-photo-check-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function check(permissions: Array<{ name: string; maxSdk?: string }>) {
    const file = join(dir, 'manifest.xml');
    writeFileSync(file, manifestXml(permissions));
    return spawnSync(process.execPath, [join(root, 'scripts', 'check-apk-permissions.mjs'), '--manifest', file, '--release'], {
      cwd: root,
      encoding: 'utf8',
    });
  }

  it('T-CI-025: the APK check passes CAMERA and WRITE_EXTERNAL_STORAGE up to SDK 32 and fails every other permission or limit', () => {
    expect(check([{ name: `${PREFIX}CAMERA` }]).status).toBe(0);
    expect(check([{ name: `${PREFIX}CAMERA` }, { name: `${PREFIX}WRITE_EXTERNAL_STORAGE`, maxSdk: '32' }]).status).toBe(0);

    for (const maxSdk of [undefined, '33', '30', 'x']) {
      const result = check([{ name: `${PREFIX}WRITE_EXTERNAL_STORAGE`, maxSdk }]);
      expect({ maxSdk, status: result.status }).toEqual({ maxSdk, status: 1 });
      expect(result.stderr).toContain('WRITE_EXTERNAL_STORAGE');
    }

    for (const name of ['READ_EXTERNAL_STORAGE', 'READ_MEDIA_IMAGES', 'ACCESS_MEDIA_LOCATION', 'RECORD_AUDIO', 'VIBRATE', 'INTERNET']) {
      const result = check([{ name: `${PREFIX}CAMERA` }, { name: `${PREFIX}${name}` }]);
      expect({ name, status: result.status }).toEqual({ name, status: 1 });
      expect(result.stderr).toContain(name);
    }
  });
});

describe('Expo packages added in Part 2', () => {
  const NAMES = ['expo-image-picker', 'expo-media-library', 'expo-image-manipulator', 'expo-file-system'];
  const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };

  it('T-CI-026: the photo packages are exact direct dependencies inside the range Expo lists, and the lock file matches', () => {
    const bundled = JSON.parse(readFileSync(join(root, 'node_modules', 'expo', 'bundledNativeModules.json'), 'utf8')) as Record<string, string>;
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as LockFile;
    for (const name of NAMES) {
      const version = packageJson.dependencies[name];
      expect({ name, exact: /^\d+\.\d+\.\d+$/.test(version ?? '') }).toEqual({ name, exact: true });
      expect({ name, inRange: satisfies(version!, bundled[name]!) }).toEqual({ name, inRange: true });
      expect({ name, locked: lock.packages[`node_modules/${name}`]?.version }).toEqual({ name, locked: version });
    }
    expect(findMismatches(lock, bundled)).toEqual([]);
  });
});
