import { expect, type Download, type Page } from '@playwright/test';
import type { DownloadInspector } from '@qa-portfolio/test-kit';

export class BackupPage {
  constructor(
    private readonly page: Page,
    private readonly downloads: DownloadInspector,
  ) {}

  async setTheme(theme: 'dark' | 'light'): Promise<void> {
    await this.page
      .getByRole('button', { name: theme === 'dark' ? 'Tema Escuro' : 'Tema Claro', exact: true })
      .click();
  }

  async expectDark(enabled: boolean): Promise<void> {
    const html = this.page.locator('html');
    if (enabled) {
      await expect(html).toHaveClass(/dark/);
    } else {
      await expect(html).not.toHaveClass(/dark/);
    }
  }

  async exportBackup(): Promise<Download> {
    return this.downloads.capture(() =>
      this.page.getByRole('button', { name: /Exportar Backup Completo/i }).click(),
    );
  }

  async restoreBackup(buffer: Buffer): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.page.locator('input[type="file"][accept=".zip"]').setInputFiles({
      name: 'kerygma_backup_test.zip',
      mimeType: 'application/zip',
      buffer,
    });
    await expect(this.page.getByText(/Backup restaurado/i)).toBeVisible();
  }
}
