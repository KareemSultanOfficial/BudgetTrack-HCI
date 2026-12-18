import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env['BUDGETTRACK_URL'] ?? 'http://localhost:4200',
    launchOptions: { executablePath: process.env['CHROMIUM_PATH'] },
    trace: 'retain-on-failure'
  },
  reporter: 'list'
});
