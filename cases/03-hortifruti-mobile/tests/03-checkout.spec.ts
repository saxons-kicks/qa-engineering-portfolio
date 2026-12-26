import { test, expect } from '../src/fixtures';

/**
 * Risk: money handed over at the counter. Change must be right, the quick
 * "drop the cents" discount must be explicit, and Pix must never show a QR
 * code when the shop has no key configured.
 */
test.describe('@core checkout, change and Pix guardrail', () => {
  test('Pix without a configured key warns instead of inventing a QR code', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();

    await app.choosePayment('Pix');

    await expect(app.checkoutDialog.getByText('Chave Pix ainda não cadastrada')).toBeVisible();
    await expect(
      app.checkoutDialog.getByRole('img', { name: /QR Code Pix/ }),
    ).toHaveCount(0);
    await expect(app.checkoutDialog.getByText(/00020126/)).toHaveCount(0);

    await app.checkoutDialog
      .getByRole('button', { name: /Ir para Ajustes cadastrar o Pix/ })
      .click();

    await expect(app.tab('Ajustes')).toBeVisible();
    await expect(app.settingsPixKey).toBeVisible();
  });

  test('cash change is calculated from the total', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();

    await app.choosePayment('Dinheiro');
    await app.enterCash('1000'); // R$ 10,00

    await expect(app.cashInput).toHaveValue('10,00');
    await expect(app.checkoutDialog.getByText('Troco para devolver')).toBeVisible();
    await expect(app.checkoutDialog.getByText('R$ 5,00').first()).toBeVisible();
  });

  test('drop-the-cents discount lowers the total and the change', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout(); // 7,50

    await app.choosePayment('Dinheiro');
    await expect(app.dropCentsButton).toHaveText(/Tirar R\$ 0,50/);
    await app.dropCentsButton.click();

    await expect(app.checkoutDialog.getByText(/Desconto aplicado: -R\$ 0,50/)).toBeVisible();
    await expect(app.finalizeButton).toHaveText(/R\$ 7,00/);

    await app.enterCash('1000');
    await expect(app.checkoutDialog.getByText('R$ 3,00').first()).toBeVisible();
  });

  test('finalizing records the sale and opens the receipt', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();
    await app.choosePayment('Dinheiro');
    await app.enterCash('500');
    await app.finalize();

    await expect(app.page.getByRole('button', { name: 'Notinha em PDF' })).toBeVisible();
    await expect(app.page.getByText(/Venda #/)).toBeVisible();

    // The register is ready for the next customer.
    await app.page.getByRole('button', { name: 'Nova venda' }).click();
    await expect(app.cobrarButton).toHaveCount(0);
  });
});
