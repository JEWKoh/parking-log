module.exports = {
  preset: 'jest-expo',
  globalSetup: '<rootDir>/tests/setup/timezone.cjs',
  testPathIgnorePatterns: ['/node_modules/', '/.kiro/', '/android/', '/ios/'],
};
