"""HIKE local and single-instance production server. Requires Python 3.12+."""
import hashlib
import hmac
import json
import os
import re
import secrets
import smtplib
import sqlite3
import ssl
import threading
import time
from email.message import EmailMessage
from http import cookies
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("HIKE_DATA_DIR") or ROOT / ".hike-data").resolve()
if DATA == ROOT / "dist" or ROOT / "dist" in DATA.parents:
    raise RuntimeError("HIKE_DATA_DIR must be outside the public dist directory.")
DATA.mkdir(parents=True, exist_ok=True)
DATABASE = DATA / "enquiries.sqlite3"
PASSWORD = os.environ.get("HIKE_ADMIN_PASSWORD", "")
if not PASSWORD:
    password_file = DATA / "admin-password"
    if not password_file.exists():
        password_file.write_text(secrets.token_urlsafe(24), encoding="utf-8")
        try:
            password_file.chmod(0o600)
        except OSError:
            pass
    PASSWORD = password_file.read_text(encoding="utf-8").strip()
SECURE = os.environ.get("HIKE_HTTPS", "false") == "true"
RECIPIENT = os.environ.get("HIKE_ENQUIRY_EMAIL", "tharunsrinivasan.hike@gmail.com")
SESSIONS = {}
LOCK = threading.Lock()
RATE = {}
SERVICES = {"branding-strategy", "creative-design", "digital-web", "marketing-growth",
            "social-content", "advertising-experiences"}
SERVICE_LABELS = {"branding-strategy": "Branding & Strategy", "creative-design": "Creative & Design",
                  "digital-web": "Digital & Web", "marketing-growth": "Marketing & Growth",
                  "social-content": "Social Media & Content",
                  "advertising-experiences": "Advertising & Brand Experiences"}

def db():
    connection = sqlite3.connect(DATABASE, timeout=15)
    connection.row_factory = sqlite3.Row
    return connection


with db() as connection:
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute("""CREATE TABLE IF NOT EXISTS enquiries (
        id TEXT PRIMARY KEY, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', business TEXT NOT NULL,
        service TEXT NOT NULL, project TEXT NOT NULL, notification TEXT NOT NULL DEFAULT 'pending',
        attempts INTEGER NOT NULL DEFAULT 0, retry_at REAL NOT NULL DEFAULT 0)""")
    columns = {row["name"] for row in connection.execute("PRAGMA table_info(enquiries)")}
    if "phone" not in columns:
        connection.execute("ALTER TABLE enquiries ADD COLUMN phone TEXT NOT NULL DEFAULT ''")


def notify():
    while True:
        if os.environ.get("HIKE_SMTP_HOST") and os.environ.get("HIKE_SMTP_FROM"):
            with db() as connection:
                row = connection.execute(
                    "SELECT * FROM enquiries WHERE notification='pending' AND retry_at<=? ORDER BY created LIMIT 1",
                    (time.time(),)).fetchone()
            if row:
                try:
                    message = EmailMessage()
                    message["From"] = os.environ["HIKE_SMTP_FROM"]
                    message["To"] = RECIPIENT
                    message["Reply-To"] = row["email"]
                    message["Subject"] = "New HIKE website enquiry"
                    message["Message-ID"] = "<" + row["id"] + "@hike-website.local>"
                    message.set_content("\n".join([row["name"], row["email"], row["phone"], row["business"],
                                                   ", ".join(SERVICE_LABELS.get(item, item) for item in row["service"].split(",")), "", row["project"]]))
                    port = int(os.environ.get("HIKE_SMTP_PORT", "587"))
                    if port == 465:
                        smtp = smtplib.SMTP_SSL(os.environ["HIKE_SMTP_HOST"], port, context=ssl.create_default_context(), timeout=20)
                    else:
                        smtp = smtplib.SMTP(os.environ["HIKE_SMTP_HOST"], port, timeout=20)
                        smtp.starttls(context=ssl.create_default_context())
                    with smtp:
                        if os.environ.get("HIKE_SMTP_USER"):
                            smtp.login(os.environ["HIKE_SMTP_USER"], os.environ["HIKE_SMTP_PASSWORD"])
                        smtp.send_message(message)
                    with db() as connection:
                        connection.execute("UPDATE enquiries SET notification='sent', attempts=attempts+1 WHERE id=?", (row["id"],))
                except Exception:
                    # Keep the enquiry durable and retry delivery without exposing provider credentials.
                    with db() as connection:
                        connection.execute("UPDATE enquiries SET attempts=attempts+1, retry_at=? WHERE id=?",
                                           (time.time() + min(3600, 30 * 2 ** min(row["attempts"], 7)), row["id"]))
        time.sleep(3)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT / "dist", **kwargs)

    def log_message(self, format, *args):
        # Avoid query strings and submitted personal details in application logs.
        pass

    def guess_type(self, path):
        content_type = super().guess_type(path)
        if content_type.startswith("text/") or content_type in ("application/javascript", "application/json"):
            return content_type + "; charset=utf-8"
        return content_type

    def end_headers(self):
        path = urlsplit(self.path).path
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        if path.startswith("/api/") or path in ("/admin", "/admin.html"):
            self.send_header("Cache-Control", "no-store")
        elif path.startswith("/assets/"):
            self.send_header("Cache-Control", "public, max-age=86400")
        else:
            self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        not_found = ROOT / "dist" / "404.html"
        if code != 404 or not not_found.is_file():
            return super().send_error(code, message, explain)
        body = not_found.read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def json(self, status, data, cookie=None):
        payload = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(payload)

    def session(self):
        jar = cookies.SimpleCookie()
        try:
            jar.load(self.headers.get("Cookie", ""))
            token = jar["hike_admin"].value
        except (KeyError, cookies.CookieError):
            return False
        with LOCK:
            return SESSIONS.get(token, 0) > time.time()

    def same_origin(self):
        origin = self.headers.get("Origin")
        return not origin or urlsplit(origin).netloc == self.headers.get("Host")

    def limited(self, action, count, period):
        key = (self.client_address[0], action)
        now = time.time()
        with LOCK:
            for old in list(RATE):
                if not RATE[old] or RATE[old][-1] < now - 3600:
                    del RATE[old]
            recent = [stamp for stamp in RATE.get(key, []) if stamp > now - period]
            if len(recent) >= count:
                return True
            RATE[key] = recent + [now]
        return False

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/admin/enquiries":
            if not self.session():
                return self.json(401, {"error": "Sign in required."})
            with db() as connection:
                rows = connection.execute("SELECT * FROM enquiries ORDER BY created DESC, rowid DESC LIMIT 500").fetchall()
            return self.json(200, {"enquiries": [dict(row) for row in rows],
                                   "emailConfigured": bool(os.environ.get("HIKE_SMTP_HOST") and os.environ.get("HIKE_SMTP_FROM"))})
        if path.startswith("/api/"):
            return self.json(404, {"error": "Not found."})
        if path in ("/admin", "/admin/"):
            self.path = "/admin.html"
        elif not path.endswith("/") and "." not in Path(path).name:
            slug = path.lstrip("/")
            index_candidate = (ROOT / "dist" / slug / "index.html").resolve()
            html_candidate = (ROOT / "dist" / (slug + ".html")).resolve()
            dist_root = (ROOT / "dist").resolve()
            if dist_root in index_candidate.parents and index_candidate.is_file():
                self.path = "/" + slug + "/index.html"
            elif dist_root in html_candidate.parents and html_candidate.is_file():
                self.path = "/" + slug + ".html"
        super().do_GET()

    def do_POST(self):
        if not self.same_origin():
            return self.json(403, {"error": "Origin rejected."})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size <= 0 or size > 16384 or self.headers.get_content_type() != "application/json":
                return self.json(400, {"error": "Invalid request."})
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.json(400, {"error": "Invalid request."})
        path = urlsplit(self.path).path
        if path == "/api/admin/login":
            if self.limited("login", 8, 900):
                return self.json(429, {"error": "Try again later."})
            candidate = payload.get("password", "")
            if not isinstance(candidate, str) or not hmac.compare_digest(hashlib.sha256(candidate.encode()).digest(), hashlib.sha256(PASSWORD.encode()).digest()):
                return self.json(401, {"error": "Incorrect password."})
            token = secrets.token_urlsafe(32)
            with LOCK:
                for old, expires in list(SESSIONS.items()):
                    if expires < time.time():
                        del SESSIONS[old]
                SESSIONS[token] = time.time() + 28800
            cookie = "hike_admin=" + token + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800"
            return self.json(200, {"ok": True}, cookie + ("; Secure" if SECURE else ""))
        if path == "/api/admin/logout":
            jar = cookies.SimpleCookie(self.headers.get("Cookie", ""))
            if "hike_admin" in jar:
                with LOCK:
                    SESSIONS.pop(jar["hike_admin"].value, None)
            return self.json(200, {"ok": True}, "hike_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
        if path != "/api/enquiries":
            return self.json(404, {"error": "Not found."})
        fields = {"name": 100, "email": 254, "phone": 24, "business": 150, "service": 128, "project": 1000}
        data = {}
        for key, length in fields.items():
            value = payload.get(key)
            if not isinstance(value, str) or not value.strip() or len(value) > length:
                return self.json(400, {"error": "Please complete all fields."})
            data[key] = value.strip()
        address = data["email"]
        digits = re.sub(r"\D", "", data["phone"])
        selected_services = data["service"].split(",")
        if (address.count("@") != 1 or "." not in address.split("@")[-1]
                or any(c.isspace() for c in address)
                or not 1 <= len(selected_services) <= len(SERVICES)
                or len(set(selected_services)) != len(selected_services)
                or not set(selected_services).issubset(SERVICES)
                or not re.fullmatch(r"[+0-9(). -]{7,24}", data["phone"])
                or not 7 <= len(digits) <= 15):
            return self.json(400, {"error": "Invalid email or service."})
        submission = self.headers.get("Idempotency-Key", "")
        if not 16 <= len(submission) <= 80 or not all(c.isalnum() or c == "-" for c in submission):
            return self.json(400, {"error": "Invalid submission ID."})
        with db() as connection:
            connection.execute("BEGIN IMMEDIATE")
            row = connection.execute("SELECT * FROM enquiries WHERE id=?", (submission,)).fetchone()
            if row:
                if any(row[key] != data[key] for key in fields):
                    return self.json(409, {"error": "Submission ID already used."})
                return self.json(200, {"received": True,
                                       "emailConfigured": bool(os.environ.get("HIKE_SMTP_HOST") and os.environ.get("HIKE_SMTP_FROM"))})
            if self.limited("enquiry", 10, 600):
                return self.json(429, {"error": "Please try again later."})
            connection.execute("INSERT OR IGNORE INTO enquiries(id,name,email,phone,business,service,project) VALUES(?,?,?,?,?,?,?)",
                               (submission, *(data[key] for key in fields)))
        self.json(201, {"received": True,
                        "emailConfigured": bool(os.environ.get("HIKE_SMTP_HOST") and os.environ.get("HIKE_SMTP_FROM"))})


if __name__ == "__main__":
    threading.Thread(target=notify, daemon=True).start()
    server = ThreadingHTTPServer((os.environ.get("HIKE_BIND", "127.0.0.1"), int(os.environ.get("PORT", "8765"))), Handler)
    print("HIKE running at http://127.0.0.1:" + str(server.server_port), flush=True)
    print("Admin inbox at /admin. Local password file: " + str(DATA / "admin-password") if not os.environ.get("HIKE_ADMIN_PASSWORD") else "Admin password configured.", flush=True)
    server.serve_forever()
