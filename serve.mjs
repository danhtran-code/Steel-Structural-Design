// Máy chủ tĩnh tối giản: node serve.mjs [cổng]
import { createServer } from 'http'; import { readFile } from 'fs/promises'; import { join, normalize, extname, dirname } from 'path'; import { fileURLToPath } from 'url';
const root = dirname(fileURLToPath(import.meta.url)), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf' }, OK = /^\/(index\.html|(js|css|vendor|fonts)\/[\w.-]+)$/;
const port = +process.argv[2] || 8080;
createServer(async (q, r) => { let p = new URL(q.url, 'http://x').pathname; if (p === '/') p = '/index.html'; if (!OK.test(p)) { r.writeHead(404).end(); return; } try { const b = await readFile(join(root, normalize(p))); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end(); } }).listen(port, '127.0.0.1', () => console.log(`Mở trình duyệt: http://localhost:${port}`));
