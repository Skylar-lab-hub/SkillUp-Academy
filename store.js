// Small persistence layer. Storage can be missing, full or blocked (private mode): every call is guarded.
const SAVED = 'skillup.saved', THEME = 'skillup.theme';
const read = (s, k, fallback) => { try { const v = s.getItem(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } };
const write = (s, k, v) => { try { s.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const loadSaved = (s = globalThis.localStorage) => {
  const v = read(s, SAVED, []);
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
};
export function toggleSaved(id, s = globalThis.localStorage) {
  const cur = loadSaved(s);
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  write(s, SAVED, next);
  return next;
}
export const loadTheme = (s = globalThis.localStorage) => { const t = read(s, THEME, null); return t === 'dark' || t === 'light' ? t : null; };
export const saveTheme = (t, s = globalThis.localStorage) => write(s, THEME, t);

const INSTALL = 'skillup.install';
export const loadInstall = (s = globalThis.localStorage) => read(s, INSTALL, {});
export const saveInstall = (state, s = globalThis.localStorage) => write(s, INSTALL, state);
