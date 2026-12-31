import type { ExpoConfig } from 'expo/config';

type Attributes = Record<string, string>;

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

/** Contents of res/xml/data_extraction_rules.xml (Android 12 and later). */
export declare function dataExtractionRulesXml(): string;

/** Contents of res/xml/backup_rules.xml (Android 11 and earlier). */
export declare function fullBackupContentXml(): string;

/**
 * Sets allowBackup, the backup rule references and cleartext off, removes debuggable,
 * exports only the launcher activity, and gives WRITE_EXTERNAL_STORAGE maxSdkVersion 32.
 */
export declare function hardenManifest(manifest: AndroidManifestJson): AndroidManifestJson;

/** The Expo config plugin: writes the two XML files and applies hardenManifest. */
declare function withAndroidSecurity(config: ExpoConfig): ExpoConfig;
export default withAndroidSecurity;
