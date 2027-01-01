import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { divisions, divisionTaxonomies } from './divisions.ts';
import { instagramUrl } from './seo-content.ts';

interface LayoutOptions {
  title: string;
  pageTitle?: string;
  label: string;
  intro: string;
  body: string;
  service?: string;
  active?: string;
  pageKind?: 'article-page' | 'case-study-page';
  breadcrumbs?: [string, string][];
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value: string): string => value.replace(/[&<>"']/g, (character) => entities[character]!);
const logo = '<a class="logo" href="/" aria-label="HIKE home"><img src="/assets/mark.svg" alt="" width="27" height="27"><img class="logo-wordmark" src="/assets/hike-logo-preloader.svg" alt="" width="96" height="50"></a>';
const navLinks: [string, string][] = [
  ['/work/', 'Work'], ['/about/', 'About'], ['/approach/', 'Approach'],
  ['/insights/', 'Insights']
];
const footerLinks: [string, string][] = [
  ['/about/', 'About'], ['/services/', 'Services'], ['/approach/', 'Approach'],
  ['/work/', 'Work'], ['/insights/', 'Insights']
];
const footerLinksHtml = (active = activeNavigation): string => footerLinks.map(([href, label]) =>
  `<a href="${href}"${href === active + '/' || href === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');
let activeNavigation = '';
const serviceNavigation = (active = activeNavigation): string => `<details class="nav-dropdown"${active === '/services' ? ' data-active="true"' : ''}><summary${active === '/services' ? ' aria-current="page"' : ''}>Services</summary><div class="nav-submenu"><a href="/services/"${active === '/services' ? ' aria-current="page"' : ''}>All services</a>${divisions.map((division) => `<a href="/${division.id}/"${active === '/' + division.id ? ' aria-current="page"' : ''}>${escape(division.title)}</a>`).join('')}</div></details>`;
const linksHtml = (active = activeNavigation): string => serviceNavigation(active) + navLinks.map(([href, label]) =>
  `<a href="${href}"${href === active + '/' || href === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');
const section = (title: string, body: string): string => `<section class="detail-block"><h2>${escape(title)}</h2><div>${body}</div></section>`;
const paragraph = (copy: string): string => `<p>${escape(copy)}</p>`;
const items = (entries: string[]): string => `<ul>${entries.map((entry) => `<li>${escape(entry)}</li>`).join('')}</ul>`;
const contactHref = (division = ''): string => division ? `/contact/?service=${division}` : '/contact/';

function layout({ title, pageTitle, label, intro, body, service, active = '', pageKind = '', breadcrumbs }: LayoutOptions): string {
  activeNavigation = active;
  const trail: [string, string][] = breadcrumbs ?? [['Home', '/'], [title, '']];
  const breadcrumbHtml = `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, href], idx) => idx === trail.length - 1 || !href ? `<li aria-current="page">${escape(name)}</li>` : `<li><a href="${escape(href)}">${escape(name)}</a></li>`).join('')}</ol></nav>`;
  return `<!doctype html>
<html lang="en" data-theme="dark" data-appearance="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(intro)}">
  <meta name="theme-color" content="#111827">
  <script src="/theme.js"></script>
  <title>${escape(pageTitle ?? `${title} | HIKE Integrated Creative Agency`)}</title>
  <link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/site.css">
  <link rel="stylesheet" href="/agency.css">
  <link rel="stylesheet" href="/theme.css">
  <script src="/site.js" defer></script>
  <script src="/motion.js" defer></script>
</head>
<body class="detail-page ${pageKind}">
  <a class="skip" href="#main">Skip to content</a>
  <header class="header" id="top"><div class="shell header-inner">
    ${logo}<button class="menu-toggle" type="button" aria-controls="main-nav" aria-expanded="false" hidden>Menu</button>
    <nav class="nav" id="main-nav" aria-label="Main navigation">${linksHtml()}<a class="button button-outline mobile-contact" href="${contactHref()}">Let’s talk</a></nav>
    <div class="header-actions">
      <a class="button button-outline desktop-contact" href="${contactHref()}">Let’s talk</a>
    </div>
  </div></header>
  <main id="main">
    <div class="detail-hero shell">
      ${breadcrumbHtml}
      <p class="eyebrow"><span class="dash"></span>${escape(label)}</p>
      <h1 data-reveal>${escape(title)}</h1>
      <p>${escape(intro)}</p>
    </div>
    <div class="shell detail-content">${body}</div>
    <div class="detail-cta"><div class="shell"><p>Every Step Forward Matters.</p><a class="button button-dark" href="${contactHref(service)}">Start your project</a></div></div>
  </main>
  <footer class="footer"><div class="shell footer-inner">${logo}<nav class="footer-nav" aria-label="Footer navigation">${footerLinksHtml()}<a href="${contactHref()}">Contact</a><a href="/privacy-policy/">Privacy Policy</a></nav><a class="social-link" href="${instagramUrl}" target="_blank" rel="noopener noreferrer" aria-label="Follow HIKE on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle class="instagram-dot" cx="17.5" cy="6.5" r=".8"></circle></svg>Instagram <span aria-hidden="true">↗</span></a><a class="text-link" href="#top">Back to top</a></div><div class="shell footer-copy"><p>© 2027 HIKE. All rights reserved.</p></div></footer>
</body>
</html>`;
}

function indexRows(entries: [string, string, string][]): string {
  return '<div class="editorial-index">' + entries.map(([href, title, description]) =>
    `<a href="${href}"><strong>${escape(title)}</strong><span>${escape(description)}</span><b aria-hidden="true">↗</b></a>`
  ).join('') + '</div>';
}

function projectCard(
  title: string,
  category: string,
  href: string,
  image: string,
  alt: string,
  description: string,
  tags: string[],
  external = true
): string {
  const target = external ? ' target="_blank" rel="noopener noreferrer"' : '';
  const cta = external ? 'Visit website <span aria-hidden="true">↗</span>' : 'Read case study <span aria-hidden="true">→</span>';
  const tagsHtml = `<ul class="portfolio-tags">${tags.map((t) => `<li>${escape(t)}</li>`).join('')}</ul>`;
  return `<article class="portfolio-entry"><a class="portfolio-media" href="${escape(href)}"${target} data-media aria-label="View ${escape(title)}"><img src="${escape(image)}" alt="${escape(alt)}" width="1600" height="728" loading="lazy" decoding="async"></a><small>${escape(category)}</small><h2><a href="${escape(href)}"${target}>${escape(title)}</a></h2><p>${escape(description)}</p>${tagsHtml}<a class="text-link" href="${escape(href)}"${target}>${cta}</a></article>`;
}

export async function writeDivisionPages(outputDir: string): Promise<void> {
  const save = async (id: string, content: LayoutOptions) => {
    const dir = join(outputDir, id);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), layout(content), 'utf8');
  };

  const articleBody = (sections: [string, string[]][]): string => sections
    .map(([heading, paragraphs]) => section(heading, paragraphs.map(paragraph).join(''))).join('');
  const guides: [string, LayoutOptions][] = [
    ['insight-homepage', {
      title: 'What should your homepage do first?', label: 'Insights / Web strategy',
      intro: 'A practical way to help first-time visitors understand your offer, find proof and choose a useful next step.',
      active: '/insights', pageKind: 'article-page',
      body: articleBody([
        ['Answer the visitor’s first question', [
          'A new visitor is trying to work out whether they are in the right place. Say what the business does, who it helps and what kind of problem it solves in language that makes sense outside your team.',
          'A broad slogan can set a mood, but it should sit beside a plain explanation. If a visitor has to scroll through the whole page to identify the service, the opening has not done its job.'
        ]],
        ['Show proof close to the promise', [
          'Support the opening with a relevant example, a recognisable client or a concrete description of the work. Explain the problem, the approach and what changed. Use only outcomes you can stand behind; if you have no client case study yet, label an in-house project honestly.',
          'Proof helps people decide whether your promise is credible before they invest time in a call.'
        ]],
        ['Give one clear next step', [
          'Choose the action that matters most to the business: explore a service, view a case study or start an enquiry. Make that action visually distinct, and keep secondary links quieter.',
          'Before publishing, ask someone unfamiliar with the company to look at the top of the page for a few seconds. Ask what the business does, who it is for and what they would click next. Their answers will show where the page needs clearer language or hierarchy.'
        ]]
      ])
    }],
    ['insight-identity', {
      title: 'Designing an identity your team can use', label: 'Insights / Brand identity',
      intro: 'Build a visual identity around the real places your team needs it, so consistency does not depend on guesswork.',
      active: '/insights', pageKind: 'article-page',
      body: articleBody([
        ['Start with the work people already make', [
          'Collect a few examples your team produces every week: a presentation, social post, proposal, product page or email. These show where the identity needs to work and which decisions keep getting repeated.',
          'Use those formats to test the system early. A logo and colour palette may look finished on a moodboard, but a real template reveals whether the type scale, spacing and image rules are practical.'
        ]],
        ['Set a few strong rules and useful options', [
          'Define the elements that should stay consistent, such as logo placement, type roles, core colours and image treatment. Then show a few approved ways to combine them, rather than prescribing one rigid layout for every situation.',
          'People can adapt a flexible system with more confidence when they understand which parts are fixed and which they can change.'
        ]],
        ['Make the handoff usable', [
          'Give the team editable templates in the tools they already use. Include examples of good use and common mistakes, then assign a clear owner for updates to the shared assets.',
          'A useful identity guide helps someone complete an everyday task without needing to ask the designer what to do. Review the system after the team has used it for a while and improve the parts that create friction.'
        ]]
      ])
    }],
    ['insight-launch', {
      title: 'Give your launch one clear message', label: 'Insights / Marketing & growth',
      intro: 'Connect a launch audience, message and next step before adapting the campaign across channels.',
      active: '/insights', pageKind: 'article-page',
      body: articleBody([
        ['Choose the audience and change you want', [
          'Write down who the launch is for and what you want those people to understand or do. A campaign gets hard to follow when it tries to speak to every audience and achieve several unrelated goals at once.',
          'Make the message specific enough to guide decisions about examples, visuals and the offer. If the team cannot explain it in one or two sentences, agree on the idea before producing assets.'
        ]],
        ['Plan the journey, not just the posts', [
          'Map what a person encounters first, where they can learn more and what happens when they respond. Give each channel a role: reach the audience, explain the offer, answer questions or help them take action.',
          'Keep the central idea consistent while adapting the format and detail to each channel. Repeating identical copy everywhere rarely makes the journey clearer.'
        ]],
        ['Decide how you will learn', [
          'Choose a small set of measures that match the goal, such as qualified enquiries, sign-ups or product trials. Make sure the landing page and enquiry path can capture the information you need before launch.',
          'After the campaign, compare the result with the goal and record what you learned. That evidence gives the next launch a better starting point than impressions alone.'
        ]]
      ])
    }]
  ];

  await Promise.all([
    save('services', {
      title: 'Five divisions. One creative partner.',
      label: 'Services',
      active: '/services',
      intro: 'Find the expertise you need at this stage of your journey. Bring in one division or connect several around a shared brief.',
      body: indexRows(divisions.map((division) => ['/' + division.id + '/', division.title, division.intro]))
    }),
    save('about', {
      title: 'About HIKE',
      pageTitle: 'About HIKE | Integrated Creative Agency',
      label: 'About HIKE',
      active: '/about',
      breadcrumbs: [['Home', '/'], ['About', '']],
      intro: 'HIKE brings strategy, creativity, digital web and marketing together to help businesses take their next step.',
      body: section('Every business is on a journey', '<p>Every business has a different starting point. We take time to understand yours, then bring the right mix of brand, design, digital and marketing expertise around one shared brief.</p><p>One team, one direction, and clear work your people can use.</p>') + indexRows([['/services/', 'Explore our five divisions', 'Find the capabilities that fit your next step.'], ['/work/', 'See selected work', 'View VITSION Movie Makers Club and our portfolio.']])
    }),
    save('approach', {
      title: 'Every step forward matters.', label: 'Our approach', active: '/approach',
      intro: 'We agree on the direction together and keep you involved from the first question through launch and beyond.',
      body: section('A clear path from brief to progress', '<ol><li><strong>Discover</strong> — Listen, ask questions and understand your business, audience and challenge.</li><li><strong>Strategise</strong> — Choose a direction, agree on priorities and define what progress should look like.</li><li><strong>Create</strong> — Explore ideas and test how they work where people will encounter them.</li><li><strong>Execute</strong> — Produce, launch and hand off work your team can use with confidence.</li><li><strong>Grow</strong> — Review what happened, learn from the evidence and decide what to improve next.</li></ol>') + section('Built around your brief', '<p>Start with one need or connect multiple divisions when the work calls for it. We keep decisions visible and shape the scope around what will move the project forward.</p>')
    }),
    ...divisions.map((division, index) => save(division.id, {
      title: division.title,
      label: 'Services / Division ' + String(index + 1).padStart(2, '0'),
      active: '/' + division.id,
      breadcrumbs: [['Home', '/'], ['Services', '/services/'], [division.title, '']],
      intro: division.intro,
      service: division.id,
      body: section('What we do', paragraph(division.description)) +
        section('What we help solve', items(division.problems)) +
        section('Capabilities', `<div class="capability-tree"><div class="capability-tree-heading"><p>Choose a service area</p><span>${String(divisionTaxonomies[index]!.serviceAreas.length).padStart(2, '0')} areas · ${divisionTaxonomies[index]!.serviceAreas.reduce((total, area) => total + area.services.length, 0)} capabilities</span></div><div class="capability-grid">${divisionTaxonomies[index]!.serviceAreas.map(({ name, services }, areaIndex) => `<details class="capability-card" name="capability-${division.id}"><summary><span class="capability-index">${String(areaIndex + 1).padStart(2, '0')}</span><span class="capability-name">${escape(name)}</span><span class="capability-count">${services.length} services</span><span class="capability-toggle" aria-hidden="true"></span></summary><div class="capability-panel">${items(services)}</div></details>`).join('')}</div></div>`) +
        section('What you can expect', paragraph(division.deliverables)) +
        section('How we work', paragraph(division.process)) +
        (division.example
          ? section('Related work', `<p><a class="text-link" href="/work-hike/">${escape(division.example[1])}</a> · In-house agency project</p>`)
          : section('Example application', paragraph(division.application ?? ''))) +
        section('Frequently asked questions', division.faq.map(([question, answer]) => `<details class="capabilities" name="division-faq"><summary>${escape(question)}</summary>${paragraph(answer)}</details>`).join('')) +
        '<a class="text-link" href="/services/">All five divisions</a>'
    })),
    save('work', {
      title: 'Selected work', label: 'Portfolio', active: '/work',
      intro: 'Client builds and in-house explorations across web design, visual identity, and digital storytelling.',
      body: '<div class="portfolio-index">' +
        projectCard(
          'VITSION Movie Makers Club',
          'Client · Film & Student Community',
          'https://vitsionvitc.in/',
          '/assets/work-vitsion.webp',
          'VITSION Movie Makers Club website with navigation for films, events, gallery and team.',
          'A cinematic digital home for VIT Chennai’s filmmaking community, bringing films, screening events, and team profiles into one responsive experience.',
          ['Website Design', 'Responsive Build', 'Film Archive']
        ) +
        projectCard(
          'HIKE Field Notes',
          'In-house · Agency Identity & Web',
          '/work-hike/',
          '/assets/ridgeline-1024.webp',
          'Black-and-white alpine ridgeline behind the HIKE wordmark.',
          'HIKE’s own digital identity and integrated agency platform pairing alpine photography, expressive typography, and custom motion.',
          ['Brand Identity', 'UI/UX Design', 'Motion System'],
          false
        ) +
      '</div>'
    }),
    save('work-hike', {
      title: 'HIKE Field Notes: an in-house identity and website', label: 'Work / In-house project',
      active: '/work', pageKind: 'case-study-page',
      breadcrumbs: [['Home', '/'], ['Work', '/work/'], ['HIKE Field Notes', '']],
      intro: 'A self-initiated exploration of how one creative direction can carry the HIKE identity across a responsive agency website.',
      body: '<figure class="case-study-hero"><img src="/assets/ridgeline-1024.webp" srcset="/assets/ridgeline-640.webp 640w, /assets/ridgeline-1024.webp 1024w, /assets/ridgeline-1536.webp 1536w" sizes="(max-width: 800px) 100vw, 1480px" alt="Black and white mountain ridges behind the HIKE wordmark" width="1536" height="1024"><figcaption>An in-house visual direction developed for HIKE.</figcaption></figure>' + articleBody([
        ['The brief', [
          'HIKE brings brand strategy, creative design, digital work and marketing together. The website needed to make that range feel like one connected offer, while still helping visitors get specific about the work they need.',
          'This is an in-house project created to express the studio’s own identity. It is not a client engagement, and it does not claim client results.'
        ]],
        ['The direction', [
          'The visual system pairs high-contrast alpine imagery with a dark slate palette, bright typography and a restrained gold accent. Large, simple type gives the page its hierarchy; broad image fields create space for the identity to breathe.',
          'The direction carries across the wordmark, service pages, portfolio gallery and small interface details so the site feels related from one section to the next.'
        ]],
        ['The experience', [
          'The homepage introduces the integrated offer, then connects visitors to service details and a direct enquiry path. Each service page gives its division a dedicated URL and explains the problems, capabilities, deliverables and process in plain language.',
          'Responsive layouts, reduced-motion support and a short opening animation help the visual system adapt to different devices and preferences. The motion supports the mountain theme without being required to understand or navigate the site.'
        ]],
        ['What this project demonstrates', [
          'HIKE Field Notes shows the studio’s own approach to joining identity, content and web experience under one brief. It is a starting point for discussing similar work, not a substitute for client case studies.',
          'If you are planning a brand or website project, start with the challenge you need to solve and we can work out the right scope together.'
        ]]
      ])
    }),
    save('privacy-policy', {
      title: 'Privacy Policy',
      pageTitle: 'Privacy Policy | HIKE Integrated Creative Agency',
      label: 'Legal / Draft for review',
      breadcrumbs: [['Home', '/'], ['Privacy Policy', '']],
      intro: 'Draft summary of how this website handles project enquiry details and third-party handoffs. To be reviewed and finalised by HIKE.',
      body: section('Draft notice', '<p><strong>Draft for owner review:</strong> Please confirm data retention, analytics or cookie usage, and the dedicated privacy contact email before publishing this policy as final.</p>') +
        section('How enquiries work', '<p>When you use the project enquiry form in the default static configuration, your browser prepares a message locally for you to review and send through either WhatsApp or your own email app. No enquiry data is sent to a background server unless an enquiry endpoint is explicitly configured.</p><p>If you choose to continue on WhatsApp or email, the information you include is sent directly through that service and handled under the respective provider’s terms and privacy policy.</p>') +
        section('Cookies and analytics', '<p>The current website codebase does not load third-party advertising trackers or analytics scripts. Basic browser requests to the hosting provider may generate standard server logs (such as IP address, browser type and requested path) for security and uptime.</p>') +
        section('Contact for privacy questions', '<p>If you have questions about how your enquiry details are handled, email <a class="text-link" href="mailto:hikeintegratedagency@gmail.com">hikeintegratedagency@gmail.com</a>.</p>')
    }),
    save('insights', {
      title: 'Ideas for the next step', label: 'Insights', active: '/insights',
      intro: 'Practical notes on brand identity, websites and marketing, written to help you make the next decision clearer.',
      body: indexRows(guides.map(([id, page]) => ['/' + id + '/', page.title, page.intro]))
    }),
    ...guides.map(([id, page]) => save(id, { ...page, breadcrumbs: [['Home', '/'], ['Insights', '/insights/'], [page.title, '']] }))
  ]);
}
