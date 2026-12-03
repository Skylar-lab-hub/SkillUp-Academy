// Pure caching rules, shared by sw.js and the unit tests (no browser APIs here).
(function (root) {
  const VERSION = 'v3';   // bump on every release: it renames the shell cache, so old files are dropped
  const CACHES = {
    shell: `skillup-shell-${VERSION}`,   // app files, replaced each release
    data: `skillup-data-${VERSION}`,     // lessons seen while browsing, replaced each release
    courses: 'skillup-courses-v1',       // lessons the learner chose to download: survives releases
  };
  const SHELL = ['index.html', 'manifest.webmanifest', 'icon.svg', 'src/styles.css', 'src/main.js', 'src/router.js', 'src/views.js',
    'src/validate.js', 'src/data.js', 'src/store.js', 'src/offline.js', 'src/lessons.js', 'src/install.js',
    'icon-192.png', 'apple-touch-icon.png', 'favicon-32.png'];
  const LESSON_RE = /^data\/lessons\/[a-z0-9-]+\.json$/;
  const isLessonPath = (rel) => LESSON_RE.test(rel);

  /** Decide how to answer a request: bypass | shell-page | shell | lessons | swr. Never throws. */
  function strategyFor(method, url, scope, mode) {
    try {
      if (method !== 'GET') return 'bypass';             // form posts always hit the network
      const u = new URL(url), s = new URL(scope);
      if (u.origin !== s.origin) return 'bypass';        // never cache third-party requests
      if (mode === 'navigate') return 'shell-page';
      const rel = u.pathname.slice(s.pathname.length);
      if (isLessonPath(rel)) return 'lessons';
      if (rel === '' || SHELL.includes(rel)) return 'shell';
      return 'swr';
    } catch { return 'bypass'; }
  }
  root.SkillUpRules = { VERSION, CACHES, SHELL, isLessonPath, strategyFor };
})(self);
