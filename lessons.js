// Loading and checking a course syllabus. Never throws: always returns { ok, ... } or { ok:false, error }.
export function parseLessons(raw, courseId) {
  let d;
  try { d = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return { ok: false, error: 'malformed' }; }
  if (!d || d.courseId !== courseId || !Array.isArray(d.units)) return { ok: false, error: 'malformed' };
  const units = d.units.map((u) => ({
    title: String(u?.title ?? '').trim(),
    lessons: (Array.isArray(u?.lessons) ? u.lessons : [])
      .filter((l) => l && typeof l.title === 'string' && l.title.trim() && Number.isFinite(l.minutes) && l.minutes > 0)
      .map((l) => ({ title: l.title.trim(), minutes: l.minutes })),
  })).filter((u) => u.title && u.lessons.length);
  if (!units.length) return { ok: false, error: 'empty' };
  const all = units.flatMap((u) => u.lessons);
  return { ok: true, units, count: all.length, minutes: all.reduce((s, l) => s + l.minutes, 0) };
}

export async function fetchLessons(id, fetchFn = (...a) => fetch(...a)) {
  try {
    const res = await fetchFn(`data/lessons/${encodeURIComponent(id)}.json`);
    if (res.status === 503) return { ok: false, error: 'offline' };     // service worker: offline and not saved
    if (!res.ok) return { ok: false, error: res.status === 404 ? 'missing' : 'http' };
    return parseLessons(await res.text(), id);
  } catch { return { ok: false, error: 'offline' }; }
}
