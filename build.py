#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the LinkYuan '递过去' website candidate.

Source lives in this directory; static output is written to ./dist.
Old versions under outputs/ are never modified by this script.
"""
from __future__ import annotations

import json
import random
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
CONTENT = ROOT / "content"
DIST = ROOT / "dist"
PROJECT_ROOT = Path(r"D:\AI_Workspace\10_产品开发\linkyuan")
CANDIDATE = PROJECT_ROOT / "outputs" / "linkyuan-20261221"
DESIGN = PROJECT_ROOT / "docs" / "product"
PLATES = DESIGN / "图版"
IDEAS_SNAPSHOT = PROJECT_ROOT / "work" / "live-ideas.json"
VERSION = "paper-20261222"

TOPIC_NAMES = ["学习与能力", "产品与实践", "技术与判断"]
TRAIL_IDS = [
    "value-founder-20261120-1",
    "value-founder-20261120-3",
    "481e6095-97aa-460f-887c-42034f720a13",
]
TRAIL_TOPICS = {
    "value-founder-20261120-1": "学习与能力",
    "value-founder-20261120-3": "产品与实践",
    "481e6095-97aa-460f-887c-42034f720a13": "技术与判断",
}


def ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def convert_webp(src: Path, dest: Path, *, width: int | None = None, quality: int = 86) -> None:
    ensure_dir(dest.parent)
    im = Image.open(src)
    if width and im.width > width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.Resampling.LANCZOS)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
    im.save(dest, "WEBP", quality=quality, method=4)


def make_star_dust(path: Path) -> None:
    """A quiet deterministic star dust texture; decorative only."""
    rng = random.Random(20261222)
    w, h = 1200, 760
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">',
        '<defs><radialGradient id="haze" cx="34%" cy="52%" r="60%"><stop offset="0" stop-color="#5a4736" stop-opacity=".20"/><stop offset=".55" stop-color="#2a221c" stop-opacity=".08"/><stop offset="1" stop-color="#131313" stop-opacity="0"/></radialGradient></defs>',
        f'<rect width="{w}" height="{h}" fill="url(#haze)"/>',
    ]
    palette = ["#fff1d5", "#ecd7bb", "#d9b38a", "#c9a987", "#f6e6cf"]
    # dense diagonal river of dust, like a galaxy edge
    for _ in range(1250):
        t = rng.random()
        x = rng.uniform(-40, w + 40)
        base_y = h - (x / w) * h * 0.58
        y = base_y + rng.gauss(0, 92)
        if y < -10 or y > h + 10:
            continue
        r = rng.uniform(0.28, 1.05) * (0.7 + 0.5 * rng.random())
        col = rng.choice(palette)
        op = rng.uniform(0.12, 0.56)
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="{col}" opacity="{op:.2f}"/>')
    # sparse far field
    for _ in range(360):
        x = rng.uniform(0, w)
        y = rng.uniform(0, h)
        r = rng.uniform(0.22, 0.72)
        op = rng.uniform(0.08, 0.32)
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="{rng.choice(palette)}" opacity="{op:.2f}"/>')
    # a few slightly brighter embers
    for _ in range(18):
        x = rng.uniform(0, w)
        base_y = h - (x / w) * h * 0.58
        y = base_y + rng.gauss(0, 55)
        if 0 < y < h:
            parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rng.uniform(1.0, 1.8):.2f}" fill="#fff1d5" opacity="{rng.uniform(0.45, 0.8):.2f}"/>')
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


SEAL_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img" aria-label="原泉印记">'
    '<rect x="1" y="1" width="46" height="46" rx="11" fill="#B33820"/>'
    '<circle cx="24" cy="12.4" r="2.9" fill="#FAF9F6"/>'
    '<g fill="none" stroke="#FAF9F6" stroke-linecap="round" stroke-width="2.4">'
    '<path d="M11.8 20.8c4.1-3 8.2-3 12.2 0s8.1 3 12.2 0"/>'
    '<path d="M14.2 29.2c3.4-2.4 6.6-2.4 9.8 0s6.4 2.4 9.8 0"/>'
    '<path d="M18.4 37.2c2.1-1.5 4.1-1.5 5.6 0s3.5 1.5 5.6 0"/>'
    "</g></svg>"
)


def make_mind_dust(path: Path) -> None:
    """Warm ink dust for the paper hero; deliberately quiet."""
    rng = random.Random(20261223)
    w, h = 720, 560
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">']
    palette = ["#B33820", "#A58A6E", "#C7A27D", "#8F7A66", "#D0B79A"]
    for _ in range(640):
        x = rng.uniform(0, w)
        y = h - (x / w) * h * 0.55 + rng.gauss(0, 105)
        if y < -10 or y > h + 10:
            continue
        r = rng.uniform(0.25, 0.95)
        op = rng.uniform(0.08, 0.32)
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="{rng.choice(palette)}" opacity="{op:.2f}"/>')
    for _ in range(220):
        x = rng.uniform(0, w)
        y = rng.uniform(0, h)
        r = rng.uniform(0.2, 0.65)
        op = rng.uniform(0.05, 0.18)
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="{rng.choice(palette)}" opacity="{op:.2f}"/>')
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def make_mark_svg(path: Path) -> None:
    path.write_text(SEAL_SVG, encoding="utf-8")


def make_favicon_svg(path: Path) -> None:
    path.write_text(SEAL_SVG.replace('width="48" height="48"', 'width="48" height="48"'), encoding="utf-8")


def make_logo_doc_assets(path: Path) -> None:
    path.write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 96" role="img" aria-label="原泉 LinkYuan">'
        '<rect x="6" y="24" width="48" height="48" rx="11" fill="#B33820"/>'
        '<circle cx="30" cy="36.4" r="2.9" fill="#FAF9F6"/>'
        '<g fill="none" stroke="#FAF9F6" stroke-linecap="round" stroke-width="2.4">'
        '<path d="M17.8 44.8c4.1-3 8.2-3 12.2 0s8.1 3 12.2 0"/>'
        '<path d="M20.2 53.2c3.4-2.4 6.6-2.4 9.8 0s6.4 2.4 9.8 0"/>'
        '<path d="M24.4 61.2c2.1-1.5 4.1-1.5 5.6 0s3.5 1.5 5.6 0"/>'
        "</g>"
        '<text x="72" y="59" font-family="STSong, SimSun, Songti SC, serif" font-size="38" font-weight="900" fill="#131415">原泉</text>'
        '<text x="166" y="58" font-family="Georgia, serif" font-style="italic" font-size="22" fill="#B33820">Link</text>'
        "</svg>",
        encoding="utf-8",
    )


def html_escape(value: object) -> str:
    return (
        str(value)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&#39;")
    )


def build_filmstrip(projects: dict[str, dict]) -> str:
    thumb = {
        "radar": "/media/radar.webp",
        "genesis": "/media/genesis.webp",
        "umbrella": "/assets/film-umbrella.webp",
        "atlas": "/assets/film-atlas.webp",
    }
    cards = []
    for p in projects.values():
        if not p.get("featured"):
            continue
        pid = p["id"]
        cards.append(
            f'<a class="film-card" href="#projects" data-project-jump="{pid}" aria-label="查看作品：{html_escape(p["name"])}">'
            f'<span class="film-thumb"><img src="{thumb[pid]}" alt="" width="328" height="188" loading="lazy" decoding="async"></span>'
            f'<span class="film-name">{html_escape(p["name"])}</span></a>'
        )
    return "\n".join(cards)


def build_tabs(projects: dict[str, dict]) -> str:
    buttons = []
    for i, p in enumerate(projects.values()):
        if not p.get("featured"):
            continue
        pid = p["id"]
        selected = "true" if i == 0 else "false"
        buttons.append(
            f'<button class="project-tab" role="tab" id="tab-{pid}" aria-controls="panel-{pid}" '
            f'aria-selected="{selected}" tabindex="{0 if i == 0 else -1}" data-project="{pid}">{html_escape(p["name"])}</button>'
        )
    return "\n".join(buttons)


UMBRELLA_EMBED = '''
<div class="umbrella-embed">
  <div class="stage" id="umbrella-stage" data-state="idle" aria-label="纸伞互动区">
    <canvas id="rain-canvas" aria-hidden="true"></canvas>
    <svg class="stage-svg" viewBox="0 0 792 528" role="img" aria-label="方格纸上一把朱红纸伞，右侧一只影手等待接伞。可以向右拖动伞柄，或者点击下方“递出这把伞”。">
      <g id="water-idle" transform="translate(329 458)" aria-hidden="true">
        <ellipse rx="204" ry="33" fill="none" stroke="#B89A7C" stroke-opacity=".32" stroke-width="1"/>
        <ellipse rx="164" ry="26" fill="none" stroke="#B89A7C" stroke-opacity=".36" stroke-width="1"/>
        <ellipse rx="124" ry="19" fill="none" stroke="#B33820" stroke-opacity=".26" stroke-width="1"/>
        <ellipse rx="84" ry="13" fill="none" stroke="#B33820" stroke-opacity=".3" stroke-width="1"/>
        <circle r="2.6" fill="#B33820"/>
      </g>
      <g id="water-received" transform="translate(492 458)" opacity="0" aria-hidden="true">
        <image href="/assets/water-ring.webp" x="-304" y="-57" width="608" height="114" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g id="umbrella-rig" transform="translate(406 59) rotate(13) scale(0.829) translate(-384 -48)">
        <image href="/assets/umbrella.webp" x="0" y="0" width="768" height="512" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g id="hand-reach" transform="translate(595 410) scale(0.87) translate(-32 -48)">
        <image href="/assets/hand-reach.webp" x="0" y="0" width="256" height="96" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <g id="hand-catch" transform="translate(595 410) scale(0.87) translate(-32 -48)" opacity="0">
        <image href="/assets/hand-catch.webp" x="0" y="0" width="256" height="96" preserveAspectRatio="xMidYMid meet"/>
      </g>
      <path id="try-arrow" d="M548 438 C572 422 596 421 612 432" fill="none" stroke="#B33820" stroke-width="1.4" stroke-linecap="round" opacity=".65"/>
      <path id="try-arrow-head" d="M606 424 L613 433 L602 435" fill="none" stroke="#B33820" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity=".65"/>
      <circle id="handle-hot" cx="325" cy="410" r="34" fill="transparent" aria-hidden="true"/>
    </svg>
    <p class="sr-only" id="umbrella-live" role="status" aria-live="polite"></p>
  </div>
  <div class="stage-controls" id="stage-controls">
    <div class="stage-copy" data-stage-idle>
      <span class="stage-label">互动皮影《借伞》</span>
      <span class="stage-hint" id="stage-hint">向右拖动伞柄</span>
    </div>
    <div class="stage-copy" data-stage-done hidden>
      <span class="stage-label">伞递到了。</span>
      <span class="stage-hint">要是递到一半又收回来呢？</span>
    </div>
    <div class="stage-actions">
      <button class="btn btn-ink stage-give" id="give-umbrella" type="button">递出这把伞 <span aria-hidden="true">→</span></button>
      <span class="stage-done-actions" data-stage-done hidden>
        <a class="btn btn-ink" href="/projects/umbrella/">读《借伞》手记 <span aria-hidden="true">→</span></a>
        <button class="text-link" id="reset-umbrella" type="button">再来一次</button>
      </span>
    </div>
  </div>
</div>'''


def build_poster(p: dict) -> str:
    pid = p["id"]
    kind = p.get("posterKind", "video")
    title = p.get("posterTitle") or html_escape(p["name"])
    name = html_escape(p["name"])
    question = html_escape(p["question"])
    if kind == "radar":
        return f'''
<div class="poster poster-radar" data-poster="radar">
  <img class="poster-bg" src="/assets/radar-poster.webp" alt="" width="832" height="468">
  <div class="poster-copy">
    <span class="poster-kicker">湖工商雷达</span>
    <h3 class="poster-title">{title}</h3>
    <p class="poster-meta">个人报名 <i></i> 院系报送</p>
    <button class="play-btn" type="button" data-video="/media/radar.mp4" data-video-title="湖工商雷达操作实录"><span class="play-icon" aria-hidden="true">▶</span>播放操作实录</button>
  </div>
</div>'''
    if kind == "genesis":
        return f'''
<div class="poster poster-genesis" data-poster="genesis">
  <div class="genesis-paper">
    <div class="paper-rule" aria-hidden="true"></div>
    <span class="poster-kicker">Genesis OS</span>
    <h3 class="poster-title">{title}</h3>
    <div class="record-lines" aria-hidden="true">
      <div class="record-line"><span>看完</span><b>2026.12.04</b><i>✓</i></div>
      <div class="record-line is-empty"><span>能复现</span><b>还没有</b><i></i></div>
    </div>
    <p class="poster-meta">学习记录 <i></i> 掌握证据</p>
  </div>
  <button class="play-btn play-btn-ink" type="button" data-video="/media/genesis.mp4" data-video-title="Genesis OS 操作实录"><span class="play-icon" aria-hidden="true">▶</span>播放操作实录</button>
</div>'''
    if kind == "umbrella":
        return f'''
<div class="poster poster-umbrella" data-poster="umbrella">
  {UMBRELLA_EMBED}
</div>'''
    if kind == "atlas":
        return f'''
<div class="poster poster-atlas" data-poster="atlas">
  <img class="poster-bg poster-atlas-bg" src="/assets/film-atlas.webp" alt="" width="492" height="282">
  <div class="poster-copy">
    <span class="poster-kicker">星图</span>
    <h3 class="poster-title">{title}</h3>
    <p class="poster-meta">早期作品 <i></i> 想法宇宙的起点</p>
    <a class="play-link" href="https://yuanquanlink.github.io/diyifenzuopin/" target="_blank" rel="noopener">进入星图 <span aria-hidden="true">↗</span></a>
  </div>
</div>'''
    # fallback poster for non featured rows (never used by home featured tabs)
    video = f'<button class="play-btn" type="button" data-video="/media/{pid}.mp4" data-video-title="{name}操作实录"><span class="play-icon" aria-hidden="true">▶</span>播放操作实录</button>' if p.get("video") else ""
    return f'''
<div class="poster poster-fallback" data-poster="{pid}">
  <img class="poster-bg" src="/media/{pid}.webp" alt="" width="832" height="468">
  <div class="poster-copy"><span class="poster-kicker">{name}</span><h3 class="poster-title">{title}</h3><p class="poster-meta">{question}</p>{video}</div>
</div>'''


def build_panels(projects: dict[str, dict]) -> str:
    panels = []
    first = True
    for p in projects.values():
        if not p.get("featured"):
            continue
        pid = p["id"]
        hidden = "" if first else " hidden"
        extra = ""
        if p.get("url"):
            extra += f'<a class="text-link" href="{html_escape(p["url"])}" target="_blank" rel="noopener">{html_escape(p.get("label") or "访问作品")} <span aria-hidden="true">↗</span></a>'
        if pid == "umbrella":
            extra += '<button class="text-link" type="button" data-try-umbrella>回到递伞那一步 <span aria-hidden="true">↑</span></button>'
        meta_role = html_escape(p.get("role") or "个人项目")
        meta_work = html_escape(p.get("contribution") or p.get("tech") or "")
        panels.append(
            f'''
<div class="project-panel-inner" id="panel-{pid}" role="tabpanel" aria-labelledby="tab-{pid}" data-project="{pid}"{hidden}>
  {build_poster(p)}
  <div class="project-info">
    <p class="project-eyebrow"><span>{html_escape(p["tag"])}</span><i aria-hidden="true">/</i><span>{html_escape(p["status"])}</span></p>
    <h2 class="project-name">{html_escape(p["name"])}</h2>
    <p class="project-standfirst">{html_escape(p["question"])}</p>
    <div class="project-meta">
      <div><span>我的角色</span><strong>{meta_role}</strong></div>
      <div><span>主要工作</span><strong>{meta_work}</strong></div>
    </div>
    <div class="project-actions">
      <a class="text-link strong" href="/projects/{pid}/">读项目手记 <span aria-hidden="true">→</span></a>
      {extra}
    </div>
  </div>
</div>'''
        )
        first = False
    return "\n".join(panels)


def build_all_works(projects: list[dict]) -> str:
    rows = []
    for i, p in enumerate(projects, 1):
        rows.append(
            f'''<a class="work-row" href="/projects/{p["id"]}/">
  <span class="work-num">{i:02d}</span>
  <span class="work-name">{html_escape(p["name"])}</span>
  <span class="work-question">{html_escape(p["question"])}</span>
  <span class="work-status">{html_escape(p["status"])}</span>
  <span class="work-arrow">手记 <span aria-hidden="true">→</span></span>
</a>'''
        )
    return "\n".join(rows)


def build_trail_links(ideas: list[dict]) -> str:
    by_id = {i["id"]: i for i in ideas}
    items = []
    for idea_id in TRAIL_IDS:
        idea = by_id.get(idea_id)
        if not idea:
            continue
        items.append(
            f'<li><a href="/ideas/{idea_id}/"><span>{html_escape(TRAIL_TOPICS[idea_id])}</span><strong>{html_escape(idea["title"])}</strong></a></li>'
        )
    return "\n".join(items)


def main() -> int:
    projects_raw = json.loads((CONTENT / "projects.json").read_text(encoding="utf-8"))
    projects = {p["id"]: p for p in projects_raw}
    ideas = json.loads(IDEAS_SNAPSHOT.read_text(encoding="utf-8"))

    if DIST.exists():
        shutil.rmtree(DIST)
    ensure_dir(DIST)
    ensure_dir(DIST / "assets")
    ensure_dir(DIST / "media")
    ensure_dir(DIST / "share")

    # 1) Backend and static files copied unchanged from the verified candidate
    for name in (
        "_worker.js",
        "_routes.json",
        "auth-callback.html",
        "auth-callback.js",
        "content-shared.js",
        "ideas.css",
        "ideas-studio.html",
        "ideas-studio.js",
        "immersion.css",
        "robots.txt",
        "share-images.json",
        "THREE-LICENSE.txt",
    ):
        shutil.copy2(CANDIDATE / name, DIST / name)

    # New auth module checks Pages secret IDEAS_OWNER_EMAIL; never expose owner email in public files.
    shutil.copy2(CANDIDATE / "supabase-auth.js", DIST / "supabase-auth.js")

    shutil.copy2(CANDIDATE / "published-preview.json", DIST / "published-preview.json")
    shutil.copy2(IDEAS_SNAPSHOT, DIST / "published-preview.json")

    for f in (CANDIDATE / "share").iterdir():
        if f.is_file():
            shutil.copy2(f, DIST / "share" / f.name)
    custom_share = CONTENT / "share-site.png"
    if custom_share.exists():
        shutil.copy2(custom_share, DIST / "share" / "site.png")
    for f in (CANDIDATE / "media").iterdir():
        if f.is_file() and f.suffix.lower() in (".mp4", ".webp"):
            shutil.copy2(f, DIST / "media" / f.name)

    # 2) Optimized visual assets from the approved design plates
    convert_webp(PLATES / "01-朱伞.png", DIST / "assets" / "umbrella.webp", width=1152, quality=86)
    convert_webp(PLATES / "02-伸手.png", DIST / "assets" / "hand-reach.webp", quality=88)
    convert_webp(PLATES / "03-接住.png", DIST / "assets" / "hand-catch.webp", quality=88)
    convert_webp(PLATES / "04-水环.png", DIST / "assets" / "water-ring.webp", width=1024, quality=84)
    convert_webp(PLATES / "05-雷达底图.png", DIST / "assets" / "radar-poster.webp", width=1280, quality=82)
    convert_webp(PLATES / "07-手写落笔.png", DIST / "assets" / "signature.webp", quality=90)
    convert_webp(PLATES / "08-伞的底片.png", DIST / "assets" / "film-umbrella.webp", quality=86)
    convert_webp(PLATES / "09-星的底片.png", DIST / "assets" / "film-atlas.webp", quality=86)
    cert_src = PROJECT_ROOT / "outputs" / "linkyuan-focus" / "media" / "hcsd-certificate.png"
    if not cert_src.exists():
        cert_src = CANDIDATE / "media" / "hcsd-certificate.png"
    convert_webp(cert_src, DIST / "media" / "hcsd-certificate.webp", width=1100, quality=88)
    make_star_dust(DIST / "assets" / "star-dust.svg")
    make_mind_dust(DIST / "assets" / "mind-dust.svg")
    make_mark_svg(SRC / "mark.svg")
    make_logo_doc_assets(SRC / "logo-lockup.svg")
    make_favicon_svg(DIST / "assets" / "favicon.svg")
    shutil.copy2(SRC / "mark.svg", DIST / "assets" / "logo-seal.svg")
    shutil.copy2(SRC / "logo-lockup.svg", DIST / "assets" / "logo-lockup.svg")

    # 3) Source CSS / JS / routes
    shutil.copy2(SRC / "paper.css", DIST / "paper.css")
    shutil.copy2(SRC / "reading.css", DIST / "reading.css")
    shutil.copy2(SRC / "site.js", DIST / "site.js")
    shutil.copy2(SRC / "public-routes.js", DIST / "public-routes.js")

    # 4) Data + generated HTML
    (DIST / "project-data.json").write_text(json.dumps(projects_raw, ensure_ascii=False, indent=2), encoding="utf-8")
    (DIST / "release.json").write_text(
        json.dumps(
            {
                "version": VERSION,
                "design": "递过去-02",
                "base": "tide-20261214",
                "contentBase": "portfolio-20261221",
                "updatedAt": "2026-12-22",
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    (DIST / "_headers").write_text(
        """/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/paper.css
  Cache-Control: public, max-age=0, must-revalidate
/reading.css
  Cache-Control: public, max-age=0, must-revalidate
/site.js
  Cache-Control: public, max-age=0, must-revalidate
/reading-20261201.css
  Cache-Control: public, max-age=0, must-revalidate
/assets/*
  Cache-Control: public, max-age=86400
/media/*
  Cache-Control: public, max-age=86400
/share/*.png
  Cache-Control: public, max-age=86400
/feed.xml
  Cache-Control: public, max-age=0, must-revalidate
/sitemap.xml
  Cache-Control: public, max-age=0, must-revalidate
""",
        encoding="utf-8",
    )

    template = (SRC / "index.template.html").read_text(encoding="utf-8")
    replacements = {
        "{{VERSION}}": VERSION,
        "{{YEAR}}": "2026",
        "{{FILMSTRIP}}": build_filmstrip(projects),
        "{{PROJECT_TABS}}": build_tabs(projects),
        "{{PROJECT_PANELS}}": build_panels(projects),
        "{{ALL_WORKS}}": build_all_works(projects_raw),
        "{{TRAIL_LINKS}}": build_trail_links(ideas),
        "{{PROJECTS_JSON}}": json.dumps(projects_raw, ensure_ascii=False).replace("</", "<\\/"),
    }
    html = template
    for key, value in replacements.items():
        html = html.replace(key, value)
    if "{{" in html and "}}" in html:
        leftovers = [part for part in html.split("{{")[1:] if "}}" in part]
        if leftovers:
            print("WARNING unresolved placeholders:", [p.split("}}")[0] for p in leftovers], file=sys.stderr)
    (DIST / "index.html").write_text(html, encoding="utf-8")

    # 5) Summary
    total = sum(f.stat().st_size for f in DIST.rglob("*") if f.is_file())
    print(f"Built {DIST} | files={sum(1 for f in DIST.rglob('*') if f.is_file())} | {total/1024/1024:.2f} MiB")
    for f in sorted((DIST / "assets").glob("*")):
        print(f"  {f.name:26s} {f.stat().st_size/1024:7.1f} KiB")
    for name in ("paper.css", "reading.css", "site.js", "index.html"):
        p = DIST / name
        if p.exists():
            print(f"  {name:26s} {p.stat().st_size/1024:7.1f} KiB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
