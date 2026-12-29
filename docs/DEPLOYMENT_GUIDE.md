# Deployment Guide (Cloudflare)

## Build Configuration
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Wrangler config:** `wrangler.jsonc` (`not_found_handling: "404-page"`, `html_handling: "drop-trailing-slash"`)
- **Enquiry endpoint:** `functions/api/enquiry.ts`

## Optional Enquiry API Environment Variables
Configure in **Cloudflare → Settings → Environment variables** (encrypt `RESEND_API_KEY` as a secret):
```
RESEND_API_KEY=<your_resend_api_key>
ENQUIRY_FROM_EMAIL=WE4VE Enquiries <no-reply@we4ve.in>
ENQUIRY_TO_EMAIL=support@we4ve.in
ENQUIRY_TIMEOUT_MS=8000
```
Until configured, `POST /api/enquiry` honestly returns `503 unconfigured` and the UI offers Copy enquiry + `mailto:support@we4ve.in`.

## Post-Deploy Verification
1. Verify `/`, `/products`, `/products/seatcue`, `/about`, and `/contact` return HTTP `200` directly (no `307` redirects).
2. Verify `/robots.txt`, `/sitemap.xml`, `/site.webmanifest`, and `/favicon.ico` return `200` with proper MIME types.
3. Verify `/unknown-path` returns HTTP `404` with the WE4VE 404 page.
4. Verify security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
5. Confirm live enquiry delivery with one authorized test email to `support@we4ve.in` after setting secrets.

## Rollback
Use Cloudflare Deployments → **Rollback** to return to the previous known-good deployment, or `git checkout main` locally.
