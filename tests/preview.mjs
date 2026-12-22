import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve('<USER_HOME>/.orca/bots/bot-3/work/linkyuan-paper');
const dir = path.join(root, 'dist');
const ideas = JSON.parse(fs.readFileSync('D:/AI_Workspace/10_产品开发/linkyuan/work/live-ideas.json', 'utf8'));
let source = fs
  .readFileSync(path.join(dir, 'public-routes.js'), 'utf8')
  .replaceAll(".json';", ".json' with {type:'json'};")
  .replaceAll("from './", "from '" + pathToFileURL(dir).href + "/");
const { publicRoutes } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const port = Number(process.env.PORT || 18930);
const env = {
  DB: {
    prepare: () => ({
      all: () => ({ results: ideas }),
      bind: (id) => ({ first: () => ideas.find((i) => i.id === id) }),
    }),
  },
};
const mime = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
http
  .createServer(async (req, res) => {
    try {
      const u = new URL(req.url, `http://127.0.0.1:${port}`);
      const p = decodeURIComponent(u.pathname);
      if (p === '/api/ideas') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(ideas));
        return;
      }
      if (p.startsWith('/api/')) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'preview only' }));
        return;
      }
      const out = await publicRoutes(new Request(u), env);
      if (out) {
        res.writeHead(out.status, Object.fromEntries(out.headers));
        res.end(req.method === 'HEAD' ? undefined : Buffer.from(await out.arrayBuffer()));
        return;
      }
      let file = path.resolve(dir, '.' + (p === '/' ? '/index.html' : p));
      if (!fs.existsSync(file) && !path.extname(p)) {
        const htmlFile = file + '.html';
        if (fs.existsSync(htmlFile)) file = htmlFile;
      }
      if (
        !file.startsWith(dir + path.sep) ||
        !fs.existsSync(file) ||
        !fs.statSync(file).isFile() ||
        /(?:^|[\\/])(?:_worker\.js|_routes\.json|_headers|public-routes\.js|supabase-auth\.js)$/.test(p)
      ) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      if (req.method === 'HEAD') res.end();
      else fs.createReadStream(file).pipe(res);
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(error?.stack || error));
    }
  })
  .listen(port, '127.0.0.1', () => console.log(`preview http://127.0.0.1:${port}/`));
