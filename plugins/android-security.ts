import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { withAndroidManifest, withDangerousMod } from 'expo/config-plugins';
import type { ExpoConfig } from 'expo/config';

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
/** expo-sqlite keeps the database in files/SQLite. It is the only path that is backed up. */
const BACKUP_PATH = 'SQLite';

/** Contents of res/xml/data_extraction_rules.xml (Android 12 and later). */
export function dataExtractionRulesXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup disableIfNoEncryptionCapabilities="true">
    <include domain="${BACKUP_DOMAIN}" path="${BACKUP_PATH}"/>
  </cloud-backup>
  <device-transfer>
    <include domain="${BACKUP_DOMAIN}" path="${BACKUP_PATH}"/>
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
 * exports only the launcher activity, and gives WRITE_EXTERNAL_STORAGE maxSdkVersion 32.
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
      activity.$['android:exported'] = isLauncher(activity) ? 'true' : 'false';
    }
  }
  return manifest;
}

/** The Expo config plugin: writes the two XML files and applies hardenManifest. */
export default function withAndroidSecurity(config: ExpoConfig): ExpoConfig {
  const withManifest = withAndroidManifest(config, (result) => {
    result.modResults = hardenManifest(result.modResults);
    return result;
  });
  return withDangerousMod(withManifest, [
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
