import { expect, test } from '../src/fixtures';

test.describe('Offline-first PWA', () => {
  test('@offline @desktop reloads and searches the Bible with zero network', async ({
    page,
    offlineContext,
    app,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await app.gotoHome();
    await app.waitForServiceWorkerReady();
    await app.navigateTo('Bíblia');
    await app.bible.expectReady();

    await offlineContext.goOffline();
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(app.library.heading).toBeVisible();

      await app.navigateTo('Bíblia');
      await app.bible.search('Romanos 8:28', /todas as coisas juntamente contribuem/i);
    } finally {
      await offlineContext.goOnline();
    }

    expect(pageErrors).toEqual([]);
  });

  test('@offline @desktop keeps deterministic IndexedDB data after an offline reload', async ({
    page,
    offlineContext,
    seededApp,
  }) => {
    await seededApp.waitForServiceWorkerReady();

    await offlineContext.goOffline();
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await seededApp.expectLibraryReady();
      await expect(
        seededApp.library.sermonCard('Mordomia Cristã: Administradores da Graça'),
      ).toBeVisible();
      await expect(seededApp.library.sermonCard('Sermão Inédito de Esperança')).toBeVisible();
    } finally {
      await offlineContext.goOnline();
    }
  });
});
