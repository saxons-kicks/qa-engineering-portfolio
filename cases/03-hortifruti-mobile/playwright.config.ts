import { defineConfig } from '@playwright/test';

/**
 * Case 03 runs two layers:
 *  - the Playwright web layer below, against a production build of the same
 *    code that ships inside the Capacitor APK, pinned to a 360x800 viewport;
 *  - Maestro flows and an Appium harness under `maestro/` and `appium/`,
 *    which need an Android device and are not part of this config.
 *
 * The app is private, so the web layer only runs when a local checkout is
 * available (CAIXA_APP_DIR or the two sibling defaults).
 */
const PORT = Number(process.env.CAIXA_PORT ?? 4194);

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    viewport: { width: 360, height: 800 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile-web-360',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: {
    command: 'node ../../scripts/serve-caixa.mjs',
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { CAIXA_PORT: String(PORT) },
  },
});
