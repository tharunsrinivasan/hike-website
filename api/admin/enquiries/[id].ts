import type { IncomingMessage, ServerResponse } from 'node:http';
import { getEnquiriesCollection, hasAdminGate, isAuthenticated, isSameOrigin, readJsonBody, sendJson } from '../../_lib.ts';

export default async function handler(
  req: IncomingMessage & { query?: Record<string, string | string[]>; body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (!hasAdminGate(req)) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }
  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origin rejected.' });
    return;
  }
  if (!isAuthenticated(req)) {
    sendJson(res, 401, { error: 'Sign in required.' });
    return;
  }
  const rawId = req.query?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!id) {
    sendJson(res, 400, { error: 'Missing enquiry ID.' });
    return;
  }
  try {
    const collection = await getEnquiriesCollection();
    if (req.method === 'DELETE') {
      const result = await collection.deleteOne({ id });
      sendJson(res, result.deletedCount ? 200 : 404, result.deletedCount ? { ok: true } : { error: 'Not found.' });
      return;
    }
    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const status = body.status;
      if (status !== 'new' && status !== 'reviewed' && status !== 'archived') {
        sendJson(res, 400, { error: 'Invalid status.' });
        return;
      }
      const result = await collection.updateOne({ id }, { $set: { status } });
      sendJson(res, result.matchedCount ? 200 : 404, result.matchedCount ? { ok: true } : { error: 'Not found.' });
      return;
    }
    sendJson(res, 405, { error: 'Method not allowed.' });
  } catch {
    sendJson(res, 500, { error: 'Unable to update enquiry.' });
  }
}
