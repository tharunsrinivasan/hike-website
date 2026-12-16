import { cp, lstat, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHomepage } from './homepage.ts';
import { writeContactPage } from './contact.ts';
import { writeDivisionPages } from './pages.ts';
import { writeRelease } from './release.ts';

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim();
}

async function bundleCss(baseDir: string, sources: string[]): Promise<string> {
  const parts = await Promise.all(sources.map((name) => readFile(join(baseDir, name), 'utf8')));
  return minifyCss(parts.join('\n'));
}

const root = await realpath(fileURLToPath(new URL('./', import.meta.url)));
for (const name of ['index.html', 'site.js', 'homepage.ts', 'contact.ts', 'pages.ts', 'divisions.ts', 'seo-content.ts', 'admin.html', 'admin.js']) {
  const source = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(join(root, name)));
  if (/[\u00c3\u00c2\ufffd]|\u00e2[\u0080-\u00bf\u0153\u2020\u20ac]/u.test(source)) {
    throw new Error('Unexpected text encoding in ' + name + '. Save the source as UTF-8.');
  }
}
const output = join(root, 'dist');
const existing = await lstat(output, { throwIfNoEntry: false });
if (existing && (!existing.isDirectory() || existing.isSymbolicLink() || dirname(await realpath(output)) !== root)) {
  throw new Error('Refusing to replace dist outside the project directory.');
}
const staging = await mkdtemp(join(root, '.dist-stage-'));
try {
  await mkdir(join(staging, 'assets'));
  const files = ['index.html', '404.html', 'admin.html', 'admin.js', 'site.js', 'experience.js', 'intro.js',
    'motion.js', 'theme.js', 'assets/mark.svg', 'assets/hike-logo-preloader.svg',
    'assets/ridgeline-640.webp', 'assets/ridgeline-1024.webp', 'assets/ridgeline-1536.webp',
    'assets/work-dharun.webp', 'assets/work-vitsion.webp', 'assets/work-vittec.webp'];
  await Promise.all(files.map((path) => cp(join(root, path), join(staging, path), { recursive: true })));
  await renderHomepage(staging);
  await writeContactPage(staging);
  await writeDivisionPages(staging);
  await writeFile(join(staging, 'home.css'), await bundleCss(root, ['site.css', 'experience.css', 'intro.css', 'agency.css', 'theme.css']));
  await writeFile(join(staging, 'detail.css'), await bundleCss(root, ['site.css', 'agency.css', 'theme.css']));

  const homeHtml = (await readFile(join(staging, 'index.html'), 'utf8')).replace(
    /\s*<link rel="stylesheet" href="site\.css">\s*<link rel="stylesheet" href="experience\.css">\s*<link rel="stylesheet" href="intro\.css">\s*<link rel="stylesheet" href="agency\.css">\s*<link rel="stylesheet" href="theme\.css">/,
    '\n  <link rel="stylesheet" href="home.css">'
  );
  await writeFile(join(staging, 'index.html'), homeHtml);

  const detailPattern = /\s*<link rel="stylesheet" href="(\.\.\/|\/)site\.css">\s*<link rel="stylesheet" href="\1agency\.css">\s*<link rel="stylesheet" href="\1theme\.css">/;
  for (const file of ['404.html', 'admin.html']) {
    const pagePath = join(staging, file);
    const html = (await readFile(pagePath, 'utf8')).replace(detailPattern, '\n  <link rel="stylesheet" href="$1detail.css">');
    await writeFile(pagePath, html);
  }
  for (const entry of await readdir(staging, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'assets') continue;
    const pagePath = join(staging, entry.name, 'index.html');
    const stat = await lstat(pagePath, { throwIfNoEntry: false });
    if (!stat?.isFile()) continue;
    const html = (await readFile(pagePath, 'utf8')).replace(detailPattern, '\n  <link rel="stylesheet" href="$1detail.css">');
    await writeFile(pagePath, html);
  }

  await writeRelease(staging);

  if (existing) {
    // Keep the output directory itself in place so a local preview server can
    // use it as its working directory while generated files are refreshed.
    for (const entry of await readdir(output)) await rm(join(output, entry), { recursive: true, force: true });
    for (const entry of await readdir(staging)) await rename(join(staging, entry), join(output, entry));
  } else {
    await rename(staging, output);
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
