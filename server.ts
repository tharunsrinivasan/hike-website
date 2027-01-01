import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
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

const ROOT = resolve(fileURLToPath(new URL('./', import.meta.url)));
const DIST = join(ROOT, 'dist');
const DATA_DIR = resolve(process.env.HIKE_DATA_DIR || join(ROOT, '.hike-data'));
if (DATA_DIR === DIST || DATA_DIR.startsWith(DIST + sep)) {
  throw new Error('HIKE_DATA_DIR must be outside the public dist directory.');
}
mkdirSync(DATA_DIR, { recursive: true });

function loadAdminPassword(): string {
  const fromEnv = process.env.HIKE_ADMIN_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  const passwordFile = join(DATA_DIR, 'admin-password');
  if (!existsSync(passwordFile)) {
    const generated = randomBytes(24).toString('base64url');
    writeFileSync(passwordFile, generated + '\n', { encoding: 'utf8', mode: 0o600 });
    return generated;
  }
  return readFileSync(passwordFile, 'utf8').trim();
}

const ADMIN_PASSWORD = loadAdminPassword();
const ADMIN_DIGEST = createHash('sha256').update(ADMIN_PASSWORD).digest();
const SESSION_SECRET = (process.env.HIKE_SESSION_SECRET || ADMIN_PASSWORD).trim();
const SECURE_COOKIE = process.env.HIKE_HTTPS === 'true' || Boolean(process.env.RENDER);
const ALLOWED_ORIGINS = new Set(
  (process.env.HIKE_ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);
const ENQUIRY_EMAIL = (process.env.HIKE_ENQUIRY_EMAIL || 'hikeintegratedagency@gmail.com').trim();
const TEAM_EMAILS = (process.env.HIKE_TEAM_EMAILS || ENQUIRY_EMAIL)
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
const RESEND_FROM = (process.env.HIKE_RESEND_FROM || 'HIKE Website <onboarding@resend.dev>').trim();
const MONGODB_URI = (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017').trim();
const MONGODB_DB = (process.env.HIKE_MONGODB_DB || 'hike').trim();
const PORT = Number(process.env.PORT || '8765');
const BIND_HOST = (process.env.HIKE_BIND || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1')).trim();

const SERVICES = new Set([
  'branding-strategy',
  'creative-design',
  'digital-web',
  'marketing-growth',
  'social-content',
  'multiple'
]);

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const rateBuckets = new Map<string, number[]>();

function signToken(purpose: 'gate' | 'session', ttlSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${purpose}.${exp}`;
  const sig = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined, purpose: 'gate' | 'session'): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== purpose) return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expectedSig = createHmac('sha256', SESSION_SECRET).update(`${parts[0]}.${parts[1]}`).digest();
  const actualSig = Buffer.from(parts[2]!, 'base64url');
  return actualSig.length === expectedSig.length && timingSafeEqual(actualSig, expectedSig);
}

let mongoClient: MongoClient | null = null;
let enquiriesCollection: Collection<EnquiryDocument> | null = null;

async function getCollection(): Promise<Collection<EnquiryDocument>> {
  if (enquiriesCollection) return enquiriesCollection;
  const client = mongoClient ?? new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  mongoClient = client;
  await client.connect();
  const collection = client.db(MONGODB_DB).collection<EnquiryDocument>('enquiries');
  await collection.createIndex({ id: 1 }, { unique: true });
  await collection.createIndex({ createdAt: -1 });
  enquiriesCollection = collection;
  return collection;
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0]!.trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(req: IncomingMessage, action: string, maxHits: number, windowSeconds: number): { limited: boolean; retryAfter: number } {
  const key = `${getClientIp(req)}:${action}`;
  const now = Date.now();
  const cutoff = now - windowSeconds * 1000;

  for (const [bucketKey, timestamps] of rateBuckets.entries()) {
    const active = timestamps.filter((t) => t > now - 3_600_000);
    if (active.length === 0) rateBuckets.delete(bucketKey);
    else if (active.length !== timestamps.length) rateBuckets.set(bucketKey, active);
  }

  const recent = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (recent.length >= maxHits) {
    const retryAfter = Math.max(1, Math.ceil((recent[0]! + windowSeconds * 1000 - now) / 1000));
    return { limited: true, retryAfter };
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  return { limited: false, retryAfter: 0 };
}

function parseCookies(header: string | undefined): Record<string, string> {
  const parsed: Record<string, string> = {};
  if (!header) return parsed;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    parsed[key] = decodeURIComponent(val);
  }
  return parsed;
}

function isAuthenticated(req: IncomingMessage): boolean {
  return verifyToken(parseCookies(req.headers.cookie).hike_admin, 'session');
}

function hasAdminGate(req: IncomingMessage): boolean {
  return verifyToken(parseCookies(req.headers.cookie).hike_admin_gate, 'gate');
}

function isOriginAllowed(origin: string): boolean {
  const normalized = origin.replace(/\/+$/, '');
  if (ALLOWED_ORIGINS.has(normalized)) return true;
  if (ALLOWED_ORIGINS.has('https://*.vercel.app') && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
    return true;
  }
  return false;
}

function isSameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (isOriginAllowed(origin)) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function applyCorsHeaders(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Vary', 'Origin');
  }
}

function cookieAttributes(req: IncomingMessage, maxAge: number): string {
  const origin = req.headers.origin;
  const crossSite = Boolean(origin && isOriginAllowed(origin) && SECURE_COOKIE);
  if (crossSite) {
    return `HttpOnly; SameSite=None; Secure; Path=/; Max-Age=${maxAge}`;
  }
  return `HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${SECURE_COOKIE ? '; Secure' : ''}`;
}

function applySecurityHeaders(res: ServerResponse, pathname: string): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
  );
  if (pathname.startsWith('/api/') || pathname === '/insights-console' || pathname === '/contact-config.js') {
    res.setHeader('Cache-Control', 'no-store');
  } else if (pathname.startsWith('/assets/')) {
    res.setHeader('Cache-Control', 'public, max-age=86400');
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
}

function sendJson(req: IncomingMessage, res: ServerResponse, pathname: string, status: number, payload: unknown, extraHeaders: Record<string, string | string[]> = {}): void {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  applySecurityHeaders(res, pathname);
  applyCorsHeaders(req, res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(body.length),
    ...extraHeaders
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new Error('INVALID_CONTENT_TYPE');
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 16384) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(buf);
  }
  if (total === 0) throw new Error('EMPTY_BODY');
  const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_JSON');
  }
  return parsed as Record<string, unknown>;
}

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

async function sendResendNotification(enquiry: EnquiryDocument): Promise<{ ok: boolean; id?: string; error?: string }> {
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

async function resolveStaticFile(pathname: string): Promise<string | null> {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (clean === 'admin' || clean === 'admin/' || clean === 'admin.html') {
    return null;
  }
  const candidates = clean === ''
    ? [join(DIST, 'index.html')]
    : clean.endsWith('/')
      ? [join(DIST, clean, 'index.html')]
      : [join(DIST, clean), join(DIST, clean, 'index.html'), join(DIST, clean + '.html')];

  for (const candidate of candidates) {
    const resolved = resolve(candidate);
    if (resolved !== DIST && !resolved.startsWith(DIST + sep)) continue;
    try {
      const info = await stat(resolved);
      if (info.isFile()) return resolved;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = req.method || 'GET';
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
  const pathname = url.pathname;

  if (pathname === '/healthz' && (method === 'GET' || method === 'HEAD')) {
    sendJson(req, res, pathname, 200, { ok: true });
    return;
  }

  if (method === 'OPTIONS' && pathname.startsWith('/api/')) {
    applyCorsHeaders(req, res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === '/contact-config.js' && (method === 'GET' || method === 'HEAD')) {
    const script = Buffer.from(`globalThis.HIKE_CONTACT = ${JSON.stringify({ email: ENQUIRY_EMAIL, endpoint: '/api/enquiries' })};\n`, 'utf8');
    applySecurityHeaders(res, pathname);
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Content-Length': String(script.length) });
    res.end(method === 'HEAD' ? undefined : script);
    return;
  }

  if (pathname === '/api/admin/unlock' && method === 'POST') {
    if (!isSameOrigin(req)) {
      sendJson(req, res, pathname, 403, { error: 'Origin rejected.' });
      return;
    }
    try {
      const body = await readJsonBody(req);
      const source = typeof body.source === 'string' ? body.source.replace(/\/(?:index\.html)?$/, '') : '';
      if (source !== '/insights') {
        sendJson(req, res, pathname, 404, { error: 'Not found.' });
        return;
      }
      const gateToken = signToken('gate', 28800);
      const cookie = `hike_admin_gate=${gateToken}; ${cookieAttributes(req, 28800)}`;
      sendJson(req, res, pathname, 200, { url: '/insights-console' }, { 'Set-Cookie': cookie });
    } catch {
      sendJson(req, res, pathname, 400, { error: 'Invalid request.' });
    }
    return;
  }

  if (pathname === '/insights-console' && (method === 'GET' || method === 'HEAD')) {
    if (!hasAdminGate(req)) {
      const notFoundBody = await readFile(join(DIST, '404.html')).catch(() => Buffer.from('Not found', 'utf8'));
      applySecurityHeaders(res, pathname);
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': String(notFoundBody.length) });
      res.end(method === 'HEAD' ? undefined : notFoundBody);
      return;
    }
    const rawAdmin = await readFile(join(ROOT, 'admin.html'), 'utf8');
    const adminBody = Buffer.from(rawAdmin.replace(
      /\s*<link rel="stylesheet" href="\/site\.css">\s*<link rel="stylesheet" href="\/agency\.css">\s*<link rel="stylesheet" href="\/theme\.css">/,
      '\n  <link rel="stylesheet" href="/detail.css">'
    ), 'utf8');
    applySecurityHeaders(res, pathname);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': String(adminBody.length) });
    res.end(method === 'HEAD' ? undefined : adminBody);
    return;
  }

  if (pathname.startsWith('/api/admin/') && !hasAdminGate(req)) {
    sendJson(req, res, pathname, 404, { error: 'Not found.' });
    return;
  }

  if (pathname === '/api/admin/enquiries' && method === 'GET') {
    if (!isAuthenticated(req)) {
      sendJson(req, res, pathname, 401, { error: 'Sign in required.' });
      return;
    }
    try {
      const collection = await getCollection();
      const enquiries = await collection.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
      sendJson(req, res, pathname, 200, {
        enquiries,
        emailConfigured: Boolean(RESEND_API_KEY && TEAM_EMAILS.length > 0),
        dbConnected: true
      });
    } catch {
      sendJson(req, res, pathname, 503, { error: 'Database unavailable. Check MONGODB_URI.' });
    }
    return;
  }

  if (pathname.startsWith('/api/admin/enquiries/') && (method === 'PATCH' || method === 'DELETE')) {
    if (!isSameOrigin(req)) {
      sendJson(req, res, pathname, 403, { error: 'Origin rejected.' });
      return;
    }
    if (!isAuthenticated(req)) {
      sendJson(req, res, pathname, 401, { error: 'Sign in required.' });
      return;
    }
    const id = decodeURIComponent(pathname.slice('/api/admin/enquiries/'.length));
    if (!id) {
      sendJson(req, res, pathname, 400, { error: 'Missing enquiry ID.' });
      return;
    }
    try {
      const collection = await getCollection();
      if (method === 'DELETE') {
        const result = await collection.deleteOne({ id });
        sendJson(req, res, pathname, result.deletedCount ? 200 : 404, result.deletedCount ? { ok: true } : { error: 'Not found.' });
        return;
      }
      const body = await readJsonBody(req);
      const status = body.status;
      if (status !== 'new' && status !== 'reviewed' && status !== 'archived') {
        sendJson(req, res, pathname, 400, { error: 'Invalid status.' });
        return;
      }
      const result = await collection.updateOne({ id }, { $set: { status } });
      sendJson(req, res, pathname, result.matchedCount ? 200 : 404, result.matchedCount ? { ok: true } : { error: 'Not found.' });
    } catch {
      sendJson(req, res, pathname, 500, { error: 'Unable to update enquiry.' });
    }
    return;
  }

  if (pathname === '/api/admin/login' && method === 'POST') {
    if (!isSameOrigin(req)) {
      sendJson(req, res, pathname, 403, { error: 'Origin rejected.' });
      return;
    }
    const limit = checkRateLimit(req, 'login', 8, 900);
    if (limit.limited) {
      sendJson(req, res, pathname, 429, { error: 'Too many login attempts. Try again later.' }, { 'Retry-After': String(limit.retryAfter) });
      return;
    }
    try {
      const body = await readJsonBody(req);
      const candidate = typeof body.password === 'string' ? body.password : '';
      const candidateDigest = createHash('sha256').update(candidate).digest();
      if (!timingSafeEqual(candidateDigest, ADMIN_DIGEST)) {
        sendJson(req, res, pathname, 401, { error: 'Incorrect password.' });
        return;
      }
      const token = signToken('session', 28800);
      const cookie = `hike_admin=${token}; ${cookieAttributes(req, 28800)}`;
      sendJson(req, res, pathname, 200, { ok: true }, { 'Set-Cookie': cookie });
    } catch {
      sendJson(req, res, pathname, 400, { error: 'Invalid request.' });
    }
    return;
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    if (!isSameOrigin(req)) {
      sendJson(req, res, pathname, 403, { error: 'Origin rejected.' });
      return;
    }
    sendJson(req, res, pathname, 200, { ok: true }, { 'Set-Cookie': `hike_admin=; ${cookieAttributes(req, 0)}` });
    return;
  }

  if (pathname === '/api/enquiries' && method === 'POST') {
    if (!isSameOrigin(req)) {
      sendJson(req, res, pathname, 403, { error: 'Origin rejected.' });
      return;
    }
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(req, res, pathname, 400, { error: 'Invalid request.' });
      return;
    }

    const limits: Record<string, number> = { name: 100, email: 254, business: 150, service: 200, project: 1000 };
    const data: Record<string, string> = {};
    for (const [field, maxLen] of Object.entries(limits)) {
      const val = body[field];
      if (typeof val !== 'string' || !val.trim() || val.trim().length > maxLen) {
        sendJson(req, res, pathname, 400, { error: 'Please complete all fields.' });
        return;
      }
      data[field] = val.trim();
    }
    const phoneRaw = body.phone;
    const phone = typeof phoneRaw === 'string' ? phoneRaw.trim() : '';
    if (phone.length > 30) {
      sendJson(req, res, pathname, 400, { error: 'Phone number is too long.' });
      return;
    }

    const emailParts = data.email.split('@');
    const selectedDivisions = data.service.split(',').map((s) => s.trim()).filter(Boolean);
    if (
      emailParts.length !== 2 ||
      !emailParts[0] ||
      !emailParts[1]?.includes('.') ||
      /\s/.test(data.email) ||
      selectedDivisions.length === 0 ||
      !selectedDivisions.every((s) => SERVICES.has(s))
    ) {
      sendJson(req, res, pathname, 400, { error: 'Invalid email or service.' });
      return;
    }
    data.service = selectedDivisions.join(',');

    const submissionId = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
    if (submissionId.length < 16 || submissionId.length > 80 || !/^[a-zA-Z0-9-]+$/.test(submissionId)) {
      sendJson(req, res, pathname, 400, { error: 'Invalid submission ID.' });
      return;
    }

    let collection: Collection<EnquiryDocument>;
    try {
      collection = await getCollection();
    } catch {
      sendJson(req, res, pathname, 503, { error: 'Service temporarily unavailable. Please try again shortly.' });
      return;
    }

    const existing = await collection.findOne({ id: submissionId });
    if (existing) {
      const samePayload = (Object.keys(limits) as (keyof typeof limits)[]).every((k) => existing[k as keyof EnquiryDocument] === data[k]);
      if (!samePayload) {
        sendJson(req, res, pathname, 409, { error: 'Submission ID already used.' });
        return;
      }
      sendJson(req, res, pathname, 200, { received: true, emailConfigured: Boolean(RESEND_API_KEY && TEAM_EMAILS.length > 0) });
      return;
    }

    const limit = checkRateLimit(req, 'enquiry', 5, 600);
    if (limit.limited) {
      sendJson(
        res,
        pathname,
        429,
        { error: 'Too many enquiries submitted. Please wait a few minutes and try again.' },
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
      sendJson(req, res, pathname, 201, { received: true, emailConfigured: Boolean(RESEND_API_KEY && TEAM_EMAILS.length > 0) });
    } catch {
      sendJson(req, res, pathname, 500, { error: 'Could not save your enquiry. Please try again.' });
    }
    return;
  }

  if (pathname.startsWith('/api/')) {
    sendJson(req, res, pathname, 404, { error: 'Not found.' });
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(req, res, pathname, 405, { error: 'Method not allowed.' });
    return;
  }

  const filePath = await resolveStaticFile(pathname);
  if (filePath) {
    const content = await readFile(filePath);
    const mime = MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream';
    applySecurityHeaders(res, pathname);
    res.writeHead(200, { 'Content-Type': mime, 'Content-Length': String(content.length) });
    res.end(method === 'HEAD' ? undefined : content);
    return;
  }

  const notFoundPath = join(DIST, '404.html');
  const notFoundBody = await readFile(notFoundPath).catch(() => Buffer.from('Not found', 'utf8'));
  applySecurityHeaders(res, pathname);
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': String(notFoundBody.length) });
  res.end(method === 'HEAD' ? undefined : notFoundBody);
}

const server = createServer((req, res) => {
  void handleRequest(req, res).catch(() => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: 'Internal server error.' }));
  });
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, BIND_HOST, () => {
    console.log(`HIKE server running at http://${BIND_HOST}:${PORT}`);
    if (!process.env.HIKE_ADMIN_PASSWORD) {
      console.log(`Local admin password file: ${join(DATA_DIR, 'admin-password')}`);
    }
    console.log(`MongoDB URI: ${MONGODB_URI} (db: ${MONGODB_DB})`);
    console.log(`Resend notifications: ${RESEND_API_KEY ? 'enabled' : 'disabled (set RESEND_API_KEY to enable)'}`);
  });
}

export { server, handleRequest };
