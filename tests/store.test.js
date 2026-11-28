import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSaved, toggleSaved, loadTheme } from '../src/store.js';

const fake = (init = {}) => { const d = { ...init }; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

test('main path: saving toggles a course and persists it', () => {
  const s = fake();
  assert.deepEqual(toggleSaved('js-101', s), ['js-101']);
  assert.deepEqual(loadSaved(s), ['js-101']);
  assert.deepEqual(toggleSaved('js-101', s), []);
});

test('failure path: corrupt, blocked or missing storage never throws', () => {
  assert.deepEqual(loadSaved(fake({ 'skillup.saved': '{not json' })), []);
  assert.deepEqual(loadSaved(fake({ 'skillup.saved': '"oops"' })), []);
  assert.equal(loadTheme(fake({ 'skillup.theme': '"neon"' })), null);
  assert.deepEqual(loadSaved(undefined), []);
  assert.doesNotThrow(() => toggleSaved('x', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } }));
});
