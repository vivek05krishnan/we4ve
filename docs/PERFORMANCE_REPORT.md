# Performance Report

## Measured Artwork Transfer (Cold-Cache Local Replay)
| Route | Asset | Before (PNG) | After (WebP) | Reduction |
| --- | --- | ---: | ---: | ---: |
| `/` | `we4ve-cat-logo` | 51,942 B | 21,018 B | −59.5% |
| `/` | `we4ve-vintage-computer` | 1,230,561 B | 68,726 B | −94.4% |
| `/` | `we4ve-pixel-cat-sprite` | 127,976 B | 70,382 B | −45.0% |
| `/` | `seatcue-cinema-snacks` | 1,932,600 B | 111,538 B | −94.2% |
| **/** | **Combined artwork** | **3,343,079 B (~3.19 MB)** | **271,664 B (~265 KB)** | **−91.9%** |
| **`/products/seatcue`** | **Combined artwork** | **1,984,542 B (~1.89 MB)** | **132,556 B (~129 KB)** | **−93.3%** |

## Build Output (`feature/we4ve-premium-enhancement`)
- `dist/assets/index-*.js`: `464.73 kB` (`150.93 kB` gzip)
- `dist/assets/index-*.css`: `150.99 kB` (`29.13 kB` gzip)
- Client build: `490ms`; SSR build: `128ms`
- Prerendered HTML: `/` (`15.5 KB`), `/products` (`10.3 KB`), `/products/seatcue` (`17.9 KB`), `/about` (`9.3 KB`), `/contact` (`10.2 KB`), `/404.html` (`3.7 KB`)

## Key Optimizations
- Transparent WebP artwork (`cwebp -alpha_q 90`, lossless alpha) with `<picture>` PNG fallbacks.
- Explicit `width`/`height` attributes to prevent CLS.
- `fetchPriority="high"` on hero images; `loading="lazy"` below the fold.
- Immutable 1-year caching (`Cache-Control: public, max-age=31536000, immutable`) on `/assets/*`.
- Full SSR prerendered HTML before JS hydration.

## Field Metrics Note
Core Web Vitals (LCP, INP, CLS at p75) and Lighthouse scores require measurement against the live production deployment after release.
