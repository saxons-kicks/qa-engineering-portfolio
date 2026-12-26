import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Intent-level page object for the cash-register app.
 *
 * Locators use roles, labels and visible text — the same surface a screen
 * reader or an external automation tool sees. Structural CSS is used only for
 * the price row (the app exposes no role for a catalog row) and for the
 * scroll-lock probe, which is a layout concern by definition.
 */
export class CashRegisterApp {
  constructor(readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(this.tab('Caixa')).toBeVisible();
  }

  tab(name: 'Caixa' | 'Preços' | 'Dia' | 'Ajustes'): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  async openTab(name: 'Caixa' | 'Preços' | 'Dia' | 'Ajustes'): Promise<void> {
    await this.tab(name).click();
  }

  get storeName(): Locator {
    return this.page.getByText('Hortifruti Demo').first();
  }

  get searchInput(): Locator {
    return this.page.getByPlaceholder('Buscar produto...');
  }

  get pricesSearchInput(): Locator {
    return this.page.getByPlaceholder('Pesquisar produto para mudar preço...');
  }

  product(name: string | RegExp): Locator {
    return this.page.getByRole('button', { name }).first();
  }

  async search(term: string): Promise<void> {
    await this.searchInput.fill(term);
  }

  async clearSearch(): Promise<void> {
    await this.searchInput.fill('');
  }

  get emptySearchMessage(): Locator {
    return this.page.getByText(/Nenhum produto encontrado para/);
  }

  /** Non-kg products are added on tap; kg opens the weight keypad. */
  async addUnitProduct(name: string | RegExp): Promise<void> {
    await this.product(name).click();
  }

  async openWeightProduct(name: string | RegExp): Promise<void> {
    await this.product(name).click();
    await expect(this.keypadToggle('Peso da balança')).toBeVisible();
  }

  keypadToggle(name: 'Peso da balança' | 'Valor direto (R$)'): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  keypadDigit(digit: number): Locator {
    return this.page.getByRole('button', { name: String(digit), exact: true }).last();
  }

  async typeOnKeypad(digits: string): Promise<void> {
    for (const digit of digits) {
      await this.keypadDigit(Number(digit)).click();
    }
  }

  get keypadConfirm(): Locator {
    return this.page.getByRole('button', { name: /^Adicionar •/ });
  }

  async confirmKeypad(): Promise<void> {
    await this.keypadConfirm.click();
  }

  /** Adds a weight-priced product, e.g. grams '805' → 0,805 kg. */
  async addWeight(name: string | RegExp, grams: string): Promise<void> {
    await this.openWeightProduct(name);
    await this.typeOnKeypad(grams);
    await this.confirmKeypad();
  }

  /** Adds a kg product with a direct price in cents, e.g. 1000 → R$ 10,00. */
  async addDirectPrice(name: string | RegExp, cents: number): Promise<void> {
    await this.openWeightProduct(name);
    await this.keypadToggle('Valor direto (R$)').click();
    await this.typeOnKeypad(String(cents));
    await this.confirmKeypad();
  }

  get cobrarButton(): Locator {
    return this.page.getByRole('button', { name: /Cobrar/ });
  }

  async openCheckout(): Promise<void> {
    await this.cobrarButton.click();
    await expect(this.checkoutDialog).toBeVisible();
  }

  get checkoutDialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Cobrar pedido' });
  }

  async choosePayment(method: 'Dinheiro' | 'Pix' | 'Cartão'): Promise<void> {
    await this.checkoutDialog.getByRole('button', { name: method, exact: true }).click();
  }

  get cashInput(): Locator {
    return this.page.locator('#cash-received');
  }

  async enterCash(cents: string): Promise<void> {
    await this.cashInput.fill(cents);
  }

  get dropCentsButton(): Locator {
    return this.checkoutDialog.getByRole('button', { name: /^Tirar R\$/ });
  }

  get finalizeButton(): Locator {
    return this.checkoutDialog.getByRole('button', { name: /^Finalizar Venda/ });
  }

  async finalize(): Promise<void> {
    await this.finalizeButton.click();
  }

  async downloadReceiptPdf(): Promise<void> {
    await this.page.getByRole('button', { name: 'Notinha em PDF' }).click();
  }

  async expectAlert(title: string | RegExp): Promise<Locator> {
    const dialog = this.page.getByRole('alertdialog', { name: title });
    await expect(dialog).toBeVisible();
    return dialog;
  }

  // ---- Preços -------------------------------------------------------------

  async openPrices(): Promise<void> {
    await this.openTab('Preços');
    await expect(this.pricesSearchInput).toBeVisible();
  }

  /** Catalog row contains the product name and the per-row controls. */
  priceRow(name: string | RegExp): Locator {
    return this.page
      .getByText(name)
      .locator('xpath=ancestor::div[contains(@class,"rounded-2xl")]')
      .first();
  }

  rowToggle(name: string | RegExp, state: 'No caixa' | 'Oculto'): Locator {
    return this.priceRow(name).getByRole('button', { name: state, exact: true });
  }

  async increasePriceByCents(name: string | RegExp): Promise<void> {
    await this.priceRow(name)
      .getByRole('button', { name: /^Aumentar R\$ 0,50/ })
      .click();
  }

  get newProductToggle(): Locator {
    return this.page.getByRole('button', { name: 'Novo', exact: true });
  }

  // Labels, not placeholders: every field of the form must expose a
  // programmatic name (HOR-005), and locating by label keeps that contract
  // enforced by every test that creates a product.
  get newProductName(): Locator {
    return this.page.getByLabel(/Nome do produto/);
  }

  get newProductPrice(): Locator {
    return this.page.getByLabel(/Valor de venda/);
  }

  get newProductCost(): Locator {
    return this.page.getByLabel(/Valor de compra/);
  }

  get newProductCategory(): Locator {
    return this.page.getByLabel('Categoria', { exact: true });
  }

  get newProductUnit(): Locator {
    return this.page.getByLabel('Vende por', { exact: true });
  }

  get saveNewProduct(): Locator {
    return this.page.getByRole('button', { name: 'Salvar produto' });
  }

  async createProduct(input: { name: string; price: string; cost?: string }): Promise<void> {
    await this.newProductToggle.click();
    await this.newProductName.fill(input.name);
    await this.newProductPrice.fill(input.price);
    if (input.cost) await this.newProductCost.fill(input.cost);
    await this.saveNewProduct.click();
  }

  // ---- Ajustes ------------------------------------------------------------

  get settingsWhatsapp(): Locator {
    return this.page.getByPlaceholder('(88) 99999-0000');
  }

  get settingsPixKey(): Locator {
    return this.page.getByPlaceholder('Digite a chave Pix da loja aqui');
  }

  get saveSettingsButton(): Locator {
    return this.page.getByRole('button', { name: 'Salvar alterações' });
  }

  get bodyScrollState(): Promise<{ position: string; overflow: string; top: string }> {
    return this.page.evaluate(() => ({
      position: document.body.style.position,
      overflow: document.documentElement.style.overflow,
      top: document.body.style.top,
    }));
  }
}
