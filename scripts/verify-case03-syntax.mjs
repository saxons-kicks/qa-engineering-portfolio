#!/usr/bin/env node
/**
 * Static gate for Case 03 harnesses that are not part of `tsc -b`:
 * the Appium/WebdriverIO files (plain ESM, own dependency set) and the
 * Maestro CLI wrapper. Catches syntax errors without a device or emulator.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const appiumDir = path.join(root, 'cases/03-hortifruti-mobile/appium');

const harnessDirs = [path.join(appiumDir, 'lib'), path.join(appiumDir, 'specs')];

const files = [
  path.join(appiumDir, 'run.mjs'),
  path.join(appiumDir, 'wdio.conf.mjs'),
  ...harnessDirs.flatMap((dir) =>
    readdirSync(dir)
      .filter((entry) => entry.endsWith('.mjs'))
      .map((entry) => path.join(dir, entry)),
  ),
  path.join(root, 'scripts/serve-caixa.mjs'),
  path.join(root, 'scripts/run-maestro.mjs'),
];

let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed += 1;
    console.error(`syntax error: ${path.relative(root, file)}\n${result.stderr}`);
  }
}

if (failed > 0) {
  console.error(`verify:case03 failed on ${failed} file(s)`);
  process.exit(1);
}

console.log(`verify:case03 OK — ${files.length} harness files parsed`);
