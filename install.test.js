import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeState, recordVisit, dismiss, markEngaged, markInstalled, detectPlatform, decide, installMessage, COOLDOWN_DAYS } from '../src/install.js';

const DAY = 86_400_000, now = Date.UTC(2026, 10, 30);
const fresh = normalizeState({});

test('main path: nudge appears on the second visit, or right after the learner saves or enrolls', () => {
  assert.equal(decide(fresh, { hasPrompt: true, now }).reason, 'too-early');                       // first visit: stay quiet
  const second = recordVisit(recordVisit(fresh));
  assert.deepEqual(decide(second, { hasPrompt: true, now }), { show: true, mode: 'prompt', reason: 'eligible' });
  assert.equal(decide(markEngaged(fresh), { hasPrompt: true, now }).show, true);                   // engaged on visit 1
  const iphone = detectPlatform({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari' });
  assert.equal(decide(second, { platform: iphone, now }).mode, 'ios');                             // Safari has no prompt API: show steps
});

test('failure path: dismissed, installed, unsupported and corrupt storage never nag or crash', () => {
  const eligible = recordVisit(recordVisit(fresh));
  assert.equal(decide(dismiss(eligible, now - 3 * DAY), { hasPrompt: true, now }).reason, 'cooldown');
  assert.equal(decide(dismiss(eligible, now - (COOLDOWN_DAYS + 1) * DAY), { hasPrompt: true, now }).show, true);
  assert.equal(decide(markInstalled(eligible), { hasPrompt: true, now }).reason, 'installed');
  assert.equal(decide(eligible, { platform: 'installed', hasPrompt: true, now }).show, false);      // already running as an app
  assert.equal(decide(eligible, { now }).reason, 'unsupported');                                    // e.g. desktop Firefox
  assert.deepEqual(normalizeState('garbage'), fresh);
  assert.deepEqual(normalizeState({ visits: -4, dismissedAt: 'soon', engaged: 'yes' }), fresh);
  assert.doesNotThrow(() => decide(undefined));
  assert.equal(installMessage('nope'), null);
});

test('platform detection: standalone, iPhone, iPad pretending to be a Mac, Android', () => {
  assert.equal(detectPlatform({ standalone: true }), 'installed');
  assert.equal(detectPlatform({ ua: 'Macintosh; Intel Mac OS X', maxTouchPoints: 5 }), 'ios');
  assert.equal(detectPlatform({ ua: 'Macintosh; Intel Mac OS X', maxTouchPoints: 0 }), 'other');
  assert.equal(detectPlatform({ ua: 'Mozilla/5.0 (Linux; Android 14) Chrome/120' }), 'other');
  assert.equal(detectPlatform(), 'other');
});
