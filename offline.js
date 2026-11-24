// Browser-side bridge to the service worker: registration, update prompt, per-course downloads.
const COURSES = 'skillup-courses-v1';   // must match sw-rules.js
const lessonUrl = (id) => new URL(`data/lessons/${encodeURIComponent(id)}.json`, document.baseURI).href;

export function registerSW({ onUpdate } = {}) {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      const ready = (w) => w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) onUpdate?.(reg); });
      if (reg.waiting && navigator.serviceWorker.controller) onUpdate?.(reg);
      reg.addEventListener('updatefound', () => ready(reg.installing));
    } catch (e) { console.warn('Service worker registration failed:', e); }
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
}
export const applyUpdate = (reg) => reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });

async function ask(msg) {
  if (!navigator.serviceWorker) return { ok: false, error: 'unsupported' };
  const reg = await navigator.serviceWorker.ready;
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = (e) => resolve(e.data);
    reg.active.postMessage(msg, [ch.port2]);
    setTimeout(() => resolve({ ok: false, error: 'timeout' }), 15000);
  });
}
export const downloadCourse = (id) => ask({ type: 'CACHE_COURSE', url: lessonUrl(id) });
export const removeCourse = (id) => ask({ type: 'REMOVE_COURSE', url: lessonUrl(id) });
export async function isDownloaded(id) {
  try { return !!(await (await caches.open(COURSES)).match(lessonUrl(id))); } catch { return false; }
}
