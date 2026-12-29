# Bug Fix Report

| ID | Severity | Issue | Root Cause | Fix | Verification |
| --- | --- | --- | --- | --- | --- |
| B-01 | P0 | Live `307` redirects on canonical URLs (`/products`, `/products/seatcue`, `/about`, `/contact`) | `wrangler.jsonc` had `"html_handling": "auto-trailing-slash"` | Changed to `"drop-trailing-slash"` | Verified in config; ready for redeploy |
| B-02 | P0 | Missing security headers (CSP, HSTS, `X-Frame-Options`, `Permissions-Policy`) | `public/_headers` only set `X-Content-Type-Options` & `Referrer-Policy` | Added full non-breaking header policy in `public/_headers` | Verified file & local build |
| B-03 | P0 | Broken production images & crawler files returning SPA HTML | Hardcoded `/assets/*.png` paths + missing static files | ES module imports + WebP/PNG `<picture>` + `robots.txt`/`sitemap.xml`/`404.html` | Verified (`200` with real MIME types) |
| B-04 | P1 | Duplicate `F12` in SeatCue seat row (`F8, F9, F10, F11, F12, F12, F14, F15, F16`) | Label override at array index | Single `SEAT_ROW_F` array (`F8`–`F16`) keyed & selected by ID | Unit + Playwright pass |
| B-05 | P1 | Contact footer CTA failed to reach/focus `#enquiry` on mobile | Global scroll reset overrode hash link | Added `#enquiry`, `EnquiryLink`, repeat-click event & focus | Playwright `375×812` pass |
| B-06 | P1 | Inaccessible keyboard focus on Macintosh mouse hotspot | `outline: none` in CSS | Restored `outline: 2px solid #F4F0E5 !important` | Verified in `src/style.css` |
| B-07 | P1 | Missing `autocomplete` on Contact inputs | Omitted HTML attributes | Added `name`, `email`, `organization` | Verified in `src/App.tsx` |
| B-08 | P2 | Hardcoded `© 2026` footer year | Static string | Replaced with `new Date().getFullYear()` | Verified in `src/App.tsx` |
