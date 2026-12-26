import { test, expect } from '../src/fixtures';

/**
 * Risk: the counter operator cannot find a product fast, or a hidden product
 * sneaks back into the sales screen. Search, visibility and the priced
 * catalog (cost → margin) are the workflows that keep the queue moving.
 */
test.describe('@core catalog, search and visibility', () => {
  test('search filters the sales grid and explains an empty result', async ({ app }) => {
    await app.search('banana');
    await expect(app.product(/Banana Prata/)).toBeVisible();
    await expect(app.product(/Alface Crespa/)).toHaveCount(0);

    await app.search('xyz-nao-existe');
    await expect(app.emptySearchMessage).toBeVisible();
    await expect(app.page.getByText(/xyz-nao-existe/)).toBeVisible();

    await app.clearSearch();
    await expect(app.product(/Alface Crespa/)).toBeVisible();
  });

  test('a hidden product stays out of the register until it is published', async ({ app }) => {
    // Seeded with hidden: true — must not be sellable.
    await expect(app.product(/Cebola Branca/)).toHaveCount(0);

    await app.openPrices();
    await app.pricesSearchInput.fill('cebola');
    const row = app.priceRow(/Cebola/);
    await expect(row).toBeVisible();
    await expect(app.rowToggle('Cebola', 'Oculto')).toBeVisible();

    await app.rowToggle('Cebola', 'Oculto').click();
    await expect(app.rowToggle('Cebola', 'No caixa')).toBeVisible();

    await app.openTab('Caixa');
    await expect(app.product(/Cebola Branca/)).toBeVisible();
  });

  test('new product stores cost and shows the margin', async ({ app }) => {
    await app.openPrices();

    await app.createProduct({ name: 'Abacaxi Pérola', price: '12,00', cost: '8,00' });

    const row = app.priceRow(/Abacaxi/);
    await expect(row).toBeVisible();
    await expect(row.getByText('Lucro: R$ 4,00/kg')).toBeVisible();

    await app.openTab('Caixa');
    await app.search('abacaxi');
    await expect(app.product(/Abacaxi/)).toBeVisible();
    await expect(app.product(/R\$ 12,00/)).toBeVisible();
  });

  test('price adjustment persists to the sales grid', async ({ app }) => {
    await app.openPrices();
    await app.increasePriceByCents(/Banana/);

    await app.openTab('Caixa');
    await app.search('banana');
    // 6,99 + 0,50 = 7,49
    await expect(app.product(/R\$ 7,49\/kg/)).toBeVisible();
  });
});
