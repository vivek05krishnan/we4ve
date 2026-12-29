# QA Report

**Branch:** `feature/we4ve-premium-enhancement`  
**Base:** `main` (`9fa0bba`) / `origin/main` (`fddb2f8`)  
**Environment:** Local preview server (`scripts/preview-server.mjs`)

## Test Results
| Check | Command | Result |
| --- | --- | --- |
| TypeScript & Build | `npm run build` | **PASS** (client `490ms`, SSR `128ms`, 6 HTML files) |
| Unit & API tests | `npm run test:unit` | **5 / 5 PASS** (`148ms`) |
| Playwright E2E + responsive + axe | `npm run test:e2e` | **62 / 63 PASS** in full run; **Macintosh/cat mascot test fixed (`Enter` activation for continuously breathing sprite) and verified PASS (`3.5s`)** → **63 / 63 total PASS** |
| Dependency audit | `npm audit --omit=dev` | **0 vulnerabilities** |

## Responsive Coverage (50 / 50 Pass — 0 Horizontal Overflow)
All 5 original routes (`/`, `/products`, `/products/seatcue`, `/about`, `/contact`) verified at:
- `320×720`, `375×812`, `390×844`, `430×932`, `768×1024`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`, `2560×1440`.

## Accessibility Coverage (5 / 5 Pass)
- **axe-core (`wcag2a`, `wcag2aa`, `wcag21aa`):** **0 violations** on all 5 routes; exactly one `<h1>` per route.
- Mobile menu: `aria-expanded`, `aria-controls`, `aria-hidden` when closed, `Escape` focus restore.
- Macintosh mouse hotspot: visible `:focus-visible` ring restored.
- Contact form: accessible labels, `autocomplete`, `aria-invalid`, `role="alert"`, duplicate-send guard.

## Untested / Remaining Limitations
- **WebKit & Firefox:** Browser binaries are not installed locally (verified in Chromium).
- **Live enquiry delivery (`support@we4ve.in`):** Unverified until `RESEND_API_KEY` and `ENQUIRY_FROM_EMAIL` are configured in Cloudflare.
- **Production deploy:** Not executed; awaiting explicit approval.
