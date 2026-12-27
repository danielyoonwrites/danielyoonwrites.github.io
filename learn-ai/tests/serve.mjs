// A small web server for the tests, and the test browser. Used by app-test.mjs and axe-check.mjs.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';

export const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.gz': 'application/gzip' };

export async function serve() {
  const server = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/learn-ai\//, '/');
    const file = root + (path === '/' ? 'index.html' : path.slice(1));
    if (path.includes('..') || !existsSync(file)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); r.end(readFileSync(file));
  }).listen(0, '127.0.0.1');
  await new Promise((ok) => server.on('listening', ok));
  return { home: `http://127.0.0.1:${server.address().port}/learn-ai/`, stop: () => server.close() };
}
export const { chromium } = createRequire('/')('playwright');
export const version = readFileSync(`${root}index.html`, 'utf8').match(/js\/app\.js\?v=(\d+)/)[1];
