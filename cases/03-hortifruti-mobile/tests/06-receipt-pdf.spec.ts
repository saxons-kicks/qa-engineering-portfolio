import { DownloadInspector } from '@qa-portfolio/test-kit';
import { test, expect } from '../src/fixtures';

/**
 * Risk: the customer's receipt is the shop's proof of sale. The test parses
 * the downloaded bytes instead of trusting a toast message.
 */
test.describe('@core receipt PDF artifact', () => {
  test('downloads a structurally valid PDF named after the sale', async ({
    app,
    page,
    context,
  }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Cheiro Verde/);
    await app.openCheckout();
    await app.choosePayment('Dinheiro');
    await app.enterCash('2000');
    await app.finalize();

    await expect(page.getByRole('button', { name: 'Notinha em PDF' })).toBeVisible();

    const inspector = new DownloadInspector(page, context);
    const download = await inspector.capture(() => app.downloadReceiptPdf());

    expect(download.suggestedFilename()).toMatch(/^notinha-pedido-.+\.pdf$/);
    await inspector.assertPdf(download);
  });

  test('receipt keeps the paid total after a cents discount', async ({ app, page }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();
    await app.choosePayment('Dinheiro');
    await app.dropCentsButton.click();
    await app.enterCash('1000');
    await app.finalize();

    await expect(page.getByText(/Venda #/)).toBeVisible();
    await expect(page.getByText('R$ 7,00').first()).toBeVisible();
  });
});
