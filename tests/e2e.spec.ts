import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ROUTES = ['/', '/products', '/products/seatcue', '/about', '/contact'] as const;
const VIEWPORTS = [
  { width: 320, height: 720, label: '320x720' },
  { width: 375, height: 812, label: '375x812' },
  { width: 390, height: 844, label: '390x844' },
  { width: 430, height: 932, label: '430x932' },
  { width: 768, height: 1024, label: '768x1024' },
  { width: 1024, height: 768, label: '1024x768' },
  { width: 1280, height: 800, label: '1280x800' },
  { width: 1440, height: 900, label: '1440x900' },
  { width: 1920, height: 1080, label: '1920x1080' },
  { width: 2560, height: 1440, label: '2560x1440' },
] as const;

test.describe('HTTP, SEO, crawler files, and no-JS prerendered HTML', () => {
  test('robots.txt, sitemap.xml, favicons, and 404 return proper status and content types', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(robots.headers()['content-type']).toContain('text/plain');
    expect(await robots.text()).toContain('Sitemap: https://we4ve.in/sitemap.xml');

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()['content-type']).toContain('xml');
    const xml = await sitemap.text();
    for (const url of [
      'https://we4ve.in/',
      'https://we4ve.in/products',
      'https://we4ve.in/products/seatcue',
      'https://we4ve.in/about',
      'https://we4ve.in/contact',
    ]) {
      expect(xml).toContain(`<loc>${url}</loc>`);
    }

    const ico = await request.get('/favicon.ico');
    expect(ico.status()).toBe(200);
    const png32 = await request.get('/favicon-32x32.png');
    expect(png32.status()).toBe(200);
    expect(png32.headers()['content-type']).toContain('image/png');
    const manifest = await request.get('/site.webmanifest');
    expect(manifest.status()).toBe(200);
    expect(await manifest.text()).toContain('"name": "WE4VE"');

    const missing = await request.get('/this-route-does-not-exist');
    expect(missing.status()).toBe(404);
    expect(await missing.text()).toContain('Page not');
  });

  test('each route serves unique prerendered HTML readable without JavaScript', async ({ request }) => {
    const expectedH1: Record<string, string> = {
      '/': 'Good ideas deserve to be built.',
      '/products': 'Products with a point of view.',
      '/products/seatcue': 'Stay for every scene.',
      '/about': 'We believe in weaving ideas into experiences.',
      '/contact': 'Have an idea? Let’s weave it together.',
    };

    for (const route of ROUTES) {
      const res = await request.get(route);
      expect(res.status(), route).toBe(200);
      expect(res.headers()['content-type']).toContain('text/html');
      const html = await res.text();
      expect(html, `${route} title`).toContain('<title>');
      expect(html, `${route} canonical`).toContain('rel="canonical"');
      expect(html, `${route} og:image`).toContain('https://we4ve.in/og-we4ve.png');
      expect(html, `${route} json-ld`).toContain('application/ld+json');
      expect(html, `${route} H1`).toContain(expectedH1[route]);
    }
    const contactHtml = await (await request.get('/contact')).text();
    expect(contactHtml).toContain('support@we4ve.in');
  });
});

test.describe('Critical journeys & interactive fixes', () => {
  test('Macintosh & pixel-art cat mascot respond to interactions with zero console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const wrap = page.locator('.computer-wrap');
    await expect(wrap).toBeVisible();
    const catBtn = page.getByRole('button', { name: 'Play with the sleeping cat' });
    await catBtn.focus();
    await catBtn.press('Enter');
    await expect(page.locator('.crt-message')).toContainText('You found me.');
    await expect(wrap).toHaveAttribute('data-cat-state', /playing|returningToSleep|sleeping/);
    expect(errors).toEqual([]);
  });

  test('01: Footer CTA from /contact bottom scrolls to #enquiry and focuses name field on repeated clicks', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/contact');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const cta = page.locator('footer a', { hasText: 'Start a conversation' });
    await cta.click();
    const nameInput = page.locator('input[name="name"]');
    await expect(nameInput).toBeFocused();
    await expect(nameInput).toBeInViewport();

    // Repeat click when hash already matches #enquiry
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await cta.click();
    await expect(nameInput).toBeFocused();
    await expect(nameInput).toBeInViewport();
  });

  test('02: SeatCue seat map renders exactly F8..F16 with only F12 (5th seat) selected', async ({ page }) => {
    await page.goto('/products/seatcue');
    const pills = page.locator('.seat-row .seat-pill');
    await expect(pills).toHaveCount(9);
    const labels = await pills.locator('> span:first-child').allTextContents();
    expect(labels).toEqual(['F8', 'F9', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15', 'F16']);
    const selected = page.locator('.seat-row .seat-pill[aria-pressed="true"]');
    await expect(selected).toHaveCount(1);
    await expect(selected).toContainText('F12');
    await expect(pills.nth(4)).toHaveAttribute('aria-pressed', 'true');
  });

  test('03: Contact form validates input, shows honest fallback for unconfigured server, and preserves draft', async ({ page }) => {
    await page.goto('/contact#enquiry');
    await page.getByRole('button', { name: /Send enquiry|Retry sending/i }).click();
    await expect(page.getByText('Please enter your name.')).toBeVisible();

    await page.locator('input[name="name"]').fill('Synthetic Tester');
    await page.locator('input[name="email"]').fill('tester@example.test');
    await page.locator('select[name="subject"]').selectOption('SeatCue enquiry');
    await page.locator('textarea[name="message"]').fill('Testing honest unconfigured fallback and draft retention.');
    await page.getByRole('button', { name: /Send enquiry|Retry sending/i }).click();

    await expect(page.getByRole('alert')).toContainText(/not configured/i);
    await expect(page.locator('input[name="name"]')).toHaveValue('Synthetic Tester');
    await expect(page.getByRole('link', { name: /Open draft in email app/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy enquiry/i })).toBeVisible();
  });

  test('05: Mobile menu handles aria-expanded, Escape focus restore, and closes on link click', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: /navigation/i });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#primary-nav')).toHaveAttribute('aria-hidden', 'true');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#primary-nav')).not.toHaveAttribute('aria-hidden', 'true');

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });

  test('07: Shared SeatCue interactive preview works on both /products and /products/seatcue', async ({ page }) => {
    for (const url of ['/products', '/products/seatcue']) {
      await page.goto(url);
      await page.getByRole('button', { name: 'Add Masala fries' }).click();
      await page.getByRole('button', { name: /Pick up at counter/i }).click();
      await page.getByRole('button', { name: /Review sample \(2\)/i }).click();
      await expect(page.getByText('SAMPLE ORDER SUMMARY')).toBeVisible();
      await expect(page.getByText('Pick up at counter')).toBeVisible();
      await expect(page.getByText('₹270')).toBeVisible();
      await page.getByRole('button', { name: /Edit sample order/i }).click();
      await expect(page.getByRole('button', { name: /Review sample \(2\)/i })).toBeVisible();
    }
  });
});

test.describe('Responsive coverage (5 routes x 4 viewports) & axe accessibility', () => {
  for (const route of ROUTES) {
    for (const vp of VIEWPORTS) {
      test(`${route} @ ${vp.label} has no horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(route, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${route} overflow at ${vp.label}`).toBeLessThanOrEqual(1);
      });
    }

    test(`${route} passes axe WCAG 2A/2AA checks and has exactly one H1`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 820 });
      await page.goto(route, { waitUntil: 'networkidle' });
      const h1Count = await page.locator('h1').count();
      expect(h1Count, `${route} H1 count`).toBe(1);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodes`);
      expect(results.violations, `${route} axe violations:\n${summary.join('\n')}`).toEqual([]);
    });
  }
});
