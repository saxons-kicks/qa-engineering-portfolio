#!/usr/bin/env node
/**
 * Minimal Appium runner: starts (or reuses) an Appium server, opens one
 * WebdriverIO session on the emulator, and executes every `specs/*.mjs`.
 *
 * Exit codes: 0 = all proofs passed, 1 = a proof failed, 2 = local prerequisite
 * missing (no emulator / app not installed / Appium not installed).
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import config, { appPackageId } from './wdio.conf.mjs';

const here = import.meta.dirname;
const repoRoot = path.resolve(here, '../../..');
const toolsDir = path.resolve(process.env.WORKBENCH_TOOLS ?? path.join(repoRoot, '.workbench', 'tools'));
const artifacts = path.join(here, 'artifacts');
const host = process.env.APPIUM_HOST ?? '127.0.0.1';
const port = Number(process.env.APPIUM_PORT ?? 4723);
const statusUrl = `http://${host}:${port}/status`;

class PrerequisiteError extends Error {}

function sdkDir() {
  return (
    process.env.ANDROID_HOME ??
    process.env.ANDROID_SDK_ROOT ??
    (process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : undefined)
  );
}

function findAdb() {
  if (process.env.ADB) return process.env.ADB;
  const sdk = sdkDir();
  if (!sdk) throw new PrerequisiteError('ANDROID_HOME is not set. Pass ADB=<path to adb>.');
  const candidate = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
  if (!fs.existsSync(candidate)) throw new PrerequisiteError(`adb not found at ${candidate}`);
  return candidate;
}

function pickDevice(adb) {
  const result = spawnSync(adb, ['devices'], { encoding: 'utf8' });
  if (result.status !== 0) throw new PrerequisiteError(`adb devices failed: ${result.stderr.trim()}`);
  const devices = result.stdout
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split('\t'))
    .filter(([serial, state]) => serial && state === 'device')
    .map(([serial]) => serial);
  const wanted = process.env.ANDROID_DEVICE;
  if (wanted) {
    if (!devices.includes(wanted)) {
      throw new PrerequisiteError(`Device ${wanted} is not online. Online: ${devices.join(', ') || 'none'}`);
    }
    return wanted;
  }
  if (devices.length === 0) {
    throw new PrerequisiteError('No Android device/emulator online. Start the AVD or plug a device and retry.');
  }
  return devices[0];
}

function loadWebdriverio() {
  const roots = [path.join(toolsDir, 'appium', 'package.json'), path.join(here, 'package.json')];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    try {
      return createRequire(root)('webdriverio');
    } catch {
      // keep looking
    }
  }
  try {
    return createRequire(import.meta.url)('webdriverio');
  } catch {
    throw new PrerequisiteError(
      'webdriverio is not installed. Run `npm install` inside cases/03-hortifruti-mobile/appium, or install it under .workbench/tools/appium.',
    );
  }
}

function statusOk() {
  return new Promise((resolve) => {
    const request = http.get(statusUrl, (response) => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.on('error', () => resolve(false));
    request.setTimeout(1_000, () => {
      request.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(timeoutMs = 120_000) {
  const startedAt = Date.now();
  for (;;) {
    if (await statusOk()) return;
    if (Date.now() - startedAt > timeoutMs) throw new Error(`Appium did not answer on ${statusUrl}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}

function stopServer(server) {
  if (!server || server.exitCode !== null) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    server.kill('SIGTERM');
  }
}

async function startServer() {
  const appiumHome = process.env.APPIUM_HOME ?? path.join(toolsDir, 'appium');
  if (await statusOk()) {
    if (process.env.APPIUM_REUSE !== '1') {
      throw new PrerequisiteError(
        `Port ${port} is already in use by another Appium server. Stop it or set APPIUM_REUSE=1 to use it.`,
      );
    }
    console.log(`↺ reusing Appium already listening on ${host}:${port}`);
    return null;
  }
  const appiumMain = path.join(appiumHome, 'node_modules', 'appium', 'build', 'lib', 'main.js');
  if (!fs.existsSync(appiumMain)) {
    throw new PrerequisiteError(`Appium 2 is not installed at ${appiumMain}`);
  }
  if (!fs.existsSync(path.join(appiumHome, 'node_modules', 'appium-uiautomator2-driver'))) {
    throw new PrerequisiteError(
      `UiAutomator2 driver is not installed under ${appiumHome}. Run: cd ${appiumHome} && node node_modules/appium/build/lib/main.js driver install uiautomator2@3.10.0`,
    );
  }
  const server = spawn(
    process.execPath,
    [appiumMain, '--address', host, '--port', String(port), '--log-level', 'warn'],
    {
      cwd: appiumHome,
      env: {
        ...process.env,
        APPIUM_HOME: appiumHome,
        ...(sdkDir() ? { ANDROID_HOME: sdkDir() } : {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  server.stdout.on('data', (chunk) => process.stdout.write(`[appium] ${chunk}`));
  server.stderr.on('data', (chunk) => process.stderr.write(`[appium] ${chunk}`));
  await waitForServer();
  return server;
}

function ensureApp(adb, device) {
  if (process.env.CAIXA_APK) {
    const apk = path.resolve(process.env.CAIXA_APK);
    if (!fs.existsSync(apk)) throw new PrerequisiteError(`CAIXA_APK does not exist: ${apk}`);
    console.log(`▶ adb install -r ${apk}`);
    const install = spawnSync(adb, ['-s', device, 'install', '-r', apk], { stdio: 'inherit' });
    if (install.status !== 0) throw new Error('adb install failed');
  }
  const pm = spawnSync(adb, ['-s', device, 'shell', 'pm', 'path', appPackageId], { encoding: 'utf8' });
  if (pm.status !== 0 || !pm.stdout.includes('package:')) {
    throw new PrerequisiteError(
      `${appPackageId} is not installed. Build the debug APK and pass CAIXA_APK=<path to app-debug.apk>.`,
    );
  }
}

async function main() {
  const adb = findAdb();
  const device = pickDevice(adb);
  const webdriverio = loadWebdriverio();
  ensureApp(adb, device);

  if (process.env.APPIUM_SKIP_CLEAR !== '1') {
    spawnSync(adb, ['-s', device, 'shell', 'pm', 'clear', appPackageId], { stdio: 'ignore' });
  }

  const server = await startServer();
  config.capabilities['appium:deviceName'] = device;
  console.log(`▶ Appium session for ${appPackageId} on ${device}`);
  const driver = await webdriverio.remote({
    hostname: host,
    port,
    path: '/',
    logLevel: 'warn',
    capabilities: config.capabilities,
    connectionRetryTimeout: config.connectionRetryTimeout,
    connectionRetryCount: config.connectionRetryCount,
  });

  let failures = 0;
  try {
    const specDir = path.join(here, 'specs');
    const specs = fs
      .readdirSync(specDir)
      .filter((file) => file.endsWith('.mjs'))
      .sort();
    for (const file of specs) {
      const module = await import(pathToFileURL(path.join(specDir, file)).href);
      const label = module.title ?? file;
      try {
        const details = await module.default({
          driver,
          adb,
          device,
          appPackage: appPackageId,
          artifacts,
        });
        console.log(`✔ ${label}`);
        if (details) console.log(`  ${JSON.stringify(details)}`);
      } catch (error) {
        failures += 1;
        console.error(`✖ ${label}`);
        console.error(error.stack ?? String(error));
        try {
          await fs.promises.mkdir(artifacts, { recursive: true });
          await driver.saveScreenshot(path.join(artifacts, `failure-${file.replace(/\.mjs$/, '')}.png`));
        } catch {
          // screenshot is best-effort evidence only
        }
      }
    }
  } finally {
    await driver.deleteSession().catch(() => {});
    stopServer(server);
  }

  if (failures > 0) {
    console.error(`\n${failures} Appium proof(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log('\nAll Appium proofs passed.');
  }
}

main().catch((error) => {
  if (error instanceof PrerequisiteError) {
    console.error(`SKIP (prerequisite): ${error.message}`);
    process.exitCode = 2;
    return;
  }
  console.error(error.stack ?? String(error));
  process.exitCode = 1;
});
