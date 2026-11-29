# HIKE website enquiries

Visitors fill out the form and choose Send enquiry. The server saves the request to SQLite before showing success. An admin signs in at /admin to read enquiries. Company email notifications are delivered from a persistent server queue when SMTP is configured.

## Run on this computer

Run these commands from the project directory.

```powershell
node build.mjs
python server.py
```

Open http://127.0.0.1:8765/ for the website and http://127.0.0.1:8765/admin for the inbox. A local admin password is generated in .hike-data/admin-password. Read that file on this computer to sign in. Enquiries and notification status are stored in .hike-data/enquiries.sqlite3. The data directory is excluded from Git and sits outside the public website.

The admin inbox shows the newest 500 enquiries. Earlier entries remain in the database. Local sign-ins expire after eight hours and are cleared when the server restarts.

## Email setup later

SMTP configuration is deferred at the owner’s request. Enquiries save to the admin inbox while mail delivery remains pending. When SMTP is configured and the server restarted, it will process the pending queue.

Set HIKE_SMTP_HOST, HIKE_SMTP_PORT, HIKE_SMTP_FROM, HIKE_SMTP_USER and HIKE_SMTP_PASSWORD in the server’s environment. Use a sender the mail provider permits. Port 587 uses STARTTLS and port 465 uses TLS. The public notification recipient defaults to tharunsrinivasan.hike@gmail.com and can be changed with HIKE_ENQUIRY_EMAIL. The visitor’s email becomes the reply-to address. Keep SMTP credentials out of browser files, Git and chat.

The worker retries mail failures with backoff. A crash after the provider accepts a message but before the database updates can produce a duplicate notification. The enquiry itself is protected from duplicate browser retries using a submission ID.

## Hosting this version

The enquiry system requires a Python server with a persistent disk. Deploy server.py and the built dist directory on a suitable server or container, set HIKE_BIND=0.0.0.0 and the hosting PORT, and place it behind an HTTPS reverse proxy. Set HIKE_HTTPS=true for secure admin cookies, HIKE_ADMIN_PASSWORD to a strong secret, and HIKE_DATA_DIR to a persistent directory outside dist. Back up that directory and restrict its filesystem permissions.

Use one application instance for this SQLite and mail-worker implementation. Static hosting alone will serve the visual site but cannot receive enquiries or run the admin inbox. A serverless host would require replacing the persistence and delivery layers with hosted equivalents.

Password login and enquiry endpoints have basic per-IP limits. The reverse proxy should preserve a deliberate IP/rate-limit configuration for public hosting. Validate actual inbox delivery and backup restoration before public launch.

## Verification

Local browser tests passed for form submission, database persistence, admin sign-in and sign-out, private database paths, invalid email rejection, and duplicate request retries. SMTP delivery credentials and real mailbox receipt remain pending configuration.
