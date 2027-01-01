import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ExpoConfig } from 'expo/config';

interface ConfigContext {
  /** The "expo" object of app.json. Expo passes more fields, which are not used here. */
  config: Partial<ExpoConfig>;
}

const PREFIX = 'android.permission.';

/** The only permissions the app asks for (NF-SEC-16). WRITE_EXTERNAL_STORAGE is limited to SDK 32 by plugins/android-security. */
const ALLOWED = ['CAMERA', 'WRITE_EXTERNAL_STORAGE'].map((name) => `${PREFIX}${name}`);

/**
 * Permissions the app never asks for. It reads nothing from the gallery, records no audio and
 * has no location. Nothing here may be removed without a spec change.
 */
const ALWAYS_BLOCKED = [
  'RECORD_AUDIO',
  'ACCESS_FINE_LOCATION',
  'ACCESS_COARSE_LOCATION',
  'ACCESS_MEDIA_LOCATION',
  'READ_EXTERNAL_STORAGE',
  'READ_MEDIA_IMAGES',
  'READ_MEDIA_VIDEO',
  'READ_MEDIA_AUDIO',
  'READ_MEDIA_VISUAL_USER_SELECTED',
  'MANAGE_EXTERNAL_STORAGE',
  'MANAGE_MEDIA',
  'SYSTEM_ALERT_WINDOW',
  // Expo's template adds this one by default. The app does not use it (NF-SEC-11).
  'VIBRATE',
].map((name) => `${PREFIX}${name}`);

/** The Android target and compile level. Play requires 36 or higher (SPEC 13.1, TARGET_SDK_MIN). Set here so an Expo upgrade cannot lower it silently. */
const TARGET_SDK = 36;
const COMPILE_SDK = 37;

/** STORE_BUILD_NUMBER is a whole number in this range (Play accepts version codes up to 2100000000). */
const BUILD_NUMBER_MAX = 2100000000;

/** The version name has one source: package.json. */
function packageVersion(): string {
  const { version } = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8')) as { version: string };
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`package.json version "${version}" is not semver (major.minor.patch)`);
  return version;
}

/** The Android version code and the iOS build number come from STORE_BUILD_NUMBER. Unset gives 1. */
function buildNumber(): number {
  const raw = process.env.STORE_BUILD_NUMBER;
  if (raw === undefined) return 1;
  const value = /^[0-9]+$/.test(raw) ? Number(raw) : Number.NaN;
  if (!Number.isInteger(value) || value < 1 || value > BUILD_NUMBER_MAX) {
    throw new Error(`STORE_BUILD_NUMBER must be a whole number from 1 to ${BUILD_NUMBER_MAX}`);
  }
  return value;
}

/**
 * Builds the Expo config from app.json. Reads PARKING_LOG_DEV_BUILD: when it is "1" the build
 * is a local development build and INTERNET is not blocked (Metro needs it). Every other build
 * blocks INTERNET, because the app has no network use.
 */
export default function makeConfig({ config }: ConfigContext): ExpoConfig {
  const developmentBuild = process.env.PARKING_LOG_DEV_BUILD === '1';
  const number = buildNumber();
  const blockedPermissions = developmentBuild ? ALWAYS_BLOCKED : [...ALWAYS_BLOCKED, `${PREFIX}INTERNET`];

  return {
    ...config,
    name: config.name ?? 'Parking Log',
    slug: config.slug ?? 'parking-log',
    version: packageVersion(),
    ios: {
      ...config.ios,
      supportsTablet: false,
      buildNumber: String(number),
      entitlements: {
        ...config.ios?.entitlements,
        'com.apple.developer.default-data-protection': 'NSFileProtectionComplete',
      },
    },
    android: {
      ...config.android,
      versionCode: number,
      permissions: ALLOWED,
      blockedPermissions,
    },
    plugins: [
      ...(config.plugins ?? []),
      [
        'expo-build-properties',
        {
          android: {
            targetSdkVersion: TARGET_SDK,
            compileSdkVersion: COMPILE_SDK,
            enableProguardInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            usesCleartextTraffic: false,
          },
        },
      ],
      './plugins/android-security',
    ],
  };
}
