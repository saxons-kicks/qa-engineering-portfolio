#!/usr/bin/env node
/**
 * Runs the Case 03 Maestro flows against a connected Android device.
 *
 * Prerequisites (all local, none of them committed):
 *  - Java 17+ (Maestro is a JVM application)
 *  - Android SDK with adb and a booted emulator/device
 *  - Maestro CLI. A project-local copy at .workbench/tools/maestro is used
 *    when present; otherwise MAESTRO_BIN or `maestro` from PATH.
 *  - The demo APK installed on the device, or CAIXA_APK pointing at it.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const appId = process.env.CAIXA_PACKAGE ?? 'br.com.whiteops.hortifruticaixa';
const adb = process.env.ADB ?? 'adb';

function maestroBin() {
  if (process.env.MAESTRO_BIN) return process.env.MAESTRO_BIN;
  const local =
    process.platform === 'win32'
      ? path.join(root, '.workbench/tools/maestro/maestro/bin/maestro.bat')
      : path.join(root, '.workbench/tools/maestro/maestro/bin/maestro');
  if (existsSync(local)) return local;
  return process.platform === 'win32' ? 'maestro.bat' : 'maestro';
}

function adbDevices() {
  const result = spawnSync(adb, ['devices'], { encoding: 'utf8' });
  if (result.status !== 0) return { ok: false, reason: `adb failed: ${result.stderr || result.stdout}` };
  const lines = (result.stdout ?? '')
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => /\tdevice$/.test(line));
  return { ok: lines.length > 0, reason: 'no device in "adb devices" (start your emulator and retry)' };
}

const devices = adbDevices();
if (!devices.ok) {
  console.error(`[case-03] ${devices.reason}`);
  process.exit(1);
}

const installed = spawnSync(adb, ['shell', 'pm', 'path', appId], { encoding: 'utf8' });
const apk = process.env.CAIXA_APK ?? path.resolve(root, '../white-ops/prototypes/hortifruti-caixa/caixa-hortifruti-demo.apk');
if (!/package:/.test(installed.stdout ?? '')) {
  if (!existsSync(apk)) {
    console.error(
      `[case-03] ${appId} is not installed and no APK was found at ${apk}. Set CAIXA_APK.`,
    );
    process.exit(1);
  }
  console.log(`[case-03] installing ${apk}`);
  const install = spawnSync(adb, ['install', '-r', apk], { stdio: 'inherit' });
  if (install.status !== 0) process.exit(install.status ?? 1);
}

const flowDir = path.join(root, 'cases/03-hortifruti-mobile/maestro/flows');
const result = spawnSync(maestroBin(), ['test', flowDir], {
  cwd: path.join(root, 'cases/03-hortifruti-mobile'),
  stdio: 'inherit',
  env: {
    ...process.env,
    MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: 'true',
    MAESTRO_CLI_NO_ANALYTICS: 'true',
  },
  shell: process.platform === 'win32',
});
process.exit(result.status ?? 1);
