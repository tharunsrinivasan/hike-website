import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { MongoClient, type Collection } from 'mongodb';

export interface EnquiryDocument {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone?: string;
  business: string;
  service: string;
  project: string;
  status: 'new' | 'reviewed' | 'archived';
  notification: 'sent' | 'failed' | 'unconfigured';
  resendId?: string;
  notificationError?: string;
}

interface RateLimitDocument {
  key: string;
  hits: number[];
  expiresAt: Date;
}

export const ENQUIRY_EMAIL = (process.env.HIKE_ENQUIRY_EMAIL || 'tharunsrinivasan.hike@gmail.com').trim();
export const TEAM_EMAILS = (process.env.HIKE_TEAM_EMAILS || ENQUIRY_EMAIL)
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
export const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
export const RESEND_FROM = (process.env.HIKE_RESEND_FROM || 'HIKE Website <onboarding@resend.dev>').trim();
export const ADMIN_PASSWORD = (process.env.HIKE_ADMIN_PASSWORD || '').trim();
const SESSION_SECRET = (process.env.HIKE_SESSION_SECRET || ADMIN_PASSWORD || 'hike-local-dev-secret').trim();
const MONGODB_URI = (process.env.MONGODB_URI || '').trim();
const MONGODB_DB = (process.env.HIKE_MONGODB_DB || 'hike').trim();
export const SECURE_COOKIE = process.env.HIKE_HTTPS === 'true' || Boolean(process.env.VERCEL);

export const SERVICES = new Set([
  'branding-strategy',
  'creative-design',
  'digital-web',
  'marketing-growth',
  'social-content',
  'advertising-experiences',
  'multiple'
]);

const globalForMongo = globalThis as typeof globalThis & {
  __hikeMongoClient?: MongoClient;
  __hikeIndexesReady?: boolean;
};

export async function getDb() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }
  if (!globalForMongo.__hikeMongoClient) {
    globalForMongo.__hikeMongoClient = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  }
  await globalForMongo.__hikeMongoClient.connect();
  const db = globalForMongo.__hikeMongoClient.db(MONGODB_DB);
  if (!globalForMongo.__hikeIndexesReady) {
    await Promise.all([
      db.collection<EnquiryDocument>('enquiries').createIndex({ id: 1 }, { unique: true }),
      db.collection<EnquiryDocument>('enquiries').createIndex({ createdAt: -1 }),
      db.collection<RateLimitDocument>('rate_limits').createIndex({ key: 1 }, { unique: true }),
      db.collection<RateLimitDocument>('rate_limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    ]);
    globalForMongo.__hikeIndexesReady = true;
  }
  return db;
}

export async function getEnquiriesCollection(): Promise<Collection<EnquiryDocument>> {
  const db = await getDb();
  return db.collection<EnquiryDocument>('enquiries');
}

export function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0]!.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export async function checkRateLimit(
  req: IncomingMessage,
  action: string,
  maxHits: number,
  windowSeconds: number
): Promise<{ limited: boolean; retryAfter: number }> {
  const key = `${action}:${getClientIp(req)}`;
  const now = Date.now();
  const cutoff = now - windowSeconds * 1000;
  try {
    const db = await getDb();
    const col = db.collection<RateLimitDocument>('rate_limits');
    const existing = await col.findOne({ key });
    const recent = (existing?.hits || []).filter((t) => t > cutoff);
    if (recent.length >= maxHits) {
      const retryAfter = Math.max(1, Math.ceil((recent[0]! + windowSeconds * 1000 - now) / 1000));
      return { limited: true, retryAfter };
    }
    recent.push(now);
    await col.updateOne(
      { key },
      { $set: { hits: recent, expiresAt: new Date(now + windowSeconds * 1000) } },
      { upsert: true }
    );
    return { limited: false, retryAfter: 0 };
  } catch {
    return { limited: false, retryAfter: 0 };
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const parsed: Record<string, string> = {};
  if (!header) return parsed;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    parsed[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return parsed;
}

export function signToken(purpose: 'gate' | 'session', ttlSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${purpose}.${exp}`;
  const sig = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string | undefined, purpose: 'gate' | 'session'): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== purpose) return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expectedSig = createHmac('sha256', SESSION_SECRET).update(`${parts[0]}.${parts[1]}`).digest();
  const actualSig = Buffer.from(parts[2]!, 'base64url');
  return actualSig.length === expectedSig.length && timingSafeEqual(actualSig, expectedSig);
}

export function hasAdminGate(req: IncomingMessage): boolean {
  return verifyToken(parseCookies(req.headers.cookie).hike_admin_gate, 'gate');
}

export function isAuthenticated(req: IncomingMessage): boolean {
  return hasAdminGate(req) && verifyToken(parseCookies(req.headers.cookie).hike_admin, 'session');
}

export function verifyAdminPassword(candidate: string): boolean {
  if (!ADMIN_PASSWORD) return false;
  const a = createHash('sha256').update(candidate).digest();
  const b = createHash('sha256').update(ADMIN_PASSWORD).digest();
  return timingSafeEqual(a, b);
}

export function isSameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function sendJson(res: ServerResponse, status: number, payload: unknown, cookie?: string, extraHeaders: Record<string, string> = {}): void {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (cookie) res.setHeader('Set-Cookie', cookie);
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  res.statusCode = status;
  res.end(body);
}

export async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 16384) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(buf);
  }
  const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_JSON');
  }
  return parsed as Record<string, unknown>;
}

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function sendResendNotification(enquiry: EnquiryDocument): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!RESEND_API_KEY || TEAM_EMAILS.length === 0) {
    return { ok: false, error: 'Resend API key not configured' };
  }
  const subject = `New HIKE enquiry: ${enquiry.business} (${enquiry.service})`;
  const text = [
    `New website enquiry received (${enquiry.createdAt})`,
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    enquiry.phone ? `Phone: ${enquiry.phone}` : '',
    `Business: ${enquiry.business}`,
    `Division: ${enquiry.service}`,
    '',
    enquiry.project
  ].filter(Boolean).join('\n');
  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;line-height:1.5;color:#111827">
      <h2 style="margin:0 0 12px">New HIKE Website Enquiry</h2>
      <p><strong>Name:</strong> ${escapeHtml(enquiry.name)}</p>
      <p><strong>Email:</strong> <a href="mailto:${escapeHtml(enquiry.email)}">${escapeHtml(enquiry.email)}</a></p>
      ${enquiry.phone ? `<p><strong>Phone:</strong> ${escapeHtml(enquiry.phone)}</p>` : ''}
      <p><strong>Business:</strong> ${escapeHtml(enquiry.business)}</p>
      <p><strong>Service:</strong> ${escapeHtml(enquiry.service)}</p>
      <p><strong>Submitted:</strong> ${escapeHtml(enquiry.createdAt)}</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0">
      <p style="white-space:pre-wrap">${escapeHtml(enquiry.project)}</p>
    </div>
  `.trim();

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: TEAM_EMAILS,
        reply_to: enquiry.email,
        subject,
        text,
        html
      }),
      signal: AbortSignal.timeout(10_000)
    });
    const body = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!response.ok) {
      return { ok: false, error: body.message || `Resend HTTP ${response.status}` };
    }
    return { ok: true, id: body.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Resend request failed' };
  }
}
