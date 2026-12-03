import { resolve } from './router.js';
import { validateEnrollment } from './validate.js';
import { loadSaved, toggleSaved, loadTheme, saveTheme, loadInstall, saveInstall } from './store.js';
import { normalizeState, recordVisit, dismiss, markEngaged, markInstalled, detectPlatform, decide, installMessage } from './install.js';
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
  if (result.ok) onEngaged();   // a learner who just enrolled is the best moment to offer install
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

// ---- Task 3: install prompt ----
const banner = document.getElementById('install-banner');
const installBtn = document.getElementById('install');
const goBtn = document.getElementById('ib-go');
let installEvent, nudgeReady = false;
let install = recordVisit(normalizeState(loadInstall()));
saveInstall(install);

const platformNow = () => detectPlatform({ ua: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints,
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true });
const remember = (next) => { install = next; saveInstall(install); };

function showBanner(mode) {
  const m = installMessage(mode);
  if (!m) return;
  document.getElementById('ib-t').textContent = m.title;
  document.getElementById('ib-msg').textContent = m.text;
  goBtn.textContent = m.action;
  banner.dataset.mode = mode;
  banner.hidden = false;
}
function refreshInstall() {
  const platform = platformNow();
  installBtn.hidden = platform === 'installed' || install.installed || !(installEvent || platform === 'ios');
  if (!nudgeReady) return;
  const d = decide(install, { platform, hasPrompt: !!installEvent, now: Date.now() });
  if (d.show) showBanner(d.mode); else banner.hidden = true;
}
async function runInstall() {
  if (!installEvent) return;
  installEvent.prompt();
  const { outcome } = await installEvent.userChoice;
  installEvent = null;
  remember(outcome === 'accepted' ? markInstalled(install) : dismiss(install, Date.now()));
  banner.hidden = true;
  refreshInstall();
}
const notNow = () => { remember(dismiss(install, Date.now())); banner.hidden = true; };
function onEngaged() { remember(markEngaged(install)); refreshInstall(); }

goBtn.addEventListener('click', () => (banner.dataset.mode === 'prompt' ? runInstall() : notNow()));
document.getElementById('ib-no').addEventListener('click', notNow);
installBtn.addEventListener('click', () => (installEvent ? runInstall() : showBanner('ios')));   // header button always works: explicit intent beats the cooldown
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; refreshInstall(); });
window.addEventListener('appinstalled', () => { remember(markInstalled(install)); banner.hidden = true; refreshInstall(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-save]') && loadSaved().length) onEngaged(); });
setTimeout(() => { nudgeReady = true; refreshInstall(); }, 4000);   // let the learner look around first
refreshInstall();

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
