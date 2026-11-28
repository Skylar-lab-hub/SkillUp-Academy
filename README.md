# SkillUp Academy PWA

Progress: **Task 1** app shell and routing (done) - **Task 2** service worker and offline cache (done, see the Task 2 section) - Tasks 3-6 to follow.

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
- Polished PNG/maskable icons and the install-prompt flow are Task 3; background sync for the enrollment form is Task 4.
- Sample data is hard-coded in `data.js`; it will move to a cached JSON API.

## Advanced features (added after the base shell)
- **Offline service worker**: first draft replaced by the full Task 2 implementation below.
- **Web manifest + install button** (`manifest.webmanifest`, `icon.svg`): the Install app button appears when the browser allows it. Full PNG/maskable icons and install-prompt polish are Task 3.
- **Live course search** with `/` shortcut, **Save for later** (persisted in `localStorage`, guarded against blocked or corrupt storage) and a **dark mode toggle** that remembers the choice.
- Note: the published single-file demo cannot register a service worker; run `npm start` to try offline mode (open the site, then set DevTools > Network to Offline and reload).


---

# Task 2: Service worker and offline cache

## What it does
- **Precaches the app shell** (12 files, 14 KB gzipped) on the first visit, so every page opens with no connection.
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
