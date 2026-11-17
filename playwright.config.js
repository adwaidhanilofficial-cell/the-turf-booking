import { defineConfig, devices } from '@playwright/test';
const localBrowser = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:5177',
    trace: 'retain-on-failure',
    ...(localBrowser ? { launchOptions: { executablePath: localBrowser } } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: [
    {
      command: 'npm run dev -- --mode test --port 5177 --strictPort',
      url: 'http://127.0.0.1:5177',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev -- --port 5176 --strictPort',
      url: 'http://127.0.0.1:5176',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
