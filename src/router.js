// Pure routing logic (no DOM) so it can be unit-tested in Node.
export const routes = [
  { name: 'home', pattern: '/' },
  { name: 'courses', pattern: '/courses' },
  { name: 'course', pattern: '/courses/:id' },
  { name: 'my-learning', pattern: '/my-learning' },
  { name: 'enroll', pattern: '/enroll' },
];

const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return null; } };

/** '#/courses?level=Beginner' -> { path: '/courses', query: { level: 'Beginner' } } */
export function parseHash(hash = '') {
  const raw = String(hash).replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = ('/' + pathPart.replace(/^\/+/, '')).replace(/(.)\/+$/, '$1');
  const query = {};
  for (const [k, v] of new URLSearchParams(queryPart)) query[k] = v;
  return { path, query };
}

/** Match a path to a route. Never throws: unknown or malformed paths -> notFound. */
export function matchRoute(path) {
  const parts = path.split('/').filter(Boolean);
  for (const route of routes) {
    const pat = route.pattern.split('/').filter(Boolean);
    if (pat.length !== parts.length) continue;
    const params = {};
    let ok = true;
    pat.forEach((seg, i) => {
      if (seg.startsWith(':')) {
        const val = safeDecode(parts[i]);
        if (val === null) ok = false; else params[seg.slice(1)] = val;
      } else if (seg !== parts[i]) ok = false;
    });
    if (ok) return { name: route.name, params };
  }
  return { name: 'notFound', params: {} };
}

export const resolve = (hash) => {
  const { path, query } = parseHash(hash);
  return { ...matchRoute(path), query };
};
