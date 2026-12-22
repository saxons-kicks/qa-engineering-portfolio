import type { BrowserContext } from '@playwright/test';

export class OfflineController {
  #offline = false;

  constructor(private readonly context: BrowserContext) {}

  get isOffline(): boolean {
    return this.#offline;
  }

  async setOffline(value: boolean): Promise<void> {
    await this.context.setOffline(value);
    this.#offline = value;
  }

  async goOffline(): Promise<void> {
    await this.setOffline(true);
  }

  async goOnline(): Promise<void> {
    await this.setOffline(false);
  }
}
