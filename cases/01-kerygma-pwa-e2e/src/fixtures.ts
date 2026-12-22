import { test as kitTest, expect } from '@qa-portfolio/test-kit';
import { seedData } from './data/seed';
import { KerygmaApp } from './pages/KerygmaApp';

interface CaseFixtures {
  app: KerygmaApp;
  seededApp: KerygmaApp;
}

export const test = kitTest.extend<CaseFixtures>({
  app: async ({ page, downloadInspector }, use) => {
    await use(new KerygmaApp(page, downloadInspector));
  },

  seededApp: async ({ page, app }, use) => {
    await app.gotoHome();
    await app.seed(seedData);
    await page.reload();
    await app.expectLibraryReady();
    await use(app);
  },
});

export { expect };
