import { expect, type Download, type Page } from '@playwright/test';
import type { DownloadInspector } from '@qa-portfolio/test-kit';

export class ExportPage {
  constructor(
    private readonly page: Page,
    private readonly downloads: DownloadInspector,
  ) {}

  async open(): Promise<void> {
    await this.page.getByRole('button', { name: /Exportar & Histórico/i }).click();
    await expect(this.page.getByRole('button', { name: /PPTX Travado \(1080p\)/i })).toBeVisible();
  }

  lockedPptx(): Promise<Download> {
    return this.downloads.capture(() =>
      this.page.getByRole('button', { name: /PPTX Travado \(1080p\)/i }).click(),
    );
  }

  pdf(): Promise<Download> {
    return this.downloads.capture(() =>
      this.page.getByRole('button', { name: /PDF 16:9 Travado/i }).click(),
    );
  }

  editablePptx(): Promise<Download> {
    return this.downloads.capture(() =>
      this.page.getByRole('button', { name: /PPTX Editável/i }).click(),
    );
  }

  offlineHtml(): Promise<Download> {
    return this.downloads.capture(() =>
      this.page.getByRole('button', { name: /HTML Único Offline/i }).click(),
    );
  }

  bundle(): Promise<Download> {
    return this.downloads.capture(() =>
      this.page.getByRole('button', { name: /Exportar Pacote Portátil/i }).click(),
    );
  }
}
