import { resolve } from './router.js';
import { validateEnrollment } from './validate.js';
import { loadSaved, toggleSaved, loadTheme, saveTheme } from './store.js';
import { registerSW, applyUpdate, downloadCourse, removeCourse, isDownloaded } from './offline.js';
import { fetchLessons } from './lessons.js';
import * as v from './views.js';

const main = document.getElementById('main');
const status = document.getElementById('net-status');
let enrollState = {};

function view({ name, params, query }) {
  switch (name) {
    case 'home': return v.home();
    case 'courses': return v.coursesView(query);
    case 'course': return v.courseView(params.id);
    case 'my-learning': return v.myLearning(loadSaved());
    case 'enroll': return v.enrollView(query, enrollState);
    default: return v.notFound();
  }
}

function paint() {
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
  syncSaved();
  if (route.name === 'course') hydrateCourse(route.params.id);
  countUp();
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
function render() {
  if (document.startViewTransition && !calm.matches) document.startViewTransition(paint);
  else paint();
}

function countUp() {
  if (calm.matches) return;
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count), t0 = performance.now(), ms = 1400;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / ms), eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(end * eased).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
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

// ---- Advanced features ----
function syncSaved() {
  const saved = loadSaved();
  document.querySelectorAll('[data-save]').forEach((b) => {
    const on = saved.includes(b.dataset.save);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'Saved' : 'Save';
  });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-save]');
  if (!b) return;
  toggleSaved(b.dataset.save);
  if (resolve(location.hash).name === 'my-learning') paint(); else syncSaved();
});

// Live search: filters the cards already on screen, so typing never loses focus.
document.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;
  const term = e.target.value.trim().toLowerCase();
  let shown = 0;
  document.querySelectorAll('.grid .course').forEach((c) => {
    const hit = !term || c.dataset.search.includes(term);
    c.hidden = !hit; if (hit) shown++;
  });
  document.getElementById('q-empty').hidden = shown > 0;
});
document.addEventListener('keydown', (e) => {
  const typing = /input|textarea|select/i.test(e.target.tagName);
  if (e.key === '/' && !typing) { const q = document.getElementById('q'); if (q) { e.preventDefault(); q.focus(); } }
});

// Theme: saved choice wins, otherwise follow the system.
const root = document.documentElement;
const savedTheme = loadTheme(); if (savedTheme) root.dataset.theme = savedTheme;
document.getElementById('theme').addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  saveTheme(root.dataset.theme);
});

// Install button (Chrome/Edge/Android) and offline support.
let installEvent;
const installBtn = document.getElementById('install');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; installBtn.hidden = false; });
installBtn.addEventListener('click', async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice; installEvent = null; installBtn.hidden = true; });
window.addEventListener('appinstalled', () => { installBtn.hidden = true; });

// ---- Task 2: offline cache ----
let waitingReg;
const updateBar = document.getElementById('update');
document.getElementById('reload').addEventListener('click', () => applyUpdate(waitingReg));
registerSW({ onUpdate: (reg) => { waitingReg = reg; updateBar.hidden = false; } });

async function hydrateCourse(id) {
  const box = document.getElementById('syllabus');
  if (!box) return;
  refreshDownload(id);
  box.innerHTML = v.syllabusView(await fetchLessons(id));
}
async function refreshDownload(id) {
  const btn = document.getElementById('dl');
  if (btn) btn.textContent = (await isDownloaded(id)) ? 'Remove download' : 'Download for offline';
}
const downloadErrors = { unsupported: 'Offline downloads need a modern browser on HTTPS or localhost.', timeout: 'That took too long. Check your connection and try again.' };
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-download]');
  if (!btn) return;
  const id = btn.dataset.download, status = document.getElementById('dl-status');
  btn.disabled = true;
  const remove = await isDownloaded(id);
  status.textContent = remove ? 'Removing...' : 'Downloading...';
  const r = remove ? await removeCourse(id) : await downloadCourse(id);
  status.textContent = r.ok ? (remove ? 'Removed from this device.' : 'Saved. This syllabus now works offline.') : (downloadErrors[r.error] ?? `Could not save it (${r.error}). Try again when you are online.`);
  btn.disabled = false;
  refreshDownload(id);
});
