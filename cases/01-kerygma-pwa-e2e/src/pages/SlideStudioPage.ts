import { expect, type Page } from '@playwright/test';

export class SlideStudioPage {
  constructor(private readonly page: Page) {}

  get canvas() {
    return this.page.locator('canvas').first();
  }

  async selectTheme(name: string): Promise<void> {
    await this.page.getByRole('button', { name }).click();
  }

  async expectPainted(): Promise<void> {
    await expect
      .poll(
        async () =>
          this.canvas.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/png').length),
        { message: 'canvas should be painted with real slide content' },
      )
      .toBeGreaterThan(2_000);
  }

  async expect16x9(): Promise<void> {
    const size = await this.canvas.evaluate((canvas) => {
      const element = canvas as HTMLCanvasElement;
      return { width: element.width, height: element.height };
    });

    expect(size).toEqual({ width: 1920, height: 1080 });
  }

  async dataUrl(): Promise<string> {
    return this.canvas.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/png'));
  }

  async enableFreeform(): Promise<void> {
    await this.page.getByRole('button', { name: /Ativar Modo Livre/i }).click();
    await expect(this.page.getByRole('button', { name: /\+ Texto/i })).toBeVisible();
  }

  async addTextElement(): Promise<void> {
    await this.page.getByRole('button', { name: /\+ Texto/i }).click();
    // New text overlays are appended after the converted title/body overlays.
    await expect(this.page.locator('div.cursor-move').last()).toBeVisible();
  }

  async dragElement(dx: number, dy: number): Promise<void> {
    const element = this.page.locator('div.cursor-move').last();
    await expect(element).toBeVisible();

    const before = await element.boundingBox();
    if (!before) throw new Error('Freeform element is not visible');

    await this.page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(
      before.x + before.width / 2 + dx,
      before.y + before.height / 2 + dy,
      { steps: 12 },
    );
    await this.page.mouse.up();

    await expect
      .poll(
        async () => {
          const after = await element.boundingBox();
          return after ? { x: Math.round(after.x), y: Math.round(after.y) } : null;
        },
        { message: 'freeform element should move after drag-and-drop' },
      )
      .not.toEqual({ x: Math.round(before.x), y: Math.round(before.y) });
  }

  async switchToAutomatic(): Promise<void> {
    await this.page.getByRole('button', { name: /Automático/i }).click();
    await expect(this.page.getByRole('button', { name: /Ativar Modo Livre/i })).toBeVisible();
  }
}
