// `npm run measure` -> what the first visit downloads into the offline cache (raw and gzip bytes).
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const root = new URL('../', import.meta.url);
const g = {}; new Function('self', readFileSync(new URL('sw-rules.js', root), 'utf8'))(g);
const files = ['index.html', ...g.SkillUpRules.SHELL.filter((f) => f !== 'index.html')];
const lessons = readdirSync(new URL('data/lessons/', root)).map((f) => 'data/lessons/' + f);
let raw = 0, gz = 0;
const row = (f) => { const b = readFileSync(new URL(f, root)); raw += b.length; gz += gzipSync(b, { level: 9 }).length; };
files.forEach(row);
console.log(`Precache (${files.length} files): ${raw} B raw, ${gz} B gzip`);
const shellRaw = raw, shellGz = gz; raw = 0; gz = 0; lessons.forEach(row);
console.log(`One downloaded course: ~${Math.round(raw / lessons.length)} B raw (${lessons.length} courses, ${raw} B total)`);
console.log(`Everything cached after downloading all 6 courses: ${shellRaw + raw} B raw, ${shellGz + gz} B gzip`);
