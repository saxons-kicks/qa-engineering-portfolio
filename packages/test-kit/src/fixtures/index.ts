import { test as base, expect } from '@playwright/test';
import { A11yScanner } from '../a11y/scanner';
import { DownloadInspector } from '../downloads/inspector';
import { OfflineController } from '../offline/controller';

export interface TestKitFixtures {
  a11yScanner: A11yScanner;
  downloadInspector: DownloadInspector;
  offlineContext: OfflineController;
}

export const test = base.extend<TestKitFixtures>({
  // Playwright requires the fixture dependency argument to be an object pattern.
  // eslint-disable-next-line no-empty-pattern
  a11yScanner: async ({}, use) => {
    await use(new A11yScanner());
  },
  downloadInspector: async ({ page, context }, use) => {
    await use(new DownloadInspector(page, context));
  },
  offlineContext: async ({ context }, use) => {
    await use(new OfflineController(context));
  },
});

export { expect };
