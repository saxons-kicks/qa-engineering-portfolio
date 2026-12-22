import { expect, type Page } from '@playwright/test';

export class PulpitPage {
  constructor(private readonly page: Page) {}

  get finishButton() {
    return this.page.getByRole('button', { name: /Concluir & Registrar/i });
  }

  async expectReady(): Promise<void> {
    await expect(this.finishButton).toBeVisible();
  }

  async increaseFont(): Promise<void> {
    await this.page.getByRole('button', { name: 'LG', exact: true }).click();
    await expect(this.page.getByRole('button', { name: 'XL', exact: true })).toBeVisible();
  }

  async toggleTheme(): Promise<void> {
    await this.page.getByTitle('Alternar tema escuro/claro').click();
    await expect(this.page.locator('div.fixed.inset-0').first()).toHaveClass(/bg-\[#fbfaf7\]/);
  }

  async clickSlideCue(index: number): Promise<void> {
    const cue = this.page.getByRole('button', { name: new RegExp(`SLIDE ${index}`, 'i') }).first();
    if (await cue.isVisible().catch(() => false)) {
      await cue.click();
    }
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
    await expect(this.page.getByRole('heading', { name: 'Registrar Pregação' })).toBeVisible();
  }

  async cancel(): Promise<void> {
    await this.page.getByRole('button', { name: 'Cancelar' }).click();
  }
}
