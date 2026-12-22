import { expect, test } from '../src/fixtures';
import { createSyntheticPptxBuffer, PPTX_MIME } from '../src/support/pptx';

test.describe('Business rules', () => {
  test('@core repetition alert and ineditos filter', async ({ seededApp }) => {
    await seededApp.navigateTo('Igrejas');

    await seededApp.churches.registerPreaching('Mordomia Cristã: Administradores da Graça');
    await seededApp.churches.expectPreachedCount(1);

    await seededApp.churches.openRegisterPreaching();
    await seededApp.churches.selectSermon('Mordomia Cristã: Administradores da Graça');
    await seededApp.churches.expectRepetitionAlert();
    await seededApp.churches.cancel();

    await seededApp.navigateTo('Sermões');
    await seededApp.library.filterByChurch('Inéditos em: IASD Jardim Esperança');

    await expect(seededApp.library.sermonCard('Sermão Inédito de Esperança')).toBeVisible();
    await expect(
      seededApp.library.sermonCard('Mordomia Cristã: Administradores da Graça'),
    ).toHaveCount(0);
  });

  test('@core batch import groups versions of the same sermon', async ({ seededApp }) => {
    const version1 = await createSyntheticPptxBuffer('Sermao da Graca', ['Ponto 1'], 'Nota v1');
    const version2 = await createSyntheticPptxBuffer(
      'Sermao da Graca',
      ['Ponto 1', 'Ponto 2', 'Apelo'],
      'Nota v2',
    );

    await seededApp.importDialog.open();
    await seededApp.importDialog.upload([
      { name: 'Sermao_da_Graca.pptx', mimeType: PPTX_MIME, buffer: version1 },
      { name: 'Sermao_da_Graca (versão 2).pptx', mimeType: PPTX_MIME, buffer: version2 },
    ]);

    await seededApp.importDialog.expectGroupedVersions(2);
    await seededApp.importDialog.importGroup();

    // Grouped import opens the resulting sermon in the editor.
    await expect(
      seededApp.page.getByRole('textbox', { name: /Título do sermão/i }),
    ).toHaveValue(/Sermao da Graca/i, { timeout: 30_000 });

    await seededApp.navigateTo('Sermões');
    await expect(seededApp.library.sermonCard(/Sermao da Graca/i)).toBeVisible();
  });
});
