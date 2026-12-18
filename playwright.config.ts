import { defineConfig } from '@playwright/test'

// Browser tests: npm run e2e builds .output/chrome-mv3-e2e first.
// Each test starts its own Chromium with the extension (see e2e/fixtures.ts).
export default defineConfig({
  testDir: 'e2e',
  // Random enemies make every game different: wait for changes instead of
  // fixed times, and do not retry, so that a flaky test shows up
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  }
})
