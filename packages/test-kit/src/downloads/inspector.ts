import fs from 'node:fs/promises';
import { expect, type BrowserContext, type Download, type Page } from '@playwright/test';
import JSZip from 'jszip';
import { readPngSize, type PngSize } from '../files/png';

export interface PptxAssertions {
  minPngs?: number;
  expectSpeakerNotes?: boolean;
}

export interface PptxInspection {
  zip: JSZip;
  pngs: Array<PngSize & { name: string; bytes: number }>;
  notes: string[];
}

export interface OfflineHtmlPage {
  page: Page;
  dispose: () => Promise<void>;
}

export class DownloadInspector {
  constructor(
    private readonly page: Page,
    private readonly context: BrowserContext,
  ) {}

  async capture(action: () => Promise<void>): Promise<Download> {
    const [download] = await Promise.all([this.page.waitForEvent('download'), action()]);
    return download;
  }

  async bytes(download: Download): Promise<Buffer> {
    const filePath = await download.path();

    if (!filePath) {
      throw new Error(`No downloaded file available for ${download.suggestedFilename()}`);
    }

    return fs.readFile(filePath);
  }

  async text(download: Download): Promise<string> {
    return (await this.bytes(download)).toString('utf8');
  }

  async zip(download: Download): Promise<JSZip> {
    return JSZip.loadAsync(await this.bytes(download));
  }

  async assertPdf(download: Download): Promise<void> {
    const bytes = await this.bytes(download);

    expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(bytes.subarray(-2048).toString('ascii')).toContain('%%EOF');
  }

  async assertPptx(download: Download, assertions: PptxAssertions = {}): Promise<PptxInspection> {
    const zip = await this.zip(download);
    const pngNames = Object.keys(zip.files).filter((name) => /^ppt\/media\/.+\.png$/i.test(name));
    const pngs: PptxInspection['pngs'] = [];

    for (const name of pngNames) {
      const file = zip.files[name];
      if (!file) continue;

      const bytes = await file.async('nodebuffer');
      pngs.push({ name, bytes: bytes.byteLength, ...readPngSize(bytes) });
    }

    if (assertions.minPngs !== undefined) {
      expect(pngs.length, 'PPTX should contain rendered slide PNGs').toBeGreaterThanOrEqual(
        assertions.minPngs,
      );
    }

    for (const png of pngs) {
      expect(png, `${png.name} should be a 16:9 1080p render`).toMatchObject({
        width: 1920,
        height: 1080,
      });
    }

    const noteNames = Object.keys(zip.files).filter((name) =>
      /^ppt\/notesSlides\/notesSlide\d+\.xml$/i.test(name),
    );
    const notes: string[] = [];

    for (const name of noteNames) {
      const file = zip.files[name];
      if (file) notes.push(await file.async('string'));
    }

    if (assertions.expectSpeakerNotes) {
      expect(notes.length, 'PPTX should contain speaker notes').toBeGreaterThan(0);
      expect(notes.join('\n')).toMatch(/<a:t>[^<]+<\/a:t>/);
    }

    return { zip, pngs, notes };
  }

  async openOfflineHtml(html: string): Promise<OfflineHtmlPage> {
    await this.context.setOffline(true);
    const page = await this.context.newPage();
    await page.setContent(html, { waitUntil: 'load' });

    return {
      page,
      dispose: async () => {
        await page.close();
        await this.context.setOffline(false);
      },
    };
  }
}
