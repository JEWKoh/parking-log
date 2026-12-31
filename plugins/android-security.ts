import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { withAndroidManifest, withDangerousMod, withMainActivity } from 'expo/config-plugins';
import type { ExpoConfig } from 'expo/config';

import { PHOTO_FOLDER } from '../src/shared/photo-folder';

type Attributes = Record<string, string | undefined>;

export interface ManifestIntentFilter {
  action?: Array<{ $: Attributes }>;
  category?: Array<{ $: Attributes }>;
}

export interface ManifestActivity {
  $: Attributes;
  'intent-filter'?: ManifestIntentFilter[];
}

export interface AndroidManifestJson {
  manifest: {
    'uses-permission'?: Array<{ $: Attributes }>;
    application?: Array<{
      $: Attributes;
      activity?: ManifestActivity[];
    }>;
  };
}

const BACKUP_DOMAIN = 'file';
/** expo-sqlite keeps the database in files/SQLite. It is the only path in the cloud backup. */
const BACKUP_PATH = 'SQLite';
/** The photo folder (photoDirectory in the photos adapter). Photos move only phone to phone, never to the cloud. */
const PHOTO_PATH = PHOTO_FOLDER;

/** Contents of res/xml/data_extraction_rules.xml (Android 12 and later). */
export function dataExtractionRulesXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup disableIfNoEncryptionCapabilities="true">
    <include domain="${BACKUP_DOMAIN}" path="${BACKUP_PATH}"/>
  </cloud-backup>
  <device-transfer>
    <include domain="${BACKUP_DOMAIN}" path="${BACKUP_PATH}"/>
    <include domain="${BACKUP_DOMAIN}" path="${PHOTO_PATH}"/>
  </device-transfer>
</data-extraction-rules>
`;
}

/** Contents of res/xml/backup_rules.xml (Android 11 and earlier). */
export function fullBackupContentXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
  <include domain="${BACKUP_DOMAIN}" path="${BACKUP_PATH}" requireFlags="clientSideEncryption"/>
</full-backup-content>
`;
}

const MAIN_ACTION = 'android.intent.action.MAIN';
const LAUNCHER_CATEGORY = 'android.intent.category.LAUNCHER';
const WRITE_EXTERNAL = 'android.permission.WRITE_EXTERNAL_STORAGE';

function isLauncher(activity: ManifestActivity): boolean {
  return (activity['intent-filter'] ?? []).some(
    (filter) =>
      (filter.action ?? []).some((action) => action.$['android:name'] === MAIN_ACTION) &&
      (filter.category ?? []).some((category) => category.$['android:name'] === LAUNCHER_CATEGORY),
  );
}

/**
 * Sets allowBackup, the backup rule references and cleartext off, removes debuggable,
 * exports only the launcher activity (with an empty taskAffinity), and gives WRITE_EXTERNAL_STORAGE maxSdkVersion 32.
 */
export function hardenManifest<T extends AndroidManifestJson>(manifest: T): T {
  for (const permission of manifest.manifest['uses-permission'] ?? []) {
    if (permission.$['android:name'] === WRITE_EXTERNAL) permission.$['android:maxSdkVersion'] = '32';
  }
  for (const application of manifest.manifest.application ?? []) {
    application.$['android:allowBackup'] = 'true';
    application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    application.$['android:fullBackupContent'] = '@xml/backup_rules';
    application.$['android:usesCleartextTraffic'] = 'false';
    delete application.$['android:debuggable'];
    for (const activity of application.activity ?? []) {
      const launcher = isLauncher(activity);
      activity.$['android:exported'] = launcher ? 'true' : 'false';
      if (launcher) activity.$['android:taskAffinity'] = '';
    }
  }
  return manifest;
}

const RECENTS_MARKER = '// parking-log: no recents screenshot';
const BUILD_IMPORT = 'import android.os.Build';
const SUPER_ON_CREATE = /^([ \t]*)super\.onCreate\([^)]*\)[ \t]*$/m;

/**
 * Adds a call to Activity.setRecentsScreenshotEnabled(false) after super.onCreate in the Kotlin
 * MainActivity, guarded for Android 13 and later. It does not block screenshots, so the user's own
 * screenshots still work. Running it twice changes nothing. It throws when it cannot find onCreate.
 */
export function addRecentsPrivacy(contents: string): string {
  if (contents.includes(RECENTS_MARKER)) return contents;
  const match = SUPER_ON_CREATE.exec(contents);
  if (!match) throw new Error('android-security: super.onCreate was not found in MainActivity.kt');
  const indent = match[1];
  const block = [
    `${indent}${RECENTS_MARKER}`,
    `${indent}if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {`,
    `${indent}  setRecentsScreenshotEnabled(false)`,
    `${indent}}`,
  ].join('\n');
  let result = contents.replace(SUPER_ON_CREATE, `${match[0]}\n${block}`);
  if (!result.includes(BUILD_IMPORT)) {
    result = result.replace(/^(package .*)$/m, `$1\n\n${BUILD_IMPORT}`);
  }
  return result;
}

/** The Expo config plugin: writes the two XML files, applies hardenManifest and changes MainActivity. */
export default function withAndroidSecurity(config: ExpoConfig): ExpoConfig {
  const withManifest = withAndroidManifest(config, (result) => {
    result.modResults = hardenManifest(result.modResults);
    return result;
  });
  const withActivity = withMainActivity(withManifest, (result) => {
    if (result.modResults.language !== 'kt') {
      throw new Error('android-security: MainActivity is not Kotlin');
    }
    result.modResults.contents = addRecentsPrivacy(result.modResults.contents);
    return result;
  });
  return withDangerousMod(withActivity, [
    'android',
    (result) => {
      const folder = join(result.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, 'data_extraction_rules.xml'), dataExtractionRulesXml());
      writeFileSync(join(folder, 'backup_rules.xml'), fullBackupContentXml());
      return Promise.resolve(result);
    },
  ]);
}
