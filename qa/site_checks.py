"""Exercise the built HIKE site with its production headers on loopback."""

import argparse
import json
import re
import threading
import time
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1] / "dist"
VIEWPORTS = [(1920, 1080), (1440, 900), (1366, 768), (1024, 768), (768, 1024),
             (430, 932), (390, 844), (375, 812), (360, 800), (844, 390), (1024, 600)]


class Markup(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.targets = set(), []
        self.headings = 0
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, attrs["id"]
            self.ids.add(attrs["id"])
        self.headings += tag == "h1"
        for name in ("href", "src"):
            if attrs.get(name):
                self.targets.append(attrs[name])
        self.targets.extend(item.strip().split()[0] for item in attrs.get("srcset", "").split(",") if item.strip())
        if tag == "img":
            assert "alt" in attrs, attrs.get("src")


class StaticSite(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def end_headers(self):
        in_global = False
        for line in (ROOT / "_headers").read_text(encoding="utf-8").splitlines():
            if line and not line[0].isspace():
                in_global = line == "/*"
            elif line.strip() and in_global:
                name, value = line.strip().split(":", 1)
                self.send_header(name, value.strip())
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write((ROOT / "404.html").read_bytes())


def check_links(routes):
    documents = {path: Markup(path) for path in [*routes, ROOT / "404.html"]}
    for path, document in documents.items():
        assert document.headings == 1, path
        for target in document.targets:
            link = urlsplit(target)
            if link.scheme:
                continue
            relative = unquote(link.path)
            dest = ROOT / relative.lstrip("/") if relative.startswith("/") else path.parent / relative if relative else path
            if dest.is_dir():
                dest /= "index.html"
            dest = dest.resolve()
            assert dest.is_file(), (path, target)
            if link.fragment and dest in documents:
                assert link.fragment in documents[dest].ids, (path, target)


def fill(form):
    for label, text in (("Your name", "Test Visitor"), ("Email", "visitor@example.test"),
                        ("Business or organisation", "Test Business"), ("Tell us about your project", "A launch brief.")):
        form.get_by_label(label).fill(text)

def wait_until(page, expression, timeout=5):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if page.evaluate(expression):
            return
        time.sleep(.05)
    raise AssertionError(expression)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--axe", type=Path, help="Path to an installed axe-core axe.min.js")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    routes = [ROOT / "index.html", *sorted((ROOT / "pages").glob("*.html"))]
    check_links(routes)
    report = {"routes": len(routes), "viewports": VIEWPORTS, "responsive_checks": 0, "axe_checks": 0,
              "axe_violations": [], "browser_errors": [], "failed_http": [], "scenarios": []}

    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticSite, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    address = f"http://127.0.0.1:{server.server_port}"
    axe = args.axe.read_text(encoding="utf-8") if args.axe else None

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="msedge", headless=True)
            page = browser.new_page(reduced_motion="reduce", accept_downloads=True)
            page.on("pageerror", lambda error: report["browser_errors"].append(str(error)))
            page.on("console", lambda msg: report["browser_errors"].append(msg.text) if msg.type == "error" else None)
            page.on("response", lambda resp: report["failed_http"].append(resp.url) if resp.status >= 400 else None)
            for width, height in VIEWPORTS:
                page.set_viewport_size({"width": width, "height": height})
                for route in routes:
                    res = page.goto(address + "/" + route.relative_to(ROOT).as_posix())
                    assert res.status == 200 and "content-security-policy" in res.headers
                    expect(page.locator("h1")).to_be_visible()
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (route.name, width, height)
                    report["responsive_checks"] += 1
                    if axe and width in (1440, 390):
                        for scheme in ("light", "dark"):
                            page.emulate_media(color_scheme=scheme)
                            page.evaluate(axe)
                            findings = page.evaluate("""async () => (await axe.run({
                              runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}
                            })).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))""")
                            report["axe_checks"] += 1
                            report["axe_violations"].extend({"page": route.name, "viewport": width,
                                                             "theme": scheme, **finding} for finding in findings)
            assert not report["failed_http"], report["failed_http"]

            page.set_viewport_size({"width": 390, "height": 844})
            page.goto(address + "/")
            expect(page.locator(".intro-strip")).to_have_css("animation-name", "none")
            page.get_by_role("button", name="Menu").press("Enter")
            page.get_by_role("navigation", name="Main navigation").get_by_role("link", name="Services").click()
            expect(page.locator("#main-nav")).to_be_hidden()
            page.get_by_text("Digital & Web", exact=True).first.click()
            page.get_by_role("link", name="Explore Digital & Web").click()
            expect(page.locator("h1")).to_have_text("Digital & Web")
            page.reload()
            expect(page.get_by_text("Shopify Development")).to_be_visible()
            page.go_back()
            page.go_forward()
            expect(page.locator("h1")).to_have_text("Digital & Web")
            report["scenarios"].append("Mobile menu, services accordion, internal navigation, nested refresh and history")

            page.locator(".theme-control summary").press("Enter")
            page.get_by_role("button", name="Dark", exact=True).click()
            page.reload()
            expect(page.locator("html")).to_have_attribute("data-theme", "dark")
            page.locator(".theme-control summary").press("Enter")
            page.get_by_role("button", name="System", exact=True).click()
            page.emulate_media(color_scheme="light")
            expect(page.locator("html")).to_have_attribute("data-theme", "system")
            report["scenarios"].append("Theme controls, saved override and reduced motion")

            page.get_by_role("link", name="Start a project").click()
            enquiry = page.locator("#project-form")
            assert page.locator(".contact-address").get_attribute("href") == "mailto:tharunsrinivasan.hike@gmail.com"
            expect(enquiry.locator("select")).to_have_value("digital-web")
            assert not enquiry.evaluate("form => form.checkValidity()")
            fill(enquiry)
            with page.expect_download() as download:
                enquiry.get_by_role("button", name="Download brief").click()
            assert "A launch brief." in download.value.path().read_text(encoding="utf-8")
            expect(enquiry.get_by_role("button", name="Continue to email")).to_be_enabled()
            report["scenarios"].append("Enquiry recipient, required fields, service preselection and downloadable brief")

            page.goto(address + "/#work")
            gallery = page.get_by_role("region", name="HIKE Field Notes gallery")
            gallery.get_by_role("button", name="Next", exact=True).press("ArrowRight")
            expect(gallery.locator(".cylinder-position")).to_have_text("2 / 3")
            gallery.get_by_role("button", name="The wordmark", exact=False).click()
            expect(page.get_by_role("dialog")).to_be_visible()
            page.get_by_role("button", name="Close").click()
            expect(page.get_by_role("dialog")).to_be_hidden()
            gallery.get_by_role("button", name="Previous", exact=True).click()
            gallery.get_by_role("button", name="HIKE Field Notes", exact=False).click()
            page.get_by_role("link", name="Read the full story").click()
            expect(page.locator("h1")).to_have_text("HIKE Field Notes")
            report["scenarios"].append("Carousel keyboard and buttons, dialog close and full case study")

            motion = browser.new_page(viewport={"width": 1440, "height": 900})
            motion.on("pageerror", lambda error: report["browser_errors"].append(str(error)))
            motion.on("console", lambda msg: report["browser_errors"].append(msg.text) if msg.type == "error" else None)
            motion.goto(address + "/")
            expect(motion.locator("html")).not_to_have_class(re.compile(r"\bintro-active\b"))
            motion.locator(".hero-image").hover(position={"x": 280, "y": 180})
            expect(motion.locator(".liquid-reveal")).to_be_visible()
            motion.evaluate("window.scrollTo({top:320,behavior:'instant'})")
            wait_until(motion, "() => parseFloat(document.querySelector('.hero-image').style.getPropertyValue('--hero-rise'))<0")
            motion.locator(".flythrough").evaluate("""section=>window.scrollTo({top:section.getBoundingClientRect().top+scrollY
                +(section.offsetHeight-section.querySelector('.fly-sticky').offsetHeight)/2,behavior:'instant'})""")
            wait_until(motion, "() => Number(document.querySelector('.fly-plane-face').style.opacity)>.85")
            report["scenarios"].append("Animated opening, pointer reveal and both scroll effects")

            phone = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            phone.goto(address + "/#work")
            viewport = phone.locator(".cylinder-viewport")
            viewport.evaluate("element => element.scrollIntoView({behavior:'instant',block:'center'})")
            bounds = viewport.bounding_box()
            y = round(bounds["y"] + bounds["height"] / 2)
            touch = phone.context.new_cdp_session(phone)
            touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 260, "y": y}]})
            for x in (235, 205, 175, 140, 115):
                touch.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y}]})
            touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            expect(phone.locator(".cylinder-position")).to_have_text("2 / 3")
            expect(phone.get_by_role("dialog")).to_be_hidden()
            report["scenarios"].append("Real touch-event swipe without accidental project activation")

            mail = browser.new_page(reduced_motion="reduce")
            mail.goto(address + "/pages/contact.html?service=digital-web#contact")
            navigation = []
            client = mail.context.new_cdp_session(mail)
            client.send("Page.enable")
            client.on("Page.frameRequestedNavigation", lambda event: navigation.append(event["url"]))
            form = mail.locator("#project-form")
            fill(form)
            form.get_by_role("button", name="Continue to email").click()
            assert any(url.startswith("mailto:tharunsrinivasan.hike@gmail.com?subject=")
                       and "A%20launch%20brief." in url for url in navigation), navigation
            report["scenarios"].append("Prefilled mail-app handoff to the confirmed address")

            mock = browser.new_page(reduced_motion="reduce")
            mock.route("**/contact-config.js", lambda route: route.fulfill(content_type="application/javascript",
                       body="globalThis.HIKE_CONTACT={email:'',endpoint:'/enquiries'}"))
            requests = []

            def capture(route):
                requests.append(route.request.post_data_json)
                route.fulfill(status=500 if len(requests) == 1 else 204)

            mock.route("**/enquiries", capture)
            mock.goto(address + "/pages/contact.html?service=digital-web#contact")
            form = mock.locator("#project-form")
            fill(form)
            form.get_by_role("button", name="Send enquiry").click()
            expect(form.get_by_role("status")).to_contain_text("couldn’t be sent")
            expect(form.get_by_label("Business or organisation")).to_have_value("Test Business")
            form.get_by_role("button", name="Send enquiry").click()
            expect(form.get_by_role("status")).to_contain_text("was sent to HIKE")
            assert requests[-1]["service"] == "digital-web"
            report["scenarios"].append("Mock JSON endpoint success, failure, retained input and retry")

            details = browser.new_page()
            pending_images = []
            details.route("**/assets/ridgeline-*.webp", lambda route: pending_images.append(route))
            details.goto(address + "/pages/work-hike.html", wait_until="domcontentloaded")
            expect(details.locator(".detail-photo")).to_have_class("detail-photo media-pending")
            for image in pending_images:
                image.continue_()
            expect(details.locator(".media-pending")).to_have_count(0)
            assert details.locator(".detail-photo img").evaluate("img => img.complete && img.naturalWidth > 0")
            report["scenarios"].append("Delayed image skeleton and successful asset decode")

            error = browser.new_page()
            response = error.goto(address + "/pages/nonexistent-test-page")
            assert response.status == 404
            error.get_by_role("link", name="Back to HIKE").click()
            expect(error.locator("h1")).to_contain_text("Building Brands")
            report["scenarios"].append("HTTP 404 status and home recovery")
    finally:
        server.shutdown()
        result = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
        if args.output:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_text(result, encoding="utf-8")
        print(result)

    assert not report["browser_errors"], report["browser_errors"]
    assert not report["axe_violations"], report["axe_violations"]


if __name__ == "__main__":
    main()
