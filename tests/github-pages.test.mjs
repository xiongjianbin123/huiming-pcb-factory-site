import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('GitHub Pages build and public data requests share the repository base path', async () => {
  const viteConfig = await readFile(new URL('../vite.config.ts', import.meta.url), 'utf8');
  const loader = await readFile(new URL('../src/data/loader.ts', import.meta.url), 'utf8');

  assert.match(viteConfig, /VITE_BASE_PATH/);
  assert.match(loader, /import\.meta\.env\.BASE_URL/);
  assert.doesNotMatch(loader, /fetch\('\//);
});
