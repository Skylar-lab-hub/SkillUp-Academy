import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from '../src/router.js';

const url = (f) => new URL('../' + f, import.meta.url);
const manifest = JSON.parse(readFileSync(url('manifest.webmanifest'), 'utf8'));
const pngSize = (f) => { const b = readFileSync(url(f)); assert.equal(b.toString('ascii', 1, 4), 'PNG', f + ' is not a PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('main path: manifest is installable and every icon is a real PNG of the declared size', () => {
  assert.ok(manifest.name && manifest.short_name.length <= 12);
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.start_url.startsWith('./') && manifest.scope === './');
  const png = manifest.icons.filter((i) => i.type === 'image/png');
  for (const i of png) assert.deepEqual(pngSize(i.src), i.sizes.split('x').map(Number), i.src);
  assert.ok(png.some((i) => i.sizes === '192x192' && i.purpose === 'any'));
  assert.ok(png.some((i) => i.sizes === '512x512' && i.purpose === 'any'));
  assert.ok(png.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  assert.deepEqual(pngSize('apple-touch-icon.png'), [180, 180]);
  const html = readFileSync(url('index.html'), 'utf8');
  for (const needle of ['rel="manifest"', 'rel="apple-touch-icon"', 'id="install-banner"', 'name="theme-color"']) assert.ok(html.includes(needle), needle);
});

test('failure guard: every shortcut opens a real page and every icon file exists', () => {
  for (const sc of manifest.shortcuts) {
    const hash = new URL(sc.url, 'https://x.test/').hash;
    assert.notEqual(resolve(hash).name, 'notFound', sc.url);
  }
  for (const i of [...manifest.icons, ...manifest.shortcuts.flatMap((s) => s.icons)]) assert.ok(existsSync(url(i.src)), i.src);
});
