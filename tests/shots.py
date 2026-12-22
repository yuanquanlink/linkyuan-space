import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)
BASE = "http://127.0.0.1:18930/"
bad = []
errors = []
console = []

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])
    for width, height in [(1440, 900), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 500, is_mobile=width < 500)
        page.set_default_timeout(12000)
        page.on("pageerror", lambda e: errors.append(str(e)[:300]))
        page.on("console", lambda m: console.append(m.text[:300]) if m.type == "error" else None)
        page.on(
            "response",
            lambda r: bad.append((r.status, r.url))
            if r.status >= 400
            else None,
        )
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(1200)
        def shot(name, full=False):
            page.screenshot(path=str(OUT / f"{width}-{name}.jpg"), quality=88, full_page=full)
        shot("hero")
        # scroll sections
        for sec in ["principles", "projects", "research", "ideas", "about"]:
            page.evaluate("s => document.querySelector('.' + s + ', #' + s)?.scrollIntoView({behavior:'instant', block:'start'})", sec)
            page.wait_for_timeout(700)
            shot(sec)
        print(json.dumps({
            "width": width,
            "title": page.title(),
            "scrollWidth": page.evaluate("document.documentElement.scrollWidth"),
            "bodyWidth": page.evaluate("document.body.scrollWidth"),
            "ideasStars": page.locator(".idea-star").count(),
            "heroHeight": page.evaluate("document.querySelector('.hero')?.offsetHeight"),
            "sections": page.evaluate("[...document.querySelectorAll('main > section, main > div')].map(e=>[e.id||e.className, e.offsetTop, e.offsetHeight])"),
        }, ensure_ascii=False))
        page.close()
    browser.close()

print(json.dumps({"bad": bad, "errors": errors, "console": console}, ensure_ascii=False))
