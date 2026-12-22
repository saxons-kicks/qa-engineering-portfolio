import { expect, type Page } from '@playwright/test';

export class SermonEditorPage {
  constructor(private readonly page: Page) {}

  get outlineTab() {
    return this.page.getByRole('button', { name: /Esboço em Blocos/i });
  }

  get slidesTab() {
    return this.page.getByRole('button', { name: /Estúdio de Slides/i });
  }

  get versionsTab() {
    return this.page.getByRole('button', { name: /Versões/i });
  }

  get exportTab() {
    return this.page.getByRole('button', { name: /Exportar & Histórico/i });
  }

  async openSlides(): Promise<void> {
    await this.slidesTab.click();
    await expect(this.page.locator('canvas').first()).toBeVisible();
  }

  async lookupVerse(reference: string): Promise<void> {
    const input = this.page.getByPlaceholder(/Referência \(ex\.: Ml 3:10/i).first();
    await input.fill(reference);

    const lookup = this.page.getByRole('button', { name: /Buscar Bíblia/i }).first();
    // The BLIVRE dataset is fetched asynchronously on app start. Retry the lookup
    // until it actually runs instead of silently accepting the "still loading" toast.
    await expect
      .poll(
        async () => {
          await lookup.click();
          return this.page
            .getByText(/inserido no bloco|não encontrada/i)
            .first()
            .isVisible()
            .catch(() => false);
        },
        { timeout: 20_000, message: 'Bible dataset should finish loading' },
      )
      .toBe(true);
  }

  async insertResource(title: string): Promise<void> {
    await this.page.getByRole('button', { name: /Inserir do Banco de Citações/i }).click();
    await this.page.getByRole('button', { name: new RegExp(title, 'i') }).click();
    await expect(this.page.getByText(/inserido no esboço/i)).toBeVisible();
  }

  async saveVersion(label: string): Promise<void> {
    await this.versionsTab.click();
    await this.page.getByPlaceholder(/Culto Jovem 20min/i).fill(label);
    await this.page.getByRole('button', { name: /Salvar Snapshot Agora/i }).click();
    await expect(this.page.getByText(label).first()).toBeVisible();
  }

  async restoreFirstVersion(): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.page.getByRole('button', { name: 'Restaurar' }).first().click();
    await expect(this.page.getByText(/Auto-backup antes de/i)).toBeVisible();
  }

  async openExport(): Promise<void> {
    await this.exportTab.click();
    await expect(this.page.getByRole('button', { name: /PPTX Travado \(1080p\)/i })).toBeVisible();
  }
}
