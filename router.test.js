import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, parseHash } from '../src/router.js';

test('main path: known routes resolve with params and query', () => {
  assert.equal(resolve('').name, 'home');
  assert.equal(resolve('#/courses').name, 'courses');
  assert.deepEqual(resolve('#/courses/react-201').params, { id: 'react-201' });
  assert.equal(resolve('#/courses?level=Beginner').query.level, 'Beginner');
  assert.equal(resolve('#/courses/').name, 'courses');
});

test('failure path: unknown or malformed URLs give notFound, never throw', () => {
  assert.equal(resolve('#/nope').name, 'notFound');
  assert.equal(resolve('#/courses/a/b/c').name, 'notFound');
  assert.equal(resolve('#/courses/%E0%A4%A').name, 'notFound');
  assert.deepEqual(parseHash(undefined), { path: '/', query: {} });
});
