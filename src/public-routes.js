import shareImages from './share-images.json';
import { SITE, TOPICS, topic, articleURL, summary, related } from './content-shared.js';
import projects from './project-data.json';

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function inline(text) {
  return esc(text)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/&#96;([^&#]+)&#96;/g, '<code>$1</code>');
}
function markdown(body) {
  const headings = [];
  let count = 0;
  const html = body
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block) => {
      if (/^#{1,4} /.test(block)) {
        return block
          .split('\n')
          .map((line) => {
            const m = line.match(/^(#{1,4}) (.+)$/);
            if (!m) return '<p>' + inline(line) + '</p>';
            const id = 'section-' + ++count;
            headings.push({ id, title: m[2] });
            return '<h2 id="' + id + '">' + inline(m[2]) + '</h2>';
          })
          .join('');
      }
      if (block.startsWith('```'))
        return '<pre><code>' + esc(block.replace(/^```[^\n]*\n?/, '').replace(/\n?```$/, '')) + '</code></pre>';
      const lines = block.split('\n');
      if (lines.every((l) => /^[-*] /.test(l)))
        return '<ul>' + lines.map((l) => '<li>' + inline(l.slice(2)) + '</li>').join('') + '</ul>';
      if (lines.every((l) => /^\d+[.)、] /.test(l)))
        return '<ol>' + lines.map((l) => '<li>' + inline(l.replace(/^\d+[.)、] /, '')) + '</li>').join('') + '</ol>';
      if (lines.every((l) => /^> ?/.test(l)))
        return '<blockquote>' + lines.map((l) => inline(l.replace(/^> ?/, ''))).join('<br>') + '</blockquote>';
      return '<p>' + inline(block).replace(/\n/g, '<br>') + '</p>';
    })
    .join('');
  return { html, headings };
}

const HEADER = `<a class="skip-link" href="#main">跳到主要内容</a>
<header class="site-header" id="site-header">
  <div class="nav-inner">
    <a class="brand" href="/" aria-label="原泉 · 袁全 Link 首页">
      <img class="brand-seal" src="/assets/logo-seal.svg" alt="" width="30" height="30">
      <span class="brand-name">原泉</span>
      <span class="brand-sub">LINKYUAN</span>
    </a>
    <nav class="nav-links" aria-label="主导航">
      <a href="/#projects">作品</a>
      <a href="/#research">研究</a>
      <a href="/#ideas">想法宇宙</a>
      <a href="/#about">关于</a>
    </nav>
    <div class="nav-right">
      <a class="nav-github" href="https://github.com/yuanquanlink" target="_blank" rel="noopener">GitHub <span aria-hidden="true">↗</span></a>
      <a class="mobile-shortcut" href="/#projects">作品</a>
      <button class="menu-toggle" id="menu-toggle" type="button" aria-label="展开导航" aria-expanded="false" aria-controls="mobile-menu"><i aria-hidden="true"></i><i aria-hidden="true"></i></button>
    </div>
  </div>
  <div class="mobile-menu" id="mobile-menu" hidden>
    <a href="/#projects">作品</a>
    <a href="/#research">研究</a>
    <a href="/#ideas">想法宇宙</a>
    <a href="/#about">关于</a>
    <a href="https://github.com/yuanquanlink" target="_blank" rel="noopener">GitHub <span aria-hidden="true">↗</span></a>
  </div>
</header>`;

const FOOTER = `<footer class="site-footer">
  <div class="wrap footer-row">
    <span>© 2026 原泉 · 袁全 Link</span>
    <nav aria-label="页脚">
      <a href="/ideas-studio">投稿台</a>
      <a href="/feed.xml">RSS</a>
      <a href="https://github.com/yuanquanlink" target="_blank" rel="noopener">GitHub <span aria-hidden="true">↗</span></a>
      <a href="/">回到首页 <span aria-hidden="true">→</span></a>
    </nav>
  </div>
</footer>`;

function shell({ title, description, path, content, image = '/share/site.png', type = 'website', status = 200 }) {
  const url = SITE + path;
  const html =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + ' · 原泉 Link</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="' + esc(url) + '">' +
    '<meta property="og:type" content="' + type + '"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:url" content="' + esc(url) + '"><meta property="og:image" content="' + SITE + image + '"><meta name="twitter:card" content="summary_large_image">' +
    '<meta name="theme-color" content="#FAF9F6"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="alternate" type="application/rss+xml" title="LinkYuan 想法" href="/feed.xml">' +
    '<link rel="stylesheet" href="/paper.css"><link rel="stylesheet" href="/reading.css"><script type="module" src="/site.js"></script></head>' +
    '<body class="page-reading">' + HEADER + '<main id="main" class="reading-main">' + content + '</main>' + FOOTER + '</body></html>';
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function published(env) {
  return (await env.DB.prepare("SELECT id,title,body,kind,updated FROM ideas WHERE status='published' ORDER BY updated DESC LIMIT 300").all()).results;
}
function shareSVG(title) {
  const chars = Array.from(title);
  const lines = [];
  for (let i = 0; i < Math.min(chars.length, 64); i += 16) lines.push(chars.slice(i, i + 16).join(''));
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><radialGradient id="bg"><stop stop-color="#203c48"/><stop offset="1" stop-color="#080d12"/></radialGradient></defs><rect width="1200" height="630" fill="url(#bg)"/>' +
    '<text x="85" y="100" fill="#d4b791" font-size="24" font-family="serif">原泉 LinkYuan · 想法宇宙</text>' +
    lines.map((line, i) => '<text x="85" y="' + (220 + i * 72) + '" fill="#e9eeed" font-size="46" font-family="serif">' + esc(line) + '</text>').join('') +
    '<text x="85" y="560" fill="#9db3b9" font-size="22">把好奇，做成真的东西。</text></svg>'
  );
}

const VIDEO_IDS = new Set(['radar', 'genesis', 'koubo', 'kinetix', 'life', 'campus']);

function projectVideo(p) {
  if (!p.video || !VIDEO_IDS.has(p.id)) return '';
  return (
    '<figure class="project-media"><video controls playsinline preload="none" poster="/media/' +
    p.id +
    '.webp" aria-label="' +
    esc(p.name) +
    '操作实录"><source src="/media/' +
    p.id +
    '.mp4" type="video/mp4"></video><figcaption>操作实录 · 无声演示，画面来自现有本地版本；实际能力与边界以文字说明为准。</figcaption></figure>'
  );
}

function projectSections(p) {
  const sections = [];
  if (p.role || p.contribution) {
    sections.push(
      '<div class="project-fact"><span>我的角色</span><p>' +
        esc(p.role || '个人项目') +
        (p.contribution ? '。' + esc(p.contribution) : '') +
        '</p></div>'
    );
  }
  sections.push('<div class="project-fact"><span>现在做到哪</span><p>' + esc(p.note || p.desc) + '</p></div>');
  if (p.evidence) sections.push('<div class="project-fact"><span>验证与边界</span><p>' + esc(p.evidence) + '</p></div>');
  if (p.next) sections.push('<div class="project-fact"><span>下一步</span><p>' + esc(p.next) + '</p></div>');
  if (p.tech) sections.push('<div class="project-fact"><span>技术</span><p>' + esc(p.tech) + '</p></div>');
  return '<section class="project-facts" aria-label="项目档案">' + sections.join('') + '</section>';
}

function featuredLead(p) {
  const leads = {
    radar: '同一条比赛通知，学生要报名，学院还要汇总。漏掉主语，日历提醒得越准，越容易误事。',
    genesis: '我把学习记录和掌握证据分开。系统可以先提议，写进时间线前由我决定。',
    umbrella: '我们四个人做了一段互动皮影。我负责核心交互、技术统筹和任务分工。最难讲清的是，观众反悔时，戏要停在哪一幕。',
    atlas: '我想把阅读顺序交还给访客。这件早期网页后来影响了这里的想法宇宙。',
  };
  return leads[p.id] || p.desc;
}

function radarDemo() {
  return `<section class="project-feature radar-feature" aria-labelledby="radar-demo-title">
  <div class="radar-demo" data-radar-demo data-mode="full">
    <div class="radar-demo-head"><span>通知示例 <i>/</i> 虚构日期，仅说明规则</span></div>
    <p class="radar-notice" data-radar-full>请同学于 <mark>5 月 8 日</mark>前报名，学院于 <mark>5 月 12 日</mark>前报送。</p>
    <p class="radar-notice" data-radar-short hidden>学院于 <mark>5 月 12 日</mark>前报送。</p>
    <div class="radar-fields">
      <div class="radar-field">
        <span>个人报名</span>
        <strong data-personal-value>5 月 8 日</strong>
        <small data-personal-note>来自原文同一句通知。</small>
      </div>
      <div class="radar-field">
        <span>院系报送</span>
        <strong>5 月 12 日</strong>
        <small>学院汇总后报送学校。</small>
      </div>
    </div>
    <p class="sr-only" data-radar-live role="status" aria-live="polite"></p>
  </div>
  <div class="radar-notes">
    <h2 id="radar-demo-title">我把截止日期拆成了两个字段</h2>
    <p>先保留通知原文，让每个时间都有出处。<br>只写了学院报送日期时，个人报名时间留空，交给审核人确认。</p>
    <p>如果通知里只有后一个日期呢？</p>
    <button class="btn btn-ink" type="button" data-radar-toggle>试试只有报送日期 <span aria-hidden="true">→</span></button>
  </div>
</section>`;
}

function projectHeadline(p) {
  const q = String(p.question || p.desc || '');
  const comma = q.indexOf('，');
  if (comma > 0 && comma < q.length - 1) return esc(q.slice(0, comma + 1)) + '<br>' + esc(q.slice(comma + 1));
  return esc(q);
}

function projectPage(p) {
  const featured = Boolean(p.featured);
  let feature = '';
  if (p.id === 'radar') feature = radarDemo();
  else if (p.id === 'umbrella') {
    feature = `<figure class="project-sleeve"><img src="/assets/film-umbrella.webp" alt="纸伞与影手的插画，来自本站互动短篇《借伞》" width="984" height="564" loading="lazy"><figcaption>本站互动短篇 · 简化示意。团队完整装置仍在开发中，摄像头联调尚未确认。</figcaption></figure>
    <div class="project-cta"><a class="btn btn-ink" href="/#umbrella">回到主页试一次递伞 <span aria-hidden="true">→</span></a><span>只能递出，或递到一半再收回来。</span></div>`;
  } else if (p.id === 'atlas') {
    feature = `<div class="project-cta"><a class="btn btn-ink" href="https://yuanquanlink.github.io/diyifenzuopin/" target="_blank" rel="noopener">进入星图 <span aria-hidden="true">↗</span></a><span>早期公开作品。本站的想法宇宙继续探索星群与阅读。</span></div>`;
  } else if (p.video) {
    feature = projectVideo(p);
  }
  const content =
    '<div class="reading-wrap">' +
    '<nav class="crumbs" aria-label="面包屑"><a href="/#projects">← 返回作品</a><span aria-hidden="true">/</span><span>' +
    esc(p.name) +
    '</span></nav>' +
    '<article class="project-article">' +
    '<p class="eyebrow">' +
    esc(p.tag) +
    ' <i>/</i> ' +
    esc(p.status) +
    '</p>' +
    '<h1>' +
    projectHeadline(p) +
    '</h1>' +
    '<p class="standfirst">' +
    esc(featuredLead(p)) +
    '</p>' +
    feature +
    projectSections(p) +
    '<div class="project-foot">' +
    '<span>' +
    esc(p.status) +
    '</span><span>' +
    esc(p.role || '个人项目') +
    '</span><span>' +
    esc(p.tech || '') +
    '</span>' +
    (p.url
      ? '<a class="text-link strong" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.label || '访问作品') + ' <span aria-hidden="true">↗</span></a>'
      : '<a class="text-link strong" href="/#projects">回到作品区 <span aria-hidden="true">→</span></a>') +
    '</div>' +
    '<p class="project-back"><a href="/#ideas">进入想法宇宙 <span aria-hidden="true">↗</span></a></p>' +
    '</article></div>';
  return shell({
    title: p.name + ' · ' + (p.question || p.desc),
    description: p.question || p.desc,
    path: '/projects/' + p.id + '/',
    content,
    image: p.id === 'umbrella' ? '/assets/film-umbrella.webp' : p.id === 'atlas' ? '/assets/film-atlas.webp' : '/media/' + p.id + '.webp',
    type: 'article',
  });
}

export async function publicRoutes(req, env) {
  const u = new URL(req.url);
  const path = u.pathname;
  if (!['GET', 'HEAD'].includes(req.method)) return null;
  if (path === '/feed.xml' || path === '/sitemap.xml') {
    const ideas = await published(env);
    const xml =
      path === '/feed.xml'
        ? '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>LinkYuan · 想法宇宙</title><link>' +
          SITE +
          '</link><description>袁全的想法与实践</description><language>zh-cn</language>' +
          ideas
            .map(
              (x) =>
                '<item><title>' +
                esc(x.title) +
                '</title><link>' +
                SITE +
                articleURL(x.id) +
                '</link><guid isPermaLink="true">' +
                SITE +
                articleURL(x.id) +
                '</guid><description>' +
                esc(summary(x.body, 240)) +
                '</description></item>'
            )
            .join('') +
          '</channel></rss>'
        : '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          ['/', ...projects.map((p) => '/projects/' + p.id + '/')].map((p) => '<url><loc>' + SITE + p + '</loc></url>').join('') +
          ideas.map((x) => '<url><loc>' + SITE + articleURL(x.id) + '</loc><lastmod>' + esc(x.updated) + '</lastmod></url>').join('') +
          '</urlset>';
    return new Response(req.method === 'HEAD' ? null : xml, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  }
  const share = path.match(/^\/share\/(.+)\.svg$/);
  if (share) {
    const id = decodeURIComponent(share[1]);
    const idea = id === 'site' ? null : await env.DB.prepare("SELECT title FROM ideas WHERE id=? AND status='published'").bind(id).first();
    if (id !== 'site' && !idea) return new Response('Not found', { status: 404 });
    return new Response(req.method === 'HEAD' ? null : shareSVG(idea?.title || '把好奇，做成真的东西。'), {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
  const project = path.match(/^\/projects\/([^/]+)\/?$/);
  if (project) {
    let id = decodeURIComponent(project[1]);
    const aliases = { 'hutb-radar': 'radar', 'the-one-life': 'life' };
    if (aliases[id]) {
      return new Response(null, { status: 308, headers: { Location: '/projects/' + aliases[id] + '/' } });
    }
    const p = projects.find((item) => item.id === id);
    if (!p) {
      return shell({
        title: '项目暂未找到',
        description: '返回作品区继续看看。',
        path,
        content:
          '<div class="reading-wrap"><article class="project-article"><h1>项目暂未找到</h1><p class="standfirst">回到作品区，看看其他正在做的事。</p><p><a class="btn btn-ink" href="/#projects">返回作品区 <span aria-hidden="true">→</span></a></p></article></div>',
        status: 404,
      });
    }
    return projectPage(p);
  }
  const match = path.match(/^\/ideas\/([^/]+)\/?$/);
  if (!match) return null;
  const id = decodeURIComponent(match[1]);
  const idea = await env.DB.prepare("SELECT id,title,body,kind,updated FROM ideas WHERE id=? AND status='published'").bind(id).first();
  if (!idea) {
    return shell({
      title: '这颗星暂未点亮',
      description: '这篇想法暂未公开。',
      path,
      content:
        '<div class="reading-wrap"><article class="project-article"><h1>这颗星暂未点亮</h1><p class="standfirst">回到想法宇宙，看看其他正在发光的念头。</p><p><a class="btn btn-ink" href="/#ideas">返回想法宇宙 <span aria-hidden="true">→</span></a></p></article></div>',
      status: 404,
    });
  }
  const all = await published(env);
  const parsed = markdown(idea.body);
  const neighbors = related(idea, all);
  const toc =
    parsed.headings.length > 1
      ? '<details class="toc"><summary>这篇文章的章节</summary><ol>' +
        parsed.headings.map((h) => '<li><a href="#' + h.id + '">' + esc(h.title) + '</a></li>').join('') +
        '</ol></details>'
      : '';
  const content =
    '<div class="reading-wrap"><article class="reading-article">' +
    '<p class="eyebrow"><a href="/#ideas">' +
    esc(topic(idea)) +
    '</a></p>' +
    '<h1>' +
    esc(idea.title) +
    '</h1>' +
    '<p class="article-meta">袁全 · 更新于 ' +
    esc(dateShort(idea.updated)) +
    ' · 约 ' +
    Math.max(1, Math.ceil(idea.body.length / 450)) +
    ' 分钟阅读</p>' +
    '<div class="article-actions"><button class="text-link" type="button" data-copy>复制文章链接</button><a class="text-link" href="/feed.xml">订阅想法 <span aria-hidden="true">↗</span></a><span role="status" id="copy-status"></span></div>' +
    toc +
    '<div class="prose">' +
    parsed.html +
    '</div>' +
    '<p class="editor-note">由我的 AI 小助手协助整理与表达，经作者审阅发布。</p>' +
    '<aside class="related" aria-label="继续阅读"><h2>沿着这个问题，继续读</h2>' +
    neighbors
      .map(
        (x) =>
          '<a href="' + articleURL(x.id) + '"><small>' +
          esc(topic(x) === topic(idea) ? '同一主题' : '另一种思考') +
          ' · ' +
          esc(topic(x)) +
          '</small><h3>' +
          esc(x.title) +
          '</h3><p>' +
          esc(summary(x.body, 85)) +
          '…</p></a>'
      )
      .join('') +
    '</aside></article></div>';
  return shell({
    title: idea.title,
    description: summary(idea.body, 150),
    path: articleURL(idea.id),
    type: 'article',
    image: shareImages.includes(idea.id) ? '/share/' + encodeURIComponent(idea.id) + '.png' : '/share/site.png',
    content,
  });
}
function dateShort(value) {
  return String(value || '').slice(0, 10);
}
