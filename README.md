# SkillUp Academy PWA

Progress: **Task 1** app shell and routing (done) - **Task 2** service worker and offline cache (done, see the Task 2 section) - **Task 3** install prompt and icons (done, see the Task 3 section) - Tasks 4-6 to follow.

## Task 1: App shell and routing

Offline-ready progressive web app for **SkillUp Academy**, an online training academy.
This step delivers the **app shell and routing**. Tasks 2-6 add the service worker, install prompt, background sync, performance budget and deployment on top of this base.

## What is in this step
| Route | Page |
|---|---|
| `#/` | Home: pitch and courses starting soon |
| `#/courses` and `#/courses?level=Beginner` | Course catalogue with level filter |
| `#/courses/react-201` | Course detail (instructor, fee in PKR, seats left) |
| `#/my-learning` | Learner progress (demo data) |
| `#/enroll` and `#/enroll?course=js-101` | Enrollment form with validation |
| anything else | "Page not found" with a way home |

Motion: hero staircase with a climbing marker, count-up stats, view-transition page changes, filling progress bars, drawn enrollment checkmark, shake on invalid fields. All of it switches off under `prefers-reduced-motion`. `npm run bundle` builds a single-file version in `dist/`.

Shell: header + navigation, `<main>` that swaps views, footer, offline banner, skip link, per-page `<title>`, focus moved to `<main>` after each navigation, light/dark theme, reduced-motion support.

## Run it
Requires Node 18+. No dependencies, no build step.
```bash
npm start      # http://localhost:5173
npm test       # 8 tests, node's built-in test runner
```

## How to check it (manual)
1. Open `/`, click **Courses**, filter by **Advanced**, open a course. The nav highlights the current section.
2. Open `/#/courses?level=Expert` -> a message says the level does not exist and all courses are shown.
3. Open `/#/courses/xyz` and `/#/nope` -> "not found" pages, no blank screen.
4. Open **Enroll**, submit empty -> each field shows what to fix. Choose *UI/UX Design Basics* -> "course is full". Enter valid data -> confirmation.
5. In DevTools set Network to *Offline* -> the offline banner appears (caching itself arrives in Task 2).

## Decision and trade-off
**Decision: hash-based routing (`#/courses/js-101`) with plain ES modules and no framework or bundler.**

Why: a PWA's service worker (Task 2) must serve the same `index.html` for every route. With hash routes the server only ever sees `/`, so offline support and any static host (GitHub Pages, Netlify) work with no rewrite rules. Zero dependencies also keeps the first-load JavaScript tiny, which matters for learners on slow mobile data.

Trade-off: hash URLs are less clean than `/courses/js-101`, are weaker for SEO/link previews, and without a framework I hand-write rendering and state. I accepted this because the app sits behind enrolment (SEO matters less) and the routing logic is isolated in `src/router.js`, so switching to the History API later is a small change (swap `parseHash` for `location.pathname` and add a server fallback to `index.html`).

Secondary decision: views return HTML strings and escape every dynamic value through `esc()`, which keeps them testable in Node without a DOM. Trade-off: no automatic escaping, so the discipline is enforced by a test.

## Measurements
| Asset | Raw | Gzip |
|---|---|---|
| index.html | 1.2 KB | 0.6 KB |
| JavaScript (5 files) | 12.5 KB | 5.4 KB |
| CSS | 3.3 KB | 1.3 KB |
| **Total first load** | **17.0 KB** | **6.5 KB** |

Zero runtime dependencies, no images, no web fonts (system font stack, which also works offline). Lighthouse and a formal budget are Task 5; this is the baseline to protect.

## Tests
`tests/router.test.js` - main path (routes, params, query) and failure path (unknown path, bad percent-encoding, undefined input).
`tests/validate.test.js` - valid enrollment; empty input; full course and invalid phone.
`tests/views.test.js` - sample data rendering; unknown course and invalid level messages; HTML escaping.

## Project layout
```
index.html          shell
src/router.js       pure hash router
src/views.js        pure view functions
src/validate.js     enrollment validation
src/data.js         sample academy data (6 courses, PKR prices)
src/main.js         wiring: render, focus, title, form, offline banner
tests/              node:test suites
scripts/serve.mjs   static dev server
```

## Known limits / next steps
- Enrollment is not sent anywhere yet; Task 4 queues it with Background Sync.
- Background sync for the enrollment form is Task 4.
- Sample data is hard-coded in `data.js`; it will move to a cached JSON API.

## Advanced features (added after the base shell)
- **Offline service worker**: first draft replaced by the full Task 2 implementation below.
- **Web manifest + install button** (`manifest.webmanifest`, `icon.svg`): the Install app button appears when the browser allows it. Full PNG/maskable icons and install-prompt polish are Task 3.
- **Live course search** with `/` shortcut, **Save for later** (persisted in `localStorage`, guarded against blocked or corrupt storage) and a **dark mode toggle** that remembers the choice.
- Note: the published single-file demo cannot register a service worker; run `npm start` to try offline mode (open the site, then set DevTools > Network to Offline and reload).


---

# Task 2: Service worker and offline cache

## What it does
- **Precaches the app shell** (now 16 files, 27.7 KB gzipped, see Task 3) on the first visit, so every page opens with no connection.
- **Course syllabus** (`data/lessons/<course>.json`, six courses with real lesson titles and durations) is loaded on each course page. Online it is fetched fresh; offline it comes from the saved copy.
- **Download for offline** button on each course page saves that syllabus on the learner's device, and **Remove download** deletes it.
- **Safe updates**: a new version waits in the background and a "Refresh" bar appears; the page never changes under a learner mid-lesson.
- Clear messages instead of errors: offline and not saved, no syllabus, empty or unreadable syllabus, download failed.

## Run it
```bash
npm start       # http://localhost:5173  (service workers need localhost or HTTPS)
npm test        # 17 tests
npm run measure # size of what gets cached
```

## Where it is wired
`index.html` loads `src/main.js`, which imports `registerSW, applyUpdate, downloadCourse, removeCourse, isDownloaded` from `src/offline.js` and calls them (registration at the bottom of `main.js`, download button handler and syllabus loading above it). `tests/wiring.test.js` fails if this link is ever broken.

## How to check it
1. Open the site, then DevTools > Application > Service Workers: `sw.js` is *activated*. Cache Storage shows `skillup-shell-v2`.
2. Open a course (for example *Progressive Web Apps in Depth*). The syllabus appears.
3. DevTools > Network > **Offline**, reload: the app and the pages you visit still open; the offline banner shows.
4. While offline, open a course you never visited: the syllabus area says it is not saved. Go online, tap **Download for offline**, go offline again: the syllabus now loads. Cache Storage shows `skillup-courses-v1`.
5. Update flow: change `VERSION` in `sw-rules.js` to `'v3'`, reload twice. The Refresh bar appears; tap it and the app reloads on the new version, the old `v2` caches are deleted, and downloaded courses are still there.
6. Try to break it: `/#/courses/xyz` shows not-found; the Enroll form still validates offline.

## Decision and trade-off
**Decision: three caches with three strategies, and an update that waits for the learner.**

| Request | Strategy | Why |
|---|---|---|
| App files (`index.html`, `src/*`) | Precache, **cache-first** | Fast and fully offline. Files are versioned by `VERSION`, so they only change on a release. |
| Syllabus JSON | **Network-first**, fall back to saved copy | Course content changes (new lessons, fixes), so online learners should see the latest. |
| Anything else, same origin | Stale-while-revalidate | Cheap default. |
| POSTs and other origins | Not touched | Never cache writes or third-party responses. |

Downloaded courses live in their own cache, `skillup-courses-v1`, which is **not** tied to `VERSION`, so releases never delete what a learner chose to keep.

Trade-offs:
- Cache-first means a returning learner runs the previous release until the new worker is installed. I accepted that for speed and predictability, and added the Refresh bar so it is a visible one-tap step instead of a silent surprise. The cost is that a critical fix needs the learner to tap Refresh (or close all tabs).
- I did not call `skipWaiting()` automatically. It would update faster, but it can swap scripts under an open page and break it mid-use.
- Network-first for lessons costs one network attempt before falling back on a poor connection; a timeout-based fallback is a possible later improvement.
- Offline mode stores only the lesson outline, not video. Video caching needs range-request handling and storage quotas, so it is deliberately out of scope for now.

## Measurements (`npm run measure`)
| What | Raw | Gzip |
|---|---|---|
| Precache, 12 files (first visit) | 35.4 KB | 14.0 KB |
| One downloaded course syllabus | about 0.65 KB | tiny |
| Shell + all 6 syllabi | 39.2 KB | 15.8 KB |

The whole offline app stays far below browser storage limits, and a typical learner pays about 14 KB gzipped once.

## Tests (Task 2)
- `tests/sw-rules.test.js`: main path, each request type gets the right strategy; failure path, POSTs, other origins, garbage URLs and path tricks (`../`) are bypassed without throwing; release safety, downloaded courses use a version-independent cache.
- `tests/lessons.test.js`: main path, all six syllabi are valid and render; failure path, offline, 404, empty, broken JSON and wrong-course data each give a clear message.
- The worker itself (`sw.js`) needs a browser; its manual test plan is the numbered steps above.

## Known limits
- The published single-file demo cannot register a service worker; run `npm start` to see offline mode.
- Enrollment submitted while offline is not queued yet. That is Task 4 (Background Sync).


---

# Task 3: Install prompt and icons

## What it does
- **Real icons**: `icon-192.png`, `icon-512.png`, a separate **maskable** `icon-maskable-512.png` (art kept inside the safe zone so Android's circle or squircle masks never crop it), `apple-touch-icon.png` (180 px, for iPhone/iPad Home Screens), `favicon-32.png`, plus the SVG. Drawn by `scripts/make-icons.py` (Pillow); the PNGs are committed.
- **Manifest upgrade** (`manifest.webmanifest`): stable `id`, `start_url` with `?source=pwa`, `display_override`, `categories: education`, and two **app shortcuts** ("My learning", "Browse courses") that appear on long-press of the installed icon.
- **Install nudge** (`src/install.js`, wired in `src/main.js`): a small banner that appears only when it makes sense.
  - Chrome/Edge/Android: one-tap **Install** using the browser's install event.
  - iPhone/iPad Safari has no install API, so the banner shows the steps instead (*Share > Add to Home Screen*).
  - Hidden if the app is already installed or running standalone.
- **Header "Install app" button** stays available whenever install is possible, even during the cooldown.

## When the nudge appears
Not on the first visit. It shows on the **second visit**, or immediately after the learner **saves a course or enrolls**, whichever comes first, after a 4 second pause so they can look around. "Not now" (or cancelling the browser dialog) silences it for **14 days**. Accepting hides it for good.

## Run it
```bash
npm start       # http://localhost:5173
npm test        # 23 tests
npm run measure # cache size
```

## How to check it
1. Chrome DevTools > **Application > Manifest**: no errors or warnings, all icons preview, "Installability" says the page can be installed. Use *Show only the minimum safe area for maskable icons* to see the maskable icon is not cropped.
2. Reload once (second visit), wait 4 seconds: the install banner appears. Click **Install**: the browser dialog opens; the app then opens in its own window and the banner and header button disappear.
3. Click **Not now**, reload: no banner for 14 days. The header **Install app** button still works.
4. First-visit rule: Application > Storage > clear site data, reload once: no banner. Save a course (the Save button): the banner appears within a moment. To re-test, delete the `skillup.install` key in Local Storage.
5. Failure case: in the console run `localStorage.setItem('skillup.install','garbage')` and reload: the app starts normally and treats it as a new visitor.
6. iPhone/iPad (Safari): the banner shows the Share > Add to Home Screen steps. After adding, the icon on the Home Screen is the SkillUp icon.
7. Long-press the installed icon on Android/desktop: "My learning" and "Browse courses" shortcuts open the right page.

## Decision and trade-off
**Decision: don't show the browser's install prompt as soon as it fires. Hold it, and show our own banner after the learner has shown interest (second visit, or saved/enrolled), with a 14-day cooldown after "Not now".**

Why: a learner who has just enrolled or come back is the person who will actually open the app daily, and a prompt on the very first page view is usually dismissed by reflex. Browsers also become less willing to prompt after repeated dismissals, so asking at the right moment protects the future chance to ask.

Trade-offs:
- Fewer total prompts means some people who would have tapped Install on first sight never see it until visit two. The always-visible header button covers those who want to install immediately.
- The rules (visit count, cooldown) live in `localStorage`. Clearing site data resets them, which is acceptable: worst case the nudge shows again.
- On iOS we can only describe the steps, not trigger install, so conversion there depends on the learner following the instructions.

Secondary decision: separate `any` and `maskable` PNG files instead of one file marked `"any maskable"`. It costs one extra 10 KB file, but a combined icon is either cropped by masks or shown with wasted padding on normal icon grids.

Secondary decision: the two 512 px icons are **not** precached. The browser fetches them once at install time, when the learner is online. Precaching them would have grown the first-visit cache from 27.7 KB to 54.7 KB gzipped for no offline benefit (PNGs do not compress further).

## Measurements
| Asset | Size |
|---|---|
| `icon-192.png` | 6.9 KB |
| `icon-512.png` | 19.6 KB |
| `icon-maskable-512.png` | 10.3 KB |
| `apple-touch-icon.png` | 3.2 KB |
| `favicon-32.png` | 1.3 KB |
| Precache (16 files, first visit) | 54.2 KB raw, **27.7 KB gzip** (was 14.0 KB before the icons) |

Cache version bumped to `v3` so existing users receive the new files through the Refresh bar from Task 2.

## Tests (Task 3)
- `tests/install.test.js`: main path, nudge waits on the first visit, shows on visit two or after saving/enrolling, and shows iOS steps on iPhone; failure path, cooldown, already installed, unsupported browser and corrupt storage never nag or crash; platform detection (iPhone, iPad posing as a Mac, Android).
- `tests/manifest.test.js`: main path, manifest fields, every PNG is a real PNG with the declared size, 192/512/maskable present; failure guard, every shortcut URL resolves to a real route and every icon file exists.
- `tests/wiring.test.js`: `src/main.js` imports and calls the install functions and listens for `beforeinstallprompt` and `appinstalled`.
- The browser's own install dialog needs a real browser: see the manual steps above.

## Known limits
- No `screenshots` in the manifest yet; Chrome's richer install dialog needs real device screenshots, which I did not fabricate.
- Tested by unit tests and static checks here; run the manual steps on a real Android phone and an iPhone before launch.
- Enrollment submitted offline is still not queued. That is Task 4.
