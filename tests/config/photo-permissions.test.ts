import makeConfig from '../../app.config';
import appJson from '../../app.json';
import {
  hardenManifest,
  type AndroidManifestJson,
} from '../../plugins/android-security';

const PREFIX = 'android.permission.';
const CAMERA = `${PREFIX}CAMERA`;
const WRITE_STORAGE = `${PREFIX}WRITE_EXTERNAL_STORAGE`;
const STILL_BLOCKED = [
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
  'VIBRATE',
].map((name) => `${PREFIX}${name}`);

function build(devBuild: boolean) {
  const previous = process.env.PARKING_LOG_DEV_BUILD;
  try {
    if (devBuild) process.env.PARKING_LOG_DEV_BUILD = '1';
    else delete process.env.PARKING_LOG_DEV_BUILD;
    return makeConfig({ config: appJson.expo as never });
  } finally {
    if (previous === undefined) delete process.env.PARKING_LOG_DEV_BUILD;
    else process.env.PARKING_LOG_DEV_BUILD = previous;
  }
}

function manifest(permissions: string[]): AndroidManifestJson {
  return {
    manifest: {
      'uses-permission': permissions.map((name) => ({ $: { 'android:name': name } })),
      application: [
        {
          $: { 'android:name': '.MainApplication' },
          activity: [
            {
              $: { 'android:name': '.MainActivity' },
              'intent-filter': [
                {
                  action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
                  category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
                },
              ],
            },
          ],
        },
      ],
    },
  } as unknown as AndroidManifestJson;
}

describe('Part 2 permissions', () => {
  it('T-SEC-039: the app asks for exactly CAMERA and WRITE_EXTERNAL_STORAGE, and every other permission stays blocked', () => {
    for (const devBuild of [false, true]) {
      const config = build(devBuild);
      const allowed = config.android?.permissions ?? [];
      const blocked = config.android?.blockedPermissions ?? [];
      expect([...allowed].sort()).toEqual([CAMERA, WRITE_STORAGE]);
      for (const name of [CAMERA, WRITE_STORAGE]) expect(blocked).not.toContain(name);
      for (const name of STILL_BLOCKED) expect(blocked).toContain(name);
      expect(new Set(blocked).size).toBe(blocked.length);
    }
    expect(build(false).android?.blockedPermissions).toContain(`${PREFIX}INTERNET`);
  });

  it('T-SEC-040: the manifest limits WRITE_EXTERNAL_STORAGE to SDK 32 and puts no limit on CAMERA', () => {
    const hardened = hardenManifest(manifest([CAMERA, WRITE_STORAGE]));
    const entries = hardened.manifest['uses-permission'] ?? [];
    expect(entries.find((p) => p.$['android:name'] === WRITE_STORAGE)?.$['android:maxSdkVersion']).toBe('32');
    expect(entries.find((p) => p.$['android:name'] === CAMERA)?.$['android:maxSdkVersion']).toBeUndefined();
    expect(entries.filter((p) => p.$['android:name'] === WRITE_STORAGE)).toHaveLength(1);
  });

  it('T-SEC-041: the image picker plugin has no microphone, the media library plugin asks to save only and never for location or reading', () => {
    const plugins = build(false).plugins ?? [];
    const options = (name: string): Record<string, unknown> => {
      const entry = plugins.find((p) => Array.isArray(p) && p[0] === name);
      expect({ name, found: Array.isArray(entry) }).toEqual({ name, found: true });
      return (Array.isArray(entry) ? entry[1] : {}) as Record<string, unknown>;
    };
    const picker = options('expo-image-picker');
    expect(picker.microphonePermission).toBe(false);
    expect(typeof picker.cameraPermission).toBe('string');
    expect(picker.photosPermission).toBe(false);

    const media = options('expo-media-library');
    expect(media.photosPermission).toBe(false);
    expect(typeof media.savePhotosPermission).toBe('string');
    expect(media.isAccessMediaLocationEnabled).toBe(false);
  });
});
