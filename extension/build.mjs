/**
 * Simple post-tsc build script.
 * Copies manifest.json and popup.html into dist/ so Chrome can load it.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

await fs.mkdir('dist', { recursive: true });
await fs.copyFile('manifest.json', 'dist/manifest.json');
await fs.copyFile('popup.html', 'dist/popup.html');

// Copy icons if present
try {
  await fs.cp('icons', 'dist/icons', { recursive: true });
} catch {
  console.warn('[build] No icons/ directory found — skipping');
}

console.log('[build] Extension dist ready in ./dist/');
