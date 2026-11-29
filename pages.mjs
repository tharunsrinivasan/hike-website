import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { businessTypes, divisions, stages } from './divisions.mjs';

const pages = new URL('./pages/', import.meta.url);
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => value.replace(/[&<>"']/g, (character) => entities[character]);
const logo = '<a class="logo" href="../index.html" aria-label="HIKE home"><img src="../assets/mark.svg" alt="" width="27" height="27"><img class="logo-wordmark" src="../assets/hike-logo-preloader.svg" alt="" width="96" height="50"></a>';
const links = [['services', 'Services'], ['work', 'Work'], ['about', 'About'], ['approach', 'Approach'], ['insights', 'Insights']];
const linksHtml = (active) => links.map(([id, label]) =>
  '<a href="' + id + '.html"' + (id === active ? ' aria-current="page"' : '') + '>' + label + '</a>').join('');
const section = (title, body) => '<section class="detail-block"><h2>' + escape(title) + '</h2><div>' + body + '</div></section>';
const paragraph = (copy) => '<p>' + escape(copy) + '</p>';
const items = (entries) => '<ul>' + entries.map((entry) => '<li>' + escape(entry) + '</li>').join('') + '</ul>';
const contact = (division = '') => 'contact.html' + (division ? '?service=' + division : '') + '#contact';

const cases = [
  {
    id: 'hike', title: 'HIKE Field Notes', kind: 'In-house agency project', image: 'ridgeline-1024.webp',
    alt: 'Black-and-white alpine ridgeline', intro: 'HIKE’s own digital identity and agency website.',
    challenge: 'Explain a wide, integrated service offer clearly while giving people a sense of HIKE’s mountain-inspired identity.',
    strategy: 'Lead with the agency’s purpose, then invite visitors to explore capabilities, approach and work at their own pace.',
    direction: 'Alpine imagery, expressive lettering and an orange accent tie the digital experience to the idea of moving forward.',
    services: ['Visual Identity Systems', 'Website Strategy', 'Website Design', 'Website Development', 'Logo Animation'], execution: 'The site connects the opening wordmark, responsive imagery, service pages and an enquiry brief in one experience.'
  }
];

const articles = [
  {
    id: 'homepage', title: 'What should your homepage do first?', kind: 'Web strategy',
    intro: 'Give a new visitor one clear answer before you ask them to take the next step.',
    sections: [
      ['Start with the visitor’s question', 'For a service business, that question is often whether you solve the kind of problem they have. Try describing what you do in one sentence the visitor would actually use.'],
      ['Show where they can go next', 'Pair the opening with a relevant example and a way to go deeper. One link to the right service or project can be more useful than several competing buttons.'],
      ['Give it a quick test', 'Ask someone unfamiliar with the business to read the page and tell you what they think you offer and what they would do next. Where they pause is a useful starting point for revision.']
    ]
  },
  {
    id: 'identity', title: 'Designing an identity your team can use', kind: 'Brand identity',
    intro: 'Try your brand system on the things your team already makes.',
    sections: [
      ['Start with everyday work', 'A pitch slide, a social post and an email header can reveal where a system needs clearer type, colour or layout guidance.'],
      ['Make the rules tangible', 'Give the team editable templates and examples. Explain which elements are fixed and where people have room to adapt the work.'],
      ['Listen after handoff', 'Ask what took time, what people changed and where they needed a workaround. That feedback can make the system easier to use.']
    ]
  },
  {
    id: 'launch', title: 'Give your launch one clear message', kind: 'Marketing & growth',
    intro: 'A launch gets easier to plan when the team agrees on what people should remember.',
    sections: [
      ['Choose the audience and the action', 'Write down who the launch is for and what they should be able to do next. That choice helps you decide which channels and formats are worth producing.'],
      ['Carry the idea across channels', 'Give the website, social team and campaign team the same central idea. Adapt the length, examples and call to action to suit each place.'],
      ['Review the handoff', 'Walk through the journey from the first ad or post to the landing page. Check whether the promise stays clear and the next action is easy to take.']
    ]
  }
];

function layout({ title, label, intro, active, body, image, service, enquirySection }) {
  const photo = image ? '<figure class="detail-photo" data-media><img src="../assets/' + image.image +
    '" srcset="../assets/ridgeline-640.webp 640w, ../assets/ridgeline-1024.webp 1024w, ../assets/ridgeline-1536.webp 1536w" sizes="(max-width: 1480px) 100vw, 1480px" width="1536" height="1024" alt="' + escape(image.alt) + '" fetchpriority="high"></figure>' : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(intro)}">
  <meta name="theme-color" content="#f5f3ed">
  <script src="../theme.js"></script>
  <title>${escape(title)} | HIKE Integrated Creative Agency</title>
  <link rel="icon" href="../assets/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../site.css">
  <link rel="stylesheet" href="../agency.css">
  <link rel="stylesheet" href="../theme.css">
  ${enquirySection ? '<script src="../contact-config.js" defer></script>' : ''}
  <script src="../site.js" defer></script>
  <script src="../motion.js" defer></script>
</head>
<body class="detail-page">
  <a class="skip" href="#main">Skip to content</a>
  <header class="header" id="top"><div class="shell header-inner">
    ${logo}<button class="menu-toggle" type="button" aria-controls="main-nav" aria-expanded="false" hidden>Menu</button>
    <nav class="nav" id="main-nav" aria-label="Main navigation">${linksHtml(active)}<a class="button button-outline mobile-contact" href="${contact()}">Let’s talk</a></nav>
    <div class="header-actions">
      <details class="theme-control" hidden>
        <summary role="button" aria-expanded="false" aria-controls="theme-options" title="Change theme"><span class="theme-icon" aria-hidden="true"></span>Theme</summary>
        <div class="theme-options" id="theme-options" role="group" aria-label="Theme options"><button type="button" data-theme-choice="system">System</button><button type="button" data-theme-choice="light">Light</button><button type="button" data-theme-choice="dark">Dark</button></div>
      </details>
      <a class="button button-outline desktop-contact" href="${contact()}">Let’s talk</a>
    </div>
  </div></header>
  <main id="main">
    <div class="detail-hero shell">
      <p class="eyebrow"><span class="dash"></span>${escape(label)}</p>
      <h1 data-reveal>${escape(title)}</h1>
      <p>${escape(intro)}</p>
    </div>
    ${photo}
    ${enquirySection ?? '<div class="shell detail-content">' + body + '</div><div class="detail-cta"><div class="shell"><p>Every Step Forward Matters.</p><a class="button button-dark" href="' + contact(service) + '">Start a project</a></div></div>'}
  </main>
  <footer class="footer"><div class="shell footer-inner">${logo}<nav class="footer-nav" aria-label="Footer navigation">${linksHtml(active)}<a href="industries.html">Industries</a><a href="${contact()}">Contact</a></nav><a class="text-link" href="#top">Back to top</a></div></footer>
</body>
</html>`;
}

function indexRows(entries) {
  return '<div class="editorial-index">' + entries.map(([href, title, description]) =>
    '<a href="' + href + '"><strong>' + escape(title) + '</strong><span>' + escape(description) + '</span><b aria-hidden="true">↗</b></a>'
  ).join('') + '</div>';
}

export async function writePages() {
  await mkdir(pages, { recursive: true });
  // Retire the two concept routes generated by earlier versions of the site.
  await Promise.all(['work-offtrail.html', 'work-frequency.html'].map((name) => rm(new URL(name, pages), { force: true })));
  const homepage = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  const enquirySection = homepage.match(/<!-- Shared enquiry section: begin -->\s*([\s\S]+?)\s*<!-- Shared enquiry section: end -->/)?.[1];
  if (!enquirySection) throw new Error('The homepage enquiry section is missing.');
  const save = (id, content) => writeFile(new URL(id + '.html', pages), layout(content), 'utf8');
  await Promise.all([
    save('contact', { title: 'Let’s take the next step.', label: 'Contact HIKE',
      intro: 'Share a little about your business, your plans and what you need help with.', enquirySection }),
    save('services', { title: 'Six divisions. One creative partner.', label: 'Services', active: 'services',
      intro: 'Find the expertise you need at this stage of your journey. Bring in one division or connect several around a shared brief.',
      body: indexRows(divisions.map((division) => [division.id + '.html', division.title, division.intro])) }),
    ...divisions.map((division, index) => save(division.id, {
      title: division.title, label: 'Services / Division ' + String(index + 1).padStart(2, '0'), active: 'services', intro: division.intro, service: division.id,
      body: section('What we do', paragraph(division.description)) + section('What we help solve', items(division.problems)) +
        section('Capabilities', division.groups.map(([label, list]) => '<details class="capabilities" open><summary>' + escape(label) + '</summary>' + items(list.split('|')) + '</details>').join('')) +
        section('What you can expect', paragraph(division.deliverables)) + section('How we work', paragraph(division.process)) +
        (division.example ? section('Related work', '<p><a class="text-link" href="work-' + division.example[0] + '.html">' + escape(division.example[1]) + '</a> · ' + (division.example[0] === 'hike' ? 'In-house agency project' : 'Self-initiated concept') + '</p>') : section('Example application', paragraph(division.application))) +
        section('Frequently asked questions', division.faq.map(([question, answer]) => '<details class="capabilities"><summary>' + escape(question) + '</summary>' + paragraph(answer) + '</details>').join('')) +
        '<a class="text-link" href="services.html">All six divisions</a>'
    })),
    save('about', { title: 'Every business is on a journey.', label: 'About HIKE', active: 'about',
      intro: 'HIKE walks with them. We are an integrated creative agency for businesses at every stage.',
      body: section('Who we are', paragraph('HIKE brings brand strategy, creative design, digital experiences, marketing, advertising and content production under one roof. We work with startups, entrepreneurs, small businesses, growing companies, established brands and corporate organisations.')) +
        section('The idea behind HIKE', paragraph('A mountain is climbed one step at a time. We apply that idea to creative work by choosing a direction together, doing the work that matters now and learning from each step.')) +
        section('Our mission', paragraph('Help businesses express who they are, connect with their audiences and move towards their marketing and growth objectives.')) +
        section('Our vision', paragraph('Make it easier for businesses to grow with one creative partner who understands the brand as a whole.')) +
        section('How integration helps', paragraph('Strategy informs the identity. The identity shapes the website and content. Campaigns carry that same idea into the world. Working from one shared brief keeps those decisions connected and gives your team a clear partner throughout.')) +
        '<a class="text-link" href="approach.html">See how we work</a>' }),
    save('approach', { title: 'Every Step Forward Matters.', label: 'Our approach', active: 'approach',
      intro: 'We work from a shared brief and a sequence of decisions your team can follow.',
      body: stages.map(([title, copy], index) => section(String(index + 1).padStart(2, '0') + ' / ' + title, paragraph(copy))).join('') }),
    save('industries', { title: 'Different businesses. Different starting points.', label: 'Who we work with',
      intro: 'We work across industries. The right starting point depends on your business, your audience and what you want to achieve.',
      body: businessTypes.map(([title, copy]) => section(title, paragraph(copy))).join('') }),
    save('work', { title: 'Selected work', label: 'Portfolio', active: 'work',
      intro: 'Explore the thinking behind HIKE’s own digital identity and website.',
      body: '<div class="portfolio-index">' + cases.map((entry) => '<a class="portfolio-entry" href="work-' + entry.id + '.html"><span class="portfolio-media" data-media><img src="../assets/' + entry.image + '" width="1536" height="1024" alt="' + escape(entry.alt) + '" loading="lazy"></span><small>' + entry.kind + '</small><h2>' + entry.title + '</h2><p>' + entry.intro + '</p></a>').join('') + '</div>' }),
    ...cases.map((entry) => save('work-' + entry.id, { title: entry.title, label: entry.kind, active: 'work', intro: entry.intro, image: entry,
      body: section(entry.id === 'hike' ? 'The agency challenge' : 'The concept brief', paragraph(entry.challenge)) +
        section('Strategy', paragraph(entry.strategy)) + section('Creative direction', paragraph(entry.direction)) +
        section(entry.id === 'hike' ? 'Services delivered' : 'Disciplines explored', items(entry.services)) + section('Execution', paragraph(entry.execution)) +
        '<a class="text-link" href="work.html">Back to selected work</a>' })),
    save('insights', { title: 'Ideas for the next step.', label: 'Insights', active: 'insights',
      intro: 'Practical notes on branding, digital experiences and marketing from HIKE.',
      body: indexRows(articles.map((article) => ['insight-' + article.id + '.html', article.title, article.kind])) }),
    ...articles.map((article) => save('insight-' + article.id, { ...article, label: article.kind, active: 'insights',
      body: article.sections.map(([title, copy]) => section(title, paragraph(copy))).join('') + '<a class="text-link" href="insights.html">All insights</a>' }))
  ]);
}
