# HIKE website enquiries

The website currently shows the enquiry form and its **Send enquiry** button, but submission is inactive while no backend endpoint is configured. The browser does not download a brief, open a prepared email, transmit the form, or store its contents.

The button is enabled automatically when `HIKE_ENQUIRY_ENDPOINT` is set during the production build. The browser then sends a JSON `POST` request containing `name`, `email`, `business`, `service` and `project`. It also supplies an idempotency key so the future backend can prevent duplicate submissions.

## Backend connection later

The future backend should validate every field, limit request size, apply rate limiting and spam protection, and store the enquiry in its database before returning a successful response. After persistence succeeds, it can trigger an internal email notification to HIKE using a server-side mail provider. The visitor’s address should be used as the reply-to address.

Keep database and mail credentials on the server. Never put them in `contact-config.js`, browser JavaScript, Git or public build files.

Configure the final endpoint with `HIKE_ENQUIRY_ENDPOINT`, rebuild the site, and test accepted, rejected and duplicate submissions. Confirm both database persistence and actual mailbox delivery before enabling the form publicly.

The bundled `server.py` remains available as development reference code. It is not connected by the default website build.
