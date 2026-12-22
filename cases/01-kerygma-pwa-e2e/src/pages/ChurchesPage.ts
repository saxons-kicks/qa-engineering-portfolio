import { expect, type Page } from '@playwright/test';

export class ChurchesPage {
  constructor(private readonly page: Page) {}

  get newChurchButton() {
    return this.page.getByRole('button', { name: /Nova Igreja/i });
  }

  get registerPreachingButton() {
    return this.page.getByRole('button', { name: /\+ Registrar pregação aqui/i }).first();
  }

  async createChurch(name: string): Promise<void> {
    await this.newChurchButton.click();
    await this.page.getByPlaceholder(/IASD Jardim Europa/i).fill(name);
    await this.page.getByRole('button', { name: /Salvar Igreja/i }).click();
    await expect(this.page.getByRole('heading', { level: 2, name })).toBeVisible();
  }

  async openRegisterPreaching(): Promise<void> {
    await this.registerPreachingButton.click();
    await expect(this.page.getByRole('heading', { name: 'Registrar Pregação' })).toBeVisible();
  }

  async selectSermon(title: string): Promise<void> {
    await this.page.locator('form select').first().selectOption({ label: title });
  }

  async saveRegistration(): Promise<void> {
    await this.page.getByRole('button', { name: /Salvar Registro/i }).click();
  }

  async registerPreaching(title: string): Promise<void> {
    await this.openRegisterPreaching();
    await this.selectSermon(title);
    await this.saveRegistration();
  }

  async expectPreachedCount(count: number): Promise<void> {
    await expect(
      this.page.getByText(new RegExp(`Já pregados nesta igreja \\(${count}\\)`, 'i')),
    ).toBeVisible();
  }

  async expectRepetitionAlert(): Promise<void> {
    await expect(this.page.getByText(/Atenção — já pregado nesta igreja!/i)).toBeVisible();
  }

  async cancel(): Promise<void> {
    await this.page.getByRole('button', { name: 'Cancelar' }).click();
  }
}
