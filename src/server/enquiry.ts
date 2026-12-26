import { validateEnquiry, formatEnquiryText, type EnquiryErrors } from '../enquiryValidation.ts';

export interface EnquiryEnv {
  RESEND_API_KEY?: string;
  ENQUIRY_FROM_EMAIL?: string;
  ENQUIRY_TO_EMAIL?: string;
  ENQUIRY_TIMEOUT_MS?: string;
  ALLOWED_ORIGINS?: string;
}

export interface EnquiryApiResponse {
  ok: boolean;
  accepted: boolean;
  status: 'accepted' | 'validation_error' | 'rate_limited' | 'unconfigured' | 'provider_error' | 'timeout' | 'bad_request' | 'spam_rejected';
  message: string;
  errors?: EnquiryErrors;
  id?: string;
}

const DEFAULT_TO_EMAIL = 'support@we4ve.in';
const MAX_BODY_BYTES = 16_384;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

const ipBuckets = new Map<string, number[]>();

export function resetRateLimiterForTests(): void {
  ipBuckets.clear();
}

function isRateLimited(ip: string, now: number): boolean {
  const recent = (ipBuckets.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipBuckets.set(ip, recent);
  return false;
}

function jsonResponse(body: EnquiryApiResponse, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function handleEnquiryRequest(
  request: Request,
  env: EnquiryEnv = {},
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({
        ok: false,
        accepted: false,
        status: 'bad_request',
        message: 'Method not allowed. Use POST.',
      } satisfies EnquiryApiResponse),
      {
        status: 405,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          Allow: 'POST',
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'bad_request',
        message: 'Expected application/json request body.',
      },
      415,
    );
  }

  const clientIp =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'local';

  if (isRateLimited(clientIp, Date.now())) {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'rate_limited',
        message: 'Too many enquiries sent from this connection. Please wait a few minutes or email support@we4ve.in directly.',
      },
      429,
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'bad_request',
        message: 'Could not read enquiry payload.',
      },
      400,
    );
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'bad_request',
        message: 'Enquiry payload is too large.',
      },
      413,
    );
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not object');
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'bad_request',
        message: 'Invalid JSON payload.',
      },
      400,
    );
  }

  // Honeypot spam check — never report success to bots
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'spam_rejected',
        message: 'Enquiry could not be processed. Please email support@we4ve.in directly.',
      },
      400,
    );
  }

  const check = validateEnquiry({
    name: typeof payload.name === 'string' ? payload.name : '',
    email: typeof payload.email === 'string' ? payload.email : '',
    company: typeof payload.company === 'string' ? payload.company : '',
    subject: typeof payload.subject === 'string' ? payload.subject : '',
    message: typeof payload.message === 'string' ? payload.message : '',
  });

  if (!check.valid || !check.data) {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'validation_error',
        message: 'Please review the highlighted fields and try again.',
        errors: check.errors,
      },
      400,
    );
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  const fromEmail = env.ENQUIRY_FROM_EMAIL?.trim();
  const toEmail = env.ENQUIRY_TO_EMAIL?.trim() || DEFAULT_TO_EMAIL;

  if (!apiKey || !fromEmail) {
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: 'unconfigured',
        message:
          'Direct enquiry delivery is not configured on this server yet. Please copy your enquiry or email support@we4ve.in directly.',
      },
      503,
    );
  }

  const timeoutMs = Number(env.ENQUIRY_TIMEOUT_MS) > 0 ? Number(env.ENQUIRY_TIMEOUT_MS) : 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const providerRes = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: check.data.email,
        subject: `[WE4VE enquiry] ${check.data.subject}`,
        text: formatEnquiryText(check.data),
      }),
    });

    if (!providerRes.ok) {
      return jsonResponse(
        {
          ok: false,
          accepted: false,
          status: 'provider_error',
          message:
            'Our email service could not accept your enquiry right now. Your draft is saved below — please retry or email support@we4ve.in directly.',
        },
        502,
      );
    }

    let messageId: string | undefined;
    try {
      const data = (await providerRes.json()) as { id?: string };
      if (typeof data?.id === 'string') messageId = data.id;
    } catch {
      // Provider returned 2xx without JSON body
    }

    return jsonResponse(
      {
        ok: true,
        accepted: true,
        status: 'accepted',
        message:
          'Enquiry accepted by our mail provider. Inbox delivery is handled separately; if you do not hear back, please email support@we4ve.in.',
        ...(messageId ? { id: messageId } : {}),
      },
      202,
    );
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return jsonResponse(
      {
        ok: false,
        accepted: false,
        status: isAbort ? 'timeout' : 'provider_error',
        message: isAbort
          ? 'The enquiry request timed out. Your draft is saved below — please retry or email support@we4ve.in directly.'
          : 'A network error prevented sending your enquiry. Your draft is saved below — please retry or email support@we4ve.in directly.',
      },
      isAbort ? 504 : 502,
    );
  } finally {
    clearTimeout(timer);
  }
}
