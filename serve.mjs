// Serve just the visit and its assets from a clone or the downloadable archive.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname } from 'node:path';

const app = new URL('./', import.meta.url);
const assets = existsSync(new URL('fonts/', app)) ? app : new URL('../', app);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
};
const port = Number(process.env.PORT ?? 8080);
createServer(async (req, res) => {
  const name = req.url.split('?')[0].slice(1) || 'index.html';
  const local = /^(?:index\.html|styles\.css|[\w-]+\.(?:js|webp)|credits\.txt|three-license\.txt)$/.test(name);
  const shared = /^(?:fonts\/[\w-]+\.woff2|images\/aohama\.webp|favicon\.svg)$/.test(name);
  if (!local && !shared) return res.writeHead(404).end();
  try {
    const data = await readFile(new URL(name, local ? app : assets));
    res.writeHead(200, { 'Content-Type': types[extname(name)] }).end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Aohama · http://127.0.0.1:' + port + '/'));
