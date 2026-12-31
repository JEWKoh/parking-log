module.exports = {
  preset: 'jest-expo',
  globalSetup: '<rootDir>/tests/setup/timezone.cjs',
  // The first render in a test file also loads React Native, which is slow on a cold, shared CI runner.
  testTimeout: 20000,
  testPathIgnorePatterns: ['/node_modules/', '/.kiro/', '/android/', '/ios/'],
};
