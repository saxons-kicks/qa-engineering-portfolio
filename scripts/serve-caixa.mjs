#!/usr/bin/env node
/**
 * Builds and previews the private cash-register app for Case 03.
 *
 * The app source is never copied into this repository. Point CAIXA_APP_DIR at
 * a local checkout (defaults to the sibling white-ops path) and this script
 * builds it and serves the production bundle on CAIXA_PORT.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const port = process.env.CAIXA_PORT ?? '4194';
const repoRoot = path.resolve(import.meta.dirname, '..');
const candidates = [
  process.env.CAIXA_APP_DIR ? path.resolve(process.cwd(), process.env.CAIXA_APP_DIR) : undefined,
  path.resolve(repoRoot, '../white-ops/prototypes/hortifruti-caixa'),
  path.resolve(repoRoot, '../hortifruti-caixa'),
].filter(Boolean);

const appDir = candidates.find((dir) => existsSync(path.join(dir, 'package.json')));

if (!appDir) {
  console.error(
    [
      'Case 03 web layer needs a local checkout of the private cash-register app.',
      'Set CAIXA_APP_DIR to its path, or place it at ../white-ops/prototypes/hortifruti-caixa.',
      'Nothing is vendored in this repository on purpose.',
    ].join('\n'),
  );
  process.exit(1);
}

if (!existsSync(path.join(appDir, 'node_modules'))) {
  console.error(`Missing dependencies in ${appDir}. Run "npm install" there once.`);
  process.exit(1);
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(args, { keepAlive = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(npm, args, {
      cwd: appDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: process.env,
    });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`npm ${args.join(' ')} exited ${code}`))));
    child.on('error', reject);

    if (keepAlive) {
      const stop = () => {
        if (!child.killed) child.kill('SIGTERM');
      };
      process.on('SIGINT', stop);
      process.on('SIGTERM', stop);
      process.on('exit', stop);
    }
  });
}

try {
  if (process.env.CAIXA_SKIP_BUILD !== '1') {
    console.log(`[case-03] building ${appDir}`);
    await run(['run', 'build']);
  }
  console.log(`[case-03] preview on http://127.0.0.1:${port}`);
  await run(['run', 'preview', '--', '--host', '127.0.0.1', '--port', port, '--strictPort'], {
    keepAlive: true,
  });
} catch (error) {
  console.error(`[case-03] ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
