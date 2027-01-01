# HIKE deployment guide

The website is a static front end with an optional bundled Python enquiry service. See [ENQUIRIES.md](ENQUIRIES.md) for WhatsApp and email configuration.

HIKE builds to static HTML, CSS, JavaScript and local assets. The production domain is `https://hike.company`; the example production environment enables indexing for that domain.

## Build and preview

1. Use Node.js 24. The build is dependency-free and does not require `npm install`.
2. Run `node --experimental-strip-types build.ts` from the project directory. The build generates the detail pages and publishable files under `dist/`.
3. For production, copy `.env.example` to `.env` and run `node --env-file=.env --experimental-strip-types build.ts`. It generates canonical URLs, social sharing metadata, structured data, `robots.txt` and `sitemap.xml` for `hike.company`.
4. For a private local preview, use `HIKE_SITE_ORIGIN=` and `HIKE_INDEXABLE=false`. Do not publish a preview configured for indexing.
5. Preview `index.html` directly for an offline check. For an HTTP preview, run `python server.py` (or `python -m http.server 8765 --bind 127.0.0.1 --directory dist`) and open `http://127.0.0.1:8765/` in your browser. `server.py` also provides the enquiry API, `/admin` inbox, security headers, and custom 404 responses.

| Build value | Purpose |
| --- | --- |
| `HIKE_SITE_ORIGIN` | Final HTTPS origin. The production example uses `https://hike.company`. |
| `HIKE_INDEXABLE` | `true` for the public domain; use `false` for private previews. Netlify production is configured to generate the sitemap; branch and deploy previews are noindex. |
| `HIKE_ENQUIRY_EMAIL` | Public enquiry address. The current default is `tharunsrinivasan.hike@gmail.com`. |
| `HIKE_ENQUIRY_ENDPOINT` | Leave blank for a static host; email and WhatsApp open with a prepared message. Set `/api/enquiries` only when the same-origin server or API is deployed and available. |
| `HIKE_WHATSAPP_NUMBER` | Public WhatsApp number with country code, digits only. Defaults to `919150519960`. |

## Search and AI discovery

- Production builds generate `sitemap.xml` from the published page routes and place its URL in `robots.txt`. Deploy previews remain `noindex`.
- Each indexable page gets a canonical URL, social sharing metadata, and Organization, WebSite, WebPage and breadcrumb data. Division pages also identify their matching Service. The homepage and service pages expose readable answers in the HTML; no special AI-only markup is required.
- The Instagram profile is linked from page footers and represented as an official Organization social profile.
- After production deploy, verify `hike.company` in Google Search Console and Bing Webmaster Tools, submit `/sitemap.xml`, inspect a service URL, and monitor crawl/indexing reports. Search engines decide when and where pages appear.
- Local SEO is currently deferred. Add only the owner-confirmed public address or service area consistently to the site and any eligible business listings; do not publish placeholder location details.

## Choose a host

**Netlify** is configured in `netlify.toml`: repository root base, Node 24, `node --experimental-strip-types build.ts` build command, and `dist` publish directory. Production builds use `https://hike.company` and generate an indexable sitemap; deploy previews stay noindex. No Netlify Function is required for the static email/WhatsApp contact flow. The generated `_headers` file carries security and cache rules. [Netlify build configuration](https://docs.netlify.com/build/configure-builds/overview/) · [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)

**Cloudflare Pages** can serve the same `dist/` directory via Direct Upload or a Git-based project with `node build.ts` as the build command. It reads the generated `_headers` on static responses. The packaged `404.html` provides a missing-page experience. [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/)

**Vercel** can serve the files by using `dist/` as the static project root, together with the generated `dist/vercel.json`. Use the Other framework setting and select the directory containing `index.html` for output if prompted. Build locally again for each release, or adapt the generated headers into the existing Vercel project configuration if CI will build from source. [Vercel project configuration](https://vercel.com/docs/project-configuration)

For another static server, upload the contents of `dist/` to the document root. Configure its equivalent of `_headers`, leave nested index pages addressable, and serve `404.html` with status 404 for missing pages. The site does not require a single-page-app rewrite. A static host does not run `server.py`; keep the enquiry endpoint blank unless a compatible API is deployed.

## Connect a domain and HTTPS

1. Add the domain to your hosting project. Choose the canonical address, such as your apex domain or its `www` version.
2. At your DNS provider, add the exact records or nameservers shown by the host. Configure the alternate hostname to redirect to your canonical address.
3. Wait for domain verification and certificate provisioning. Confirm both HTTP and the alternate hostname redirect to the correct HTTPS address. Verify the certificate and response headers on the canonical hostname. [Netlify domains](https://docs.netlify.com/manage/domains/configure-domains/bring-a-domain-to-netlify/) · [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Vercel custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
4. Confirm `HIKE_SITE_ORIGIN` is the canonical HTTPS origin and `HIKE_INDEXABLE=true` for production. Check that `/robots.txt` references `/sitemap.xml`, sitemap URLs match canonical links, and production responses do not send the preview `X-Robots-Tag`. Submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools after verifying domain ownership.
a5. Open the homepage, a nested service page and a missing path on the real domain. Refresh the nested page, test an enquiry, and verify expected security headers and the 404 status.

## Enquiries and direct delivery

The contact flow builds a WhatsApp message from the project answers, or collects email and phone details for delivery to HIKE.

The bundled `server.py` validates and stores enquiries, then sends email notifications through SMTP when configured. Set `HIKE_SMTP_HOST`, `HIKE_SMTP_PORT`, `HIKE_SMTP_USER`, `HIKE_SMTP_PASSWORD` and `HIKE_SMTP_FROM` in the server environment. Static hosts need an API that accepts `name`, `email`, `phone`, `business`, `service` and `project`; set `HIKE_ENQUIRY_ENDPOINT` at build time. Keep mail credentials server-side. WhatsApp uses a prefilled `wa.me` link; visitors review and send the message in WhatsApp.

Configure SMTP before relying on direct inbox delivery. Without SMTP, submissions are retained in the private `/admin` inbox.
## Review before public launch

- Use an authenticated preview if the site needs confidentiality. Search indexing controls govern discoverability.
- Review the published email and logo. Supply the original complete brand lockup and favicon source if the existing project artwork should be replaced.
- Verify HTTPS redirection, delivery if configured, and page rendering on the chosen host. See the [local audit report](AUDIT.md).
