import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  SECURE_COOKIE,
  checkRateLimit,
  hasAdminGate,
  isSameOrigin,
  readJsonBody,
  sendJson,
  signToken,
  verifyAdminPassword
} from '../_lib.ts';

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  if (!hasAdminGate(req)) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origin rejected.' });
    return;
  }
  const limit = await checkRateLimit(req, 'login', 8, 900);
  if (limit.limited) {
    sendJson(res, 429, { error: 'Too many login attempts. Try again later.' }, undefined, { 'Retry-After': String(limit.retryAfter) });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const candidate = typeof body.password === 'string' ? body.password : '';
    if (!verifyAdminPassword(candidate)) {
      sendJson(res, 401, { error: 'Incorrect password.' });
      return;
    }
    const token = signToken('session', 28800);
    const cookie = `hike_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${SECURE_COOKIE ? '; Secure' : ''}`;
    sendJson(res, 200, { ok: true }, cookie);
  } catch {
    sendJson(res, 400, { error: 'Invalid request.' });
  }
}
