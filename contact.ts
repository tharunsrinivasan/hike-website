import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function writeContactPage(outputDirectory: string): Promise<void> {
  const home = await readFile(join(outputDirectory, 'index.html'), 'utf8');
  const startMarker = '<!-- Shared enquiry section: begin -->';
  const endMarker = '<!-- Shared enquiry section: end -->';
  const start = home.indexOf(startMarker);
  const end = home.indexOf(endMarker, start);
  if (start < 0 || end < start) throw new Error('The shared enquiry section markers are missing.');
  const enquiry = home.slice(start + startMarker.length, end).trim();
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
      <a href="/?section=services">Services</a><a href="/?section=work">Work</a><a href="/?section=about">About</a><a href="/?section=approach">Approach</a><a href="/?section=insights">Insights</a>
      <a class="button button-outline mobile-contact" href="/contact/" aria-current="page">Let’s talk</a>
    </nav>
    <div class="header-actions"><a class="button button-outline desktop-contact" href="/contact/" aria-current="page">Let’s talk <span class="cta-arrow" aria-hidden="true">↗</span></a></div>
  </div></header>
  <main id="main">${enquiry}</main>
  <footer class="footer"><div class="shell footer-inner">
    <div><a class="logo" href="/" aria-label="HIKE home"><img src="../assets/mark.svg" alt="" width="27" height="27"><img class="logo-wordmark" src="../assets/hike-logo-preloader.svg" alt="" width="96" height="50"></a><p>Integrated Creative Agency</p></div>
    <nav class="footer-nav" aria-label="Footer navigation"><a href="/?section=about">About</a><a href="/?section=services">Services</a><a href="/?section=approach">Approach</a><a href="/?section=work">Work</a><a href="/?section=industries">Industries</a><a href="/?section=insights">Insights</a><a href="/contact/" aria-current="page">Contact</a></nav>
    <a class="text-link" href="#top">Back to top</a>
  </div></footer>
</body>
</html>`;
  const directory = join(outputDirectory, 'contact');
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), page, 'utf8');
}
