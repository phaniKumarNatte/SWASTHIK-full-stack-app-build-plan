const project = (name, extra = {}) => ({
  displayName: name,
  testEnvironment: 'node',
  testMatch: [`<rootDir>/tests/${name}/**/*.test.ts`],
  transform: { '^.+\\.ts$': 'ts-jest' },
  ...extra,
});

module.exports = {
  testTimeout: 30_000,
  projects: [
    project('unit'),
    project('integration', { globalSetup: '<rootDir>/tests/integration/global-setup.ts' }),
  ],
};
