import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4220',
    ...devices['Desktop Chrome'],
    locale: 'uk-UA',
    trace: 'retain-on-failure',
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: 'npx ng serve --port 4220',
    url: 'http://localhost:4220',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
