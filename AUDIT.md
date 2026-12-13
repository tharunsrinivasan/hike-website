# HIKE website audit and launch report

The enquiry implementation has since changed to server-side submission and a password-protected admin inbox. See [ENQUIRIES.md](ENQUIRIES.md) for the current setup and verification. SMTP configuration was deferred by the owner. The email-handoff tests and behavior documented in this earlier audit describe the previous release.

## Current release status — 13 December 2026

The previous sections describe an earlier release and its local QA. The current `dist/` package was regenerated from the present source for `https://hike.company` using `.env.example`.

- The release adds page-specific canonical URLs with consistent trailing slashes, Open Graph and Twitter metadata, Organization/WebSite/WebPage/BreadcrumbList structured data, Service data on the six division pages, and Instagram profile links plus Organization `sameAs` data.
- A production-only Netlify configuration builds the static site and generates its XML sitemap and sitemap reference in `robots.txt`; deploy previews are marked `noindex`. The homepage now includes concise, visible question-and-answer content.
- Local SEO targeting is intentionally deferred. The site does not invent a business address, city, or service area. Once those details are approved, add matching Business Profile and on-site data.
- Work and Insights now have shareable index pages, a self-initiated HIKE case study, and three full articles. Homepage cards retain their preview dialog while linking to the complete page; direct URLs work without JavaScript.
- The static enquiry flow now prepares email or WhatsApp messages without posting to a missing API. Direct online submission is enabled only after a compatible endpoint is configured.
- The animated opening is short, plays on homepage entry, and respects reduced-motion preferences.
- The homepage, generated services page, case study, and article were visually reviewed locally. The build completed; the stored automated QA and Lighthouse reports were not rerun for this release.
- This session verified the production build artifacts, not the live domain or Search Console/Bing indexing. Confirm the Netlify production deploy, then inspect the public sitemap, canonicals, and crawl/indexing reports.

## 1. Website audit

Reviewed the content sources, generated HTML, theme and motion styles, JavaScript, contact configuration, build process, asset inventory, and the previous hosting manifest. The original 20 pages passed 60 route and viewport checks with no observed overflow, JavaScript errors, or failed requests. The significant gaps were the preloader waiting on offscreen images, a site-wide set of full-size image requests, a preview-only enquiry setup, handwritten navigation lettering, and a build without a custom error page, host security headers, or domain-aware indexing controls.

## 2. Improvements completed

- Kept the dependency-free stack, HIKE’s masthead and official positioning, the six divisions, and the existing page structure.
- Updated the portfolio in line with the launch content decision. It presents HIKE’s own site and three views of that in-house project. The two concept routes and their images are excluded from the static release.
- Used the same vector wordmark in the header, footer, hero and preloader. The navigation and favicon use the existing project mountain mark.
- Kept the enquiry form ready for a future backend endpoint, removed the brief-download and email-app flows, and retained the visible contact address and input guidance.
- Added a true 404 page and a clean build that removes stale output. The production package contains five public graphics, including three responsive WebP sizes.

## 3. Animation implementation

Preserved the split lettering, rotation, orange accent and homepage handoff. The revised opening runs for about 2.8 seconds, including the handoff. It waits only for the wordmark and hero image, with a bounded wait on slow or failed assets. Both palettes now extend through the services, photography, gallery, forms, dialogs and footer. Changes crossfade on browsers with View Transition support and take effect immediately with reduced motion. The ridgeline reveal, liquid hover, scroll lift, 3D flythrough, and rotating case-study gallery remain. The flythrough uses responsive crops of the ridge. The static alternatives and image-loading skeleton are still in place.

## 4. Functionality testing

The Playwright suite exercises internal links, route refresh and history, responsive navigation, service accordions, theme controls, preloader, liquid hover, scroll effects, gallery controls and touch, case dialog, image loading, enquiry validation and preselection, brief download, and 404 recovery. The browser requested a prefilled email to the confirmed Gmail address. A mock JSON endpoint demonstrated successful submission and the retry state after failure. Actual mail receipt requires sending from a configured mail app or testing a deployed delivery provider. [Functional results](reports/functional.json)

## 5. Responsive testing

The 18 content pages were exercised at 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 768 × 1024, 430 × 932, 390 × 844, 375 × 812, 360 × 800, 844 × 390, and 1024 × 600. This covers 198 route and viewport checks. The suite checks for visible primary headings and horizontal overflow. The 390 × 844 touch emulation exercises a real swipe event.

## 6. Performance results

Lighthouse 13.6.0 ran against the homepage over loopback HTTP in Chrome 158. These are lab measurements. The mobile run uses Lighthouse’s simulated throttling. Field INP and HTTPS/CDN behavior require a deployed site and real traffic.

| Build and preset | Performance | FCP | LCP | TBT | CLS | Transfer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original mobile | 75 | 1.4 s | 5.6 s | 180 ms | 0 | 1,170 KiB |
| Release preview mobile | 96 | 1.4 s | 2.6 s | 10 ms | 0 | 287 KiB |
| Original desktop | 96 | 0.3 s | 1.1 s | 10 ms | 0 | 1,170 KiB |
| Release preview desktop | 98 | 0.3 s | 0.8 s | 0 ms | 0 | 498 KiB |
| Indexable test mobile | 95 | 1.4 s | 2.6 s | 80 ms | 0 | 287 KiB |
| Indexable test desktop | 98 | 0.3 s | 0.8 s | 0 ms | 0 | 499 KiB |

Lighthouse still identified potential image-delivery and render-blocking CSS savings. Mobile LCP in the lab remains just above 2.5 seconds. Raw reports are available for the [original mobile](reports/lighthouse/baseline-mobile.json), [original desktop](reports/lighthouse/baseline-desktop.json), [preview mobile](reports/lighthouse/release-mobile.json), [preview desktop](reports/lighthouse/release-desktop.json), [indexable test mobile](reports/lighthouse/launch-test-mobile.json) and [indexable test desktop](reports/lighthouse/launch-test-desktop.json) runs.

## 7. SEO and accessibility

The build generates page-specific descriptions and titles, canonical URLs, Open Graph and sharing metadata, organisation structured data, and an 18-URL sitemap once the final origin is supplied and indexing is enabled. The indexable test used a reserved example domain and scored 100 for SEO in both Lighthouse presets. The current preview scored 66 because it is excluded from indexing and lacks a final canonical origin.

Lighthouse accessibility and best-practices scores were 100 for both release presets. All 72 axe scans across both themes on desktop and mobile returned zero violations. No JavaScript errors or failed HTTP responses were recorded in the route matrix. Keyboard, focus, form feedback, labels, reduced-motion and image alternatives were checked. Automated scans cover a subset of WCAG requirements. A manual assistive-technology review remains before making a formal conformance claim.

## 8. Hosting readiness

The release includes Netlify and Cloudflare Pages header rules and a Vercel configuration. It can also run on another static host that applies the equivalent rules. The loopback QA server uses the release content-security policy and custom 404 response. The build uses local assets, sets a limited connection policy, and sends the remaining security headers on compatible hosts. There are no frontend credentials or app dependencies. The actual host’s HTTPS certificate, redirects, caching, compression, and headers will need verification after deployment. [Deployment guide](DEPLOYMENT.md)

## 9. Remaining requirements

- Choose a host, register or connect the domain, verify HTTPS, and rebuild with the final canonical origin before enabling indexing.
- Provide a mail delivery endpoint if visitors should submit directly and trigger email notifications. The current release prepares the message in their mail app.
- Supply the full official logo lockup if available. The supplied raster has the wordmark and orange accent. The site uses its existing mountain mark and the traced vector, with the source raster retained in the project.
- Client case studies, testimonials, team and social details can be added when available. No optional marketing integrations were added.

## 10. Final deliverables

- [Local homepage](index.html) and project source in this directory.
- [Static release](dist/) and [zipped preview](HIKE-static-preview.zip).
- [Environment template](.env.example), generated host configuration, and [deployment instructions](DEPLOYMENT.md).
- [Reproducible browser checks](qa/site_checks.py), [functional results](reports/functional.json), and raw Lighthouse JSON files in `reports/lighthouse/`.

To rerun the browser checks, build with `node build.mjs` and run `python qa/site_checks.py --axe PATH_TO_AXE_MIN_JS --output reports/functional.json` with Python Playwright and Edge installed. The audit used Playwright 1.65.2 and axe-core 4.14.1.
