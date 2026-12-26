// Browser tests (npm run test:browser). They open the real app in test mode (#tester): made-up mail,
// no Gmail, no server, nothing sent. On this laptop they use the installed Chrome; in CI, Playwright's Chromium.
const { defineConfig, devices } = require('@playwright/test');
const PORT = 8790;

module.exports = defineConfig({
  testDir: './tests/browser',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:' + PORT,
    channel: process.env.CI ? undefined : 'chrome',
    serviceWorkers: 'block', // the sign-out tests turn it back on where they need it
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 860 } }, testIgnore: /phone\.spec\.js/ },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: process.env.CI ? undefined : 'chrome' }, testMatch: /phone\.spec\.js/ }
  ],
  webServer: { command: 'node tools/serve.js ' + PORT, url: 'http://localhost:' + PORT + '/index.html', reuseExistingServer: !process.env.CI }
});
