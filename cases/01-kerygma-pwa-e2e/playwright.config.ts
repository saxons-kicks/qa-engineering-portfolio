import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
// Local checkouts of the app may use either its old folder name or the repo name.
const siblingAppDirs = [
  path.resolve(here, '../../../sermões'),
  path.resolve(here, '../../../kerygma'),
];
const defaultAppDir = siblingAppDirs.find((dir) => fs.existsSync(dir)) ?? siblingAppDirs[0];
const appDir = process.env.KERYGMA_APP_DIR ?? defaultAppDir;
const port = Number(process.env.KERYGMA_PORT ?? 4173);
const baseURL = process.env.KERYGMA_BASE_URL ?? `http://127.0.0.1:${port}`;

const mobileProjects = /@mobile|@core/;

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  metadata: {
    case: '01-kerygma-pwa-e2e',
    app: 'Kerygma',
    suite: 'QA Engineering Portfolio',
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL,
    acceptDownloads: true,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    serviceWorkers: 'allow',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
      grepInvert: /@mobile-only/,
    },
    {
      name: 'mobile-pixel-7',
      use: { ...devices['Pixel 7'] },
      grep: mobileProjects,
    },
    {
      name: 'mobile-iphone-14',
      use: { ...devices['iPhone 14'] },
      grep: mobileProjects,
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    cwd: appDir,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
