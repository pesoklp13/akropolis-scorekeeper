import { defineConfig, devices } from '@playwright/test'

const URL = 'http://localhost:4173/akropolis-scorekeeper/'

/** Runs against the production build, so the base path and service worker are the real ones. */
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: URL, trace: 'retain-on-failure',
    // Set CHROMIUM_PATH to use an installed browser instead of Playwright's download.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'small-phone', use: { ...devices['Pixel 7'], viewport: { width: 320, height: 568 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: URL,
    // An already running server could be serving an old build.
    reuseExistingServer: false,
  },
})
