import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { divisions } from './divisions.ts';
import { instagramUrl } from './seo-content.ts';

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

export async function writeContactPage(outputDirectory: string): Promise<void> {
  const home = await readFile(join(outputDirectory, 'index.html'), 'utf8');
  const startMarker = '<!-- Shared enquiry section: begin -->';
  const endMarker = '<!-- Shared enquiry section: end -->';
  const start = home.indexOf(startMarker);
  const end = home.indexOf(endMarker, start);
  if (start < 0 || end < start) throw new Error('The shared enquiry section markers are missing.');
  const enquiry = home.slice(start + startMarker.length, end).trim()
    .replace('<h2 id="contact-heading"', '<h1 id="contact-heading"')
    .replace('</h2>', '</h1>');
  const serviceMenu = `<details class="nav-dropdown"><summary>Services</summary><div class="nav-submenu"><a href="/services/">All services</a>${divisions.map((division) => `<a href="/${division.id}/">${escapeHtml(division.title)}</a>`).join('')}</div></details>`;
  const page = `<!doctype html>
<html lang="en" data-theme="dark" data-appearance="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Tell HIKE what your business needs. Choose from six creative divisions and start a project enquiry.">
  <meta name="theme-color" content="#111827">
  <script src="../theme.js"></script>
  <title>Contact HIKE | Start a Project Enquiry</title>
  <link rel="icon" href="../assets/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../home.css">
  <script src="../contact-config.js" defer></script>
  <script src="../site.js" defer></script>
  <script src="../motion.js" defer></script>
</head>
<body class="home-page contact-page">
  <a class="skip" href="#main">Skip to content</a>
  <header class="header" id="top"><div class="shell header-inner">
    <a class="logo" href="/" aria-label="HIKE home"><img src="../assets/mark.svg" alt="" width="40" height="40"><img class="logo-wordmark" src="../assets/hike-logo-preloader.svg" alt="" width="96" height="50"></a>
    <button class="menu-toggle" type="button" aria-controls="main-nav" aria-expanded="false" hidden>Menu</button>
    <nav class="nav" id="main-nav" aria-label="Main navigation">
      ${serviceMenu}<a href="/work/">Work</a><a href="/about/">About</a><a href="/approach/">Approach</a><a href="/industries/">Industries</a><a href="/insights/">Insights</a>
      <a class="button button-outline mobile-contact" href="/contact/" aria-current="page">Let’s talk</a>
    </nav>
    <div class="header-actions"><a class="button button-outline desktop-contact" href="/contact/" aria-current="page">Let’s talk <span class="cta-arrow" aria-hidden="true">↗</span></a></div>
  </div></header>
  <main id="main">    <div class="shell contact-breadcrumb"><nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Contact</li></ol></nav></div>
    ${enquiry}</main>
  <footer class="footer"><div class="shell footer-inner">
    <div><a class="logo" href="/" aria-label="HIKE home"><img src="../assets/mark.svg" alt="" width="27" height="27"><img class="logo-wordmark" src="../assets/hike-logo-preloader.svg" alt="" width="96" height="50"></a><p>Integrated Creative Agency</p></div>
    <nav class="footer-nav" aria-label="Footer navigation"><a href="/about/">About</a><a href="/services/">Services</a><a href="/approach/">Approach</a><a href="/work/">Work</a><a href="/industries/">Industries</a><a href="/insights/">Insights</a><a href="/contact/" aria-current="page">Contact</a><a href="/privacy-policy/">Privacy Policy</a></nav>
    <a class="social-link" href="${instagramUrl}" target="_blank" rel="noopener noreferrer" aria-label="Follow HIKE on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle class="instagram-dot" cx="17.5" cy="6.5" r=".8"></circle></svg>Instagram <span aria-hidden="true">↗</span></a>
    <a class="text-link" href="#top">Back to top</a>
  </div><div class="shell footer-copy"><p>© 2027 HIKE. All rights reserved.</p></div></footer>
</body>
</html>`;
  const directory = join(outputDirectory, 'contact');
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), page, 'utf8');
}
