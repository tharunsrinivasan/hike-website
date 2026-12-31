import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import './contact-config.js';
import { divisions } from './divisions.ts';
import { homepageFaq, howToSteps, instagramUrl, siteLastModified } from './seo-content.ts';

interface ContactConfig {
  email: string;
  endpoint: string;
  whatsapp: string;
}

const defaultContact = (globalThis as typeof globalThis & { HIKE_CONTACT: ContactConfig }).HIKE_CONTACT;
const { HIKE_SITE_ORIGIN = '', HIKE_INDEXABLE = 'false', HIKE_ENQUIRY_EMAIL, HIKE_ENQUIRY_ENDPOINT, HIKE_WHATSAPP_NUMBER } = process.env;
const email = (HIKE_ENQUIRY_EMAIL ?? defaultContact.email).trim();
const endpoint = (HIKE_ENQUIRY_ENDPOINT ?? defaultContact.endpoint).trim();
const whatsapp = (HIKE_WHATSAPP_NUMBER ?? defaultContact.whatsapp).replace(/\D/g, '');
const indexable = HIKE_INDEXABLE === 'true';

function publicHttps(value: string): URL {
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
if (whatsapp && !/^\d{8,15}$/.test(whatsapp)) throw new Error('HIKE_WHATSAPP_NUMBER must include 8 to 15 digits with country code.');

const localEndpoint = /^\/(?!\/)[\w./-]+$/.test(endpoint);
const externalOrigin = endpoint && !localEndpoint ? publicHttps(endpoint).origin : '';
const connect = externalOrigin ? "'self' " + externalOrigin : "'self'";
const headers: [string, string][] = [
  ['Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src " + connect + "; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"],
  ['Content-Security-Policy-Report-Only', "require-trusted-types-for 'script'"],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'DENY'],
  ['Cross-Origin-Opener-Policy', 'same-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ['Strict-Transport-Security', 'max-age=31536000']
];
if (!indexable) headers.push(['X-Robots-Tag', 'noindex']);

const aiCrawlers = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'GoogleOther',
  'Applebot-Extended',
  'Amazonbot',
  'Bingbot'
];

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value: string): string => value.replace(/[&<>"']/g, (c) => entities[c]!);
const og = (name: string, value: string): string => '<meta property="og:' + name + '" content="' + escape(value) + '">';
const rules = (path: string, rows: [string, string][]): string => path + '\n' + rows.map(([key, value]) => '  ' + key + ': ' + value).join('\n');

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export async function writeRelease(directory: string): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true });
  const subpages = entries
    .filter((entry) => entry.isDirectory() && entry.name !== 'assets' && entry.name !== '.well-known')
    .map((entry) => entry.name + '/index.html')
    .sort();
  const routes = ['index.html', ...subpages];
  const canonical = (path: string): string => new URL(path === 'index.html' ? '/' : '/' + path.replace(/\/index\.html$/, '') + '/', origin!).href;

  const llmsFullSections: string[] = [];

  for (const path of [...routes, '404.html']) {
    const file = join(directory, path);
    let html = await readFile(file, 'utf8');
    const meta: string[] = [];
    const excluded = path === '404.html' || !indexable;
    if (excluded) {
      meta.push('<meta name="robots" content="noindex,follow">');
    } else {
      meta.push('<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">');
    }
    if (path !== '404.html' && !html.includes('rel="apple-touch-icon"')) {
      meta.push('<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">');
    }
    if (origin && path !== '404.html') {
      const pageUrl = canonical(path);
      const title = html.match(/<title>([^<]+)<\/title>/)![1]!.replace(/&amp;/g, '&').replace(/&#39;/g, "'");
      const description = html.match(/<meta name="description" content="([^"]+)">/)![1]!
        .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      const heading = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? title)
        .replace(/<br\s*\/?\s*>/gi, ' ').replace(/<[^>]*>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
      const image = new URL('/assets/ridgeline-1536.webp', origin).href;
      const slug = path === 'index.html' ? '' : path.replace(/\/index\.html$/, '');
      const isHome = slug === '';
      const isEditorial = slug.startsWith('insight-');
      const isCaseStudy = slug === 'work-hike';
      meta.push('<link rel="canonical" href="' + escape(pageUrl) + '">',
        og('site_name', 'HIKE'), og('url', pageUrl), og('title', title), og('description', description),
        og('type', isEditorial || isCaseStudy ? 'article' : 'website'), og('image', image),
        og('image:alt', 'A black-and-white alpine ridgeline'),
        '<meta property="og:locale" content="en_IN">',
        '<meta name="twitter:card" content="summary_large_image">',
        '<meta name="twitter:title" content="' + escape(title) + '">',
        '<meta name="twitter:description" content="' + escape(description) + '">',
        '<meta name="twitter:image" content="' + escape(image) + '">',
        '<meta name="twitter:image:alt" content="A black-and-white alpine ridgeline">');
      const homeUrl = new URL('/', origin).href;
      const organizationId = homeUrl + '#organization';
      const websiteId = homeUrl + '#website';
      const service = divisions.find((division) => division.id === slug);
      const breadcrumbNames: [string, string][] = [['Home', '/']];
      if (service) breadcrumbNames.push(['Services', '/services/']);
      else if (slug.startsWith('insight-')) breadcrumbNames.push(['Insights', '/insights/']);
      else if (slug === 'work-hike') breadcrumbNames.push(['Work', '/work/']);
      if (slug) breadcrumbNames.push([heading, pageUrl]);
      const graph: Record<string, unknown>[] = [
        {
          '@type': 'Organization', '@id': organizationId, name: 'HIKE', url: homeUrl,
          logo: new URL('/assets/mark.svg', origin).href,
          sameAs: [instagramUrl],
          knowsAbout: divisions.map((division) => division.title),
          contactPoint: {
            '@type': 'ContactPoint', contactType: 'project enquiries', email,
            ...(whatsapp ? { telephone: '+' + whatsapp } : {}), url: new URL('/contact/', origin).href
          },
          description: 'Integrated creative agency offering branding, website design, digital marketing, content and brand experiences across six divisions.'
        },
        { '@type': 'WebSite', '@id': websiteId, name: 'HIKE', url: homeUrl, inLanguage: 'en-IN', publisher: { '@id': organizationId } },
        {
          '@type': 'WebPage', '@id': pageUrl + '#webpage', name: title, description, url: pageUrl,
          inLanguage: 'en-IN', dateModified: siteLastModified, isPartOf: { '@id': websiteId }, publisher: { '@id': organizationId },
          ...(isHome ? { speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.hero-answer'] } } : {}),
          ...(slug ? { breadcrumb: { '@id': pageUrl + '#breadcrumb' } } : {})
        }
      ];
      if (isHome) {
        graph.push({
          '@type': 'FAQPage', '@id': pageUrl + '#faq',
          mainEntity: homepageFaq.map(([name, text]) => ({
            '@type': 'Question',
            name,
            acceptedAnswer: { '@type': 'Answer', text }
          }))
        });
        graph.push({
          '@type': 'HowTo', '@id': pageUrl + '#howto',
          name: 'How HIKE works',
          description: 'Three stages for moving a brand, website or marketing project from brief to launch.',
          step: howToSteps.map(([name, text], index) => ({
            '@type': 'HowToStep',
            position: index + 1,
            name,
            text
          }))
        });
      }
      if (slug) graph.push({
        '@type': 'BreadcrumbList', '@id': pageUrl + '#breadcrumb',
        itemListElement: breadcrumbNames.map(([name, url], index) => ({
          '@type': 'ListItem', position: index + 1, name, item: new URL(url, origin).href
        }))
      });
      if (service) {
        graph.push({
          '@type': 'Service', '@id': pageUrl + '#service', name: service.title,
          description: service.description, url: pageUrl, provider: { '@id': organizationId }
        });
      }
      if (isEditorial) {
        graph.push({
          '@type': 'Article', headline: title, description, image: [image],
          dateModified: siteLastModified,
          author: { '@id': organizationId },
          mainEntityOfPage: { '@id': pageUrl + '#webpage' }, publisher: { '@id': organizationId }
        });
      } else if (isCaseStudy) {
        graph.push({
          '@type': 'CreativeWork', name: title, description, image,
          dateModified: siteLastModified,
          mainEntityOfPage: { '@id': pageUrl + '#webpage' }, publisher: { '@id': organizationId }
        });
      }
      meta.push('<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') + '</script>');

      const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
      if (mainMatch && slug !== 'privacy-policy') {
        llmsFullSections.push(`## ${heading}\nURL: ${pageUrl}\n\n${stripTags(mainMatch[1]!)}`);
      }
    }
    html = html.replaceAll(defaultContact.email, email);
    await writeFile(file, html.replace('</head>', meta.map((line) => '  ' + line + '\n').join('') + '</head>'));
  }

  const browserConfig = 'globalThis.HIKE_CONTACT = ' + JSON.stringify({ email, endpoint, whatsapp }) + ';\n';
  await writeFile(join(directory, 'contact-config.js'), browserConfig);

  const robotsLines: string[] = [];
  if (indexable) {
    for (const bot of aiCrawlers) robotsLines.push('User-agent: ' + bot);
    robotsLines.push('Allow: /', 'Disallow: /admin', 'Disallow: /api/', '');
  }
  robotsLines.push('User-agent: *', 'Allow: /');
  if (indexable) {
    robotsLines.push('Disallow: /admin', 'Disallow: /api/');
    const sitemap = routes.map((path) => `  <url><loc>${escape(canonical(path))}</loc><lastmod>${siteLastModified}</lastmod></url>`).join('\n');
    await writeFile(join(directory, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + '\n</urlset>\n');
    robotsLines.push('Sitemap: ' + new URL('/sitemap.xml', origin!));
  }
  await writeFile(join(directory, 'robots.txt'), robotsLines.join('\n') + '\n');

  if (origin) {
    const base = origin.href.replace(/\/$/, '');
    const llmsTxt = [
      '# HIKE',
      '> An integrated creative agency specializing in branding, website design and digital marketing for business growth.',
      '',
      '## Services',
      ...divisions.map((division) => `- [${division.title}](${base}/${division.id}/): ${division.intro}`),
      '',
      '## Company',
      `- [About](${base}/about/)`,
      `- [Work](${base}/work/)`,
      `- [Approach](${base}/approach/)`,
      `- [Industries](${base}/industries/)`,
      `- [Insights](${base}/insights/)`,
      `- [Contact](${base}/contact/)`,
      `- [Privacy Policy](${base}/privacy-policy/)`,
      ''
    ].join('\n');
    await writeFile(join(directory, 'llms.txt'), llmsTxt, 'utf8');

    const llmsFullTxt = [
      '# HIKE — Full Site Text',
      `Canonical URL: ${base}/`,
      `Last updated: ${siteLastModified}`,
      '',
      ...llmsFullSections,
      ''
    ].join('\n\n');
    await writeFile(join(directory, 'llms-full.txt'), llmsFullTxt, 'utf8');

    const wellKnownDir = join(directory, '.well-known');
    await mkdir(wellKnownDir, { recursive: true });
    const aiTxt = [
      'Site: HIKE',
      `URL: ${base}/`,
      `Contact: ${email}`,
      `LLMs-Txt: ${base}/llms.txt`,
      `Robots-Txt: ${base}/robots.txt`,
      'Note: AI crawler access is governed by robots.txt.',
      ''
    ].join('\n');
    await writeFile(join(wellKnownDir, 'ai.txt'), aiTxt, 'utf8');
  }

  const assets: [string, string][] = [['Cache-Control', 'public, max-age=86400']];
  const privateHeaders: [string, string][] = [['X-Robots-Tag', 'noindex, nofollow'], ['Cache-Control', 'no-store']];
  const textHeaders: [string, string][] = [['Content-Type', 'text/plain; charset=utf-8']];
  await writeFile(join(directory, '_headers'), rules('/*', headers) + '\n\n' +
    rules('/assets/*', assets) + '\n\n' +
    rules('/llms.txt', textHeaders) + '\n\n' +
    rules('/llms-full.txt', textHeaders) + '\n\n' +
    rules('/.well-known/ai.txt', textHeaders) + '\n\n' +
    rules('/admin*', privateHeaders) + '\n\n' +
    rules('/api/*', privateHeaders) + '\n');
  const vercelHeaders = (source: string, entries: [string, string][]) => ({ source, headers: entries.map(([key, value]) => ({ key, value })) });
  await writeFile(join(directory, 'vercel.json'), JSON.stringify({
    redirects: [
      { source: '/:path*', has: [{ type: 'host', value: 'hike.company' }], destination: 'https://www.hike.company/:path*', permanent: true }
    ],
    headers: [
      vercelHeaders('/(.*)', headers), vercelHeaders('/assets/(.*)', assets),
      vercelHeaders('/llms.txt', textHeaders), vercelHeaders('/llms-full.txt', textHeaders),
      vercelHeaders('/.well-known/ai.txt', textHeaders),
      vercelHeaders('/admin', privateHeaders), vercelHeaders('/admin.html', privateHeaders),
      vercelHeaders('/admin.js', privateHeaders), vercelHeaders('/api/(.*)', privateHeaders)
    ]
  }, null, 2) + '\n');
}
