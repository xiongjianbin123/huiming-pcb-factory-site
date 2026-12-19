import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source = readFileSync(new URL('../src/config/platform.ts', import.meta.url), 'utf8').replaceAll('import.meta.env.VITE_PLATFORM_URL', 'undefined').replaceAll('import.meta.env.DEV', 'false');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { localPlatformUrl, platformUrl } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
test('factory returns to the serving Mac, including DHCP address changes', () => {
  assert.equal(localPlatformUrl('http://172.16.11.76:5179'), 'http://172.16.11.76:5173');
  assert.equal(localPlatformUrl('http://172.16.11.99:5179'), 'http://172.16.11.99:5173');
  assert.equal(localPlatformUrl('http://127.0.0.1:5179'), 'http://127.0.0.1:5173');
});
test('public builds do not expose local platform links by default', () => {
  assert.equal(platformUrl, '');
});
