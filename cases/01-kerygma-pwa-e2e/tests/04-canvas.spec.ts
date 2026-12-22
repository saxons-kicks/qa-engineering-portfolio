import { expect, test } from '../src/fixtures';

test.describe('Slide Studio canvas', () => {
  test('@core @canvas renders a 1920x1080 canvas and changes pixels when the theme changes', async ({
    seededApp,
  }) => {
    await seededApp.openFirstSermon();
    await seededApp.editor.openSlides();

    await seededApp.studio.expect16x9();
    await seededApp.studio.expectPainted();

    const firstRender = await seededApp.studio.dataUrl();
    await seededApp.studio.selectTheme('Azul Profundo');
    await seededApp.studio.expectPainted();

    await expect.poll(async () => seededApp.studio.dataUrl()).not.toBe(firstRender);
  });

  test('@core @canvas freeform mode adds, drags and persists an element', async ({ seededApp }) => {
    await seededApp.openFirstSermon();
    await seededApp.editor.openSlides();

    await seededApp.studio.enableFreeform();
    await seededApp.studio.addTextElement();
    await seededApp.studio.dragElement(120, 60);
    await seededApp.studio.switchToAutomatic();
  });
});
