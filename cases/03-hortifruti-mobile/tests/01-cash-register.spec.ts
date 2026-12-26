import { test, expect } from '../src/fixtures';

/**
 * Risk: the core business math of the register — fixed units (un, maço,
 * meia dúzia, dúzia), fractional weight (kg) and a direct R$ amount on a
 * weighed product. A wrong rounding here is a real loss at the counter.
 */
test.describe('@core cash register math', () => {
  test('adds fixed-unit products and keeps an exact total', async ({ app }) => {
    await expect(app.storeName).toBeVisible();

    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Cheiro Verde/);
    await app.addUnitProduct(/Laranja Lima/);
    await app.addUnitProduct(/Manga Palmer/);

    await app.openCheckout();

    // 3 × 2,50 + 4,00 (maço) + 6,00 (½ dúzia) + 11,00 (dúzia) = 28,50
    await expect(app.checkoutDialog.getByText('R$ 28,50').first()).toBeVisible();
    await expect(
      app.checkoutDialog.getByRole('button', { name: 'Aumentar Alface Crespa' }),
    ).toBeVisible();
  });

  test('fractional weight uses grams and rounds to the cent', async ({ app }) => {
    await app.addWeight(/Tomate Salada/, '805'); // 0,805 kg × 8,99 = 7,23695 → 7,24

    await app.openCheckout();
    await expect(app.checkoutDialog.getByText('0,805 kg')).toBeVisible();
    await expect(app.checkoutDialog.getByText('R$ 7,24').first()).toBeVisible();
  });

  test('direct amount replaces the weight on a kg product', async ({ app }) => {
    await app.addDirectPrice(/Banana Prata/, 1000); // R$ 10,00 direto

    await app.openCheckout();
    await expect(app.checkoutDialog.getByText('R$ 10,00').first()).toBeVisible();
  });

  test('quantity stepper adjusts a fixed-unit line', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();

    const dialog = app.checkoutDialog;
    await dialog.getByRole('button', { name: 'Aumentar Alface Crespa' }).click();
    await expect(dialog.getByText('R$ 5,00').first()).toBeVisible();

    await dialog.getByRole('button', { name: 'Diminuir Alface Crespa' }).click();
    await expect(dialog.getByText('R$ 2,50').first()).toBeVisible();
  });
});
