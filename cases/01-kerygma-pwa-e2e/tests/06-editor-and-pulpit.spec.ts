import { expect, test } from '../src/fixtures';

test.describe('Editor, versions and pulpit', () => {
  test('@core creates a sermon, looks up a verse, inserts a resource and syncs slides', async ({
    app,
  }) => {
    await app.gotoHome();
    await app.library.openNewSermonDialog();

    await app.page.getByPlaceholder(/Mordomia Cristã/i).fill('Fidelidade no Santuário');
    await app.page.getByPlaceholder(/Malaquias 3:10/i).fill('Ml 3:10');
    await app.page.getByRole('button', { name: /Temático/i }).click();
    await app.page.getByRole('button', { name: /Criar e Abrir Editor/i }).click();

    await expect(app.editor.outlineTab).toBeVisible();
    await app.editor.lookupVerse('Ml 3:10');
    await expect(app.page.getByText(/dízimos/i).first()).toBeVisible();

    await app.editor.insertResource('O Administrador da Fazenda');
    await app.editor.openSlides();
    await expect(app.page.getByText(/Slide 1 de/i)).toBeVisible();
  });

  test('@core saves and restores a manual version', async ({ seededApp }) => {
    await seededApp.openFirstSermon();
    await seededApp.editor.saveVersion('Culto Jovem 20min');
    await seededApp.editor.restoreFirstVersion();
  });

  test('@core @mobile pulpit mode controls timer, font and theme', async ({ seededApp }) => {
    await seededApp.library.openPulpit();
    await seededApp.pulpit.increaseFont();
    await seededApp.pulpit.toggleTheme();
    await seededApp.pulpit.clickSlideCue(2);
    await seededApp.pulpit.finish();
    await seededApp.pulpit.cancel();
  });

  test('@core @mobile fullscreen presenter responds to keyboard shortcuts', async ({ seededApp }) => {
    await seededApp.openFirstSermon();
    await seededApp.presenter.open();
    await seededApp.presenter.next();
    await seededApp.presenter.blackout();
    await seededApp.presenter.exit();
  });
});
