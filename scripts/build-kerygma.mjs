import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const appDir = process.env.KERYGMA_APP_DIR ?? path.resolve('..', 'sermões');
const packageJson = path.join(appDir, 'package.json');

if (!fs.existsSync(packageJson)) {
  console.error(
    `Kerygma app not found at ${appDir}. Set KERYGMA_APP_DIR to the app checkout or clone it locally.`,
  );
  process.exit(1);
}

const result = spawnSync('npm', ['run', 'build'], {
  cwd: appDir,
  stdio: 'inherit',
  shell: true,
});

process.exit(result.status ?? 1);
