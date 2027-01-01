import type { IncomingMessage, ServerResponse } from 'node:http';
import { ENQUIRY_EMAIL } from './_lib.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const whatsapp = (process.env.HIKE_WHATSAPP_NUMBER || '919150519960').trim();
  const endpoint = (process.env.HIKE_ENQUIRY_ENDPOINT || '/api/enquiries').trim();
  const payload = `globalThis.HIKE_CONTACT = ${JSON.stringify({
    email: ENQUIRY_EMAIL,
    endpoint,
    whatsapp
  })};\n`;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = 200;
  res.end(req.method === 'HEAD' ? undefined : payload);
}
