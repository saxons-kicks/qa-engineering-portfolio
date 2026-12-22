import { expect, type Page } from '@playwright/test';
import type { DownloadInspector } from '@qa-portfolio/test-kit';
import { readSermons, seedKerygmaDb, wipeKerygmaDb } from '../data/seed-db';
import type { SeedData, Sermon } from '../data/models';
import { BackupPage } from './BackupPage';
import { BiblePage } from './BiblePage';
import { ChurchesPage } from './ChurchesPage';
import { ExportPage } from './ExportPage';
import { FullscreenPresenterPage } from './FullscreenPresenterPage';
import { ImportPage } from './ImportPage';
import { LibraryPage } from './LibraryPage';
import { PulpitPage } from './PulpitPage';
import { SermonEditorPage } from './SermonEditorPage';
import { SlideStudioPage } from './SlideStudioPage';

export type AppTab = 'Sermões' | 'Bíblia' | 'Igrejas' | 'Backup';

export class KerygmaApp {
  readonly library: LibraryPage;
  readonly editor: SermonEditorPage;
  readonly studio: SlideStudioPage;
  readonly churches: ChurchesPage;
  readonly backup: BackupPage;
  readonly bible: BiblePage;
  readonly exports: ExportPage;
  readonly importDialog: ImportPage;
  readonly pulpit: PulpitPage;
  readonly presenter: FullscreenPresenterPage;

  constructor(
    readonly page: Page,
    downloads: DownloadInspector,
  ) {
    this.library = new LibraryPage(page);
    this.editor = new SermonEditorPage(page);
    this.studio = new SlideStudioPage(page);
    this.churches = new ChurchesPage(page);
    this.backup = new BackupPage(page, downloads);
    this.bible = new BiblePage(page);
    this.exports = new ExportPage(page, downloads);
    this.importDialog = new ImportPage(page);
    this.pulpit = new PulpitPage(page);
    this.presenter = new FullscreenPresenterPage(page);
  }

  async gotoHome(): Promise<void> {
    await this.page.goto('/');
    await this.expectLibraryReady();
  }

  async expectLibraryReady(): Promise<void> {
    await expect(this.library.heading).toBeVisible();
  }

  async navigateTo(tab: AppTab): Promise<void> {
    await this.page.getByRole('button', { name: tab, exact: true }).click();

    switch (tab) {
      case 'Sermões':
        await this.expectLibraryReady();
        break;
      case 'Bíblia':
        await this.bible.expectReady();
        break;
      case 'Igrejas':
        await expect(this.churches.newChurchButton).toBeVisible();
        break;
      case 'Backup':
        await expect(
          this.page.getByRole('button', { name: 'Tema Claro', exact: true }),
        ).toBeVisible();
        break;
    }
  }

  async openFirstSermon(): Promise<void> {
    await this.library.openFirstSermon();
  }

  async seed(data: SeedData): Promise<void> {
    await seedKerygmaDb(this.page, data);
  }

  async wipeIndexedDb(): Promise<void> {
    await wipeKerygmaDb(this.page);
  }

  async waitForServiceWorkerReady(): Promise<void> {
    await this.page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) {
        throw new Error('Service Worker API is not available in this browser');
      }

      await navigator.serviceWorker.ready;
    });
  }

  async readSermons(): Promise<Sermon[]> {
    return readSermons<Sermon>(this.page);
  }
}
