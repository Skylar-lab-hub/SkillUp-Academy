import { resolve } from './router.js';
import { validateEnrollment } from './validate.js';
import * as v from './views.js';

const main = document.getElementById('main');
const status = document.getElementById('net-status');
let enrollState = {};

function view({ name, params, query }) {
  switch (name) {
    case 'home': return v.home();
    case 'courses': return v.coursesView(query);
    case 'course': return v.courseView(params.id);
    case 'my-learning': return v.myLearning();
    case 'enroll': return v.enrollView(query, enrollState);
    default: return v.notFound();
  }
}

function render() {
  const route = resolve(location.hash);
  try {
    main.innerHTML = view(route);
  } catch (e) {
    console.error(e);
    main.innerHTML = v.errorView();
  }
  const h1 = main.querySelector('h1');
  document.title = (h1?.dataset.title ? h1.dataset.title + ' | ' : '') + 'SkillUp Academy';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === route.name || (route.name === 'course' && a.dataset.nav === 'courses');
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  main.focus({ preventScroll: true });   // moves screen-reader focus after navigation
  window.scrollTo(0, 0);
}

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'enroll-form') return;
  e.preventDefault();
  const result = validateEnrollment(Object.fromEntries(new FormData(e.target)));
  enrollState = result.ok ? { done: result.values } : { values: result.values, errors: result.errors };
  render();
  // Task 4 replaces this with a queued, background-synced request.
});

const updateNet = () => { status.hidden = navigator.onLine; };
window.addEventListener('online', updateNet);
window.addEventListener('offline', updateNet);
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/enroll')) enrollState = {}; render(); });
updateNet();
render();
