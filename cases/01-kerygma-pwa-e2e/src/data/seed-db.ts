import type { Page } from '@playwright/test';
import type { SeedData } from './models';

export const KERYGMA_DB_NAME = 'kerygma_db';

/**
 * Replaces the app's IndexedDB content with a deterministic dataset.
 *
 * The app is loaded first so Dexie creates the schema, then we clear and
 * bulk-put fixed records. This avoids depending on the welcome sample data and
 * keeps tests independent from each other.
 */
export async function seedKerygmaDb(page: Page, data: SeedData): Promise<void> {
  await page.evaluate(
    async ({ dbName, seed }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(dbName);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      const stores = Object.keys(seed) as Array<keyof typeof seed>;
      const tx = db.transaction(stores, 'readwrite');

      for (const storeName of stores) {
        const store = tx.objectStore(storeName);
        store.clear();

        for (const record of seed[storeName]) {
          store.put(record);
        }
      }

      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });

      db.close();
    },
    { dbName: KERYGMA_DB_NAME, seed: data },
  );
}

export async function wipeKerygmaDb(page: Page): Promise<void> {
  await page.evaluate(async (dbName) => {
    await new Promise<void>((resolve) => {
      const request = indexedDB.deleteDatabase(dbName);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    });
  }, KERYGMA_DB_NAME);
}

export async function readSermons<T>(page: Page): Promise<T[]> {
  return page.evaluate(async (dbName) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    const tx = db.transaction('sermons', 'readonly');
    const store = tx.objectStore('sermons');
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();
    return rows;
  }, KERYGMA_DB_NAME) as Promise<T[]>;
}
