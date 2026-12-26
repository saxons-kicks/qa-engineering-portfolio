import { test, expect } from '../src/fixtures';

/**
 * Risk: revenue. The 7-day trial must end, an altered key must be rejected,
 * and an expired shop must still be able to read/export the day's closings.
 */
test.describe('@core subscription lifecycle', () => {
  test('a fresh install sells on the trial', async ({ app }) => {
    await expect(app.page.getByText(/Versão de teste: 7 dias restantes/)).toBeVisible();
    await app.addUnitProduct(/Alface Crespa/);
    await expect(app.cobrarButton).toBeEnabled();
  });

  test.describe('expired trial', () => {
    test.use({ seed: { license: { trialAgeDays: 8 } } });

    test('blocks new sales but keeps the Dia tab readable', async ({ app }) => {
      await expect(app.page.getByText('Período de teste encerrado').first()).toBeVisible();
      await expect(
        app.page.getByRole('button', { name: 'Inserir chave de assinatura' }),
      ).toBeVisible();

      // The sales grid is gone, so a stale product tap cannot start a sale.
      await expect(app.product(/Alface Crespa/)).toHaveCount(0);

      await app.openTab('Dia');
      await expect(app.page.getByText(/Vendas de hoje|Total/).first()).toBeVisible();
    });

    test('rejects an altered activation key', async ({ app }) => {
      await app.page.getByRole('button', { name: 'Inserir chave de assinatura' }).click();

      // Well-formed 3-part token with a valid payload but a corrupted signature.
      await app.page
        .getByPlaceholder('WO1.eyJ2IjoxLC...')
        .fill('WO1.eyJ2IjoxLCJzdWIiOiJkZW1vIiwiZXhwIjoiMjA5OS0xMi0zMSJ9.AAAA');
      await app.page.getByRole('button', { name: 'Ativar assinatura' }).click();

      await expect(
        app.page.getByText(/Chave não reconhecida ou alterada|Não foi possível ler esta chave/),
      ).toBeVisible();
      await expect(app.page.getByText('Período de teste encerrado').first()).toBeVisible();
    });
  });

  test.describe('clock moved backwards', () => {
    test.use({ seed: { license: { suspended: true } } });

    test('is treated as tampering instead of granting extra days', async ({ app }) => {
      await expect(
        app.page.getByText('Data e hora do celular incorretas').first(),
      ).toBeVisible();
      await expect(app.product(/Alface Crespa/)).toHaveCount(0);
    });
  });
});
