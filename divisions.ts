export interface Division {
  id: string;
  title: string;
  intro: string;
  description: string;
  problems: string[];
  groups: [string, string][];
  deliverables: string;
  process: string;
  application?: string;
  example?: [string, string];
  faq: [string, string][];
}

export interface DivisionTaxonomy {
  division: string;
  serviceAreas: { name: string; services: string[] }[];
}

export type Stage = [title: string, copy: string];
export type BusinessType = [title: string, copy: string];

export const divisions: Division[] = [
  {
    id: 'branding-strategy', title: 'Branding & Strategy',
    intro: 'Build a brand with purpose, personality and direction.',
    description: 'We help you understand where you stand, what makes you distinctive and how to communicate it. That direction becomes a brand your team can use in everyday decisions.',
    problems: ['People struggle to explain what makes your business different.', 'Your identity no longer reflects the company you have become.', 'Teams need a shared direction before a launch or rebrand.'],
    groups: [
      ['Research & positioning', 'Brand Strategy|Brand Positioning|Brand Research|Competitor Research|Target Audience Research|Brand Audits'],
      ['Language & personality', 'Brand Naming|Brand Personality|Brand Messaging|Tagline & Slogan Development|Brand Storytelling'],
      ['Identity & renewal', 'Logo Design|Brand Identity Development|Visual Identity Systems|Brand Guidelines|Rebranding|Brand Architecture']
    ],
    deliverables: 'Depending on the brief, you might receive a positioning and messaging guide, a visual identity system, a brand architecture or practical rollout guidelines.',
    process: 'We listen to your team, review your market and agree on the position the brand should own. Then we develop the language and visual system together and prepare it for rollout.',
    application: 'When a business is ready to refresh its identity, turn the new positioning into visual guidelines and language the team can use consistently.',
    faq: [['Can we start with strategy alone?', 'Yes. Research, positioning or a brand audit can each be scoped as a first step.'], ['Can you work with our existing identity?', 'Yes. We can assess what still serves the business and build on it, or scope a rebrand if the brief calls for one.']]
  },
  {
    id: 'creative-design', title: 'Creative & Design',
    intro: 'Turn ideas into visual communication people can understand and remember.',
    description: 'We design the things people see, hold and use when they meet your brand. Creative direction connects those details across print, digital and physical spaces.',
    problems: ['Materials look inconsistent across teams and channels.', 'Complex information needs a clearer visual structure.', 'A product, presentation or event needs a system its audience can recognise.'],
    groups: [
      ['Corporate & editorial', 'Graphic Design|Corporate Identity Design|Business Cards and Stationery|Company Profiles|Corporate Presentations|Brochures and Catalogues|Flyers and Pamphlets|Posters and Banners|Editorial Design|Presentation Templates|Annual Reports'],
      ['Products & spaces', 'Packaging Design|Product Label Design|Menu Design|Exhibition Graphics|Signage and Wayfinding|Merchandise Design'],
      ['Visual communication', 'Infographics|Illustrations|Icon Design|Social Media Creatives|Digital Ad Creatives|Creative Direction|Art Direction']
    ],
    deliverables: 'A design system or art direction, plus the artwork, templates or production files agreed for your project.',
    process: 'We establish the audience and production constraints, develop a visual direction, then test it on the formats you actually need before final handoff.',
    application: 'For a product launch, apply the same art direction to packaging, a sales presentation and digital campaign artwork.',
    faq: [['Can you design within our brand guidelines?', 'Yes. Share the system and examples you already use, and we can design within it.'], ['Can we start with one piece?', 'Yes. A single presentation, packaging design or campaign asset can be scoped as its own project.']]
  },
  {
    id: 'digital-web', title: 'Digital & Web',
    intro: 'Create digital experiences that connect businesses with people.',
    description: 'We bring together website strategy, design and development so people can understand your offer and get where they need to go.',
    problems: ['Visitors struggle to find the right information or take the next step.', 'Your site is hard to maintain or use on mobile.', 'A new offer needs a dedicated digital experience.'],
    groups: [
      ['Strategy & design', 'Website Strategy|Website Design|UI Design|UX Design|Responsive Web Design|Website Redesign'],
      ['Build & platforms', 'Website Development|Corporate Websites|E-commerce Websites|Portfolio Websites|Landing Pages|WordPress Development|Shopify Development|Custom Web Applications'],
      ['Improve & maintain', 'Website Maintenance|Website Optimisation|Website SEO|Website Analytics']
    ],
    deliverables: 'A sitemap, interface designs, a responsive website or application, and any maintenance, search or analytics setup agreed in the scope.',
    process: 'We define what visitors need to do, map the experience, design and build it, then test the key paths on different devices before launch.',
    example: ['hike', 'HIKE Field Notes'],
    faq: [['Can you redesign a site we already have?', 'Yes. We start by reviewing what works, what visitors struggle with and what the business needs the website to do next.'], ['How do we choose a platform?', 'We consider your content, commerce needs, integrations and who will maintain the site. The choice follows the brief.']]
  },
  {
    id: 'marketing-growth', title: 'Marketing & Growth',
    intro: 'Reach the right audience with clear, measurable marketing objectives.',
    description: 'We connect audience, message, creative and channels, then use what you learn to make better decisions about the next campaign.',
    problems: ['Campaigns are running without a shared objective or measurement plan.', 'Your audience is hard to reach or leads stall before converting.', 'Your team needs a clear launch, acquisition or retention strategy.'],
    groups: [
      ['Strategy & acquisition', 'Marketing Strategy|Digital Marketing|Go-to-Market Strategy|Customer Acquisition Strategy|Customer Retention Strategy|Marketing Funnel Development|CRM Strategy|Lead Generation'],
      ['Search & paid media', 'Search Engine Optimisation (SEO)|Local SEO|Search Engine Marketing (SEM)|Google Ads|Meta Ads|Facebook Advertising|Instagram Advertising|LinkedIn Advertising|YouTube Advertising'],
      ['Channels & optimisation', 'Email Marketing|WhatsApp Marketing|SMS Marketing|Content Marketing|Influencer Marketing|Affiliate Marketing|Conversion Rate Optimisation|Marketing Automation|Marketing Analytics|Performance Reporting']
    ],
    deliverables: 'A marketing or channel plan, campaign approach, reporting framework or prioritised list of improvements, based on what the project needs.',
    process: 'We agree on the objective and how to measure it, choose the channels and messages, then review performance and adjust the plan.',
    application: 'For a new offer, connect the campaign message, landing page and enquiry reporting so your team can see which channels bring people through.',
    faq: [['Can we start with a single channel?', 'Yes. We can scope one channel around a clear objective and connect it to the rest of your marketing as needed.'], ['How do you define success?', 'We agree on the relevant measures and available data at the start, then report against those measures.']]
  },
  {
    id: 'social-content', title: 'Social Media & Content',
    intro: 'Create content, build communities and communicate with a consistent voice.',
    description: 'We connect editorial planning, channel management, photography and production so your audience hears from the same brand wherever they find you.',
    problems: ['Social content is difficult to plan and publish consistently.', 'The brand needs better photography, film or short-form content.', 'Different channels sound and look like different businesses.'],
    groups: [
      ['Social strategy & management', 'Social Media Strategy|Instagram Management|Facebook Management|LinkedIn Management|YouTube Channel Management|Pinterest Management|Content Calendar Development|Community Management|Comment and Message Management|Social Media Advertising|Influencer Collaborations|Account Growth Strategy|Social Media Reporting'],
      ['Creative & editorial', 'Social Media Post Design|Carousel Design|Reels Creation|Short-Form Video Editing|Caption Writing|Hashtag Research|Creative Copywriting'],
      ['Photography', 'Product Photography|Corporate Photography|Fashion Photography|Food Photography|Lifestyle Photography|Event Photography'],
      ['Film & motion', 'Corporate Videos|Brand Films|Company Introduction Videos|Product Videos|Promotional Videos|Advertisement Films|Explainer Videos|Event Videography|Video Editing|Motion Graphics|2D Animation|3D Animation|Logo Animation|Video Advertisements']
    ],
    deliverables: 'An editorial plan, channel assets, photography, films, edits or motion files, with the formats and usage agreed for your project.',
    process: 'We agree on the audience, formats and publishing needs, plan production, then review the work in context before delivery or ongoing management.',
    application: 'For a product launch, plan photography, short-form edits and captions together so one brief supports several channels.',
    faq: [['Can you produce content for our team to publish?', 'Yes. Production and channel management can be scoped together or separately.'], ['Can we make assets for several channels from one brief?', 'Yes. We plan the formats and uses before production so the work can travel across the right channels.']]
  },
  {
    id: 'advertising-experiences', title: 'Advertising & Brand Experiences',
    intro: 'Take your brand beyond screens and make the experience count.',
    description: 'We connect campaign ideas with the media, places and moments where people encounter a brand, from a launch to a shop floor or an exhibition.',
    problems: ['A launch needs a campaign that works across different places and channels.', 'Physical brand materials feel disconnected from the wider identity.', 'A public-facing campaign needs a clearer message and media plan.'],
    groups: [
      ['Campaigns & media', 'Advertising Strategy|Advertising Campaigns|Creative Campaign Development|Media Planning|Media Buying|Print Advertising|Newspaper Advertising|Magazine Advertising|Outdoor Advertising|Billboard Advertising|Transit Advertising|Radio Advertising|Television Advertising|Digital Advertising|Programmatic Advertising|Paid Social Campaigns'],
      ['Public relations', 'Public Relations|Press Releases|Media Relations|Brand Reputation Management'],
      ['Live & physical experiences', 'Product Launch Events|Brand Activations|Experiential Marketing|Event Branding|Exhibition Stall Design|Trade Show Branding|Retail Branding|Store Branding|Office Branding|Event Backdrops|Product Displays|Point-of-Sale Materials|Corporate Gifting|Promotional Products|Vehicle Branding|Environmental Graphics']
    ],
    deliverables: 'A campaign concept, media or communication plan, creative assets or branded environment designs, according to the brief.',
    process: 'We start with the audience and where the encounter happens, develop the campaign idea, then adapt the work to its media and production requirements.',
    application: 'For an exhibition, carry one idea from the invitation and event signage through to the stand and follow-up materials.',
    faq: [['Can we plan a launch across digital and physical channels?', 'Yes. We can scope the campaign, content and physical touchpoints around the same launch objective.'], ['Can we work with our existing media or production partners?', 'Yes. We agree on responsibilities and file requirements at the start so the work can move smoothly between teams.']]
  }
];

// A reusable hierarchy for navigation and division pages: division → service area → service.
export const divisionTaxonomies: DivisionTaxonomy[] = divisions.map(({ title, groups }) => ({
  division: title,
  serviceAreas: groups.map(([name, services]) => ({ name, services: services.split('|') }))
}));

export const stages: Stage[] = [
  ['Discover', 'Listen, ask questions and understand the business, audience and challenge.'],
  ['Strategise', 'Choose a direction, agree on the priorities and define what progress should look like.'],
  ['Create', 'Explore ideas and test how they work in the places people will encounter them.'],
  ['Execute', 'Produce, launch and hand off the work so your team can use it with confidence.'],
  ['Grow', 'Review what happened, learn from the evidence and decide what to improve next.']
];

export const businessTypes: BusinessType[] = [
  ['Startups & entrepreneurs', 'Establish your identity, explain your offer and plan how to introduce it to the market.'],
  ['Small businesses', 'Make it easier for people to find you, understand your value and become customers.'],
  ['Growing businesses', 'Connect your brand, website and campaigns as you expand into new markets or channels.'],
  ['Established brands & corporate organisations', 'Refresh the brand, strengthen communications or bring consistency to work across teams.'],
  ['Product, service & personal brands', 'Build a story people can understand and carry it through the experiences that matter to them.']
];
