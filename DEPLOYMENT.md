# HIKE deployment guide

The enquiry flow now uses the Python server and persistent admin inbox described in [ENQUIRIES.md](ENQUIRIES.md). Use that deployment path for the current website. The static hosting instructions below cover the visual build. The earlier email-app handoff described below has been retired.

HIKE builds to static HTML, CSS, JavaScript and local assets. The current package is a preview release with search indexing disabled. It can be tested on a host before a public domain has been chosen.

## Build and preview

1. Use Node.js 22 or newer. The build was verified with Node.js 24.22.3. The site has no npm dependencies or framework installation step.
2. Run `node build.mjs` from the project directory. The build regenerates the detail pages and replaces the `dist/` folder with the publishable files.
3. To supply local build settings, copy `.env.example` to `.env`, update the public values, and run `node --env-file=.env build.mjs`. Set the same values in your host’s build environment if the host runs the build.
4. Preview `index.html` directly for an offline check. For an HTTP preview, run `python -m http.server 8765 --bind 127.0.0.1 --directory dist` and open `http://127.0.0.1:8765/` in your browser. The simple preview server serves the files. The QA harness also applies the release headers and 404 behavior.

| Build value | Purpose |
| --- | --- |
| `HIKE_SITE_ORIGIN` | The final HTTPS origin. Leave blank until you know your domain. |
| `HIKE_INDEXABLE` | Keep `false` for a preview. Set `true` when the HTTPS domain is ready for indexing. |
| `HIKE_ENQUIRY_EMAIL` | Public enquiry address. The current default is `tharunsrinivasan.hike@gmail.com`. |
| `HIKE_ENQUIRY_ENDPOINT` | Optional same-origin path or public HTTPS endpoint for direct delivery. Leave blank for email-app handoff. |

## Choose a host

**Netlify** is a straightforward choice for the static package. Upload the extracted `dist/` folder for a manual release. For a Git-based build, use `node build.mjs` as the build command and `dist` as the publish directory. The generated `_headers` file carries the security and cache rules. [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)

**Cloudflare Pages** can serve the same `dist/` directory via Direct Upload or a Git-based project with `node build.mjs` as the build command. It reads the generated `_headers` on static responses. The packaged `404.html` provides a missing-page experience. [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/)

**Vercel** can serve the files by using `dist/` as the static project root, together with the generated `dist/vercel.json`. Use the Other framework setting and select the directory containing `index.html` for output if prompted. Build locally again for each release, or adapt the generated headers into the existing Vercel project configuration if CI will build from source. [Vercel project configuration](https://vercel.com/docs/project-configuration)

For another static server, upload the contents of `dist/` to the document root. Configure its equivalent of `_headers`, leave nested `.html` paths addressable, and serve `404.html` with status 404 for missing pages. The site does not require a single-page-app rewrite.

## Connect a domain and HTTPS

1. Add the domain to your hosting project. Choose the canonical address, such as your apex domain or its `www` version.
2. At your DNS provider, add the exact records or nameservers shown by the host. Configure the alternate hostname to redirect to your canonical address.
3. Wait for domain verification and certificate provisioning. Confirm both HTTP and the alternate hostname redirect to the correct HTTPS address. Verify the certificate and response headers on the canonical hostname. [Netlify domains](https://docs.netlify.com/manage/domains/configure-domains/bring-a-domain-to-netlify/) · [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Vercel custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
4. Set `HIKE_SITE_ORIGIN` to that HTTPS origin and set `HIKE_INDEXABLE=true`. Rebuild and publish again. Check that `/robots.txt` references `/sitemap.xml`, canonical links match the domain, and the response no longer sends the preview `X-Robots-Tag`. Submit the sitemap in Search Console only if you choose to set it up.
5. Open the homepage, a nested service page and a missing path on the real domain. Refresh the nested page, test an enquiry, and verify expected security headers and the 404 status.

## Enquiries and direct delivery

The current form prepares a message addressed to HIKE and opens the visitor’s mail app. The visitor sends it from that app. They can also download their brief or use the visible address directly. No mail service or database is required for this mode.

For automatic delivery, first provision a server-side endpoint. Accept JSON over HTTPS with `name`, `email`, `business`, `service`, `serviceName` and `project`. Validate lengths, email and service on the server, limit request size, apply rate limiting and spam controls, and define retention before collecting submissions. Send mail using a verified sender and use the visitor’s address as reply-to. Return 2xx after accepting the enquiry for delivery. Keep mail credentials in server-side environment settings. A cross-origin endpoint must allow the final HIKE origin and support preflight for JSON POST. The build allows only the configured origin in the site’s connection policy.

Update `HIKE_ENQUIRY_ENDPOINT` and the public recipient at build time where applicable. Test an accepted submission, a rejected submission and actual receipt at the configured mailbox on the deployed domain.

## Review before public launch

- Use an authenticated preview if the site needs confidentiality. Search indexing controls govern discoverability.
- Review the published email and logo. Supply the original complete brand lockup and favicon source if the existing project artwork should be replaced.
- Verify HTTPS redirection, delivery if configured, and page rendering on the chosen host. See the [local audit report](AUDIT.md).
