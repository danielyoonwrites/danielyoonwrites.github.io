// Puts src/ together into the files the website serves: app.js and sw.js, and a new ?v= in index.html.
//   cd writer-app && npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
process.chdir(new URL('.', import.meta.url).pathname);
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari16'], outfile: 'app.js', legalComments: 'none',
  banner: { js: '// Built from src/ by build.mjs: change it there. Includes CodeMirror (MIT, codemirror.net) and jsdiff (BSD-3-Clause, github.com/kpdecker/jsdiff).' } });
const hash = (...files) => { const h = createHash('sha256'); for (const f of files) h.update(readFileSync(f)); return h.digest('hex').slice(0, 8); };
const v = { 'app.js': hash('app.js'), 'style.css': hash('style.css') };
const page = readFileSync('index.html', 'utf8').replace(/(app\.js|style\.css)\?v=\w+/g, (_, f) => `${f}?v=${v[f]}`);
writeFileSync('index.html', page);
const files = ['./', `app.js?v=${v['app.js']}`, `style.css?v=${v['style.css']}`, 'manifest.webmanifest', ...readdirSync('fonts').filter(f => f.endsWith('.woff2')).map(f => `fonts/${f}`), ...['icons', 'images'].flatMap(d => readdirSync(d).map(f => `${d}/${f}`))];
const source = readFileSync('src/sw.js', 'utf8');
const all = createHash('sha256').update(source).update(page).update(hash('manifest.webmanifest', ...files.slice(4))).digest('hex').slice(0, 8);
writeFileSync('sw.js', source.replace('__VERSION__', all).replace('__FILES__', JSON.stringify(files)));
console.log(`Built version ${all}.`);
