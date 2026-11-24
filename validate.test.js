import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnrollment } from '../src/validate.js';

test('main path: valid enrollment passes and is trimmed', () => {
  const r = validateEnrollment({ name: '  Ayesha Noor ', email: 'ayesha@example.com', phone: '0300 1234567', courseId: 'js-101' });
  assert.equal(r.ok, true);
  assert.equal(r.values.name, 'Ayesha Noor');
  assert.equal(r.values.phone, '03001234567');
});

test('failure path: empty input returns clear messages, no crash', () => {
  const r = validateEnrollment();
  assert.equal(r.ok, false);
  assert.match(r.errors.name, /full name/);
  assert.match(r.errors.email, /valid email/);
  assert.match(r.errors.courseId, /Choose a course/);
});

test('failure path: full course and bad phone are rejected', () => {
  const r = validateEnrollment({ name: 'Ali Raza', email: 'ali@example.com', phone: '12345', courseId: 'uiux-120' });
  assert.match(r.errors.courseId, /is full/);
  assert.match(r.errors.phone, /Pakistani mobile/);
});
