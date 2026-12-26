import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

import { clickByText, clickSelector, switchToWebview, waitForExpression } from '../lib/webview.mjs';

export const title = 'WebView proofs: seeded trial, modal scroll lock, receipt PDF artifact';

function listCacheFiles(adb, device, appPackage) {
  const result = spawnSync(adb, ['-s', device, 'shell', 'run-as', appPackage, 'ls', 'cache'], {
    encoding: 'utf8',
  });
  if (result.status !== 0) return [];
  return result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

async function waitForReceiptFile(adb, device, appPackage, timeoutMs = 20_000) {
  const startedAt = Date.now();
  for (;;) {
    const file = listCacheFiles(adb, device, appPackage).find((name) =>
      /^notinha-pedido-.+\.pdf$/.test(name),
    );
    if (file) return file;
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error(
        `receipt PDF never appeared in cache. Files: ${JSON.stringify(listCacheFiles(adb, device, appPackage))}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

export default async function run({ driver, adb, device, appPackage, artifacts }) {
  await switchToWebview(driver);
  try {
    await waitForExpression(driver, `document.body && document.body.innerText.includes('Caixa')`, 30_000);

    // 1. The trial license is bootstrapped before any UI interaction.
    const license = await driver.execute(() => {
      const raw = window.localStorage.getItem('whiteops_hortifruti_license_v1');
      return raw ? JSON.parse(raw) : null;
    });
    assert.ok(license, 'trial license was not seeded on first boot');
    assert.ok(license.deviceId, 'license state has no deviceId');
    assert.ok(license.trialStartedAt, 'license state has no trialStartedAt');

    // 2. Scroll lock behind a real modal (calculator sheet).
    await clickSelector(
      driver,
      '[aria-label="Calc, abrir calculadora"], [aria-label="Abrir calculadora"]',
    );
    await waitForExpression(driver, `document.body.style.position === 'fixed'`, 10_000);
    const lock = await driver.execute(() => ({
      position: document.body.style.position,
      bodyOverflow: document.body.style.overflow,
      rootOverflow: document.documentElement.style.overflow,
      top: document.body.style.top,
      scrollY: window.scrollY,
    }));
    assert.equal(lock.position, 'fixed');
    assert.equal(lock.bodyOverflow, 'hidden');
    assert.equal(lock.rootOverflow, 'hidden');
    assert.match(lock.top, /^-?\d+px$/);

    await driver.execute(() => window.scrollBy(0, 400));
    assert.equal(await driver.execute(() => window.scrollY), 0, 'page scrolled behind the modal');

    await clickSelector(driver, '[aria-label="Fechar calculadora"]');
    await waitForExpression(
      driver,
      `document.body.style.position === '' && document.documentElement.style.overflow === ''`,
      10_000,
    );

    // 3. Sale → receipt PDF. On Android the file is written to the app cache and
    // handed to the share sheet, so read the artifact through adb bytes.
    // The sales grid shows `shortName`, so the accessible text is "Alface"
    // (not the full catalog name "Alface Crespa"). Match the name next to its
    // price so the tap cannot land on the wrong card.
    await clickByText(driver, 'Alface\\s*R\\$');
    await clickByText(driver, 'Cobrar');
    await waitForExpression(
      driver,
      `!!document.querySelector('[role="dialog"][aria-label="Cobrar pedido"]')`,
      10_000,
    );
    await clickByText(driver, '^Dinheiro$');
    const filled = await driver.execute(() => {
      const input = document.querySelector('#cash-received');
      if (!input) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, '2000');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    });
    assert.equal(filled, true, 'cash input not found');
    await clickByText(driver, '^Finalizar Venda');
    await waitForExpression(driver, `document.body.innerText.includes('Notinha em PDF')`, 15_000);

    const sales = await driver.execute(() => {
      const raw = window.localStorage.getItem('whiteops_hortifruti_sales_v1');
      return raw ? JSON.parse(raw).length : 0;
    });
    assert.ok(sales >= 1, 'finalized sale was not persisted');

    await clickByText(driver, '^Notinha em PDF$');
    const fileName = await waitForReceiptFile(adb, device, appPackage);
    const bytes = execFileSync(
      adb,
      ['-s', device, 'shell', 'run-as', appPackage, 'cat', `cache/${fileName}`],
      { maxBuffer: 20 * 1024 * 1024 },
    );
    assert.equal(bytes.subarray(0, 5).toString('latin1'), '%PDF-', 'artifact does not start with %PDF-');
    assert.ok(bytes.length > 1000, `PDF looks truncated: ${bytes.length} bytes`);

    await fs.mkdir(artifacts, { recursive: true });
    await driver.saveScreenshot(path.join(artifacts, 'receipt-share-sheet.png'));
    spawnSync(adb, ['-s', device, 'shell', 'input', 'keyevent', 'KEYCODE_BACK'], { stdio: 'ignore' });

    return { license: { deviceId: license.deviceId }, lock, sales, fileName, pdfBytes: bytes.length };
  } finally {
    await driver.switchContext('NATIVE_APP').catch(() => {});
  }
}
