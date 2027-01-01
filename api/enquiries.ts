import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  SERVICES,
  RESEND_API_KEY,
  TEAM_EMAILS,
  checkRateLimit,
  getEnquiriesCollection,
  isSameOrigin,
  readJsonBody,
  sendJson,
  sendResendNotification,
  type EnquiryDocument
} from './_lib.ts';

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origin rejected.' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Invalid request.' });
    return;
  }

  const limits: Record<string, number> = { name: 100, email: 254, business: 150, service: 64, project: 1000 };
  const data: Record<string, string> = {};
  for (const [field, maxLen] of Object.entries(limits)) {
    const val = body[field];
    if (typeof val !== 'string' || !val.trim() || val.trim().length > maxLen) {
      sendJson(res, 400, { error: 'Please complete all fields.' });
      return;
    }
    data[field] = val.trim();
  }
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (phone.length > 30) {
    sendJson(res, 400, { error: 'Phone number is too long.' });
    return;
  }

  const emailParts = data.email.split('@');
  if (emailParts.length !== 2 || !emailParts[0] || !emailParts[1]?.includes('.') || /\s/.test(data.email) || !SERVICES.has(data.service)) {
    sendJson(res, 400, { error: 'Invalid email or service.' });
    return;
  }

  const submissionId = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
  if (submissionId.length < 16 || submissionId.length > 80 || !/^[a-zA-Z0-9-]+$/.test(submissionId)) {
    sendJson(res, 400, { error: 'Invalid submission ID.' });
    return;
  }

  let collection;
  try {
    collection = await getEnquiriesCollection();
  } catch {
    sendJson(res, 503, { error: 'Service temporarily unavailable. Please try again shortly.' });
    return;
  }

  const existing = await collection.findOne({ id: submissionId });
  if (existing) {
    const samePayload = (Object.keys(limits) as (keyof typeof limits)[]).every((k) => existing[k as keyof EnquiryDocument] === data[k]);
    if (!samePayload) {
      sendJson(res, 409, { error: 'Submission ID already used.' });
      return;
    }
    sendJson(res, 200, { received: true, emailConfigured: Boolean(RESEND_API_KEY && TEAM_EMAILS.length > 0) });
    return;
  }

  const limit = await checkRateLimit(req, 'enquiry', 5, 600);
  if (limit.limited) {
    sendJson(
      res,
      429,
      { error: 'Too many enquiries submitted. Please wait a few minutes and try again.' },
      undefined,
      { 'Retry-After': String(limit.retryAfter) }
    );
    return;
  }

  const doc: EnquiryDocument = {
    id: submissionId,
    createdAt: new Date().toISOString(),
    name: data.name,
    email: data.email,
    ...(phone ? { phone } : {}),
    business: data.business,
    service: data.service,
    project: data.project,
    status: 'new',
    notification: RESEND_API_KEY ? 'failed' : 'unconfigured'
  };

  const emailResult = await sendResendNotification(doc);
  if (emailResult.ok) {
    doc.notification = 'sent';
    if (emailResult.id) doc.resendId = emailResult.id;
  } else if (RESEND_API_KEY && emailResult.error) {
    doc.notificationError = emailResult.error;
  }

  try {
    await collection.insertOne(doc);
    sendJson(res, 201, { received: true, emailConfigured: Boolean(RESEND_API_KEY && TEAM_EMAILS.length > 0) });
  } catch {
    sendJson(res, 500, { error: 'Could not save your enquiry. Please try again.' });
  }
}
