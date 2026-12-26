export const ALLOWED_SUBJECTS = [
  'SeatCue enquiry',
  'Product idea',
  'Business enquiry',
  'Something else',
] as const;

export type EnquirySubject = (typeof ALLOWED_SUBJECTS)[number];

export interface EnquiryInput {
  name: string;
  email: string;
  company?: string;
  subject: string;
  message: string;
  website?: string; // honeypot
}

export type EnquiryField = 'name' | 'email' | 'company' | 'subject' | 'message';

export type EnquiryErrors = Partial<Record<EnquiryField, string>>;

export interface ValidatedEnquiry {
  name: string;
  email: string;
  company: string;
  subject: EnquirySubject;
  message: string;
}

export const FIELD_LIMITS = {
  name: { min: 2, max: 120 },
  email: { max: 254 },
  company: { max: 120 },
  message: { min: 10, max: 3000 },
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEnquiry(raw: Partial<EnquiryInput>): {
  valid: boolean;
  data?: ValidatedEnquiry;
  errors: EnquiryErrors;
} {
  const errors: EnquiryErrors = {};

  const name = String(raw.name ?? '').trim();
  const email = String(raw.email ?? '').trim();
  const company = String(raw.company ?? '').trim();
  const subject = String(raw.subject ?? '').trim();
  const message = String(raw.message ?? '').trim();

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length < FIELD_LIMITS.name.min) {
    errors.name = `Name must be at least ${FIELD_LIMITS.name.min} characters.`;
  } else if (name.length > FIELD_LIMITS.name.max) {
    errors.name = `Name must be ${FIELD_LIMITS.name.max} characters or fewer.`;
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (email.length > FIELD_LIMITS.email.max || !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (company.length > FIELD_LIMITS.company.max) {
    errors.company = `Company must be ${FIELD_LIMITS.company.max} characters or fewer.`;
  }

  if (!subject) {
    errors.subject = 'Please choose a subject.';
  } else if (!ALLOWED_SUBJECTS.includes(subject as EnquirySubject)) {
    errors.subject = 'Please choose one of the listed subjects.';
  }

  if (!message) {
    errors.message = 'Please add a short message.';
  } else if (message.length < FIELD_LIMITS.message.min) {
    errors.message = `Message must be at least ${FIELD_LIMITS.message.min} characters.`;
  } else if (message.length > FIELD_LIMITS.message.max) {
    errors.message = `Message must be ${FIELD_LIMITS.message.max} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors,
    data: {
      name,
      email,
      company,
      subject: subject as EnquirySubject,
      message,
    },
  };
}

export function formatEnquiryText(data: {
  name: string;
  email: string;
  company?: string;
  subject: string;
  message: string;
}): string {
  return [
    `Subject: ${data.subject}`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Company: ${data.company?.trim() || '—'}`,
    '',
    data.message,
  ].join('\n');
}
