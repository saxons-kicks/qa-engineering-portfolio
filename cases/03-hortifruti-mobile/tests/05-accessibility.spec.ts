import { A11yScanner } from '@qa-portfolio/test-kit';
import { test, expect } from '../src/fixtures';

/**
 * Risk: a market vendor using one hand, outdoors, in a hurry — and a screen
 * reader user. WCAG 2.1 A/AA, serious and critical only, on a 360x800 screen.
 */
test.describe('@a11y small-screen accessibility gate', () => {
  const scanner = new A11yScanner();

  for (const tab of ['Caixa', 'Preços', 'Dia', 'Ajustes'] as const) {
    test(`no serious WCAG 2.1 A/AA violations on ${tab}`, async ({ app, page }) => {
      await app.openTab(tab);
      await expect(page.locator('body')).toBeVisible();
      await scanner.expectNoSerious(page);
    });
  }

  test('no serious violations in the checkout dialog', async ({ app, page }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();
    await scanner.expectNoSerious(page);
  });

  // Regression for HOR-005: the new-product form relied on placeholders, so no
  // field had a programmatic name. Every control now has a visible <label>
  // associated by htmlFor/id, and this scan guards it.
  test('no serious violations in the new-product form', async ({ app, page }) => {
    await app.openPrices();
    await app.newProductToggle.click();
    await expect(app.newProductPrice).toBeVisible();
    await scanner.expectNoSerious(page);
  });

  test('no serious violations with items in the cart (count badge)', async ({ app, page }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await expect(app.cobrarButton).toBeVisible();
    await scanner.expectNoSerious(page);
  });

  test('touch targets stay reachable at 360x800', async ({ app, page }) => {
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(width).toBe(360);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(app.tab('Caixa')).toBeVisible();
  });
});
