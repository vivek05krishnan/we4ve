import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SEAT_ROW_F,
  DEFAULT_SELECTED_SEAT_ID,
  computeSampleItemCount,
  computeSampleTotal,
} from '../src/seatCueData.ts';
import { validateEnquiry, formatEnquiryText } from '../src/enquiryValidation.ts';
import { handleEnquiryRequest, resetRateLimiterForTests } from '../src/server/enquiry.ts';
import { PUBLIC_ROUTES, getRouteMeta } from '../src/routes.ts';

test('SeatCue row F has exactly 9 ordered seats F8 through F16 with F12 at index 4', () => {
  assert.deepEqual(
    SEAT_ROW_F.map((s) => s.id),
    ['F8', 'F9', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15', 'F16'],
  );
  assert.equal(SEAT_ROW_F.length, 9);
  assert.equal(SEAT_ROW_F[4].id, DEFAULT_SELECTED_SEAT_ID);
  assert.equal(new Set(SEAT_ROW_F.map((s) => s.id)).size, 9);
});

test('SeatCue sample totals match selected quantities', () => {
  assert.equal(computeSampleItemCount({ popcorn: 1, fries: 0, drink: 2 }), 3);
  assert.equal(computeSampleTotal({ popcorn: 1, fries: 0, drink: 2 }), 310);
  assert.equal(computeSampleTotal({ popcorn: 0, fries: 0, drink: 0 }), 0);
});

test('Route metadata defines unique titles, descriptions, and canonical URLs', () => {
  assert.equal(PUBLIC_ROUTES.length, 5);
  assert.equal(new Set(PUBLIC_ROUTES.map((r) => r.title)).size, 5);
  assert.equal(new Set(PUBLIC_ROUTES.map((r) => r.canonical)).size, 5);
  assert.equal(getRouteMeta('/products/seatcue/').path, '/products/seatcue');
  assert.equal(getRouteMeta('/does-not-exist').robots, 'noindex,follow');
});

test('Enquiry validation catches invalid input and accepts valid payload', () => {
  const bad = validateEnquiry({
    name: 'A',
    email: 'not-an-email',
    subject: 'Invalid subject',
    message: 'Hi',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.subject);
  assert.ok(bad.errors.message);

  const ok = validateEnquiry({
    name: '  Asha Nair  ',
    email: ' asha@example.test ',
    company: '  Example Cinema ',
    subject: 'SeatCue enquiry',
    message: 'Testing the direct enquiry validation handler.',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.data?.name, 'Asha Nair');
  assert.equal(ok.data?.email, 'asha@example.test');
  assert.ok(formatEnquiryText(ok.data!).includes('SeatCue enquiry'));
});

test('Enquiry API handles missing config, validation, spam, rate limit, success, provider error, and timeout', async () => {
  const validBody = {
    name: 'Test Visitor',
    email: 'visitor@example.test',
    company: 'Test Co',
    subject: 'SeatCue enquiry',
    message: 'This is a synthetic test enquiry message.',
  };

  // Missing config -> honest 503
  resetRateLimiterForTests();
  const unconf = await handleEnquiryRequest(
    new Request('http://127.0.0.1/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '1.1.1.1' },
      body: JSON.stringify(validBody),
    }),
    {},
  );
  assert.equal(unconf.status, 503);
  const unconfJson = await unconf.json();
  assert.equal(unconfJson.accepted, false);
  assert.equal(unconfJson.status, 'unconfigured');

  // Invalid method -> 405
  const getRes = await handleEnquiryRequest(new Request('http://127.0.0.1/api/enquiry', { method: 'GET' }));
  assert.equal(getRes.status, 405);

  // Honeypot spam -> 400
  resetRateLimiterForTests();
  const spamRes = await handleEnquiryRequest(
    new Request('http://127.0.0.1/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '1.1.1.2' },
      body: JSON.stringify({ ...validBody, website: 'https://spam.example' }),
    }),
    { RESEND_API_KEY: 'test-key', ENQUIRY_FROM_EMAIL: 'noreply@we4ve.in' },
  );
  assert.equal(spamRes.status, 400);

  // Valid accepted submission via stubbed provider
  resetRateLimiterForTests();
  let capturedInit: RequestInit | undefined;
  const okRes = await handleEnquiryRequest(
    new Request('http://127.0.0.1/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '1.1.1.3' },
      body: JSON.stringify(validBody),
    }),
    { RESEND_API_KEY: 'test-key', ENQUIRY_FROM_EMAIL: 'noreply@we4ve.in' },
    async (_url, init) => {
      capturedInit = init;
      return new Response(JSON.stringify({ id: 'msg_test_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  );
  assert.equal(okRes.status, 202);
  const okJson = await okRes.json();
  assert.equal(okJson.accepted, true);
  assert.equal(okJson.id, 'msg_test_123');
  const sent = JSON.parse(String(capturedInit?.body));
  assert.equal(sent.reply_to, 'visitor@example.test');
  assert.deepEqual(sent.to, ['support@we4ve.in']);

  // Provider failure -> 502
  resetRateLimiterForTests();
  const failRes = await handleEnquiryRequest(
    new Request('http://127.0.0.1/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '1.1.1.4' },
      body: JSON.stringify(validBody),
    }),
    { RESEND_API_KEY: 'test-key', ENQUIRY_FROM_EMAIL: 'noreply@we4ve.in' },
    async () => new Response('boom', { status: 500 }),
  );
  assert.equal(failRes.status, 502);

  // Timeout -> 504
  resetRateLimiterForTests();
  const timeoutRes = await handleEnquiryRequest(
    new Request('http://127.0.0.1/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '1.1.1.5' },
      body: JSON.stringify(validBody),
    }),
    { RESEND_API_KEY: 'test-key', ENQUIRY_FROM_EMAIL: 'noreply@we4ve.in', ENQUIRY_TIMEOUT_MS: '10' },
    async (_url, init) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          reject(err);
        });
      }),
  );
  assert.equal(timeoutRes.status, 504);

  // Rate limit -> 429 on 6th request from same IP
  resetRateLimiterForTests();
  for (let i = 0; i < 5; i++) {
    await handleEnquiryRequest(
      new Request('http://127.0.0.1/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '2.2.2.2' },
        body: JSON.stringify(validBody),
      }),
      {},
    );
  }
  const limited = await handleEnquiryRequest(
    new Request('http://127.0.0.1/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '2.2.2.2' },
      body: JSON.stringify(validBody),
    }),
    {},
  );
  assert.equal(limited.status, 429);
});
