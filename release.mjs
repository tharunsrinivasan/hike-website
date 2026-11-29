import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import './contact-config.js';

const defaultContact = globalThis.HIKE_CONTACT;
const { HIKE_SITE_ORIGIN = '', HIKE_INDEXABLE = 'false', HIKE_ENQUIRY_EMAIL, HIKE_ENQUIRY_ENDPOINT = '/api/enquiries' } = process.env;
const email = (HIKE_ENQUIRY_EMAIL ?? defaultContact.email).trim();
const endpoint = HIKE_ENQUIRY_ENDPOINT.trim();
const indexable = HIKE_INDEXABLE === 'true';

function publicHttps(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('Expected a public HTTPS URL without credentials, a query string or a fragment.');
  }
  return url;
}

const origin = HIKE_SITE_ORIGIN ? publicHttps(HIKE_SITE_ORIGIN) : null;
if (origin && origin.pathname !== '/') throw new Error('HIKE_SITE_ORIGIN must be an origin without a path.');
if (indexable && !origin) throw new Error('Set HIKE_SITE_ORIGIN before enabling indexing.');
if (HIKE_INDEXABLE !== 'true' && HIKE_INDEXABLE !== 'false') throw new Error('HIKE_INDEXABLE must be true or false.');
if (!/^[\w.+%-]+@[\w-]+(?:\.[\w-]+)+$/.test(email)) throw new Error('HIKE_ENQUIRY_EMAIL must be a public email address.');

const localEndpoint = /^\/(?!\/)[\w./-]+$/.test(endpoint);
const externalOrigin = endpoint && !localEndpoint ? publicHttps(endpoint).origin : '';
const connect = externalOrigin ? "'self' " + externalOrigin : "'self'";
const headers = [
  ['Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src " + connect + "; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'DENY'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ['Strict-Transport-Security', 'max-age=86400']
];
if (!indexable) headers.push(['X-Robots-Tag', 'noindex']);

const escape = (value) => value.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const og = (name, value) => '<meta property="og:' + name + '" content="' + escape(value) + '">';
const rules = (path, rows) => path + '\n' + rows.map(([key, value]) => '  ' + key + ': ' + value).join('\n');

export async function writeRelease(directory) {
  const detailPages = (await readdir(join(directory, 'pages'))).filter((name) => name.endsWith('.html')).sort();
  const routes = ['index.html', ...detailPages.map((name) => 'pages/' + name)];
  const canonical = (path) => new URL(path === 'index.html' ? '/' : '/' + path, origin).href;

  for (const path of [...routes, '404.html']) {
    const file = join(directory, path);
    let html = await readFile(file, 'utf8');
    const meta = [];
    const excluded = path === '404.html' || !indexable;
    if (excluded) meta.push('<meta name="robots" content="noindex,follow">');
    if (origin && path !== '404.html') {
      const pageUrl = canonical(path);
      const title = html.match(/<title>([^<]+)<\/title>/)[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'");
      const description = html.match(/<meta name="description" content="([^"]+)">/)[1]
        .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      const image = new URL('/assets/ridgeline-1536.webp', origin).href;
      meta.push('<link rel="canonical" href="' + escape(pageUrl) + '">',
        og('site_name', 'HIKE'), og('url', pageUrl), og('title', title), og('description', description),
        og('type', path.startsWith('pages/insight-') ? 'article' : 'website'), og('image', image),
        og('image:alt', 'A black-and-white alpine ridgeline'),
        '<meta name="twitter:card" content="summary_large_image">');
      if (path === 'index.html') {
        const data = { '@context': 'https://schema.org', '@type': 'Organization', name: 'HIKE',
          url: pageUrl, email, description };
        meta.push('<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>');
      }
    }
    html = html.replaceAll(defaultContact.email, email);
    await writeFile(file, html.replace('</head>', meta.map((line) => '  ' + line + '\n').join('') + '</head>'));
  }

  const browserConfig = 'globalThis.HIKE_CONTACT = ' + JSON.stringify({ email, endpoint }) + ';\n';
  await writeFile(join(directory, 'contact-config.js'), browserConfig);
  const robots = ['User-agent: *', 'Allow: /'];
  if (indexable) {
    const sitemap = routes.map((path) => '  <url><loc>' + escape(canonical(path)) + '</loc></url>').join('\n');
    await writeFile(join(directory, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + '\n</urlset>\n');
    robots.push('Sitemap: ' + new URL('/sitemap.xml', origin));
  }
  await writeFile(join(directory, 'robots.txt'), robots.join('\n') + '\n');

  const assets = [['Cache-Control', 'public, max-age=86400']];
  await writeFile(join(directory, '_headers'), rules('/*', headers) + '\n\n' + rules('/assets/*', assets) + '\n');
  const vercelHeaders = (source, entries) => ({ source, headers: entries.map(([key, value]) => ({ key, value })) });
  await writeFile(join(directory, 'vercel.json'), JSON.stringify({
    headers: [vercelHeaders('/(.*)', headers), vercelHeaders('/assets/(.*)', assets)]
  }, null, 2) + '\n');
}
