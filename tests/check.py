import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)
BASE = "http://127.0.0.1:18930"
report = {}
bad = []
errors = []
console = []

def attach(page):
    page.on("pageerror", lambda e: errors.append(f"{page.url}: {str(e)[:240]}"))
    page.on("console", lambda m: console.append(f"{page.url}: {m.text[:240]}") if m.type == "error" else None)
    page.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 and '/ideas/not-exist/' not in r.url else None)

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])

    # ---------- desktop home ----------
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(12000)
    attach(page)
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(900)
    report["desktop_initial"] = page.evaluate("""() => ({
      scrollWidth: document.documentElement.scrollWidth,
      heroHeight: document.querySelector('.hero').offsetHeight,
      titleLines: Math.round(document.querySelector('.hero-title').getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector('.hero-title')).lineHeight)),
      titleWidth: document.querySelector('.hero-title').getBoundingClientRect().width,
      firstScreenFilmstrip: document.querySelector('.filmstrip').getBoundingClientRect().bottom,
      stars: document.querySelectorAll('.idea-star').length,
      activeProject: document.querySelector('.project-panel-inner:not([hidden])')?.dataset.project
    })""")
    page.screenshot(path=str(OUT / "d-hero.jpg"), quality=88)

    # projects: switch tabs and video
    page.locator('#tab-umbrella').click()
    page.wait_for_timeout(700)
    report["umbrella_panel"] = page.evaluate("""() => ({
      visible: !document.querySelector('#panel-umbrella').hidden,
      stageVisible: !!document.querySelector('#umbrella-stage') && document.querySelector('#umbrella-stage').offsetWidth > 0,
      state: document.querySelector('#umbrella-stage').dataset.state
    })""")
    page.locator('#panel-umbrella').scroll_into_view_if_needed()
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT / "d-umbrella-idle.jpg"), quality=88)

    # drag to 40% and pull back
    stage = page.locator('#umbrella-stage')
    box = stage.bounding_box()
    def design_xy(dx, dy):
        return (box["x"] + dx * box["width"] / 792, box["y"] + dy * box["height"] / 528)
    sx, sy = design_xy(325, 411)
    page.mouse.move(sx, sy)
    page.mouse.down()
    page.mouse.move(sx + 0.42 * 173 * box["width"] / 792, sy, steps=8)
    page.mouse.up()
    page.wait_for_timeout(500)
    report["drag_pullback"] = page.evaluate("""() => ({
      state: document.querySelector('#umbrella-stage').dataset.state,
      hint: document.querySelector('#stage-hint')?.textContent,
      live: document.querySelector('#umbrella-live')?.textContent
    })""")
    # drag past 72%
    page.mouse.move(sx, sy)
    page.mouse.down()
    page.mouse.move(sx + 0.86 * 173 * box["width"] / 792, sy, steps=10)
    page.mouse.up()
    page.wait_for_timeout(900)
    report["drag_receive"] = page.evaluate("""() => ({
      state: document.querySelector('#umbrella-stage').dataset.state,
      doneVisible: !document.querySelector('#stage-controls [data-stage-done]').hidden,
      live: document.querySelector('#umbrella-live')?.textContent
    })""")
    page.screenshot(path=str(OUT / "d-umbrella-done.jpg"), quality=88)
    page.locator('#reset-umbrella').click()
    page.wait_for_timeout(600)
    report["umbrella_reset"] = page.evaluate("document.querySelector('#umbrella-stage').dataset.state")
    # primary button
    page.locator('#give-umbrella').click()
    page.wait_for_timeout(800)
    report["button_receive"] = page.evaluate("document.querySelector('#umbrella-stage').dataset.state")
    page.locator('#reset-umbrella').click()
    page.wait_for_timeout(500)

    # radar play video
    page.locator('#tab-radar').click()
    page.wait_for_timeout(400)
    page.locator('#panel-radar .play-btn').click()
    page.wait_for_timeout(700)
    report["radar_video"] = page.evaluate("""() => ({
      video: document.querySelectorAll('#panel-radar video').length,
      playing: !document.querySelector('#panel-radar video')?.paused
    })""")
    # switch to genesis then atlas
    page.locator('#tab-genesis').click()
    page.wait_for_timeout(450)
    page.locator('#panel-genesis').scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "d-genesis.jpg"), quality=88)
    report["radar_video_removed"] = page.evaluate("document.querySelectorAll('#panel-radar video').length")
    page.locator('#tab-atlas').click()
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "d-atlas.jpg"), quality=88)

    # all works
    page.locator('#toggle-works').click()
    page.wait_for_timeout(250)
    report["all_works"] = page.evaluate("""() => ({
      open: !document.querySelector('#all-works').hidden,
      rows: document.querySelectorAll('#all-works .work-row').length,
      label: document.querySelector('#toggle-works').textContent.trim()
    })""")
    page.locator('#all-works').scroll_into_view_if_needed()
    page.wait_for_timeout(250)
    page.screenshot(path=str(OUT / "d-allworks.jpg"), quality=88)
    page.locator('#toggle-works').click()

    # research toggle
    page.locator('#research').scroll_into_view_if_needed()
    page.wait_for_timeout(350)
    page.locator('#example-toggle').click()
    page.wait_for_timeout(450)
    report["research"] = page.evaluate("""() => ({
      group: document.querySelector('#research-demo').dataset.group,
      explain: document.querySelector('#example-explain').textContent,
      button: document.querySelector('#example-toggle').textContent,
      label: document.querySelector('#demo-diagram').getAttribute('aria-label')
    })""")
    page.screenshot(path=str(OUT / "d-research-b.jpg"), quality=88)

    # ideas interactions
    page.locator('#ideas').scroll_into_view_if_needed()
    page.wait_for_timeout(700)
    report["ideas_initial"] = page.evaluate("""() => ({
      stars: document.querySelectorAll('.idea-star').length,
      previewHidden: document.querySelector('#idea-preview').hidden,
      headerDark: document.querySelector('#site-header').classList.contains('is-dark')
    })""")
    page.locator('.idea-star[data-id="value-founder-20261120-1"]').click()
    page.wait_for_timeout(450)
    report["ideas_preview"] = page.evaluate("""() => ({
      hidden: document.querySelector('#idea-preview').hidden,
      title: document.querySelector('#idea-preview h3')?.textContent,
      lines: document.querySelectorAll('#star-links line').length,
      selected: document.querySelectorAll('.idea-star.is-selected').length,
      link: document.querySelector('#idea-preview a')?.getAttribute('href')
    })""")
    page.screenshot(path=str(OUT / "d-ideas-preview.jpg"), quality=88)
    # swap related
    swap = page.locator('#idea-preview [data-swap]')
    if swap.count():
        old = page.locator('#idea-preview h3').text_content()
        swap.click()
        page.wait_for_timeout(250)
        report["ideas_swap"] = {"changed": old != page.locator('#idea-preview h3').text_content(), "new": page.locator('#idea-preview h3').text_content()}
    # close preview
    page.locator('#idea-preview .preview-close').click()
    page.wait_for_timeout(200)
    report["ideas_closed"] = page.evaluate("document.querySelector('#idea-preview').hidden")
    # list view
    page.locator('#view-list').click()
    page.wait_for_timeout(350)
    report["ideas_list"] = page.evaluate("""() => ({
      rows: document.querySelectorAll('.idea-row').length,
      listHidden: document.querySelector('#ideas-list').hidden,
      fieldHidden: document.querySelector('#star-field').hidden
    })""")
    page.screenshot(path=str(OUT / "d-ideas-list.jpg"), quality=88)
    # search
    page.locator('#ideas-filter-toggle').click()
    page.locator('#ideas-search').fill('机器人')
    page.wait_for_timeout(500)
    report["ideas_search"] = page.evaluate("""() => ({
      rows: document.querySelectorAll('.idea-row').length,
      count: document.querySelector('#ideas-count').textContent
    })""")
    page.locator('#ideas-clear').click()
    page.wait_for_timeout(350)
    # view sky
    page.locator('#view-sky').click()
    page.wait_for_timeout(300)

    # cert dialog
    page.locator('#about').scroll_into_view_if_needed()
    page.wait_for_timeout(350)
    report["about_header_dark"] = page.evaluate("document.querySelector('#site-header').classList.contains('is-dark')")
    page.locator('#cert-open').click()
    page.wait_for_timeout(250)
    report["cert_open"] = page.evaluate("document.querySelector('#cert-dialog').open")
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    report["cert_closed"] = page.evaluate("!document.querySelector('#cert-dialog').open")
    page.screenshot(path=str(OUT / "d-about.jpg"), quality=88)
    page.close()

    # ---------- mobile home ----------
    m = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    m.set_default_timeout(12000)
    attach(m)
    m.goto(BASE + "/", wait_until="networkidle")
    m.wait_for_timeout(900)
    report["mobile_initial"] = m.evaluate("""() => ({
      scrollWidth: document.documentElement.scrollWidth,
      heroHeight: document.querySelector('.hero').offsetHeight,
      stars: document.querySelectorAll('.idea-star').length
    })""")
    m.screenshot(path=str(OUT / "m-hero.jpg"), quality=88)
    for sec, name in [("principles", "m-principles"), ("projects", "m-projects"), ("research", "m-research"), ("ideas", "m-ideas"), ("about", "m-about")]:
        m.evaluate("s => document.getElementById(s)?.scrollIntoView({behavior:'instant', block:'start'})", sec)
        m.wait_for_timeout(550)
        m.screenshot(path=str(OUT / f"{name}.jpg"), quality=88)
    # mobile umbrella tab
    m.locator('#tab-umbrella').scroll_into_view_if_needed()
    m.locator('#tab-umbrella').click()
    m.wait_for_timeout(700)
    m.locator('#panel-umbrella').scroll_into_view_if_needed()
    m.wait_for_timeout(500)
    m.screenshot(path=str(OUT / "m-umbrella.jpg"), quality=88)
    report["mobile_umbrella"] = m.evaluate("""() => ({
      stageWidth: document.querySelector('#umbrella-stage').getBoundingClientRect().width,
      panelVisible: !document.querySelector('#panel-umbrella').hidden
    })""")
    m.locator('#give-umbrella').click()
    m.wait_for_timeout(800)
    report["mobile_receive"] = m.evaluate("document.querySelector('#umbrella-stage').dataset.state")
    # mobile ideas preview
    m.locator('#tab-radar').click()
    m.locator('#ideas').scroll_into_view_if_needed()
    m.wait_for_timeout(600)
    m.locator('.idea-star').first.click()
    m.wait_for_timeout(500)
    m.screenshot(path=str(OUT / "m-ideas-preview.jpg"), quality=88)
    report["mobile_ideas"] = m.evaluate("""() => ({
      previewHidden: document.querySelector('#idea-preview').hidden,
      scrollWidth: document.documentElement.scrollWidth
    })""")
    m.close()

    # ---------- reading pages ----------
    r = browser.new_page(viewport={"width": 1440, "height": 900})
    r.set_default_timeout(12000)
    attach(r)
    r.goto(BASE + "/projects/radar/", wait_until="networkidle")
    r.wait_for_timeout(600)
    r.screenshot(path=str(OUT / "d-project-radar.jpg"), quality=88, full_page=False)
    report["radar_page"] = r.evaluate("""() => ({
      title: document.querySelector('h1')?.textContent,
      headingDark: getComputedStyle(document.querySelector('.radar-demo')).backgroundColor,
      personal: document.querySelector('[data-personal-value]')?.textContent,
      fullVisible: !document.querySelector('[data-radar-full]').hidden,
      shortHidden: document.querySelector('[data-radar-short]').hidden
    })""")
    r.locator('[data-radar-toggle]').click()
    r.wait_for_timeout(350)
    report["radar_page_short"] = r.evaluate("""() => ({
      personal: document.querySelector('[data-personal-value]')?.textContent,
      note: document.querySelector('[data-personal-note]')?.textContent,
      fullHidden: document.querySelector('[data-radar-full]').hidden,
      shortVisible: !document.querySelector('[data-radar-short]').hidden,
      button: document.querySelector('[data-radar-toggle]')?.textContent
    })""")
    r.screenshot(path=str(OUT / "d-project-radar-short.jpg"), quality=88)
    # article
    r.goto(BASE + "/ideas/value-founder-20261120-1/", wait_until="networkidle")
    r.wait_for_timeout(500)
    r.screenshot(path=str(OUT / "d-article.jpg"), quality=88)
    report["article_page"] = r.evaluate("""() => ({
      title: document.querySelector('h1')?.textContent,
      prose: !!document.querySelector('.prose'),
      related: document.querySelectorAll('.related a').length,
      fontWeight: getComputedStyle(document.querySelector('h1')).fontWeight
    })""")
    # umbrella project page
    r.goto(BASE + "/projects/umbrella/", wait_until="networkidle")
    r.wait_for_timeout(400)
    r.screenshot(path=str(OUT / "d-project-umbrella.jpg"), quality=88)
    report["umbrella_page"] = r.evaluate("""() => ({
      cta: document.querySelector('.project-cta a')?.getAttribute('href'),
      img: document.querySelector('.project-sleeve img')?.complete
    })""")
    # alias redirect
    r.goto(BASE + "/projects/hutb-radar/", wait_until="networkidle")
    report["alias_redirect"] = r.url
    # legacy hash redirect
    r.goto(BASE + "/#project/the-one-life", wait_until="networkidle")
    r.wait_for_timeout(800)
    report["hash_redirect"] = r.url
    # 404 idea
    resp = r.goto(BASE + "/ideas/not-exist/")
    report["missing_idea_status"] = resp.status
    r.close()

    # mobile article
    ma = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    attach(ma)
    ma.goto(BASE + "/ideas/value-founder-20261120-1/", wait_until="networkidle")
    ma.wait_for_timeout(500)
    ma.screenshot(path=str(OUT / "m-article.jpg"), quality=88)
    report["mobile_article_scrollWidth"] = ma.evaluate("document.documentElement.scrollWidth")
    ma.close()

    browser.close()

report["bad"] = bad
report["errors"] = errors
report["console"] = console
print(json.dumps(report, ensure_ascii=False, indent=2))
