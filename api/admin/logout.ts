import type { IncomingMessage, ServerResponse } from 'node:http';
import { hasAdminGate, isSameOrigin, sendJson } from '../_lib.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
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
  sendJson(res, 200, { ok: true }, 'hike_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
}
