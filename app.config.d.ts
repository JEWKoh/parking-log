import type { ExpoConfig } from 'expo/config';

export interface ConfigContext {
  config: Partial<ExpoConfig>;
}

/**
 * Builds the Expo config from app.json. Reads PARKING_LOG_DEV_BUILD: when it is "1" the build
 * is a local development build and INTERNET is not blocked. Every other build blocks INTERNET.
 */
declare function makeConfig(context: ConfigContext): ExpoConfig;
export default makeConfig;
