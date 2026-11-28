// `npm run bundle` -> dist/skillup-academy.html : one self-contained file (CSS + JS inlined).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const strip = (s) => s.replace(/^import .*;$/gm, '').replace(/^export /gm, '');
const js = ['src/data.js', 'src/router.js', 'src/validate.js', 'src/store.js', 'src/views.js'].map((f) => strip(r(f))).join('\n')
  + '\n' + strip(r('src/main.js')).replace(/\bv\./g, '');
const html = r('index.html')
  .replace('<link rel="stylesheet" href="src/styles.css">', () => `<style>${r('src/styles.css')}</style>`)
  .replace('<script type="module" src="src/main.js"></script>', () => `<script type="module">${js}</script>`);
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/skillup-academy.html', import.meta.url), html);
console.log('dist/skillup-academy.html', html.length, 'bytes');
