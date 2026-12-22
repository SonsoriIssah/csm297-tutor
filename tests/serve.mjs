// A small local web server for testing. Run: node tests/serve.mjs   then open http://localhost:8297/
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port = +process.env.PORT || 8297;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.md': 'text/plain' };
http.createServer((q, s) => {
  const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))), f = p.endsWith(path.sep) ? p + 'index.html' : p;
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end('not found'); }
  s.writeHead(200, { 'content-type': (types[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(s);
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port + '/'));
