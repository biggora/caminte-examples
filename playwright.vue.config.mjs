import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/vue',
  testMatch: '*.spec.js',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:3103', trace: 'retain-on-failure' },
  webServer: {
    command: 'node tests/vue/serve.cjs',
    url: 'http://127.0.0.1:3103/api/health',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
