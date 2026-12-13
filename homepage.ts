import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { divisions } from './divisions.ts';
import { homepageFaq, instagramUrl } from './seo-content.ts';

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (c) => entities[c]!);

function renderDivision(index: number): string {
  const division = divisions[index]!;
  return `<details name="division"${index === 0 ? ' open' : ''} id="${division.id}">
    <summary><small aria-hidden="true">${String(index + 1).padStart(2, '0')}</small><strong>${escapeHtml(division.title)}</strong><span aria-hidden="true"></span></summary>
    <div class="service-panel"><p>${escapeHtml(division.intro)}</p><a class="text-link" href="/${division.id}/">Explore ${escapeHtml(division.title)}</a></div>
  </details>`;
}

export async function renderHomepage(outputDirectory: string): Promise<void> {
  const output = join(outputDirectory, 'index.html');
  const html = await readFile(output, 'utf8');
  const start = '<!-- Service accordions: begin -->';
  const end = '<!-- Service accordions: end -->';
  const startIndex = html.indexOf(start);
  const endIndex = html.indexOf(end);
  if (startIndex < 0 || endIndex < startIndex) throw new Error('The homepage service marker is missing.');
  const serviceList = divisions.map((_, index) => renderDivision(index)).join('\n          ');
  let updated = html.slice(0, startIndex + start.length) + '\n          ' + serviceList + '\n        ' + html.slice(endIndex);
  const servicesMenu = `<details class="nav-dropdown"><summary>Services</summary><div class="nav-submenu"><a href="/services/">All services</a>${divisions.map((division) => `<a href="/${division.id}/">${escapeHtml(division.title)}</a>`).join('')}</div></details>`;
  updated = updated.replace('<a href="#services">Services</a><a href="#work">Work</a><a href="#about">About</a><a href="#approach">Approach</a><a href="#insights">Insights</a>', `${servicesMenu}<a href="/work/">Work</a><a href="/about/">About</a><a href="/approach/">Approach</a><a href="/industries/">Industries</a><a href="/insights/">Insights</a>`);
  updated = updated.replace('<a href="#about">About</a><a href="#services">Services</a><a href="#approach">Approach</a><a href="#work">Work</a><a href="#industries">Industries</a><a href="#insights">Insights</a>', '<a href="/about/">About</a><a href="/services/">Services</a><a href="/approach/">Approach</a><a href="/work/">Work</a><a href="/industries/">Industries</a><a href="/insights/">Insights</a>');
  const faqStart = '<!-- Homepage FAQs: begin -->';
  const faqEnd = '<!-- Homepage FAQs: end -->';
  const faqStartIndex = updated.indexOf(faqStart);
  const faqEndIndex = updated.indexOf(faqEnd);
  if (faqStartIndex < 0 || faqEndIndex < faqStartIndex) throw new Error('The homepage FAQ marker is missing.');
  const faqSection = `<section class="section shell answer-section" id="questions" aria-labelledby="questions-heading"><div class="section-heading"><p class="eyebrow"><span class="dash"></span> Helpful answers</p><h2 id="questions-heading">Questions about HIKE<span>.</span></h2><p>What we do, who we work with and how to get started.</p></div><div class="answer-list">${homepageFaq.map(([question, answer]) => `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join('')}</div></section>`;
  updated = updated.slice(0, faqStartIndex + faqStart.length) + '\n    ' + faqSection + '\n    ' + updated.slice(faqEndIndex);
  updated = updated.replace('<a class="text-link" href="#top">Back to top</a>', `<a class="social-link" href="${instagramUrl}" target="_blank" rel="noopener noreferrer" aria-label="Follow HIKE on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle class="instagram-dot" cx="17.5" cy="6.5" r=".8"></circle></svg>Instagram <span aria-hidden="true">↗</span></a><a class="text-link" href="#top">Back to top</a>`);
  await writeFile(output, updated, 'utf8');
}
