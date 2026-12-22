import { expect, type Page } from '@playwright/test';

export interface ImportFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export class ImportPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.getByRole('button', { name: /Importar \(\.pptx/i }).click();
  }

  async upload(files: ImportFile[]): Promise<void> {
    await this.page.locator('input[type="file"][accept*=".pptx"]').setInputFiles(files);
  }

  async expectDetectedSermons(count: number): Promise<void> {
    await expect(
      this.page.getByText(new RegExp(`${count} sermão\\(ões\\) detectado\\(s\\)`, 'i')),
    ).toBeVisible({ timeout: 30_000 });
  }

  async expectGroupedVersions(count: number): Promise<void> {
    await expect(
      this.page.getByText(new RegExp(`${count} versões unificadas`, 'i')),
    ).toBeVisible({ timeout: 30_000 });
  }

  async importGroup(): Promise<void> {
    await this.page.getByRole('button', { name: /Importar 1 Sermão/i }).click();
  }
}
