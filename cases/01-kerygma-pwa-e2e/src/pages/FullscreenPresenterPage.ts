import { expect, type Page } from '@playwright/test';

export class FullscreenPresenterPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.getByRole('button', { name: /Tela Cheia/i }).click();
    await expect(this.page.getByText(/^1 \/ \d+$/)).toBeVisible();
  }

  async next(): Promise<void> {
    await this.page.keyboard.press('ArrowRight');
    await expect(this.page.getByText(/^2 \/ \d+$/)).toBeVisible();
  }

  async blackout(): Promise<void> {
    await this.page.keyboard.press('b');
    await expect(this.page.getByText(/Tela preta/i)).toBeVisible();
  }

  async exit(): Promise<void> {
    await this.page.keyboard.press('Escape');
    await expect(this.page.getByRole('button', { name: /Esboço em Blocos/i })).toBeVisible();
  }
}
