# HIKE website enquiries

The contact flow asks for a name, business, service and short project brief, then offers two ways to continue.

- **WhatsApp:** opens a `wa.me` chat with HIKE and a prepared message containing the answers. The visitor reviews it and taps Send in WhatsApp. This is click-to-chat; it does not send messages through Meta's Cloud API.
- **Email on a static deployment:** opens the visitor's mail app with the project details prepared. Nothing is sent until the visitor reviews and sends the message.
- **Email with the bundled API:** when `HIKE_ENQUIRY_ENDPOINT=/api/enquiries` and `server.py` is deployed on the same origin, the form asks for an email address and phone number, then posts the enquiry. The server validates and stores it in the private SQLite inbox and sends a notification through SMTP when configured.

The endpoint is blank by default so a static deployment does not send submissions to a missing API. Set `HIKE_ENQUIRY_ENDPOINT=/api/enquiries` only when `server.py` or a compatible API is deployed at that path. Keep email and SMTP credentials on the server, never in `contact-config.js`, browser JavaScript, Git or public build files.

## Configuration

- `HIKE_WHATSAPP_NUMBER`: public WhatsApp number in international format, digits only. The current default is India's `919488328099`.
- `HIKE_ENQUIRY_EMAIL`: destination inbox. Defaults to `tharunsrinivasan.hike@gmail.com`.
- `HIKE_ENQUIRY_ENDPOINT`: optional same-origin or HTTPS API endpoint. Leave blank for static hosting.
- `HIKE_SMTP_HOST`, `HIKE_SMTP_PORT`, `HIKE_SMTP_USER`, `HIKE_SMTP_PASSWORD` and `HIKE_SMTP_FROM`: server-only SMTP settings. Use a verified sender address. Port 465 uses implicit TLS; other ports use STARTTLS.

The API accepts `name`, `email`, `phone`, `business`, `service` and `project`. It limits input lengths, validates the address, service and phone number, rate-limits submissions, and accepts an idempotency key. The admin inbox is available at `/admin`; configure `HIKE_ADMIN_PASSWORD` before exposing it publicly. Submissions are retained in the server's `.hike-data/enquiries.sqlite3` database.

Configure SMTP before promising email notifications. Without SMTP, API submissions remain available in the admin inbox and the site reports that email notifications are not configured.
