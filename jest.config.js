module.exports = {
  preset: 'jest-expo',
  globalSetup: '<rootDir>/tests/setup/timezone.cjs',
  // The first render in a test file also loads React Native, which is slow on a cold, shared CI runner.
  testTimeout: 20000,
  testPathIgnorePatterns: ['/node_modules/', '/.kiro/', '/android/', '/ios/'],
  // Used by `npm run test:coverage`. Limits are line coverage, from FRAMEWORK.md section 5 (NF-CI-18).
  collectCoverageFrom: ['src/**/*.{ts,tsx,js}', '!src/**/*.d.ts'],
  coverageReporters: ['text-summary'],
  coverageThreshold: {
    './src/features/': { lines: 90 },
    './src/shared/': { lines: 80 },
    './src/screens/': { lines: 70 },
  },
};
