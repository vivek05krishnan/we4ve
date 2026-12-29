import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { App } from './App';
import { buildStructuredData, getRouteMeta } from './routes';

export function render(url: string) {
  const html = renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </React.StrictMode>,
  );
  const meta = getRouteMeta(url);
  const structuredData = buildStructuredData(meta);
  return { html, meta, structuredData };
}
