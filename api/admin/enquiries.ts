import type { IncomingMessage, ServerResponse } from 'node:http';
import { RESEND_API_KEY, TEAM_EMAILS, getEnquiriesCollection, hasAdminGate, isAuthenticated, sendJson } from '../_lib.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!hasAdminGate(req)) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  if (!isAuthenticated(req)) {
    sendJson(res, 401, { error: 'Sign in required.' });
    return;
  }
  try {
    const collection = await getEnquiriesCollection();
    const enquiries = await collection.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
    sendJson(res, 200, {
      enquiries,
      emailConfigured: Boolean(RESEND_API_KEY && TEAM_EMAILS.length > 0),
      dbConnected: true
    });
  } catch {
    sendJson(res, 503, { error: 'Database unavailable. Check MONGODB_URI.' });
  }
}
