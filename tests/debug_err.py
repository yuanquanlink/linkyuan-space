from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])
    page = b.new_page(viewport={"width": 1440, "height": 900})
    page.on("pageerror", lambda e: print("PAGEERROR:", repr(str(e)), "\nSTACK:", getattr(e, "stack", None)))
    page.on("console", lambda m: print("CONSOLE:", m.type, m.text[:500]))
    page.on("response", lambda r: print("RESP", r.status, r.url) if r.status >= 400 else None)
    page.goto("http://127.0.0.1:18930/", wait_until="networkidle")
    page.wait_for_timeout(1000)
    print("stars", page.locator(".idea-star").count())
    b.close()
