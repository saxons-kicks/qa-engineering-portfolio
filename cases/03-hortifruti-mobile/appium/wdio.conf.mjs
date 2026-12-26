/**
 * Capabilities shared by `run.mjs`. Kept in one place so the harness can be
 * pointed at another package/device without editing the specs.
 *
 * WebView proofing needs a chromedriver matching the emulator's WebView. A
 * local copy under `.workbench/tools/chromedriver/<version>/` is picked up
 * automatically; point CHROMEDRIVER_EXECUTABLE at another binary otherwise.
 */
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '../../..');
const appPackage = process.env.CAIXA_APP_ID ?? 'br.com.whiteops.hortifruticaixa';

function findChromedriver() {
  if (process.env.CHROMEDRIVER_EXECUTABLE) return process.env.CHROMEDRIVER_EXECUTABLE;
  const root = path.join(repoRoot, '.workbench', 'tools', 'chromedriver');
  try {
    const versions = fs
      .readdirSync(root)
      .filter((version) => /^\d+\./.test(version))
      .sort((a, b) => Number.parseInt(b, 10) - Number.parseInt(a, 10));
    for (const version of versions) {
      const candidate = path.join(root, version, 'chromedriver-win64', 'chromedriver.exe');
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {
    // no local chromedriver; the WebView proof will report what is missing
  }
  return undefined;
}

const chromedriver = findChromedriver();

export const config = {
  hostname: process.env.APPIUM_HOST ?? '127.0.0.1',
  port: Number(process.env.APPIUM_PORT ?? 4723),
  path: '/',
  logLevel: 'warn',
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 1,
  capabilities: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE ?? 'emulator-5554',
    'appium:appPackage': appPackage,
    'appium:appActivity': '.MainActivity',
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 120,
    'appium:adbExecTimeout': 60_000,
    'appium:uiautomator2ServerInstallTimeout': 120_000,
    ...(chromedriver ? { 'appium:chromedriverExecutable': chromedriver } : {}),
  },
};

export const appPackageId = appPackage;

export default config;
