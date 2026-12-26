import { test, expect } from '../src/fixtures';

/**
 * Risk: a tap on a touch screen wipes a half-finished sale or loses edited
 * settings. Every destructive action must be confirmed, and the background
 * must not scroll behind a modal.
 */
test.describe('@core destructive-action guardrails', () => {
  test('clearing the sale asks first and can be cancelled', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.addUnitProduct(/Cheiro Verde/);
    await app.openCheckout();

    await app.checkoutDialog.getByRole('button', { name: 'Limpar', exact: true }).click();

    const confirm = await app.expectAlert('Limpar esta compra?');
    await expect(confirm.getByText(/Todos os 2 item\(ns\)/)).toBeVisible();

    await confirm.getByRole('button', { name: 'Voltar' }).click();
    await expect(app.checkoutDialog.getByText('R$ 2,50').first()).toBeVisible();

    await app.checkoutDialog.getByRole('button', { name: 'Limpar', exact: true }).click();
    const again = await app.expectAlert('Limpar esta compra?');
    await again.getByRole('button', { name: 'Sim, limpar' }).click();

    await expect(app.cobrarButton).toHaveCount(0);
  });

  test('leaving dirty settings asks before discarding', async ({ app }) => {
    await app.openTab('Ajustes');
    await app.settingsWhatsapp.fill('62999998888');
    await expect(app.settingsWhatsapp).toHaveValue('(62) 99999-8888');

    await app.tab('Preços').click();
    const confirm = await app.expectAlert('Sair sem salvar?');

    await confirm.getByRole('button', { name: 'Continuar editando' }).click();
    await expect(app.settingsWhatsapp).toHaveValue('(62) 99999-8888');

    await app.tab('Preços').click();
    const again = await app.expectAlert('Sair sem salvar?');
    await again.getByRole('button', { name: 'Salvar e sair' }).click();

    await expect(app.pricesSearchInput).toBeVisible();
    await app.openTab('Ajustes');
    await expect(app.settingsWhatsapp).toHaveValue('(62) 99999-8888');
  });

  test('the page behind a fixed modal cannot scroll', async ({ app }) => {
    await app.addUnitProduct(/Alface Crespa/);
    await app.openCheckout();

    const locked = await app.bodyScrollState;
    expect(locked.position).toBe('fixed');
    expect(locked.overflow).toBe('hidden');
    expect(locked.top).toMatch(/^-?\d+px$/);

    const before = await app.page.evaluate(() => window.scrollY);
    await app.page.mouse.move(180, 700);
    await app.page.mouse.wheel(0, 600);
    const after = await app.page.evaluate(() => window.scrollY);
    expect(after).toBe(before);

    await app.checkoutDialog.getByRole('button', { name: 'Fechar' }).click();
    const released = await app.bodyScrollState;
    expect(released.position).toBe('');
    expect(released.overflow).toBe('');
  });
});
