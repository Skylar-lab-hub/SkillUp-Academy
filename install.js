// Install-prompt rules. Pure functions (no DOM, no storage) so every rule can be unit-tested.
export const MIN_VISITS = 2;        // don't nudge a first-time visitor who hasn't seen the app yet
export const COOLDOWN_DAYS = 14;    // after "Not now", stay quiet for two weeks
const DAY = 86_400_000;

/** Turn whatever was in storage (maybe corrupt) into a safe state object. */
export function normalizeState(raw) {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    visits: Number.isInteger(o.visits) && o.visits >= 0 ? o.visits : 0,
    dismissedAt: Number.isFinite(o.dismissedAt) ? o.dismissedAt : null,
    engaged: o.engaged === true,       // saved a course or enrolled
    installed: o.installed === true,
  };
}
export const recordVisit = (s) => ({ ...s, visits: s.visits + 1 });
export const dismiss = (s, now) => ({ ...s, dismissedAt: now });
export const markEngaged = (s) => ({ ...s, engaged: true });
export const markInstalled = (s) => ({ ...s, installed: true });

/** 'installed' | 'ios' | 'other'. iPadOS reports itself as a Mac, so touch points are checked too. */
export function detectPlatform({ ua = '', maxTouchPoints = 0, standalone = false } = {}) {
  if (standalone) return 'installed';
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && maxTouchPoints > 1)) return 'ios';
  return 'other';
}

/** Should the install nudge show now? Always returns { show, mode, reason }; never throws. */
export function decide(state, { platform = 'other', hasPrompt = false, now = Date.now() } = {}) {
  const s = normalizeState(state);
  if (platform === 'installed' || s.installed) return { show: false, mode: null, reason: 'installed' };
  const mode = hasPrompt ? 'prompt' : platform === 'ios' ? 'ios' : null;   // 'prompt' = browser can install in one tap
  if (!mode) return { show: false, mode: null, reason: 'unsupported' };
  if (s.visits < MIN_VISITS && !s.engaged) return { show: false, mode, reason: 'too-early' };
  if (s.dismissedAt !== null && now - s.dismissedAt < COOLDOWN_DAYS * DAY) return { show: false, mode, reason: 'cooldown' };
  return { show: true, mode, reason: 'eligible' };
}

export function installMessage(mode) {
  if (mode === 'prompt') return { title: 'Keep SkillUp on your phone', text: 'Install the app to open your courses in one tap and keep downloaded lessons ready offline.', action: 'Install' };
  if (mode === 'ios') return { title: 'Add SkillUp to your Home Screen', text: 'Tap the Share button, then choose Add to Home Screen.', action: 'Got it' };
  return null;
}
