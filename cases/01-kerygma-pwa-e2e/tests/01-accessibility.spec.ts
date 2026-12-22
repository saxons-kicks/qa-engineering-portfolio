import { expect, test } from '../src/fixtures';

test.describe('Accessibility', () => {
  test('@a11y @desktop dark theme home has no critical/serious WCAG violations', async ({
    page,
    a11yScanner,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await a11yScanner.expectNoSerious(page);

    expect(pageErrors).toEqual([]);
  });

  test('@a11y @desktop light theme settings page has no critical/serious WCAG violations', async ({
    page,
    a11yScanner,
    app,
  }) => {
    await app.gotoHome();
    await app.navigateTo('Backup');
    await app.backup.setTheme('light');
    await app.backup.expectDark(false);
    await a11yScanner.expectNoSerious(page);
  });

  test('@a11y @desktop preaching log modal has no critical/serious WCAG violations', async ({
    page,
    a11yScanner,
    app,
  }) => {
    await app.gotoHome();
    await app.navigateTo('Igrejas');
    await app.churches.openRegisterPreaching();
    await a11yScanner.expectNoSerious(page);
  });
});
