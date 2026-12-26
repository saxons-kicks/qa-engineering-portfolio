/**
 * Deterministic demo state for the Case 03 cash-register app.
 *
 * Everything here is synthetic. The app itself ships with a real client's
 * catalog; the public portfolio must never depend on it, so every test seeds
 * its own fictional shop, products, sales and licence state before boot.
 */

export const STORAGE_KEYS = {
  products: 'whiteops_hortifruti_products_v1',
  sales: 'whiteops_hortifruti_sales_v1',
  settings: 'whiteops_hortifruti_settings_v1',
  license: 'whiteops_hortifruti_license_v1',
} as const;

export type SaleUnit = 'kg' | 'un' | 'maco' | 'bandeja' | 'cartela' | 'meia_duzia' | 'duzia';

export interface DemoProduct {
  id: string;
  name: string;
  shortName: string;
  category: 'frutas' | 'legumes' | 'verduras' | 'outros';
  unit: SaleUnit;
  priceCents: number;
  costCents?: number;
  emoji?: string;
  accentBg: string;
  popular: boolean;
  active: boolean;
  updatedAt: string;
}

export interface DemoStoreSettings {
  storeName: string;
  storeSubtitle: string;
  city: string;
  ownerWhatsapp: string;
  pixKey: string;
  pixBeneficiary: string;
}

export const DEMO_STORE: DemoStoreSettings = {
  storeName: 'Hortifruti Demo',
  storeSubtitle: 'Banca de bairro',
  city: 'Cidade Exemplo - CE',
  ownerWhatsapp: '',
  pixKey: '',
  pixBeneficiary: 'HORTIFRUTI DEMO',
};

const AT = '2026-01-05T09:00:00.000Z';

/**
 * Prices are chosen so every monetary assertion is exact:
 * - alface 2,50 (un)     → 3 units = 7,50 → "Tirar R$ 0,50" is visible
 * - tomate 8,99/kg       → 0,805 kg = 7,24
 * - morango 12,00 (bdj)  → cost 8,00 → profit tracking
 */
export const DEMO_PRODUCTS: DemoProduct[] = [
  { id: 'p-banana', name: 'Banana Prata', shortName: 'Banana Prata', category: 'frutas', unit: 'kg', priceCents: 699, costCents: 420, emoji: '\u{1F34C}', accentBg: 'bg-yellow-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-tomate', name: 'Tomate Salada', shortName: 'Tomate Salada', category: 'legumes', unit: 'kg', priceCents: 899, costCents: 540, emoji: '\u{1F345}', accentBg: 'bg-red-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-alface', name: 'Alface Crespa', shortName: 'Alface Crespa', category: 'verduras', unit: 'un', priceCents: 250, costCents: 120, emoji: '\u{1F96C}', accentBg: 'bg-green-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-cheiro', name: 'Cheiro Verde', shortName: 'Cheiro Verde', category: 'outros', unit: 'maco', priceCents: 400, emoji: '\u{1F33F}', accentBg: 'bg-emerald-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-morango', name: 'Morango', shortName: 'Morango', category: 'frutas', unit: 'bandeja', priceCents: 1200, costCents: 800, emoji: '\u{1F353}', accentBg: 'bg-rose-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-ovos', name: 'Ovos Vermelhos', shortName: 'Ovos Vermelhos', category: 'outros', unit: 'cartela', priceCents: 1500, emoji: '\u{1F95A}', accentBg: 'bg-amber-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-laranja', name: 'Laranja Lima', shortName: 'Laranja Lima', category: 'frutas', unit: 'meia_duzia', priceCents: 600, emoji: '\u{1F34A}', accentBg: 'bg-orange-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-manga', name: 'Manga Palmer', shortName: 'Manga Palmer', category: 'frutas', unit: 'duzia', priceCents: 1100, emoji: '\u{1F96D}', accentBg: 'bg-yellow-100', popular: true, active: true, updatedAt: AT },
  { id: 'p-cebola', name: 'Cebola Branca', shortName: 'Cebola Branca', category: 'legumes', unit: 'kg', priceCents: 749, emoji: '\u{1F9C5}', accentBg: 'bg-violet-100', popular: true, active: false, updatedAt: AT },
];

export interface LicenseSeedOptions {
  /** Days since the trial started. 0 = fresh trial, 8 = expired. */
  trialAgeDays?: number;
  /** When true the stored clock is ahead of "now", simulating a rollback. */
  suspended?: boolean;
}

export function demoLicenseState(options: LicenseSeedOptions = {}): string {
  const now = Date.now();
  const trialAgeDays = options.trialAgeDays ?? 0;
  return JSON.stringify({
    deviceId: 'DEMO-DEVICE-0001',
    trialStartedAt: now - trialAgeDays * 24 * 60 * 60 * 1000,
    maxSeenAt: options.suspended ? now + 60 * 60 * 1000 : now,
  });
}

export interface DemoSeed {
  store?: DemoStoreSettings;
  products?: DemoProduct[];
  sales?: unknown[];
  license?: LicenseSeedOptions | null;
}

export function demoSeed(seed: DemoSeed = {}): Record<string, string> {
  const values: Record<string, string> = {
    [STORAGE_KEYS.products]: JSON.stringify(seed.products ?? DEMO_PRODUCTS),
    [STORAGE_KEYS.sales]: JSON.stringify(seed.sales ?? []),
    [STORAGE_KEYS.settings]: JSON.stringify(seed.store ?? DEMO_STORE),
  };

  if (seed.license !== null) {
    values[STORAGE_KEYS.license] = demoLicenseState(seed.license ?? {});
  }

  return values;
}
