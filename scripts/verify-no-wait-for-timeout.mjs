import fs from 'node:fs';
import path from 'node:path';

const roots = ['cases', 'packages'];
const ignored = new Set(['node_modules', 'dist', 'playwright-report', 'test-results', '.workbench']);
const hits = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;

    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (!/\.(ts|tsx|js|mjs)$/.test(entry.name)) continue;

    const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
    lines.forEach((line, index) => {
      if (line.includes('waitForTimeout')) {
        hits.push(`${fullPath}:${index + 1}: ${line.trim()}`);
      }
    });
  }
}

for (const root of roots) {
  const absolute = path.resolve(root);
  if (fs.existsSync(absolute)) walk(absolute);
}

if (hits.length > 0) {
  console.error('waitForTimeout is forbidden. Use web-first assertions or expect.poll.\n');
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}

console.log('No waitForTimeout usage found.');
