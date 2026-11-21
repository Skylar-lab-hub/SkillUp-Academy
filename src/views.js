// Views are pure functions returning HTML strings. Every dynamic value goes through esc().
import { courses, progress, findCourse, LEVELS } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pkr = (n) => 'PKR ' + Number(n).toLocaleString('en-US');

const seats = (c) => (c.seatsLeft === 0 ? 'Full' : c.seatsLeft <= 8 ? `Only ${c.seatsLeft} seats left` : `${c.seatsLeft} seats left`);

const card = (c) => `
  <article class="course">
    <p class="level">${esc(c.level)}</p>
    <h3><a href="#/courses/${esc(c.id)}">${esc(c.title)}</a></h3>
    <p>${esc(c.summary)}</p>
    <p class="meta">${c.weeks} weeks, ${c.lessons} lessons &middot; ${pkr(c.price)} &middot; ${seats(c)}</p>
  </article>`;

export const home = () => `
  <h1 data-title="Home">Learn a job skill in six weeks, on your phone or laptop.</h1>
  <p class="lead">Live mentor sessions, graded projects and lessons you can reopen without a connection.</p>
  <p><a class="btn" href="#/courses">Browse ${courses.length} courses</a></p>
  <h2>Starting soon</h2>
  <div class="grid">${courses.filter((c) => c.seatsLeft > 0 && c.seatsLeft <= 9).map(card).join('')}</div>`;

export function coursesView(query = {}) {
  const wanted = query.level;
  const known = LEVELS.includes(wanted);
  const list = known ? courses.filter((c) => c.level === wanted) : courses;
  const note = wanted && !known ? `<p class="notice" role="alert">There is no "${esc(wanted)}" level. Showing all courses; pick Beginner, Intermediate or Advanced.</p>` : '';
  const filters = ['All', ...LEVELS].map((l) => {
    const active = (l === 'All' && !known) || l === wanted;
    return `<a class="chip" ${active ? 'aria-current="true"' : ''} href="#/courses${l === 'All' ? '' : '?level=' + l}">${l}</a>`;
  }).join('');
  return `
  <h1 data-title="Courses">Courses</h1>${note}
  <p class="chips">${filters}</p>
  <div class="grid">${list.length ? list.map(card).join('') : '<p>No courses at this level yet. Check back soon.</p>'}</div>`;
}

export function courseView(id) {
  const c = findCourse(id);
  if (!c) return notFound(`We could not find a course called "${id}".`);
  const full = c.seatsLeft === 0;
  return `
  <p><a href="#/courses">&larr; All courses</a></p>
  <h1 data-title="${esc(c.title)}">${esc(c.title)}</h1>
  <p class="lead">${esc(c.summary)}</p>
  <dl class="facts">
    <div><dt>Instructor</dt><dd>${esc(c.instructor)}</dd></div>
    <div><dt>Level</dt><dd>${esc(c.level)}</dd></div>
    <div><dt>Length</dt><dd>${c.weeks} weeks, ${c.lessons} lessons</dd></div>
    <div><dt>Fee</dt><dd>${pkr(c.price)}</dd></div>
    <div><dt>Availability</dt><dd>${seats(c)}</dd></div>
  </dl>
  <p><a class="btn ${full ? 'disabled' : ''}" ${full ? 'aria-disabled="true"' : ''} href="#/enroll?course=${esc(c.id)}">${full ? 'Course full' : 'Enroll in this course'}</a></p>`;
}

export function myLearning() {
  const rows = progress.map((p) => {
    const c = findCourse(p.courseId);
    if (!c) return '';
    const pct = Math.round((p.completed / c.lessons) * 100);
    return `<article class="course">
      <h3><a href="#/courses/${esc(c.id)}">${esc(c.title)}</a></h3>
      <progress max="100" value="${pct}" aria-label="${pct}% complete"></progress>
      <p class="meta">${p.completed} of ${c.lessons} lessons (${pct}%)</p>
      <p>Next: ${esc(p.next)}</p></article>`;
  }).join('');
  return `<h1 data-title="My learning">My learning</h1>
    ${rows ? `<div class="grid">${rows}</div>` : '<p>You have not started a course yet. <a href="#/courses">Find one to begin.</a></p>'}`;
}

export function enrollView(query = {}, state = {}) {
  const { values = {}, errors = {}, done = null } = state;
  if (done) return `<h1 data-title="Enrolled">You are enrolled, ${esc(done.name)}.</h1>
    <p class="lead">We saved your place in ${esc(findCourse(done.courseId)?.title)}. A confirmation will go to ${esc(done.email)}.</p>
    <p><a class="btn" href="#/my-learning">Go to my learning</a></p>`;
  const selected = values.courseId ?? (findCourse(query.course) ? query.course : '');
  const err = (k) => (errors[k] ? `<span class="error" id="e-${k}">${esc(errors[k])}</span>` : '');
  const inv = (k) => (errors[k] ? `aria-invalid="true" aria-describedby="e-${k}"` : '');
  const n = Object.keys(errors).length;
  const summary = n ? `<p class="notice" role="alert">Fix ${n} field(s) below, then try again.</p>` : '';
  return `<h1 data-title="Enroll">Enroll in a course</h1>${summary}
  <form id="enroll-form" novalidate>
    <label>Full name ${err('name')}<input name="name" autocomplete="name" value="${esc(values.name)}" ${inv('name')}></label>
    <label>Email ${err('email')}<input name="email" type="email" autocomplete="email" value="${esc(values.email)}" ${inv('email')}></label>
    <label>Mobile (optional) ${err('phone')}<input name="phone" type="tel" autocomplete="tel" value="${esc(values.phone)}" ${inv('phone')}></label>
    <label>Course ${err('courseId')}<select name="courseId" ${inv('courseId')}>
      <option value="">Choose a course</option>
      ${courses.map((c) => `<option value="${esc(c.id)}" ${c.id === selected ? 'selected' : ''}>${esc(c.title)} (${pkr(c.price)})${c.seatsLeft === 0 ? ' - full' : ''}</option>`).join('')}
    </select></label>
    <button class="btn" type="submit">Enroll</button>
  </form>`;
}

export function notFound(message = 'That page does not exist.') {
  return `<h1 data-title="Page not found">Page not found</h1><p>${esc(message)}</p><p><a class="btn" href="#/">Back to home</a></p>`;
}

export const errorView = () => `<h1 data-title="Something went wrong">Something went wrong</h1>
  <p>This page failed to load. Reload it, or go back to the <a href="#/">home page</a>.</p>`;
