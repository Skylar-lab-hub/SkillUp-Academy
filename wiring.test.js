import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const g = {}; new Function('self', read('sw-rules.js'))(g);

test('shipped entry: index.html loads src/main.js, which imports and calls the offline code', () => {
  assert.match(read('index.html'), /<script type="module" src="src\/main\.js">/);
  const main = read('src/main.js');
  assert.match(main, /import \{[^}]*registerSW[^}]*\} from '\.\/offline\.js'/);
  for (const fn of ['registerSW', 'applyUpdate', 'downloadCourse', 'removeCourse', 'isDownloaded']) {
    assert.match(main, new RegExp(`import \\{[^}]*\\b${fn}\\b[^}]*\\} from '\\./offline\\.js'`), `${fn} imported`);
    assert.match(main, new RegExp(`\\b${fn}\\(`), `${fn} called`);
  }
  assert.match(read('src/offline.js'), /register\('sw\.js'\)/);
});

test('failure guard: every precached file exists, or the whole install would fail offline', () => {
  for (const f of g.SkillUpRules.SHELL) assert.ok(existsSync(new URL('../' + f, import.meta.url)), `${f} is missing`);
  assert.ok(existsSync(new URL('../sw.js', import.meta.url)) && existsSync(new URL('../sw-rules.js', import.meta.url)));
});

test('install prompt is wired into the shipped entry', () => {
  const main = read('src/main.js');
  for (const fn of ['normalizeState', 'recordVisit', 'dismiss', 'markEngaged', 'markInstalled', 'detectPlatform', 'decide', 'installMessage']) {
    assert.match(main, new RegExp(`import \\{[^}]*\\b${fn}\\b[^}]*\\} from '\\./install\\.js'`), `${fn} imported`);
    assert.match(main, new RegExp(`\\b${fn}\\(`), `${fn} called`);
  }
  assert.match(main, /beforeinstallprompt/);
  assert.match(main, /appinstalled/);
});
