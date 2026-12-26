import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');
const port = Number(process.env.PORT || 4173);

const { handleEnquiryRequest } = await import(
  pathToFileURL(path.join(root, 'src', 'server', 'enquiry.ts')).href
);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sendFile(res, filePath, status = 200) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(status, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, `http://127.0.0.1:${port}`);
  const pathname = parsed.pathname;

  // API route takes precedence over all static/SPA fallbacks
  if (pathname === '/api/enquiry') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers.set(k, v);
      else if (Array.isArray(v)) headers.set(k, v.join(', '));
    }
    const fetchReq = new Request(parsed.toString(), {
      method: req.method || 'GET',
      headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
    });
    const apiRes = await handleEnquiryRequest(fetchReq, process.env);
    const outHeaders = {};
    apiRes.headers.forEach((v, k) => {
      outHeaders[k] = v;
    });
    res.writeHead(apiRes.status, outHeaders);
    const buf = Buffer.from(await apiRes.arrayBuffer());
    res.end(buf);
    return;
  }

  // Resolve exact static file first
  const safePath = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  const exactFile = path.join(distDir, safePath);
  if (safePath !== '/' && fs.existsSync(exactFile) && fs.statSync(exactFile).isFile()) {
    sendFile(res, exactFile, 200);
    return;
  }

  // Resolve prerendered route directory index.html
  const routeIndex = path.join(distDir, safePath, 'index.html');
  if (fs.existsSync(routeIndex) && fs.statSync(routeIndex).isFile()) {
    sendFile(res, routeIndex, 200);
    return;
  }

  // Unknown route -> real 404 with prerendered 404.html
  const notFoundFile = path.join(distDir, '404.html');
  if (fs.existsSync(notFoundFile)) {
    sendFile(res, notFoundFile, 404);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(port, '127.0.0.1', () => {
  console.log(`WE4VE preview server listening at http://127.0.0.1:${port}`);
});
