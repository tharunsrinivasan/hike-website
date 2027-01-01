import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasAdminGate } from './_lib.ts';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');

  if (!hasAdminGate(req)) {
    const notFound = await readFile(join(ROOT, 'dist', '404.html')).catch(() => Buffer.from('Not found', 'utf8'));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.statusCode = 404;
    res.end(req.method === 'HEAD' ? undefined : notFound);
    return;
  }

  const raw = await readFile(join(ROOT, 'admin.html'), 'utf8');
  const html = raw.replace(
    /\s*<link rel="stylesheet" href="\/site\.css">\s*<link rel="stylesheet" href="\/agency\.css">\s*<link rel="stylesheet" href="\/theme\.css">/,
    '\n  <link rel="stylesheet" href="/detail.css">'
  );
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.statusCode = 200;
  res.end(req.method === 'HEAD' ? undefined : html);
}
