import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"
BASE = "http://127.0.0.1:18930"
report = {}
bad = []
errors = []

def attach(page):
    page.on("pageerror", lambda e: errors.append(f"{getattr(page, 'url', '')}: {str(e)[:240]}"))
    page.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 and '/ideas/not-exist/' not in r.url and '/api/auth/' not in r.url else None)

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])

    # navigation/anchor/header theme
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(12000)
    attach(page)
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(500)
    page.locator('.nav-links a[href="#ideas"]').click()
    page.wait_for_timeout(900)
    report["nav_ideas"] = page.evaluate("""() => ({
      top: Math.round(document.getElementById('ideas').getBoundingClientRect().top),
      headingTop: Math.round(document.querySelector('#ideas-title').getBoundingClientRect().top),
      headerDark: document.getElementById('site-header').classList.contains('is-dark'),
      scrollY: Math.round(scrollY)
    })""")
    page.screenshot(path=str(OUT / "d-ideas-top.jpg"), quality=88)
    page.locator('.nav-links a[href="#about"]').click()
    page.wait_for_timeout(900)
    report["nav_about"] = page.evaluate("""() => ({
      top: Math.round(document.getElementById('about').getBoundingClientRect().top),
      headingTop: Math.round(document.querySelector('#about-title').getBoundingClientRect().top),
      headerDark: document.getElementById('site-header').classList.contains('is-dark')
    })""")
    # project tab keyboard
    page.locator('#tab-radar').focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(300)
    report["tab_keyboard"] = page.evaluate("""() => ({
      active: document.querySelector('.project-tab[aria-selected="true"]')?.dataset.project,
      focused: document.activeElement?.id
    })""")
    # keyboard research toggle
    page.locator('#research').scroll_into_view_if_needed()
    page.locator('#example-toggle').click()
    page.wait_for_timeout(200)
    # ideas keyboard preview
    page.locator('#ideas').scroll_into_view_if_needed()
    page.wait_for_timeout(600)
    star = page.locator('.idea-star[data-id="value-founder-20261120-1"]')
    star.focus()
    page.wait_for_timeout(350)
    report["star_focus_preview"] = page.evaluate("""() => ({
      open: !document.querySelector('#idea-preview').hidden,
      title: document.querySelector('#idea-preview h3')?.textContent
    })""")
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)
    report["star_esc"] = page.evaluate("""() => ({
      hidden: document.querySelector('#idea-preview').hidden,
      focusId: document.activeElement?.dataset?.id || ''
    })""")
    # topic filter
    page.locator('#ideas-filter-toggle').click()
    page.locator('#ideas-topic').select_option('2')
    page.wait_for_timeout(350)
    report["topic_filter"] = page.evaluate("""() => ({
      count: document.querySelector('#ideas-count').textContent,
      rows: [...document.querySelectorAll('.idea-star')].length
    })""")
    page.locator('#ideas-clear').click()
    page.wait_for_timeout(300)
    # sort / list
    page.locator('#view-list').click()
    page.locator('#ideas-sort').select_option('old')
    page.wait_for_timeout(350)
    report["sort_old_first"] = page.locator('.idea-row h3').first.text_content()
    page.close()

    # mobile menu
    m = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    attach(m)
    m.goto(BASE + "/", wait_until="networkidle")
    m.locator('#menu-toggle').click()
    m.wait_for_timeout(200)
    report["mobile_menu_open"] = m.evaluate("""() => ({
      expanded: document.querySelector('#menu-toggle').getAttribute('aria-expanded'),
      hidden: document.querySelector('#mobile-menu').hidden,
      links: document.querySelectorAll('#mobile-menu a').length
    })""")
    m.keyboard.press("Escape")
    m.wait_for_timeout(200)
    report["mobile_menu_close"] = m.evaluate("""() => ({
      expanded: document.querySelector('#menu-toggle').getAttribute('aria-expanded'),
      hidden: document.querySelector('#mobile-menu').hidden,
      focus: document.activeElement?.id
    })""")
    # mobile ideas preview scroll width
    m.locator('#ideas').scroll_into_view_if_needed()
    m.wait_for_timeout(500)
    m.locator('.idea-star').nth(1).click()
    m.wait_for_timeout(300)
    report["mobile_scroll_after_preview"] = m.evaluate("document.documentElement.scrollWidth")
    m.close()

    # reduced motion
    rr = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    attach(rr)
    rr.goto(BASE + "/", wait_until="networkidle")
    rr.wait_for_timeout(500)
    rr.locator('#tab-umbrella').click()
    rr.wait_for_timeout(250)
    rr.locator('#give-umbrella').click()
    rr.wait_for_timeout(120)
    report["reduced_receive"] = rr.evaluate("""() => ({
      state: document.querySelector('#umbrella-stage').dataset.state,
      transition: getComputedStyle(document.querySelector('#give-umbrella')).transitionDuration
    })""")
    rr.locator('#reset-umbrella').click()
    rr.wait_for_timeout(100)
    report["reduced_reset"] = rr.evaluate("document.querySelector('#umbrella-stage').dataset.state")
    rr.close()

    # no JS
    nj = browser.new_page(viewport={"width": 1440, "height": 900}, java_script_enabled=False)
    nj.goto(BASE + "/", wait_until="load")
    nj.wait_for_timeout(250)
    report["no_js"] = nj.evaluate("""() => ({
      title: document.querySelector('.hero-title')?.innerText,
      projects: document.querySelectorAll('.project-panel-inner:not([hidden])').length,
      trailLinks: document.querySelectorAll('#trail a').length,
      ideasStageDisplay: getComputedStyle(document.querySelector('.ideas-stage')).display,
      about: document.querySelector('#about h2')?.innerText,
      certImg: document.querySelector('#cert-open img')?.complete
    })""")
    nj.screenshot(path=str(OUT / "nojs-top.jpg"), quality=85)
    nj.close()

    # link/route checks for all projects and articles
    r = browser.new_page(viewport={"width": 1440, "height": 900})
    attach(r)
    project_ids = ["radar", "genesis", "umbrella", "atlas", "koubo", "kinetix", "life", "campus"]
    idea_ids = [
        "value-founder-20261120-1", "value-founder-20261120-2", "value-founder-20261120-3",
        "value-founder-20261120-4", "value-founder-20261120-5", "value-founder-20261120-6",
        "481e6095-97aa-460f-887c-42034f720a13", "5915b528-c57b-4429-82bb-09158cad4232",
        "idea-real-world-20261030", "first-idea-ai-made-it-20261029",
    ]
    statuses = {}
    for pid in project_ids:
        resp = r.goto(f"{BASE}/projects/{pid}/", wait_until="domcontentloaded")
        statuses[f"project:{pid}"] = resp.status
        r.wait_for_timeout(80)
        statuses[f"project:{pid}:h1"] = bool(r.locator("h1").count())
    for iid in idea_ids:
        resp = r.goto(f"{BASE}/ideas/{iid}/", wait_until="domcontentloaded")
        statuses[f"idea:{iid}"] = resp.status
        statuses[f"idea:{iid}:prose"] = r.locator(".prose p").count() > 0
    report["route_statuses"] = statuses
    # radar page updated screenshot
    r.goto(BASE + "/projects/radar/", wait_until="networkidle")
    r.wait_for_timeout(400)
    r.screenshot(path=str(OUT / "d-project-radar-full.jpg"), quality=88)
    report["radar_h1_lines"] = r.evaluate("""() => {
      const h = document.querySelector('.project-article h1');
      const lh = parseFloat(getComputedStyle(h).lineHeight);
      return { text: h.innerText, lines: Math.round(h.getBoundingClientRect().height / lh) };
    }""")
    r.close()

    # all internal links on home and one article (HTTP status)
    import urllib.request
    def status(url):
        try:
            with urllib.request.urlopen(url, timeout=8) as resp:
                return resp.status
        except Exception as e:
            code = getattr(e, "code", 0)
            return code
    home_html = urllib.request.urlopen(BASE + "/", timeout=8).read().decode("utf-8")
    import re
    hrefs = sorted(set(re.findall(r'(?:href|src)="([^"]+)"', home_html)))
    local = [h for h in hrefs if h.startswith("/") or h.startswith("./")]
    link_status = {}
    for h in local:
        if h.startswith("#") or h.startswith("/#"):
            continue
        link_status[h] = status(BASE + "/" + h.lstrip("./").lstrip("/")) if h not in ("/", "./") else 200
    report["local_link_status_bad"] = {k: v for k, v in link_status.items() if v not in (200, 308)}
    r.close()
    browser.close()

report["bad"] = bad
report["errors"] = errors
print(json.dumps(report, ensure_ascii=False, indent=2))
