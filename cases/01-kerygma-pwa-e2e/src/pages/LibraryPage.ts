import { expect, type Page } from '@playwright/test';

export class LibraryPage {
  constructor(private readonly page: Page) {}

  get heading() {
    return this.page.getByRole('heading', { name: 'Biblioteca de Sermões' });
  }

  get newSermonButton() {
    return this.page.getByRole('button', { name: /Novo Sermão/i });
  }

  get importButton() {
    return this.page.getByRole('button', { name: /Importar \(\.pptx/i });
  }

  get churchFilter() {
    return this.page.locator('select').first();
  }

  sermonCard(title: string | RegExp) {
    return this.page.getByText(title).first();
  }

  async openFirstSermon(): Promise<void> {
    await this.page.getByRole('button', { name: 'Abrir' }).first().click();
    await expect(this.page.getByRole('button', { name: /Esboço em Blocos/i })).toBeVisible();
  }

  async openNewSermonDialog(): Promise<void> {
    await this.newSermonButton.click();
    await expect(this.page.getByPlaceholder(/Mordomia Cristã/i)).toBeVisible();
  }

  async filterByChurch(label: string): Promise<void> {
    await this.churchFilter.selectOption({ label });
  }

  async openPulpit(): Promise<void> {
    await this.page.getByRole('button', { name: 'Púlpito', exact: true }).first().click();
    await expect(this.page.getByText(/Concluir & Registrar/i)).toBeVisible();
  }
}
