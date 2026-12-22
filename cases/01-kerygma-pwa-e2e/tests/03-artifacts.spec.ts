import { expect, test } from '../src/fixtures';
import { createNoisePng, createPptxWithImageBuffer, PPTX_MIME } from '../src/support/pptx';

test.describe('Binary artifacts', () => {
  test.beforeEach(async ({ seededApp }) => {
    await seededApp.openFirstSermon();
    await seededApp.editor.openExport();
  });

  test('@artifacts @desktop locked PPTX contains 1080p PNGs and speaker notes', async ({
    downloadInspector,
    seededApp,
  }) => {
    const download = await seededApp.exports.lockedPptx();
    const inspection = await downloadInspector.assertPptx(download, {
      minPngs: 4,
      expectSpeakerNotes: true,
    });

    expect(inspection.pngs).toHaveLength(4);
    expect(inspection.pngs.every((png) => png.bytes > 0)).toBe(true);
  });

  test('@artifacts @desktop PDF header and editable PPTX XML are valid', async ({
    downloadInspector,
    seededApp,
  }) => {
    const pdf = await seededApp.exports.pdf();
    await downloadInspector.assertPdf(pdf);

    const editable = await seededApp.exports.editablePptx();
    const zip = await downloadInspector.zip(editable);
    const slideXml = await zip.file('ppt/slides/slide1.xml')?.async('string');

    expect(slideXml).toBeTruthy();
    expect(slideXml).toContain('<p:sld');
  });

  test('@artifacts @desktop standalone HTML works offline with keyboard shortcuts', async ({
    downloadInspector,
    seededApp,
  }) => {
    const html = await seededApp.exports.offlineHtml();
    const content = await downloadInspector.text(html);

    expect(content).toContain('id="counter"');
    expect(content).toContain('data:image/jpeg;base64,');

    const offline = await downloadInspector.openOfflineHtml(content);
    try {
      await expect(offline.page.locator('#counter')).toHaveText(/^1 \/ \d+$/);
      await offline.page.keyboard.press('ArrowRight');
      await expect(offline.page.locator('#counter')).toHaveText(/^2 \/ \d+$/);
      await offline.page.keyboard.press('b');
      await expect(offline.page.locator('#blackout')).toBeVisible();
    } finally {
      await offline.dispose();
    }
  });

  test('@artifacts @desktop portable bundle and full backup ZIP round-trip', async ({
    downloadInspector,
    seededApp,
  }) => {
    const bundle = await seededApp.exports.bundle();
    const bundleJson = JSON.parse(await downloadInspector.text(bundle)) as {
      format: string;
      sermon: { slides: unknown[] };
    };

    expect(bundleJson.format).toBe('kerygma-sermon-v1');
    expect(bundleJson.sermon.slides.length).toBeGreaterThanOrEqual(4);

    await seededApp.navigateTo('Backup');
    const backup = await seededApp.backup.exportBackup();
    const backupBuffer = await downloadInspector.bytes(backup);
    const backupZip = await downloadInspector.zip(backup);
    const backupJson = JSON.parse(
      (await backupZip.file('kerygma-backup.json')?.async('string')) ?? '{}',
    ) as { format: string; sermons: unknown[] };

    expect(backupJson.format).toBe('kerygma-backup-v1');
    expect(backupJson.sermons.length).toBeGreaterThanOrEqual(2);

    await seededApp.wipeIndexedDb();
    await seededApp.page.reload();
    await seededApp.expectLibraryReady();
    await seededApp.navigateTo('Backup');
    await seededApp.backup.restoreBackup(backupBuffer);

    await seededApp.navigateTo('Sermões');
    await expect(
      seededApp.library.sermonCard('Mordomia Cristã: Administradores da Graça'),
    ).toBeVisible();
  });

  test('@artifacts @desktop PPTX import preserves an 8-10 MB slide image', async ({ seededApp }) => {
    test.setTimeout(120_000);
    const image = createNoisePng(1920, 1080);
    expect(image.byteLength).toBeGreaterThan(8_000_000);

    const pptx = await createPptxWithImageBuffer('Sermao com Imagem Grande', image);

    await seededApp.navigateTo('Sermões');
    await seededApp.importDialog.open();
    await seededApp.importDialog.upload([
      {
        name: 'Sermao_com_Imagem_Grande.pptx',
        mimeType: PPTX_MIME,
        buffer: pptx,
      },
    ]);
    await seededApp.importDialog.expectDetectedSermons(1);
    await seededApp.importDialog.importGroup();

    // A single imported sermon opens in the editor automatically.
    await expect(
      seededApp.page.getByRole('textbox', { name: /Título do sermão/i }),
    ).toHaveValue(/Sermao com Imagem Grande/i, { timeout: 30_000 });

    await seededApp.navigateTo('Sermões');
    await expect(seededApp.library.sermonCard(/Sermao com Imagem Grande/i)).toBeVisible();

    const sermons = await seededApp.readSermons();
    const imported = sermons.find((sermon) => /imagem grande/i.test(sermon.title));

    expect(imported, 'imported sermon should be persisted in IndexedDB').toBeTruthy();

    // The first slide is a cover and stores its imported picture as backgroundImage.
    const slideWithImage = imported?.slides.find(
      (slide) =>
        slide.backgroundImage ||
        slide.imageDataUrl ||
        slide.elements?.some((element) => element.imageDataUrl),
    );
    const dataUrl =
      slideWithImage?.backgroundImage ??
      slideWithImage?.imageDataUrl ??
      slideWithImage?.elements?.find((element) => element.imageDataUrl)?.imageDataUrl;

    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
    expect((dataUrl ?? '').length).toBeGreaterThan(1_000_000);
  });
});
