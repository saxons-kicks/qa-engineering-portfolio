import { expect, type Page } from '@playwright/test';

export class BiblePage {
  constructor(private readonly page: Page) {}

  get readyIndicator() {
    return this.page.getByText(/Tradução ativa:/i);
  }

  async expectReady(): Promise<void> {
    await expect(this.readyIndicator).toBeVisible();
  }

  async search(reference: string, expectedText: RegExp): Promise<void> {
    await this.page.getByPlaceholder(/Digite referência/i).fill(reference);
    await expect(this.page.getByText(reference, { exact: false }).first()).toBeVisible();
    await expect(this.page.getByText(expectedText).first()).toBeVisible();
  }
}
