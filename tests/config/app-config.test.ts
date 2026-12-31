import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import makeConfig from '../../app.config';
import appJson from '../../app.json';
import {
  addRecentsPrivacy,
  dataExtractionRulesXml,
  fullBackupContentXml,
  hardenManifest,
  type AndroidManifestJson,
} from '../../plugins/android-security';

const PREFIX = 'android.permission.';
const BLOCKED = [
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

function manifest(): AndroidManifestJson {
  return {
    manifest: {
      'uses-permission': [
        { $: { 'android:name': 'android.permission.CAMERA' } },
        { $: { 'android:name': 'android.permission.WRITE_EXTERNAL_STORAGE' } },
      ],
      application: [
        {
          $: { 'android:name': '.MainApplication', 'android:debuggable': 'true' },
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
            {
              $: { 'android:name': '.ShareActivity', 'android:exported': 'true' },
              'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.SEND' } }] }],
            },
            { $: { 'android:name': '.OtherActivity' } },
          ],
        },
      ],
    },
  };
}

function block(xml: string, tag: string): string {
  const match = new RegExp(`<${tag}[\\s\\S]*?</${tag}>`).exec(xml);
  return match ? match[0] : '';
}

describe('Android and iOS config', () => {
  it('T-SEC-013: the blocked permission list is complete and prefixed', () => {
    const config = build(false);
    const blocked = config.android?.blockedPermissions ?? [];

    for (const permission of BLOCKED) expect(blocked).toContain(permission);
    expect(blocked.every((p) => p.startsWith(PREFIX))).toBe(true);
    expect(new Set(blocked).size).toBe(blocked.length);

    const allowed = config.android?.permissions ?? [];
    expect(allowed.every((p) => ['android.permission.CAMERA', 'android.permission.WRITE_EXTERNAL_STORAGE'].includes(p))).toBe(true);
    for (const permission of allowed) expect(blocked).not.toContain(permission);

    const imagePicker = (config.plugins ?? []).find((p) => Array.isArray(p) && p[0] === 'expo-image-picker');
    if (Array.isArray(imagePicker)) expect((imagePicker[1] as { microphonePermission?: unknown }).microphonePermission).toBe(false);

    const withMax = hardenManifest(manifest());
    const write = withMax.manifest['uses-permission']?.find((p) => p.$['android:name'] === 'android.permission.WRITE_EXTERNAL_STORAGE');
    expect(write?.$['android:maxSdkVersion']).toBe('32');
    const camera = withMax.manifest['uses-permission']?.find((p) => p.$['android:name'] === 'android.permission.CAMERA');
    expect(camera?.$['android:maxSdkVersion']).toBeUndefined();
    expect(JSON.stringify(config.plugins)).toContain('android-security');
  });

  it('T-SEC-024: VIBRATE is blocked and only CAMERA and WRITE_EXTERNAL_STORAGE are allowed for release and development builds', () => {
    for (const devBuild of [false, true]) {
      const blocked = build(devBuild).android?.blockedPermissions ?? [];
      expect(blocked).toContain('android.permission.VIBRATE');
      expect(blocked).not.toContain('android.permission.WRITE_EXTERNAL_STORAGE');
      expect(build(devBuild).android?.permissions ?? []).toEqual([
        'android.permission.CAMERA',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ]);
    }
  });

  it('T-SEC-026: MainActivity gets one guarded setRecentsScreenshotEnabled(false) call and no FLAG_SECURE', () => {
    const template = [
      'package io.github.jewkoh.parkinglog',
      '',
      'import android.os.Build',
      'import android.os.Bundle',
      '',
      'class MainActivity : ReactActivity() {',
      '  override fun onCreate(savedInstanceState: Bundle?) {',
      '    super.onCreate(null)',
      '  }',
      '}',
      '',
    ].join('\n');
    const once = addRecentsPrivacy(template);
    const twice = addRecentsPrivacy(once);

    expect(twice).toBe(once);
    expect(once.match(/setRecentsScreenshotEnabled\(false\)/g)).toHaveLength(1);
    expect(once).toMatch(
      /if \(Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.TIRAMISU\) \{\s*setRecentsScreenshotEnabled\(false\)\s*\}/,
    );
    expect(once.indexOf('super.onCreate(null)')).toBeLessThan(once.indexOf('setRecentsScreenshotEnabled'));
    expect(once.indexOf('setRecentsScreenshotEnabled')).toBeLessThan(once.lastIndexOf('}\n}'));
    expect(once.match(/import android\.os\.Build/g)).toHaveLength(1);
    expect(addRecentsPrivacy(template.replace('import android.os.Build\n', ''))).toContain('import android.os.Build\n');

    expect(once).not.toContain('FLAG_SECURE');
    expect(readFileSync(join(__dirname, '../../plugins/android-security.ts'), 'utf8')).not.toContain('FLAG_SECURE');
    expect(() => addRecentsPrivacy('class MainActivity {}')).toThrow();
  });

  it('T-SEC-027: the launcher activity has an empty taskAffinity', () => {
    const activities = hardenManifest(manifest()).manifest.application?.[0]?.activity ?? [];
    expect(activities[0]?.$['android:taskAffinity']).toBe('');
    expect(activities[1]?.$['android:taskAffinity']).toBeUndefined();
    expect(activities[2]?.$['android:taskAffinity']).toBeUndefined();
  });

  it('T-SEC-014: INTERNET is blocked for a release build and allowed for a development build', () => {
    expect(build(false).android?.blockedPermissions).toContain('android.permission.INTERNET');
    expect(build(true).android?.blockedPermissions ?? []).not.toContain('android.permission.INTERNET');
    expect(build(true).android?.blockedPermissions).toContain('android.permission.RECORD_AUDIO');
  });

  it('T-SEC-015: the data extraction rules include only files/SQLite for cloud backup and require encryption capability', () => {
    const xml = dataExtractionRulesXml();
    const cloud = block(xml, 'cloud-backup');
    expect(xml).toContain('<data-extraction-rules>');
    expect(cloud).toContain('disableIfNoEncryptionCapabilities="true"');
    const includes = cloud.match(/<include\b[^>]*>/g) ?? [];
    expect(includes).toHaveLength(1);
    expect(includes[0]).toContain('path="SQLite"');
    expect(includes[0]).toContain('domain="file"');
    expect(cloud).not.toMatch(/<exclude\b/);

    const application = hardenManifest(manifest()).manifest.application?.[0]?.$;
    expect(application?.['android:allowBackup']).toBe('true');
    expect(application?.['android:dataExtractionRules']).toBe('@xml/data_extraction_rules');
  });

  it('T-SEC-016: fullBackupContent requires clientSideEncryption and device transfer includes the database and the photos', () => {
    const full = fullBackupContentXml();
    const includes = full.match(/<include\b[^>]*>/g) ?? [];
    expect(full).toContain('<full-backup-content>');
    expect(includes.length).toBeGreaterThan(0);
    for (const include of includes) expect(include).toContain('requireFlags="clientSideEncryption"');
    expect(includes.some((i) => i.includes('path="SQLite"'))).toBe(true);

    const transfer = block(dataExtractionRulesXml(), 'device-transfer');
    expect(transfer.match(/<include\b[^>]*>/g)).toEqual(['<include domain="file" path="SQLite"/>', '<include domain="file" path="photos"/>']);
    const application = hardenManifest(manifest()).manifest.application?.[0]?.$;
    expect(application?.['android:fullBackupContent']).toBe('@xml/backup_rules');
  });

  it('T-SEC-017: iOS file sharing keys are absent', () => {
    const infoPlist = (build(false).ios?.infoPlist ?? {}) as Record<string, unknown>;
    expect(infoPlist.UIFileSharingEnabled).toBeFalsy();
    expect(infoPlist.LSSupportsOpeningDocumentsInPlace).toBeFalsy();
  });

  it('T-SEC-018: only the launcher activity is exported and cleartext is off', () => {
    const hardened = hardenManifest(manifest());
    const application = hardened.manifest.application?.[0];
    const exported = Object.fromEntries(
      (application?.activity ?? []).map((a) => [a.$['android:name'], a.$['android:exported']]),
    );
    expect(exported).toEqual({ '.MainActivity': 'true', '.ShareActivity': 'false', '.OtherActivity': 'false' });
    expect(application?.$['android:usesCleartextTraffic']).toBe('false');
    expect(application?.$['android:debuggable']).not.toBe('true');
  });

  it('T-SEC-019: release shrinking is on and the iOS data protection entitlement is Complete', () => {
    const config = build(false);
    const buildProperties = (config.plugins ?? []).find((p) => Array.isArray(p) && p[0] === 'expo-build-properties');
    const options = (Array.isArray(buildProperties) ? buildProperties[1] : {}) as {
      android?: Record<string, unknown>;
    };
    expect(options.android?.enableProguardInReleaseBuilds).toBe(true);
    expect(options.android?.enableShrinkResourcesInReleaseBuilds).toBe(true);
    expect(options.android?.usesCleartextTraffic).toBe(false);
    expect(config.ios?.entitlements?.['com.apple.developer.default-data-protection']).toBe('NSFileProtectionComplete');
    expect(config.ios?.supportsTablet).toBe(false);
  });
});
