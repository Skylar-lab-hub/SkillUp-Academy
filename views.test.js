import test from 'node:test';
import assert from 'node:assert/strict';
import { coursesView, courseView, enrollView, home } from '../src/views.js';

test('main path: course list and detail show real sample data', () => {
  assert.match(home(), /Starting soon/);
  assert.match(coursesView({}), /Modern JavaScript Foundations/);
  assert.match(coursesView({ level: 'Advanced' }), /Progressive Web Apps in Depth/);
  assert.doesNotMatch(coursesView({ level: 'Advanced' }), /Python for Data/);
  assert.match(courseView('react-201'), /PKR 18,000/);
});

test('failure path: unknown course and bad filter show messages', () => {
  assert.match(courseView('does-not-exist'), /could not find a course/);
  assert.match(coursesView({ level: 'Expert' }), /no "Expert" level/);
});

test('security: user input is escaped in HTML', () => {
  const html = enrollView({}, { values: { name: '<script>alert(1)</script>' }, errors: { name: 'bad' } });
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});
