# SkillUp Academy PWA - Task 1: App shell and routing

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
- No service worker, manifest or icons yet (Tasks 2 and 3).
- Sample data is hard-coded in `data.js`; it will move to a cached JSON API.
