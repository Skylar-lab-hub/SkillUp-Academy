import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLessons, fetchLessons } from '../src/lessons.js';
import { courses } from '../src/data.js';
import { syllabusView } from '../src/views.js';

const file = (id) => readFileSync(new URL(`../data/lessons/${id}.json`, import.meta.url), 'utf8');
const reply = (status, body = '') => async () => ({ status, ok: status >= 200 && status < 300, text: async () => body });

test('main path: every course has a valid syllabus that renders', async () => {
  for (const c of courses) assert.equal(parseLessons(file(c.id), c.id).ok, true, c.id);
  const r = await fetchLessons('pwa-310', reply(200, file('pwa-310')));
  assert.equal(r.ok, true);
  assert.equal(r.count, 6);
  assert.match(syllabusView(r), /Service worker lifecycle/);
});

test('failure path: offline, missing, empty and broken data give clear messages', async () => {
  assert.match(syllabusView(await fetchLessons('js-101', reply(503))), /offline/);
  assert.match(syllabusView(await fetchLessons('js-101', async () => { throw new TypeError('Failed to fetch'); })), /offline/);
  assert.match(syllabusView(await fetchLessons('nope', reply(404))), /no syllabus yet/);
  assert.equal(parseLessons('{oops', 'js-101').error, 'malformed');
  assert.equal(parseLessons(file('js-101'), 'react-201').error, 'malformed');   // wrong course
  assert.equal(parseLessons({ courseId: 'x', units: [{ title: 'U', lessons: [{ title: '', minutes: -5 }] }] }, 'x').error, 'empty');
});
