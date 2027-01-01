import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import makeConfig from '../../app.config';
import appJson from '../../app.json';

const root = join(__dirname, '..', '..');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
  version: string;
  dependencies: Record<string, string>;
};

/** Mirrors TARGET_SDK_MIN in SPEC 13.1. */
const TARGET_SDK_MIN = 36;
const BUILD_NUMBER_MAX = 2100000000;

function build(buildNumber?: string) {
  const previous = process.env.STORE_BUILD_NUMBER;
  try {
    if (buildNumber === undefined) delete process.env.STORE_BUILD_NUMBER;
    else process.env.STORE_BUILD_NUMBER = buildNumber;
    return makeConfig({ config: appJson.expo as never });
  } finally {
    if (previous === undefined) delete process.env.STORE_BUILD_NUMBER;
    else process.env.STORE_BUILD_NUMBER = previous;
  }
}

function buildProperties() {
  const entry = (build().plugins ?? []).find((p) => Array.isArray(p) && p[0] === 'expo-build-properties');
  return (Array.isArray(entry) ? entry[1] : {}) as { android?: Record<string, unknown> };
}

describe('store configuration (Android)', () => {
  it('T-STORE-004: edge to edge is not turned off anywhere in the config', () => {
    const config = build();
    expect(JSON.stringify(config)).not.toMatch(/edgeToEdgeEnabled/);
    expect(JSON.stringify(appJson)).not.toMatch(/edgeToEdgeEnabled/);
    expect(buildProperties().android).not.toHaveProperty('edgeToEdgeEnabled');
  });

  it('T-STORE-006: orientation is default and the iOS app stays iPhone only', () => {
    const config = build();
    expect(config.orientation).toBe('default');
    expect(config.ios?.supportsTablet).toBe(false);
  });

  it('T-STORE-009: the version name is the package.json version and is semver', () => {
    const config = build();
    expect(config.version).toBe(packageJson.version);
    expect(packageJson.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(appJson.expo).not.toHaveProperty('version');
  });

  it('T-STORE-010: STORE_BUILD_NUMBER 42 gives version code 42 and build number "42"', () => {
    const config = build('42');
    expect(config.android?.versionCode).toBe(42);
    expect(config.ios?.buildNumber).toBe('42');
    expect(build('43').android?.versionCode).toBeGreaterThan(config.android?.versionCode ?? 0);
  });

  it('T-STORE-011: no build number gives 1, and 0, 2100000001, x, 1.5 and an empty value stop the config', () => {
    expect(build().android?.versionCode).toBe(1);
    expect(build().ios?.buildNumber).toBe('1');
    expect(build(String(BUILD_NUMBER_MAX)).android?.versionCode).toBe(BUILD_NUMBER_MAX);
    for (const bad of ['0', String(BUILD_NUMBER_MAX + 1), 'x', '1.5', '', '-3', '12abc']) {
      expect(() => build(bad)).toThrow(/STORE_BUILD_NUMBER/);
    }
  });

  it('T-STORE-012: the target and compile level are 36 or higher and release shrinking stays on', () => {
    const android = buildProperties().android ?? {};
    expect(android.targetSdkVersion).toBeGreaterThanOrEqual(TARGET_SDK_MIN);
    expect(android.compileSdkVersion).toBeGreaterThanOrEqual(TARGET_SDK_MIN);
    expect(android.enableProguardInReleaseBuilds).toBe(true);
    expect(android.enableShrinkResourcesInReleaseBuilds).toBe(true);
  });

  it('T-STORE-040: Part 4 adds no runtime dependency and no permission', () => {
    // The runtime dependencies of Part 3. A new one needs a spec change.
    expect(Object.keys(packageJson.dependencies).sort()).toEqual(
      [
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
      ].sort(),
    );
    expect(build().android?.permissions).toEqual([
      'android.permission.CAMERA',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]);
    expect(build().android?.blockedPermissions).toContain('android.permission.INTERNET');
  });
});

/** The required-reason entries read from the PrivacyInfo.xcprivacy files of the installed packages (D-50). */
const REQUIRED_REASONS: Record<string, string[]> = {
  NSPrivacyAccessedAPICategoryFileTimestamp: ['0A2A.1', '3B52.1', 'C617.1'],
  NSPrivacyAccessedAPICategoryUserDefaults: ['CA92.1'],
  NSPrivacyAccessedAPICategoryDiskSpace: ['85F4.1', 'E174.1'],
  NSPrivacyAccessedAPICategorySystemBootTime: ['35F9.1'],
};

interface Manifest {
  NSPrivacyTracking?: boolean;
  NSPrivacyTrackingDomains?: string[];
  NSPrivacyCollectedDataTypes?: unknown[];
  NSPrivacyAccessedAPITypes?: { NSPrivacyAccessedAPIType: string; NSPrivacyAccessedAPITypeReasons: string[] }[];
}

function plugin(name: string): Record<string, unknown> {
  const entry = (build().plugins ?? []).find((p) => Array.isArray(p) && p[0] === name);
  return (Array.isArray(entry) ? entry[1] : {}) as Record<string, unknown>;
}

describe('store configuration (iOS)', () => {
  it('T-STORE-018: no own encryption, iPhone only and a deployment target of 15.1 or higher', () => {
    const ios = build().ios as { infoPlist?: Record<string, unknown>; deploymentTarget?: string; supportsTablet?: boolean };
    expect(ios.infoPlist?.ITSAppUsesNonExemptEncryption).toBe(false);
    expect(ios.supportsTablet).toBe(false);
    const [major = 0, minor = 0] = String(ios.deploymentTarget).split('.').map(Number);
    expect(major * 100 + minor).toBeGreaterThanOrEqual(15 * 100 + 1);
  });

  it('T-STORE-019: the privacy manifest tracks nothing and lists the reasons of the installed packages', () => {
    const manifest = (build().ios as { privacyManifests?: Manifest }).privacyManifests as Manifest;
    expect(manifest.NSPrivacyTracking).toBe(false);
    expect(manifest.NSPrivacyTrackingDomains).toEqual([]);
    expect(manifest.NSPrivacyCollectedDataTypes).toEqual([]);
    const listed: Record<string, string[]> = {};
    for (const entry of manifest.NSPrivacyAccessedAPITypes ?? []) {
      expect(entry.NSPrivacyAccessedAPITypeReasons.length).toBeGreaterThan(0);
      listed[entry.NSPrivacyAccessedAPIType] = [...entry.NSPrivacyAccessedAPITypeReasons].sort();
    }
    expect(listed).toEqual(REQUIRED_REASONS);
    // Every reason in the manifests that the app packages ship is declared.
    for (const name of ['expo-constants', 'expo-file-system', 'expo-media-library', 'expo-system-ui']) {
      const text = readFileSync(join(root, 'node_modules', name, 'ios', 'PrivacyInfo.xcprivacy'), 'utf8');
      for (const [, reason] of text.matchAll(/<string>([0-9A-Z]{4}\.\d)<\/string>/g)) {
        expect(Object.values(REQUIRED_REASONS).flat()).toContain(reason);
      }
    }
  });

  it('T-STORE-020: camera and save texts are plain sentences and the library is never read', () => {
    const picker = plugin('expo-image-picker');
    const library = plugin('expo-media-library');
    for (const text of [picker.cameraPermission, library.savePhotosPermission]) {
      expect(text).toMatch(/^Parking Log [^.]+\.( [^.]+\.)?$/);
      expect(String(text).length).toBeLessThan(160);
    }
    expect(picker.photosPermission).toBe(false);
    expect(library.photosPermission).toBe(false);
    expect(library.isAccessMediaLocationEnabled).toBe(false);
    expect(JSON.stringify(build())).not.toMatch(/NSPhotoLibraryUsageDescription"\s*:\s*"[^"]/);
  });
});
