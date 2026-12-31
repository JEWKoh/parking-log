const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const parkingLog = require('./eslint-rules');

module.exports = defineConfig([
  expoConfig,
  globalIgnores(['dist/*', '.expo/*', '.kiro/skills/*', 'android/*', 'ios/*']),
  {
    // TypeScript files only: the plugin is defined for them, and src/shared/photo-folder.js is plain JavaScript.
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
    },
  },
  {
    // Rules for the app code (NF-SEC-03, NF-SEC-05, NF-SEC-18, NF-ARC-01, NF-ARC-02, NF-ARC-03, NF-ARC-04).
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'parking-log': parkingLog },
    rules: {
      'no-console': 'error',
      // The app has no network code. It never talks to a server.
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'The app makes no network requests.' },
        { name: 'XMLHttpRequest', message: 'The app makes no network requests.' },
        { name: 'WebSocket', message: 'The app makes no network requests.' },
      ],
      'parking-log/module-borders': 'error',
      'parking-log/features-are-pure': 'error',
      'parking-log/sqlite-only-in-db': 'error',
      'parking-log/photo-packages': 'error',
      'parking-log/constant-sql': 'error',
      'parking-log/trends-stay-read-only': 'error',
    },
  },
]);
