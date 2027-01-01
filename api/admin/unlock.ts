import type { IncomingMessage, ServerResponse } from 'node:http';
import { SECURE_COOKIE, isSameOrigin, readJsonBody, sendJson, signToken } from '../_lib.ts';

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origin rejected.' });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const source = typeof body.source === 'string' ? body.source.replace(/\/(?:index\.html)?$/, '') : '';
    if (source !== '/insights') {
      sendJson(res, 404, { error: 'Not found.' });
      return;
    }
    const gateToken = signToken('gate', 28800);
    const cookie = `hike_admin_gate=${gateToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${SECURE_COOKIE ? '; Secure' : ''}`;
    sendJson(res, 200, { url: '/insights-console' }, cookie);
  } catch {
    sendJson(res, 400, { error: 'Invalid request.' });
  }
}
