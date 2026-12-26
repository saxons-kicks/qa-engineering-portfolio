import { test as base, expect } from '@playwright/test';
import { CashRegisterApp } from './app';
import { demoSeed, type DemoSeed } from './seed';

interface CaseFixtures {
  /** Override per test with `test.use({ seed: { ... } })`. */
  seed: DemoSeed;
  app: CashRegisterApp;
}

/**
 * Seeds localStorage before any app script runs, then boots the app.
 *
 * The override of `navigator.canShare` is deliberate: on desktop Chromium the
 * Web Share API exists and would open an OS dialog (or reject without a user
 * gesture), which would make the PDF test assert the wrong branch. Setting it
 * to false exercises the production fallback: `a[download]`.
 */
export const test = base.extend<CaseFixtures>({
  seed: [{}, { option: true }],

  context: async ({ context, seed }, use) => {
    await context.addInitScript((values: Record<string, string>) => {
      for (const [key, value] of Object.entries(values)) {
        window.localStorage.setItem(key, value);
      }
      try {
        Object.defineProperty(navigator, 'canShare', {
          value: () => false,
          configurable: true,
        });
      } catch {
        // Older engines: the fallback branch is used anyway.
      }
    }, demoSeed(seed));

    await use(context);
  },

  app: async ({ page }, use) => {
    const app = new CashRegisterApp(page);
    await app.goto();
    await use(app);
  },
});

export { expect };
export { DEMO_PRODUCTS, DEMO_STORE, STORAGE_KEYS } from './seed';
