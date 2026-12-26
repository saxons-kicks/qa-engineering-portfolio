import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

import { switchToWebview } from '../lib/webview.mjs';

export const title = 'native shell: package, contexts and real WebView bounds';

function physicalDisplay(adb, device) {
  const output = execFileSync(adb, ['-s', device, 'shell', 'wm', 'size'], { encoding: 'utf8' });
  const match = output.match(/Physical size:\s*(\d+)x(\d+)/);
  assert.ok(match, `could not parse "wm size": ${output}`);
  return { width: Number(match[1]), height: Number(match[2]) };
}

export default async function run({ driver, adb, device, appPackage, artifacts }) {
  const currentPackage = await driver.getCurrentPackage();
  assert.equal(currentPackage, appPackage, 'the session is not attached to the app under test');

  const contexts = await driver.getContexts();
  assert.ok(contexts.includes('NATIVE_APP'), `NATIVE_APP context missing: ${JSON.stringify(contexts)}`);

  // The native side tells us where the system actually placed the WebView, so
  // the edge-to-edge claim is measured instead of assumed.
  const webviewElement = await driver.$('android=new UiSelector().className("android.webkit.WebView")');
  await webviewElement.waitForExist({ timeout: 10_000 });
  const { x, y } = await webviewElement.getLocation();
  const { width, height } = await webviewElement.getSize();
  const webviewRect = { x, y, width, height };
  const display = physicalDisplay(adb, device);

  const webview = await switchToWebview(driver);
  const metrics = await driver.execute(() => {
    const box = (node) => {
      if (!node) return null;
      return node.getBoundingClientRect().toJSON();
    };
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;left:-9999px;top:0;width:1px;height:env(safe-area-inset-top);';
    const bottomProbe = document.createElement('div');
    bottomProbe.style.cssText =
      'position:fixed;left:-9999px;bottom:0;width:1px;height:env(safe-area-inset-bottom);';
    document.body.append(probe, bottomProbe);
    const safeTop = probe.getBoundingClientRect().height;
    const safeBottom = bottomProbe.getBoundingClientRect().height;
    probe.remove();
    bottomProbe.remove();
    const header = document.querySelector('header');
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio,
      header: box(header),
      headerPaddingTop: header ? Number.parseFloat(getComputedStyle(header).paddingTop) : null,
      nav: box(document.querySelector('nav[aria-label="Navegação principal"]')),
      safeAreaInsetTop: safeTop,
      safeAreaInsetBottom: safeBottom,
    };
  });

  // 1. The native WebView bounds and the CSS viewport must describe the same
  //    rectangle; a mismatch means the two layers disagree about the surface.
  const viewportPxWidth = metrics.width * metrics.devicePixelRatio;
  const viewportPxHeight = metrics.height * metrics.devicePixelRatio;
  assert.ok(
    Math.abs(viewportPxWidth - webviewRect.width) <= 2,
    `WebView width ${webviewRect.width}px != CSS viewport ${viewportPxWidth.toFixed(1)}px`,
  );
  assert.ok(
    Math.abs(viewportPxHeight - webviewRect.height) <= 4,
    `WebView height ${webviewRect.height}px != CSS viewport ${viewportPxHeight.toFixed(1)}px`,
  );

  // 2. Horizontal full-bleed is a hard requirement: the shell must span the
  //    whole display width (the app itself caps content at 480px).
  const bottomBandPx = display.height - (webviewRect.y + webviewRect.height);
  assert.ok(
    Math.abs(webviewRect.width - display.width) <= 2,
    `WebView spans ${webviewRect.width}px of ${display.width}px across`,
  );

  // 3. Record, rather than assume, how the window sits on the display. Android
  //    15+ (targetSdk 35+) requires edge-to-edge; any band that is not covered
  //    must be a system bar, never a clipped app surface.
  assert.ok(webviewRect.y >= 0, `WebView starts above the display: y=${webviewRect.y}`);
  assert.ok(bottomBandPx >= 0, `WebView overflows the display by ${-bottomBandPx}px`);
  assert.ok(
    bottomBandPx <= 160,
    `WebView leaves ${bottomBandPx}px uncovered — more than one system-bar band`,
  );

  // 4. Nothing user-facing may fall outside the viewport: the sticky header is
  //    flush with the top and the bottom navigation is anchored to the bottom.
  assert.ok(metrics.header, 'header not found in the WebView');
  assert.ok(
    Math.abs(metrics.header.top) <= 1,
    `header top is ${metrics.header.top}px, not flush with the WebView`,
  );
  assert.ok(metrics.nav, 'bottom navigation not found in the WebView');
  assert.ok(
    metrics.nav.bottom <= metrics.height + 1,
    `bottom nav is clipped: ${metrics.nav.bottom} > ${metrics.height}`,
  );
  assert.ok(
    metrics.nav.bottom >= metrics.height - 8,
    `bottom nav is not anchored to the viewport bottom: ${metrics.nav.bottom} vs ${metrics.height}`,
  );

  await fs.mkdir(artifacts, { recursive: true });
  const screenshotPath = path.join(artifacts, 'native-shell.png');
  await driver.saveScreenshot(screenshotPath);
  await driver.switchContext('NATIVE_APP');

  return {
    contexts,
    webview,
    display,
    webviewRect,
    viewport: {
      width: metrics.width,
      height: metrics.height,
      devicePixelRatio: metrics.devicePixelRatio,
    },
    systemBarsPx: { top: webviewRect.y, bottom: bottomBandPx },
    safeAreaInsetsCss: {
      top: metrics.safeAreaInsetTop,
      bottom: metrics.safeAreaInsetBottom,
    },
    headerPaddingTop: metrics.headerPaddingTop,
    navBottomGap: Number((metrics.height - metrics.nav.bottom).toFixed(2)),
    // The image itself is on disk; logging its base64 would bury the evidence.
    screenshot: path.relative(process.cwd(), screenshotPath).split(path.sep).join('/'),
  };
}
