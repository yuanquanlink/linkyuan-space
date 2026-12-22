import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"
BASE = "https://linkyuan-space.pages.dev"
report = {"bad": [], "errors": [], "console": []}

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])

    def attach(page):
        page.on("pageerror", lambda e: report["errors"].append(f"{page.url}: {str(e)[:240]}"))
        page.on("console", lambda m: report["console"].append(f"{page.url}: {m.text[:240]}") if m.type == "error" else None)
        page.on("response", lambda r: report["bad"].append((r.status, r.url)) if r.status >= 400 else None)

    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(15000)
    attach(page)
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(900)
    report["desktop"] = page.evaluate("""() => ({
      title: document.title,
      heroTitle: document.querySelector('.hero-title')?.innerText,
      lines: Math.round(document.querySelector('.hero-title').getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector('.hero-title')).lineHeight)),
      scrollWidth: document.documentElement.scrollWidth,
      heroBottom: Math.round(document.querySelector('.hero').getBoundingClientRect().bottom),
      stars: document.querySelectorAll('.idea-star').length,
      logoLoaded: document.querySelector('.brand-seal')?.complete && document.querySelector('.brand-seal')?.naturalWidth > 0,
      releaseBadge: document.querySelector('.hero-kicker')?.innerText
    })""")
    page.screenshot(path=str(OUT / "prod-desktop-hero.jpg"), quality=88)
    page.locator('#tab-umbrella').click()
    page.wait_for_timeout(500)
    page.locator('#panel-umbrella').scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    report["umbrella_img"] = page.evaluate("""() => ({
      stageVisible: document.querySelector('#umbrella-stage').offsetWidth > 0,
      umbrellaLoaded: !!document.querySelector('#umbrella-rig image')
    })""")
    page.locator('#give-umbrella').click()
    page.wait_for_timeout(800)
    report["umbrella_receive"] = page.evaluate("document.querySelector('#umbrella-stage').dataset.state")
    page.screenshot(path=str(OUT / "prod-desktop-umbrella.jpg"), quality=88)
    page.locator('#reset-umbrella').click()
    page.wait_for_timeout(400)
    # research
    page.locator('#research').scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    page.locator('#example-toggle').click()
    page.wait_for_timeout(250)
    report["research"] = page.evaluate("document.querySelector('#research-demo').dataset.group")
    # ideas
    page.locator('.nav-links a[href="#ideas"]').click()
    page.wait_for_timeout(800)
    report["nav_ideas"] = page.evaluate("""() => ({
      top: Math.round(document.getElementById('ideas').getBoundingClientRect().top),
      headerDark: document.getElementById('site-header').classList.contains('is-dark')
    })""")
    page.locator('.idea-star[data-id="value-founder-20261120-1"]').click()
    page.wait_for_timeout(500)
    report["ideas_preview"] = page.evaluate("""() => ({
      open: !document.querySelector('#idea-preview').hidden,
      title: document.querySelector('#idea-preview h3')?.textContent,
      lines: document.querySelectorAll('#star-links line').length,
      link: document.querySelector('#idea-preview a')?.getAttribute('href')
    })""")
    page.screenshot(path=str(OUT / "prod-desktop-ideas.jpg"), quality=88)
    page.keyboard.press("Escape")
    # cert
    page.locator('.nav-links a[href="#about"]').click()
    page.wait_for_timeout(700)
    page.locator('#cert-open').click()
    page.wait_for_timeout(300)
    report["cert_open"] = page.evaluate("document.querySelector('#cert-dialog').open")
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    report["about_header_dark"] = page.evaluate("document.querySelector('#site-header').classList.contains('is-dark')")
    page.close()

    # radar project page
    r = browser.new_page(viewport={"width": 1440, "height": 900})
    attach(r)
    r.goto(BASE + "/projects/radar/", wait_until="networkidle")
    r.wait_for_timeout(500)
    r.locator('[data-radar-toggle]').click()
    r.wait_for_timeout(300)
    report["radar_page"] = r.evaluate("""() => ({
      h1: document.querySelector('h1')?.innerText,
      personal: document.querySelector('[data-personal-value]')?.textContent,
      shortVisible: !document.querySelector('[data-radar-short]').hidden,
      button: document.querySelector('[data-radar-toggle]')?.textContent,
      css: getComputedStyle(document.querySelector('.radar-demo')).backgroundColor
    })""")
    r.screenshot(path=str(OUT / "prod-project-radar.jpg"), quality=88)
    # article
    r.goto(BASE + "/ideas/value-founder-20261120-1/", wait_until="networkidle")
    r.wait_for_timeout(400)
    report["article"] = r.evaluate("""() => ({
      h1: document.querySelector('h1')?.innerText,
      prose: document.querySelectorAll('.prose p').length,
      related: document.querySelectorAll('.related a').length,
      title: document.title
    })""")
    r.screenshot(path=str(OUT / "prod-article.jpg"), quality=88)
    r.close()

    # mobile
    m = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    attach(m)
    m.goto(BASE + "/", wait_until="networkidle")
    m.wait_for_timeout(800)
    report["mobile"] = m.evaluate("""() => ({
      scrollWidth: document.documentElement.scrollWidth,
      heroTitle: document.querySelector('.hero-title')?.innerText,
      stars: document.querySelectorAll('.idea-star').length
    })""")
    m.screenshot(path=str(OUT / "prod-mobile-hero.jpg"), quality=88)
    m.locator('.nav-links, #mobile-menu').first.wait_for(state="attached")
    m.locator('#menu-toggle').click()
    m.wait_for_timeout(200)
    report["mobile_menu"] = m.evaluate("document.querySelector('#menu-toggle').getAttribute('aria-expanded')")
    m.close()

    browser.close()

print(json.dumps(report, ensure_ascii=False, indent=2))
