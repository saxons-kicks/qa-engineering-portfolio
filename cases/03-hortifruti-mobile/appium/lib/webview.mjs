import assert from 'node:assert/strict';

/**
 * Polling helpers for the Capacitor WebView. No fixed sleeps: every wait is a
 * predicate with a deadline, so a slow emulator only makes the check retry.
 */
export function textPredicate(patternSource) {
  return `[...document.querySelectorAll('button, [role="button"], a')].some((node) => {
    const label = ((node.getAttribute('aria-label') || '') + ' ' + (node.textContent || ''))
      .replace(/\\s+/g, ' ')
      .trim();
    return new RegExp(${JSON.stringify(patternSource)}).test(label);
  })`;
}

export async function waitForWebviewContext(driver, timeoutMs = 30_000) {
  const startedAt = Date.now();
  for (;;) {
    const contexts = await driver.getContexts();
    const webview = contexts.find((context) => String(context).startsWith('WEBVIEW_'));
    if (webview) return webview;
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error(
        `No WEBVIEW_* context after ${timeoutMs}ms. Is the APK debuggable? Contexts: ${JSON.stringify(contexts)}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

export async function switchToWebview(driver) {
  const webview = await waitForWebviewContext(driver);
  await driver.switchContext(webview);
  return webview;
}

export async function waitForExpression(driver, expression, timeoutMs = 15_000) {
  const startedAt = Date.now();
  for (;;) {
    if (await driver.execute(`return Boolean(${expression});`)) return;
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error(`WebView expression stayed false for ${timeoutMs}ms: ${expression}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

export async function clickSelector(driver, selector, timeoutMs = 15_000) {
  const literal = JSON.stringify(selector);
  await waitForExpression(driver, `document.querySelector(${literal})`, timeoutMs);
  const clicked = await driver.execute(
    `const node = document.querySelector(${literal}); if (!node) return false; node.click(); return true;`,
  );
  assert.equal(clicked, true, `could not click ${selector}`);
}

export async function clickByText(driver, patternSource, timeoutMs = 15_000) {
  await waitForExpression(driver, textPredicate(patternSource), timeoutMs);
  const clicked = await driver.execute(`
    const re = new RegExp(${JSON.stringify(patternSource)});
    const nodes = [...document.querySelectorAll('button, [role="button"], a')];
    const node = nodes.find((candidate) => {
      const label = ((candidate.getAttribute('aria-label') || '') + ' ' + (candidate.textContent || ''))
        .replace(/\\s+/g, ' ')
        .trim();
      return re.test(label);
    });
    if (!node) return false;
    node.click();
    return true;
  `);
  assert.equal(clicked, true, `could not click a control matching /${patternSource}/`);
}
