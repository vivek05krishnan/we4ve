# SEO Report

- **Production origin:** `https://we4ve.in`
- **Unique metadata per route (5/5):** Titles, descriptions, canonical URLs, Open Graph (`og:title`, `og:description`, `og:url`, `og:image`, `1200×630`), and Twitter Card tags defined in `src/routes.ts` and injected both at build-time (`scripts/prerender.mjs`) and on client-side navigation (`RouteMetaManager`).
- **404 page:** Emits `meta[name="robots" content="noindex,follow"]` and returns real HTTP `404`.
- **Structured data (JSON-LD):**
  - `Organization` (WE4VE, Kochi, Kerala, India, `support@we4ve.in`, Instagram `https://www.instagram.com/we4ve.in/`, logo `/apple-touch-icon.png`)
  - `WebSite` (`https://we4ve.in/`)
  - `BreadcrumbList` on all public routes
  - `SoftwareApplication` on `/products/seatcue` (`SeatCue`)
- **Crawler files:**
  - `public/robots.txt` (`200 text/plain`, references `https://we4ve.in/sitemap.xml`)
  - `public/sitemap.xml` (`200 application/xml`, contains the 5 canonical non-trailing-slash URLs)
- **Brand icons & manifest:**
  - `public/favicon.ico` (16/32/48/64), `public/favicon-32x32.png`, `public/favicon-64x64.png`, `public/apple-touch-icon.png` (180×180), `public/site.webmanifest`, `public/og-we4ve.png` (1200×630)
  - Bright warm-white interior with transparent outer background for crisp visibility on both dark and light browser tabs.
- **Canonical redirect fix:** `wrangler.jsonc` switched to `"html_handling": "drop-trailing-slash"` so canonical URLs serve `200` directly instead of `307`.
- **Prerendered HTML:** All 5 routes serve full readable `<h1>`, body text, links, and JSON-LD without requiring JavaScript.
- **Note:** Google updates search favicons and snippets on its own crawl schedule; no immediate update is guaranteed.
