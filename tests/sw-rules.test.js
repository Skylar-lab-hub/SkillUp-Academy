import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const g = {}; new Function('self', readFileSync(new URL('../sw-rules.js', import.meta.url), 'utf8'))(g);
const R = g.SkillUpRules, scope = 'https://academy.example/app/';

test('main path: each kind of request gets the right strategy', () => {
  assert.equal(R.strategyFor('GET', scope, scope, 'navigate'), 'shell-page');
  assert.equal(R.strategyFor('GET', scope + 'src/main.js', scope, 'cors'), 'shell');
  assert.equal(R.strategyFor('GET', scope + 'data/lessons/js-101.json', scope, 'cors'), 'lessons');
  assert.equal(R.strategyFor('GET', scope + 'images/banner.png', scope, 'no-cors'), 'swr');
});

test('failure path: posts, other origins and garbage URLs are never cached and never throw', () => {
  assert.equal(R.strategyFor('POST', scope + 'api/enroll', scope), 'bypass');
  assert.equal(R.strategyFor('GET', 'https://cdn.other.com/x.js', scope), 'bypass');
  assert.equal(R.strategyFor('GET', 'not a url', scope), 'bypass');
  assert.equal(R.isLessonPath('data/lessons/../../secret.json'), false);
  assert.equal(R.isLessonPath('data/lessons/JS_101.json'), false);
});

test('release safety: downloaded courses use a cache that is not tied to the app version', () => {
  assert.match(R.CACHES.shell, new RegExp(R.VERSION));
  assert.doesNotMatch(R.CACHES.courses, new RegExp(R.VERSION));
  assert.ok(R.SHELL.includes('src/offline.js') && R.SHELL.includes('index.html'));
});
