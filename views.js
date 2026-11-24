// Views are pure functions returning HTML strings. Every dynamic value goes through esc().
import { courses, progress, findCourse, LEVELS } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pkr = (n) => 'PKR ' + Number(n).toLocaleString('en-US');

const seats = (c) => (c.seatsLeft === 0 ? 'Full' : c.seatsLeft <= 8 ? `Only ${c.seatsLeft} seats left` : `${c.seatsLeft} seats left`);

const card = (c) => `
  <article class="course" data-search="${esc((c.title + ' ' + c.instructor + ' ' + c.level + ' ' + c.summary).toLowerCase())}">
    <button class="save" type="button" data-save="${esc(c.id)}" aria-pressed="false" aria-label="Save ${esc(c.title)} for later">Save</button>
    <p class="level">${esc(c.level)}</p>
    <h3><a href="#/courses/${esc(c.id)}">${esc(c.title)}</a></h3>
    <p>${esc(c.summary)}</p>
    <p class="meta">${c.weeks} weeks, ${c.lessons} lessons &middot; ${pkr(c.price)} &middot; ${seats(c)}</p>
  </article>`;

export const home = () => `
  <section class="hero">
    <div>
      <h1 data-title="Home">Learn a job skill in six weeks, on your phone or laptop.</h1>
      <p class="lead">Live mentor sessions, graded projects and lessons you can reopen without a connection.</p>
      <p><a class="btn" href="#/courses">Browse ${courses.length} courses</a></p>
    </div>
    <svg class="stairs" viewBox="0 0 240 190" role="img" aria-label="Three steps from Beginner to Advanced">
      <rect class="step s1" x="8" y="130" width="72" height="50" rx="5"/>
      <rect class="step s2" x="84" y="88" width="72" height="92" rx="5"/>
      <rect class="step s3" x="160" y="40" width="72" height="140" rx="5"/>
      <g class="labels"><text x="14" y="168">Beginner</text><text x="90" y="168">Intermediate</text><text x="166" y="168">Advanced</text></g>
      <circle class="climber" cx="44" cy="116" r="9"/>
    </svg>
  </section>
  <ul class="stats">
    <li><strong data-count="${courses.length}">${courses.length}</strong> courses</li>
    <li><strong data-count="4800">4,800</strong> learners taught</li>
    <li><strong data-count="92">92</strong>% finish their course</li>
  </ul>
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
  <label class="search">Search courses<input id="q" type="search" autocomplete="off" placeholder="Try &quot;react&quot; or &quot;Sana&quot;"></label>
  <p id="q-empty" class="notice" role="status" hidden>No course matches that search. Clear it to see every course.</p>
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
  <p><a class="btn ${full ? 'disabled' : ''}" ${full ? 'aria-disabled="true"' : ''} href="#/enroll?course=${esc(c.id)}">${full ? 'Course full' : 'Enroll in this course'}</a></p>
  <section class="syllabus" aria-labelledby="syl-h">
    <h2 id="syl-h">Syllabus preview</h2>
    <p><button id="dl" class="ghost" type="button" data-download="${esc(c.id)}">Download for offline</button> <span id="dl-status" role="status"></span></p>
    <div id="syllabus" aria-live="polite"><p class="meta">Loading syllabus...</p></div>
  </section>`;
}

export function myLearning(saved = []) {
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
  const later = saved.map(findCourse).filter(Boolean);
  return `<h1 data-title="My learning">My learning</h1>
    ${rows ? `<div class="grid">${rows}</div>` : '<p>You have not started a course yet. <a href="#/courses">Find one to begin.</a></p>'}
    <h2>Saved for later</h2>
    ${later.length ? `<div class="grid">${later.map(card).join('')}</div>` : '<p>Nothing saved yet. Tap Save on any course to keep it here.</p>'}`;
}

export function enrollView(query = {}, state = {}) {
  const { values = {}, errors = {}, done = null } = state;
  if (done) return `<svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15 27l8 8 14-16"/></svg>
    <h1 data-title="Enrolled">You are enrolled, ${esc(done.name)}.</h1>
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

const syllabusMessages = {
  offline: "You're offline and this syllabus isn't saved on your device. Connect once and tap Download for offline.",
  missing: 'This course has no syllabus yet. Check back soon.',
  empty: 'The syllabus is empty right now. Please try again later.',
  malformed: 'The syllabus could not be read. Please try again later.',
  http: 'The syllabus could not be loaded. Please try again in a moment.',
};
export function syllabusView(r) {
  if (!r?.ok) return `<p class="notice" role="alert">${esc(syllabusMessages[r?.error] ?? syllabusMessages.http)}</p>`;
  return `<p class="meta">First ${r.count} lessons, about ${Math.round(r.minutes / 60 * 10) / 10} hours of video and practice.</p>` +
    r.units.map((u) => `<h3>${esc(u.title)}</h3><ol class="lessons">${u.lessons.map((l) => `<li>${esc(l.title)} <span class="meta">${l.minutes} min</span></li>`).join('')}</ol>`).join('');
}
