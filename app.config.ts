import type { ExpoConfig } from 'expo/config';

interface ConfigContext {
  /** The "expo" object of app.json. Expo passes more fields, which are not used here. */
  config: Partial<ExpoConfig>;
}

const PREFIX = 'android.permission.';

/**
 * Permissions the app never asks for. Part 1 has no camera and no gallery, so it asks for
 * nothing. Nothing here may be removed without a spec change.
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
  // Expo's template adds these two by default. Part 1 uses neither (NF-SEC-11).
  'VIBRATE',
  'WRITE_EXTERNAL_STORAGE',
].map((name) => `${PREFIX}${name}`);

/**
 * Builds the Expo config from app.json. Reads PARKING_LOG_DEV_BUILD: when it is "1" the build
 * is a local development build and INTERNET is not blocked (Metro needs it). Every other build
 * blocks INTERNET, because the app has no network use.
 */
export default function makeConfig({ config }: ConfigContext): ExpoConfig {
  const developmentBuild = process.env.PARKING_LOG_DEV_BUILD === '1';
  const blockedPermissions = developmentBuild ? ALWAYS_BLOCKED : [...ALWAYS_BLOCKED, `${PREFIX}INTERNET`];

  return {
    ...config,
    name: config.name ?? 'Parking Log',
    slug: config.slug ?? 'parking-log',
    ios: {
      ...config.ios,
      supportsTablet: false,
      entitlements: {
        ...config.ios?.entitlements,
        'com.apple.developer.default-data-protection': 'NSFileProtectionComplete',
      },
    },
    android: {
      ...config.android,
      permissions: [],
      blockedPermissions,
    },
    plugins: [
      ...(config.plugins ?? []),
      [
        'expo-build-properties',
        {
          android: {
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
