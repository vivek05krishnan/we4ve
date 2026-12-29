import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html not found — run `vite build` first.');
}

const template = fs.readFileSync(templatePath, 'utf8');
const serverEntryPath = path.join(ssrDir, 'entry-server.js');
const { render } = await import(pathToFileURL(serverEntryPath).href);

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildHeadTags(meta, structuredData) {
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}"/>`,
    `<link rel="canonical" href="${esc(meta.canonical)}"/>`,
    `<meta property="og:site_name" content="WE4VE"/>`,
    `<meta property="og:type" content="${esc(meta.ogType || 'website')}"/>`,
    `<meta property="og:title" content="${esc(meta.title)}"/>`,
    `<meta property="og:description" content="${esc(meta.description)}"/>`,
    `<meta property="og:url" content="${esc(meta.canonical)}"/>`,
    `<meta property="og:image" content="${esc(meta.ogImage)}"/>`,
    `<meta property="og:image:width" content="1200"/>`,
    `<meta property="og:image:height" content="630"/>`,
    `<meta name="twitter:card" content="summary_large_image"/>`,
    `<meta name="twitter:title" content="${esc(meta.title)}"/>`,
    `<meta name="twitter:description" content="${esc(meta.description)}"/>`,
    `<meta name="twitter:image" content="${esc(meta.ogImage)}"/>`,
  ];
  if (meta.robots) {
    tags.push(`<meta name="robots" content="${esc(meta.robots)}"/>`);
  }
  if (Array.isArray(structuredData)) {
    for (const schema of structuredData) {
      tags.push(`<script type="application/ld+json">${JSON.stringify(schema)}</script>`);
    }
  }
  return tags.join('');
}

function injectPage(baseHtml, appHtml, meta, structuredData) {
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\s+name="(?:description|robots|twitter:[^"]+)"[^>]*\/?>/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*\/?>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*\/?>/gi, '')
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');

  html = html.replace('</head>', `${buildHeadTags(meta, structuredData)}</head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
  return html;
}

const targets = [
  { route: '/', outFile: path.join(distDir, 'index.html') },
  { route: '/products', outFile: path.join(distDir, 'products', 'index.html') },
  { route: '/products/seatcue', outFile: path.join(distDir, 'products', 'seatcue', 'index.html') },
  { route: '/about', outFile: path.join(distDir, 'about', 'index.html') },
  { route: '/contact', outFile: path.join(distDir, 'contact', 'index.html') },
  { route: '/404', outFile: path.join(distDir, '404.html') },
];

for (const { route, outFile } of targets) {
  const { html, meta, structuredData } = render(route);
  const fullHtml = injectPage(template, html, meta, structuredData);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, fullHtml, 'utf8');
  console.log(`Prerendered ${route} -> ${path.relative(root, outFile)} (${fullHtml.length} bytes)`);
}

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log('Prerender complete.');
