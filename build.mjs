import { cp, lstat, mkdir, mkdtemp, readFile, realpath, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writePages } from './pages.mjs';
import { writeRelease } from './release.mjs';

const root = await realpath(fileURLToPath(new URL('./', import.meta.url)));
for (const name of ['index.html', 'site.js', 'pages.mjs', 'divisions.mjs', 'admin.html', 'admin.js']) {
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
await writePages();
const staging = await mkdtemp(join(root, '.dist-stage-'));
try {
  await mkdir(join(staging, 'assets'));
  const files = ['index.html', '404.html', 'admin.html', 'admin.js', 'site.css', 'site.js', 'experience.css', 'experience.js', 'intro.css', 'intro.js',
    'agency.css', 'motion.js', 'theme.css', 'theme.js', 'pages', 'assets/mark.svg', 'assets/hike-logo-preloader.svg',
    'assets/ridgeline-640.webp', 'assets/ridgeline-1024.webp', 'assets/ridgeline-1536.webp'];
  await Promise.all(files.map((path) => cp(join(root, path), join(staging, path), { recursive: true })));
  await writeRelease(staging);

  if (existing) await rm(output, { recursive: true });
  await rename(staging, output);
} finally {
  await rm(staging, { recursive: true, force: true });
}
