import { TOPICS, topic, articleURL, summary, related } from './content-shared.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const dateLabel = (iso) => {
  const s = String(iso || '');
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}.${m[2]}.${m[3]}` : s.slice(0, 10).replaceAll('-', '.');
};
const scrollToEl = (el) => {
  if (!el) return;
  el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
};
function announceLive(text, element) {
  if (!element) return;
  element.textContent = '';
  requestAnimationFrame(() => {
    element.textContent = text;
  });
}

/* ---------------------------------- header ---------------------------------- */
const header = $('#site-header');
const menuButton = $('#menu-toggle');
const mobileMenu = $('#mobile-menu');
if (menuButton && mobileMenu) {
  const setMenu = (open) => {
    mobileMenu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  };
  menuButton.addEventListener('click', (event) => {
    event.stopPropagation();
    setMenu(mobileMenu.hidden);
  });
  mobileMenu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('click', (event) => {
    if (!mobileMenu.hidden && header && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !mobileMenu.hidden) {
      setMenu(false);
      menuButton.focus();
    }
  });
}

const navLinks = $$('.nav-links a[data-nav]');
const navSections = navLinks
  .map((link) => ({ link, el: document.getElementById(link.dataset.nav) }))
  .filter((item) => item.el);
const darkSection = document.getElementById('ideas');
let scrollTicking = false;
function onScroll() {
  scrollTicking = false;
  if (header) {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (darkSection) {
      const rect = darkSection.getBoundingClientRect();
      const probe = (header.offsetHeight || 84) + 24;
      header.classList.toggle('is-dark', rect.top <= probe && rect.bottom > probe);
    }
  }
  if (navSections.length) {
    const probe = (header?.offsetHeight || 84) + 130;
    let active = null;
    if (window.scrollY > 180) {
      for (const item of navSections) {
        const rect = item.el.getBoundingClientRect();
        if (rect.top <= probe && rect.bottom > probe) {
          active = item.link;
          break;
        }
      }
    }
    navLinks.forEach((link) => {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
}
function requestScroll() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(onScroll);
}
window.addEventListener('scroll', requestScroll, { passive: true });
window.addEventListener('resize', requestScroll);
onScroll();

/* ---------------------------------- projects ---------------------------------- */
let projectList = [];
try {
  const dataNode = $('#projects-data');
  projectList = dataNode ? JSON.parse(dataNode.textContent || '[]') : [];
} catch {
  projectList = [];
}
const projectMap = new Map(projectList.map((p) => [p.id, p]));
const featuredProjects = projectList.filter((p) => p.featured);
const projectTabs = $$('.project-tab');
const projectPanels = $$('.project-panel-inner');
let currentProject = null;
let umbrella = null;

function stopVideos(keepPoster = null) {
  $$('.poster video').forEach((video) => {
    const poster = video.closest('.poster');
    if (keepPoster && poster === keepPoster) return;
    video.pause();
    video.removeAttribute('src');
    try {
      video.load();
    } catch {}
    video.remove();
    poster?.classList.remove('is-playing');
    poster?.querySelector('.video-fallback')?.remove();
  });
}
function playPosterVideo(button) {
  const poster = button.closest('.poster');
  const panel = button.closest('.project-panel-inner');
  const src = button.dataset.video;
  if (!poster || !src || poster.classList.contains('is-playing')) return;
  stopVideos(poster);
  poster.querySelector('.video-fallback')?.remove();
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.className = 'poster-video';
  video.setAttribute('aria-label', button.dataset.videoTitle || '操作实录');
  const id = panel?.dataset.project;
  if (id) video.poster = `/media/${id}.webp`;
  const fallback = () => {
    poster.classList.remove('is-playing');
    video.remove();
    if (!poster.querySelector('.video-fallback')) {
      const note = document.createElement('p');
      note.className = 'video-fallback';
      note.textContent = '这段视频暂时无法播放，可以读项目手记。';
      poster.append(note);
    }
  };
  video.addEventListener('error', fallback, { once: true });
  video.src = src;
  poster.append(video);
  poster.classList.add('is-playing');
  video.play().catch(() => {});
}
function selectProject(id, options = {}) {
  const project = projectMap.get(id);
  if (!project || !project.featured) return false;
  if (currentProject === id && !options.force) {
    if (options.focusTab) projectTabs.find((tab) => tab.dataset.project === id)?.focus();
    return true;
  }
  if (currentProject !== id) stopVideos();
  projectTabs.forEach((tab) => {
    const active = tab.dataset.project === id;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  projectPanels.forEach((panel) => {
    const active = panel.dataset.project === id;
    panel.hidden = !active;
  });
  currentProject = id;
  if (options.focusTab) projectTabs.find((tab) => tab.dataset.project === id)?.focus();
  if (umbrella) {
    if (id === 'umbrella') umbrella.activate();
    else umbrella.pause();
  }
  if (options.scroll) scrollToEl(document.getElementById('projects'));
  return true;
}
projectTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectProject(tab.dataset.project));
  tab.addEventListener('keydown', (event) => {
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % projectTabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + projectTabs.length) % projectTabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = projectTabs.length - 1;
    else return;
    event.preventDefault();
    selectProject(projectTabs[next].dataset.project, { focusTab: true });
  });
});

document.addEventListener('click', (event) => {
  const playButton = event.target.closest('.play-btn[data-video]');
  if (playButton) {
    playPosterVideo(playButton);
    return;
  }
  const jump = event.target.closest('[data-project-jump]');
  if (jump && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    const id = jump.dataset.projectJump;
    if (selectProject(id)) {
      event.preventDefault();
      scrollToEl(document.getElementById('projects'));
      const selectedTab = projectTabs.find((tab) => tab.dataset.project === id);
      selectedTab?.focus({ preventScroll: true });
    }
    return;
  }
  const tryButton = event.target.closest('[data-try-umbrella]');
  if (tryButton) {
    event.preventDefault();
    if (selectProject('umbrella')) {
      const give = $('#give-umbrella');
      if (give) {
        scrollToEl(give.closest('.poster') || give);
        give.focus({ preventScroll: true });
      }
    }
  }
});
/* all works disclosure */
const toggleWorks = $('#toggle-works');
const allWorks = $('#all-works');
function setWorksOpen(open) {
  if (!toggleWorks || !allWorks) return;
  allWorks.hidden = !open;
  toggleWorks.setAttribute('aria-expanded', String(open));
  toggleWorks.textContent = open ? '收起全部作品' : '查看全部作品';
}
toggleWorks?.addEventListener('click', () => setWorksOpen(allWorks.hidden));
$$('[data-open-works]').forEach((button) => {
  button.addEventListener('click', () => {
    setWorksOpen(true);
    scrollToEl(document.getElementById('projects'));
  });
});

/* ---------------------------------- umbrella interaction ---------------------------------- */
umbrella = (() => {
  const stage = $('#umbrella-stage');
  if (!stage) return { activate() {}, pause() {} };
  const poster = stage.closest('.poster-umbrella') || stage.closest('.poster');
  const canvas = stage.querySelector('#rain-canvas');
  const ctx = canvas?.getContext('2d');
  const rig = stage.querySelector('#umbrella-rig');
  const handReach = stage.querySelector('#hand-reach');
  const handCatch = stage.querySelector('#hand-catch');
  const waterIdle = stage.querySelector('#water-idle');
  const waterReceived = stage.querySelector('#water-received');
  const arrow = stage.querySelector('#try-arrow');
  const arrowHead = stage.querySelector('#try-arrow-head');
  const giveButton = $('#give-umbrella');
  const resetButton = $('#reset-umbrella');
  const stageHint = $('#stage-hint');
  const liveRegion = stage.querySelector('#umbrella-live');
  const controls = $('#stage-controls');
  const idleCopy = controls?.querySelector('[data-stage-idle]');
  const doneNodes = $$('[data-stage-done]', controls || stage);
  const doneLink = poster?.querySelector('[data-stage-done] a.btn') || null;

  const state = {
    p: 0,
    phase: 'idle',
    raf: 0,
    drag: null,
    hintTimer: 0,
    active: false,
    inView: false,
    rainRaf: 0,
    rainRunning: false,
    rainLast: 0,
    drops: null,
    glyphs: null,
    pointer: { x: 0, y: 0, active: false },
    canvasScale: { x: 1, y: 1 },
  };
  const HAND_START = { x: 595, y: 410 };
  const AXIS = { x0: 406, y0: 59, x1: 447, y1: 90 };
  const SCALE = { a: 0.829, b: 0.743 };
  const ANGLE = { a: 13, b: -9 };
  const ROD_TRAVEL = 173;

  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const rodEnd = (axis, scale, angle) => {
    const rad = (angle * Math.PI) / 180;
    return {
      x: axis.x + scale * (-436 * Math.sin(rad)),
      y: axis.y + scale * (436 * Math.cos(rad)),
    };
  };
  const endRod = rodEnd({ x: AXIS.x1, y: AXIS.y1 }, SCALE.b, ANGLE.b);

  function apply(p) {
    const axis = { x: lerp(AXIS.x0, AXIS.x1, p), y: lerp(AXIS.y0, AXIS.y1, p) };
    const scale = lerp(SCALE.a, SCALE.b, p);
    const angle = lerp(ANGLE.a, ANGLE.b, p);
    rig.setAttribute(
      'transform',
      `translate(${axis.x.toFixed(2)} ${axis.y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${scale.toFixed(4)}) translate(-384 -48)`
    );
    const catchT = smooth((p - 0.52) / 0.4);
    const hx = lerp(HAND_START.x, endRod.x, p);
    const hy = lerp(HAND_START.y, endRod.y, p);
    const hs = lerp(0.87, 1.105, p);
    const handTransform = `translate(${hx.toFixed(2)} ${hy.toFixed(2)}) scale(${hs.toFixed(4)}) translate(-32 -48)`;
    handReach.setAttribute('transform', handTransform);
    handCatch.setAttribute('transform', handTransform);
    handReach.setAttribute('opacity', (1 - catchT).toFixed(3));
    handCatch.setAttribute('opacity', catchT.toFixed(3));

    const waterX = lerp(329, 492, p);
    const idleOpacity = (1 - catchT).toFixed(3);
    waterIdle.setAttribute('transform', `translate(${waterX.toFixed(2)} 458) scale(${lerp(1, 0.86, p).toFixed(4)})`);
    waterIdle.setAttribute('opacity', idleOpacity);
    waterReceived.setAttribute('transform', `translate(${waterX.toFixed(2)} 458) scale(${lerp(0.86, 1, p).toFixed(4)})`);
    waterReceived.setAttribute('opacity', catchT.toFixed(3));
    const arrowOpacity = Math.max(0, 1 - p * 18).toFixed(3);
    if (arrow) arrow.style.opacity = arrowOpacity;
    if (arrowHead) arrowHead.style.opacity = arrowOpacity;
    state.p = p;
  }

  function syncControls(phase) {
    const done = phase === 'received';
    if (idleCopy) idleCopy.hidden = done;
    doneNodes.forEach((node) => {
      node.hidden = !done;
    });
    if (giveButton) giveButton.hidden = done;
    stage.dataset.state = phase === 'catching' ? 'dragging' : phase;
    stage.classList.toggle('is-dragging', phase === 'dragging');
    if (phase !== 'drag') stage.classList.remove('is-grabbable');
  }
  function setPhase(phase) {
    state.phase = phase;
    syncControls(phase);
  }
  function cancelAnim() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
  }
  function animateTo(target, duration, onDone) {
    cancelAnim();
    const from = state.p;
    if (reduced() || duration <= 0) {
      apply(target);
      onDone?.();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      apply(lerp(from, target, eased));
      if (t < 1) state.raf = requestAnimationFrame(step);
      else {
        state.raf = 0;
        apply(target);
        onDone?.();
      }
    };
    state.raf = requestAnimationFrame(step);
  }
  function finishReceive() {
    cancelAnim();
    apply(1);
    setPhase('received');
    announceLive('伞递到了。要是递到一半又收回来呢？', liveRegion);
    if (document.activeElement === giveButton) doneLink?.focus({ preventScroll: true });
  }
  function receive(instant = false) {
    if (['received', 'catching', 'resetting'].includes(state.phase)) return;
    clearTimeout(state.hintTimer);
    if (stageHint) stageHint.textContent = '向右拖动伞柄';
    const from = state.p;
    if (reduced() || instant) {
      finishReceive();
      return;
    }
    const duration = from > 0.01 ? clamp((1 - from) * 520, 120, 320) : 520;
    setPhase('catching');
    animateTo(1, duration, finishReceive);
  }
  function reset(instant = false) {
    if (state.phase === 'idle') return;
    clearTimeout(state.hintTimer);
    cancelAnim();
    const finish = () => {
      setPhase('idle');
      if (stageHint) stageHint.textContent = '向右拖动伞柄';
      liveRegion.textContent = '';
      giveButton?.focus({ preventScroll: true });
    };
    if (reduced() || instant) {
      apply(0);
      finish();
      return;
    }
    setPhase('resetting');
    animateTo(0, 320, finish);
  }
  function showPullBackMessage() {
    if (!stageHint) return;
    stageHint.textContent = '伞还在你手里。';
    liveRegion.textContent = '伞还在你手里。';
    clearTimeout(state.hintTimer);
    state.hintTimer = setTimeout(() => {
      if (state.phase === 'idle' && stageHint) stageHint.textContent = '向右拖动伞柄';
    }, 1800);
  }
  function pointToDesign(event) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return { x: ((event.clientX - rect.left) * 792) / rect.width, y: ((event.clientY - rect.top) * 528) / rect.height };
  }
  function nearHandle(point) {
    const rod = rodEnd({ x: AXIS.x0, y: AXIS.y0 }, SCALE.a, ANGLE.a);
    return Math.hypot(point.x - rod.x, point.y - rod.y) <= 64;
  }
  function startDrag(event) {
    const drag = state.drag;
    if (!drag) return;
    drag.started = true;
    cancelAnim();
    clearTimeout(state.hintTimer);
    setPhase('dragging');
    stage.classList.add('is-dragging');
    try {
      stage.setPointerCapture(drag.id);
    } catch {}
    state.pointer.active = false;
  }
  function abortDrag() {
    const drag = state.drag;
    if (!drag && state.phase !== 'dragging') return;
    state.drag = null;
    stage.classList.remove('is-dragging');
    cancelAnim();
    if (state.p <= 0.01) {
      apply(0);
      setPhase('idle');
      return;
    }
    setPhase('settling');
    animateTo(0, reduced() ? 0 : 240, () => {
      setPhase('idle');
      if (stageHint) stageHint.textContent = '向右拖动伞柄';
    });
  }
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (state.phase !== 'idle') return;
    const point = pointToDesign(event);
    if (!nearHandle(point)) return;
    state.drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      started: false,
      moved: false,
      pointerType: event.pointerType,
    };
    if (event.pointerType === 'mouse') startDrag(event);
  });
  stage.addEventListener('pointermove', (event) => {
    const drag = state.drag;
    if (!drag || event.pointerId !== drag.id) {
      if (!drag && state.phase === 'idle' && event.pointerType === 'mouse') {
        stage.classList.toggle('is-grabbable', nearHandle(pointToDesign(event)));
      }
      if (event.pointerType === 'mouse') {
        const point = pointToDesign(event);
        state.pointer.x = point.x;
        state.pointer.y = point.y;
        state.pointer.active = !drag;
      }
      return;
    }
    if (!drag.started) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (drag.pointerType !== 'mouse') {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
          state.drag = null;
          return;
        }
        if (Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(dy)) return;
      }
      startDrag(event);
    }
    if (event.cancelable) event.preventDefault();
    const rect = stage.getBoundingClientRect();
    const travelPx = ROD_TRAVEL * (rect.width / 792);
    const p = clamp((event.clientX - drag.startX) / Math.max(1, travelPx), 0, 1);
    drag.moved = drag.moved || Math.abs(event.clientX - drag.startX) > 4;
    apply(p);
    if (stageHint) stageHint.textContent = p >= 0.72 ? '松开递出' : '向右拖动伞柄';
  });
  function endDrag(event) {
    const drag = state.drag;
    if (!drag || (event && event.pointerId !== drag.id)) return;
    state.drag = null;
    stage.classList.remove('is-dragging');
    try {
      stage.releasePointerCapture(drag.id);
    } catch {}
    if (!drag.started) {
      if (!event || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 8) receive();
      return;
    }
    if (state.p >= 0.72) {
      receive();
    } else {
      setPhase('settling');
      const wasDragged = drag.moved;
      animateTo(0, reduced() ? 0 : 280, () => {
        setPhase('idle');
        if (wasDragged) showPullBackMessage();
        else if (stageHint) stageHint.textContent = '向右拖动伞柄';
      });
    }
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', abortDrag);
  stage.addEventListener('lostpointercapture', () => {
    if (state.drag) abortDrag();
  });
  stage.addEventListener('pointerleave', () => {
    if (state.drag) return;
    stage.classList.remove('is-grabbable');
    state.pointer.active = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      abortDrag();
      stopRain();
      state.pointer.active = false;
    } else {
      syncRain();
    }
  });
  giveButton?.addEventListener('click', () => receive());
  resetButton?.addEventListener('click', () => reset());

  /* rain punctuation layer */
  const GLYPHS = [';', '/', '.', ',', ':', '(', ')'];
  const random = (min, max) => min + Math.random() * (max - min);
  function setupParticles() {
    if (state.drops) return;
    state.drops = Array.from({ length: 58 }, () => ({
      x: random(-20, 820),
      y: random(-40, 560),
      len: random(10, 34),
      speed: random(120, 310),
      alpha: random(0.14, 0.44),
      width: random(0.7, 1.25),
    }));
    state.glyphs = Array.from({ length: 20 }, () => ({
      x: random(48, 752),
      y: random(-20, 560),
      char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      size: random(10, 17),
      speed: random(34, 72),
      drift: random(-7, -2),
      alpha: random(0.25, 0.55),
      tone: Math.random() < 0.26 ? '#B33820' : Math.random() < 0.5 ? '#A89784' : '#C4B8A7',
      rx: 0,
      ry: 0,
    }));
  }
  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    if (!canvas || !ctx || rect.width < 2 || rect.height < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    state.canvasScale = { x: w / 792, y: h / 528 };
  }
  function drawRain(dt = 0) {
    if (!ctx || !canvas || !state.drops) return;
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;
    const sx = state.canvasScale.x;
    const sy = state.canvasScale.y;
    const animate = !reduced() && dt > 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (const drop of state.drops) {
      if (animate) {
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * dt * 0.28;
      }
      if (drop.y > 560) {
        drop.y = -30;
        drop.x = random(60, 860);
      }
      if (drop.x < -40) drop.x += 880;
      ctx.beginPath();
      ctx.strokeStyle = `rgba(142,125,108,${drop.alpha})`;
      ctx.lineWidth = Math.max(0.7, drop.width * sx);
      ctx.moveTo(drop.x * sx, drop.y * sy);
      ctx.lineTo((drop.x - drop.len * 0.28) * sx, (drop.y + drop.len) * sy);
      ctx.stroke();
    }
    for (const glyph of state.glyphs) {
      if (animate) {
        glyph.y += glyph.speed * dt;
        glyph.x += glyph.drift * dt;
      }
      if (glyph.y > 590) {
        glyph.y = -24;
        glyph.x = random(56, 756);
      }
      let targetX = 0;
      let targetY = 0;
      if (state.pointer.active && !state.drag) {
        const dx = glyph.x - state.pointer.x;
        const dy = glyph.y - state.pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < 80) {
          const force = (1 - dist / 80) * 9;
          targetX = (dx / dist) * force;
          targetY = (dy / dist) * force;
        }
      }
      glyph.rx += (targetX - glyph.rx) * Math.min(1, dt * 12 || 1);
      glyph.ry += (targetY - glyph.ry) * Math.min(1, dt * 12 || 1);
      ctx.globalAlpha = glyph.alpha;
      ctx.fillStyle = glyph.tone;
      ctx.font = `${glyph.size * sx}px Georgia, "Times New Roman", serif`;
      ctx.fillText(glyph.char, (glyph.x + glyph.rx) * sx, (glyph.y + glyph.ry) * sy);
    }
    ctx.globalAlpha = 1;
  }
  function rainLoop(now) {
    if (!state.rainRunning) return;
    const dt = Math.min(0.05, (now - state.rainLast) / 1000 || 0.016);
    state.rainLast = now;
    drawRain(dt);
    state.rainRaf = requestAnimationFrame(rainLoop);
  }
  function startRain() {
    setupParticles();
    resizeCanvas();
    if (reduced()) {
      drawRain(0);
      return;
    }
    if (state.rainRunning) return;
    state.rainRunning = true;
    state.rainLast = performance.now();
    state.rainRaf = requestAnimationFrame(rainLoop);
  }
  function stopRain() {
    state.rainRunning = false;
    if (state.rainRaf) cancelAnimationFrame(state.rainRaf);
    state.rainRaf = 0;
  }
  function syncRain() {
    const visible = state.active && stage.offsetParent !== null && state.inView;
    if (visible) startRain();
    else stopRain();
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        state.inView = entries.some((entry) => entry.isIntersecting);
        syncRain();
      },
      { threshold: 0.06 }
    );
    observer.observe(stage);
  } else {
    state.inView = true;
  }
  window.addEventListener('resize', () => {
    resizeCanvas();
    if (reduced() || !state.rainRunning) drawRain(0);
    if (state.active && stage.offsetParent !== null) syncRain();
  });
  apply(0);
  setPhase('idle');
  return {
    activate() {
      state.active = true;
      requestAnimationFrame(() => {
        resizeCanvas();
        syncRain();
      });
    },
    pause() {
      state.active = false;
      syncRain();
    },
  };
})();

if (featuredProjects.length) selectProject(featuredProjects[0].id, { force: true });

/* ---------------------------------- research example ---------------------------------- */
const researchDemo = $('#research-demo');
if (researchDemo) {
  const toggle = $('#example-toggle');
  const explain = $('#example-explain');
  const diagram = $('#demo-diagram');
  const third = $('#example-third');
  const copyA = explain.textContent;
  const copyB = '现在同一种颜色出现在两种形状上，光看颜色不够了。';
  const labelA = '已标注的示例：紫色圆形、橙色方形、紫色圆形；右边待判断的是一个橙色圆形';
  const labelB = '已标注的示例：紫色圆形、橙色方形、橙色圆形；右边待判断的是一个橙色圆形';
  toggle?.addEventListener('click', () => {
    const next = researchDemo.dataset.group === 'b' ? 'a' : 'b';
    researchDemo.dataset.group = next;
    toggle.textContent = next === 'b' ? '看原来那组' : '换一组示例';
    explain.textContent = next === 'b' ? copyB : copyA;
    diagram?.setAttribute('aria-label', next === 'b' ? labelB : labelA);
    if (third) third.dataset.color = next === 'b' ? 'orange' : 'purple';
  });
}

/* ---------------------------------- certificate dialog ---------------------------------- */
const certDialog = $('#cert-dialog');
const certOpeners = [$('#cert-open'), $('#cert-open-btn')].filter(Boolean);
let certReturnFocus = null;
function openCertDialog() {
  if (!certDialog || certDialog.open) return;
  certReturnFocus = document.activeElement;
  if (typeof certDialog.showModal === 'function') certDialog.showModal();
  else certDialog.setAttribute('open', '');
}
function closeCertDialog() {
  if (!certDialog) return;
  if (typeof certDialog.close === 'function' && certDialog.open) certDialog.close();
  else certDialog.removeAttribute('open');
}
certOpeners.forEach((button) => button.addEventListener('click', openCertDialog));
$('#cert-close')?.addEventListener('click', closeCertDialog);
certDialog?.addEventListener('click', (event) => {
  if (event.target === certDialog) closeCertDialog();
});
certDialog?.addEventListener('close', () => {
  certReturnFocus?.focus?.();
});

/* ---------------------------------- ideas universe ---------------------------------- */
const ideasRoot = $('#ideas');
if (ideasRoot) setupIdeas();

function setupIdeas() {
  const els = {
    stage: $('#ideas-stage'),
    field: $('#star-field'),
    links: $('#star-links'),
    preview: $('#idea-preview'),
    hint: $('#star-hint'),
    list: $('#ideas-list'),
    pagination: $('#ideas-pagination'),
    error: $('#ideas-error'),
    status: $('#ideas-status'),
    filters: $('#ideas-filters'),
    search: $('#ideas-search'),
    topic: $('#ideas-topic'),
    sort: $('#ideas-sort'),
    clear: $('#ideas-clear'),
    count: $('#ideas-count'),
    filterToggle: $('#ideas-filter-toggle'),
    views: $$('.ideas-views button'),
    topics: $$('#ideas-topics button'),
    trail: $('#trail'),
  };
  const SLOTS = {
    'value-founder-20261120-1': [34, 42],
    'value-founder-20261120-2': [17, 73],
    'value-founder-20261120-3': [28, 83],
    'value-founder-20261120-4': [48, 22],
    'value-founder-20261120-5': [64, 79],
    'value-founder-20261120-6': [11, 57],
    '481e6095-97aa-460f-887c-42034f720a13': [43, 60],
    '5915b528-c57b-4429-82bb-09158cad4232': [77, 77],
    'idea-real-world-20261030': [56, 90],
    'first-idea-ai-made-it-20261029': [88, 73],
  };
  const FALLBACK_SLOTS = [
    [14, 24], [54, 17], [90, 28], [14, 85], [68, 88], [93, 86],
    [10, 40], [60, 68], [80, 20], [40, 34], [26, 60], [72, 55],
    [22, 92], [84, 46], [50, 80], [92, 94], [8, 12], [38, 56],
  ];
  let ideas = [];
  let pageSize = matchMedia('(max-width: 760px)').matches ? 10 : 18;
  const state = { view: 'sky', query: '', topic: 'all', sort: 'new', page: 1, selectedId: null };
  let previewId = null;
  let pinnedId = null;
  let previewTimer = 0;
  let hideTimer = 0;
  let lastStar = null;
  let searchTimer = 0;

  const filteredIdeas = () => {
    const query = state.query.trim().toLowerCase();
    const list = ideas.filter((idea) => {
      if (state.topic !== 'all' && String(TOPICS.indexOf(topic(idea))) !== state.topic) return false;
      if (query && !`${idea.title} ${idea.body}`.toLowerCase().includes(query)) return false;
      return true;
    });
    list.sort((a, b) => {
      const cmp = String(a.updated).localeCompare(String(b.updated)) || a.id.localeCompare(b.id);
      return state.sort === 'old' ? cmp : -cmp;
    });
    return list;
  };
  const currentPageItems = (filtered) => {
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    state.page = clamp(state.page, 1, totalPages);
    return {
      totalPages,
      items: filtered.slice((state.page - 1) * pageSize, state.page * pageSize),
    };
  };
  const slotFor = (idea) => {
    if (SLOTS[idea.id]) return SLOTS[idea.id];
    const sorted = ideas.slice().sort((a, b) => a.id.localeCompare(b.id));
    const index = Math.max(0, sorted.findIndex((x) => x.id === idea.id));
    return FALLBACK_SLOTS[index % FALLBACK_SLOTS.length];
  };

  function saveHistory() {
    try {
      history.replaceState(
        { ...(history.state || {}), ideasState: { ...state, selectedId: pinnedId } },
        ''
      );
    } catch {}
  }
  function syncControls() {
    if (els.search) els.search.value = state.query;
    if (els.topic) els.topic.value = state.topic;
    if (els.sort) els.sort.value = state.sort;
    els.topics.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.topic === state.topic));
    });
    els.views.forEach((button) => {
      const active = button.dataset.view === state.view;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
  }
  function setView(view, focus = false) {
    state.view = view === 'list' ? 'list' : 'sky';
    if (state.view === 'list') {
      previewId = null;
      clearTimeout(previewTimer);
      clearTimeout(hideTimer);
    } else if (pinnedId) {
      previewId = pinnedId;
    }
    syncControls();
    render();
    if (state.view === 'sky' && pinnedId && ideas.some((i) => i.id === pinnedId)) {
      showPreview(pinnedId, { pin: true, keepFocus: true });
    }
    saveHistory();
    if (focus) {
      const active = els.views.find((button) => button.dataset.view === state.view);
      active?.focus();
    }
  }
  function applyViewVisibility(filtered) {
    const sky = state.view === 'sky';
    if (els.field) els.field.hidden = !sky;
    if (els.links) els.links.hidden = !sky;
    if (els.hint) els.hint.hidden = !sky;
    if (els.list) els.list.hidden = sky;
    if (els.preview) els.preview.hidden = !sky || !previewId;
    if (els.stage) els.stage.classList.toggle('has-preview', sky && Boolean(previewId));
    const { totalPages } = currentPageItems(filtered);
    if (els.pagination) {
      if (totalPages <= 1) {
        els.pagination.hidden = true;
        els.pagination.innerHTML = '';
      } else {
        els.pagination.hidden = false;
        els.pagination.innerHTML =
          `<button type="button" data-page="prev" ${state.page <= 1 ? 'disabled' : ''}>上一页</button>` +
          `<span>第 ${state.page} / ${totalPages} 页</span>` +
          `<button type="button" data-page="next" ${state.page >= totalPages ? 'disabled' : ''}>下一页</button>`;
      }
    }
  }
  function drawLines(activeId) {
    const svg = els.links;
    const field = els.field;
    if (!svg || !field || state.view !== 'sky' || !activeId) {
      if (svg) svg.innerHTML = '';
      return;
    }
    const stars = $$('.idea-star', field);
    const activeStar = stars.find((star) => star.dataset.id === activeId);
    if (!activeStar) {
      svg.innerHTML = '';
      return;
    }
    const activeIdea = ideas.find((idea) => idea.id === activeId);
    if (!activeIdea) return;
    const visible = new Map(stars.map((star) => [star.dataset.id, star]));
    const candidates = filteredIdeas().filter((idea) => idea.id !== activeId && visible.has(idea.id));
    const sameTopic = candidates.filter((idea) => topic(idea) === topic(activeIdea));
    const others = candidates.filter((idea) => topic(idea) !== topic(activeIdea));
    const targets = [...sameTopic, ...related(activeIdea, ideas).filter((idea) => visible.has(idea.id) && idea.id !== activeId)]
      .filter((idea, index, arr) => arr.findIndex((x) => x.id === idea.id) === index)
      .slice(0, 3);
    const fieldRect = field.getBoundingClientRect();
    const width = field.clientWidth;
    const height = field.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.style.width = `${width}px`;
    svg.style.height = `${height}px`;
    const center = (el) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - fieldRect.left, y: rect.top + rect.height / 2 - fieldRect.top };
    };
    const start = center(activeStar);
    const ns = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '';
    targets.forEach((idea) => {
      const target = visible.get(idea.id);
      if (!target) return;
      const end = center(target);
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', start.x.toFixed(1));
      line.setAttribute('y1', start.y.toFixed(1));
      line.setAttribute('x2', end.x.toFixed(1));
      line.setAttribute('y2', end.y.toFixed(1));
      line.setAttribute('stroke', 'rgba(232,196,150,.34)');
      line.setAttribute('stroke-width', '1');
      line.setAttribute('stroke-dasharray', idea.id === targets[targets.length - 1]?.id ? '0' : '0');
      svg.append(line);
    });
  }
  function hidePreview(clearPin = false) {
    clearTimeout(previewTimer);
    clearTimeout(hideTimer);
    previewId = null;
    if (clearPin) pinnedId = null;
    if (els.preview) {
      els.preview.hidden = true;
      els.preview.innerHTML = '';
    }
    if (els.stage) els.stage.classList.remove('has-preview');
    $$('.idea-star.is-previewing', els.field || document).forEach((star) => star.classList.remove('is-previewing'));
    $$('.idea-star.is-selected', els.field || document).forEach((star) => {
      if (star.dataset.id !== pinnedId) {
        star.classList.remove('is-selected');
        star.setAttribute('aria-pressed', 'false');
        const label = star.querySelector('.star-label');
        if (label) label.textContent = '';
      }
    });
    if (els.field) {
      $$('.idea-star', els.field).forEach((star) => {
        const isPinned = star.dataset.id === pinnedId;
        star.classList.toggle('is-selected', isPinned);
        star.setAttribute('aria-pressed', String(isPinned));
        const label = star.querySelector('.star-label');
        if (label) label.textContent = isPinned ? topic(ideas.find((i) => i.id === star.dataset.id) || {}) : '';
      });
    }
    if (els.links) els.links.innerHTML = '';
    if (clearPin) state.selectedId = null;
    saveHistory();
  }
  function showPreview(id, options = {}) {
    if (state.view !== 'sky') return;
    const idea = ideas.find((item) => item.id === id);
    if (!idea) return;
    clearTimeout(previewTimer);
    clearTimeout(hideTimer);
    previewId = id;
    if (options.pin) pinnedId = id;
    state.selectedId = pinnedId;
    if (!options.keepFocus) lastStar = els.field?.querySelector(`.idea-star[data-id="${CSS.escape(id)}"]`) || lastStar;
    if (els.field) {
      $$('.idea-star', els.field).forEach((star) => {
        const isPinned = star.dataset.id === pinnedId;
        const isPreviewing = star.dataset.id === id && !isPinned;
        star.classList.toggle('is-selected', isPinned);
        star.classList.toggle('is-previewing', isPreviewing);
        star.setAttribute('aria-pressed', String(isPinned));
        const label = star.querySelector('.star-label');
        if (label) label.textContent = isPinned || isPreviewing ? topic(ideas.find((i) => i.id === star.dataset.id) || {}) : '';
      });
    }
    const filtered = filteredIdeas();
    const visibleSame = filtered.filter((item) => item.id !== id && topic(item) === topic(idea));
    const nextSwap = visibleSame[0] || ideas.find((item) => item.id !== id && topic(item) === topic(idea) && filtered.some((f) => f.id === item.id));
    const excerpt = summary(idea.body, 96);
    els.preview.innerHTML =
      `<button type="button" class="preview-close" aria-label="关闭想法预览">×</button>` +
      `<p class="preview-meta">${esc(topic(idea))}<i>/</i>${esc(dateLabel(idea.updated))}</p>` +
      `<h3>${esc(idea.title)}</h3>` +
      `<p class="preview-excerpt">${esc(excerpt)}${idea.body.length > excerpt.length ? '…' : ''}</p>` +
      `<div class="preview-actions">` +
      `<a class="text-link strong" href="${articleURL(idea.id)}">阅读全文 <span aria-hidden="true">→</span></a>` +
      (nextSwap ? `<button type="button" class="text-link preview-swap" data-swap="${esc(nextSwap.id)}">换一篇同主题的</button>` : '') +
      `</div>`;
    els.preview.hidden = false;
    els.stage?.classList.add('has-preview');
    drawLines(id);
    saveHistory();
    if (options.focusClose) els.preview.querySelector('.preview-close')?.focus();
  }
  function scheduleShow(id, delay = 140) {
    clearTimeout(hideTimer);
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      showPreview(id);
    }, reduced() ? 0 : delay);
  }
  function scheduleHide(delay = 180) {
    clearTimeout(previewTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pinnedId) hidePreview(false);
    }, reduced() ? 0 : delay);
  }
  function renderStars(items) {
    if (!els.field) return;
    const frag = document.createDocumentFragment();
    items.forEach((idea) => {
      const [x, y] = slotFor(idea);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'idea-star';
      button.dataset.id = idea.id;
      button.style.left = `${x}%`;
      button.style.top = `${y}%`;
      button.setAttribute('aria-label', `${idea.title}，${topic(idea)}，${dateLabel(idea.updated)}`);
      button.setAttribute('aria-pressed', String(pinnedId === idea.id));
      if (pinnedId === idea.id) button.classList.add('is-selected');
      if (previewId === idea.id && pinnedId !== idea.id) button.classList.add('is-previewing');
      button.innerHTML = `<span class="star-ring" aria-hidden="true"></span><span class="sr-only">${esc(idea.title)}</span>`;
      const label = document.createElement('span');
      label.className = 'star-label';
      label.setAttribute('aria-hidden', 'true');
      if (pinnedId === idea.id || (previewId === idea.id && pinnedId !== idea.id)) label.textContent = topic(idea);
      button.append(label);
      frag.append(button);
    });
    els.field.replaceChildren(frag);
  }
  function renderList(items, filtered) {
    if (!els.list) return;
    const offset = (state.page - 1) * pageSize;
    els.list.innerHTML = items
      .map((idea, index) => {
        const excerpt = summary(idea.body, 92);
        return (
          `<a class="idea-row" href="${articleURL(idea.id)}">` +
          `<span class="idea-index">${pad(offset + index + 1)}</span>` +
          `<div><h3>${esc(idea.title)}</h3><p>${esc(excerpt)}${idea.body.length > excerpt.length ? '…' : ''}</p></div>` +
          `<span class="idea-meta">${esc(topic(idea))}<br>${esc(dateLabel(idea.updated))}</span>` +
          `</a>`
        );
      })
      .join('');
    if (!items.length) {
      els.list.innerHTML = `<p class="ideas-error" style="padding:36px 0">还没有找到匹配的想法。</p>`;
    }
  }
  function render() {
    if (!ideas.length) return;
    const filtered = filteredIdeas();
    const { items, totalPages } = currentPageItems(filtered);
    const ids = new Set(filtered.map((idea) => idea.id));
    if (pinnedId && !ids.has(pinnedId)) {
      hidePreview(true);
    }
    if (previewId && !ids.has(previewId)) {
      hidePreview(false);
    }
    if (els.count) els.count.textContent = `${filtered.length} / ${ideas.length} 个想法`;
    els.topics.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.topic === state.topic)));
    els.views.forEach((button) => {
      const active = button.dataset.view === state.view;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    if (els.search && document.activeElement !== els.search) els.search.value = state.query;
    if (els.topic) els.topic.value = state.topic;
    if (els.sort) els.sort.value = state.sort;
    renderStars(items);
    renderList(items, filtered);
    applyViewVisibility(filtered);
    if (state.view === 'sky' && previewId && ids.has(previewId)) {
      showPreview(previewId, { pin: previewId === pinnedId, keepFocus: true });
    } else {
      if (els.preview) els.preview.hidden = true;
      if (els.links) els.links.innerHTML = '';
    }
    if (els.pagination) {
      if (totalPages <= 1) els.pagination.hidden = true;
      else els.pagination.hidden = false;
    }
  }
  function announceCount(message) {
    if (els.status) announceLive(message, els.status);
  }
  function changeFilter(kind, value) {
    if (kind === 'topic') state.topic = value;
    if (kind === 'query') state.query = value;
    if (kind === 'sort') state.sort = value;
    state.page = 1;
    const filtered = filteredIdeas();
    const ids = new Set(filtered.map((idea) => idea.id));
    if (pinnedId && !ids.has(pinnedId)) hidePreview(true);
    render();
    announceCount(`找到 ${filtered.length} 个想法，共 ${ideas.length} 个。`);
    saveHistory();
  }

  /* events */
  els.views.forEach((button, index) => {
    button.addEventListener('click', () => setView(button.dataset.view));
    button.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowRight') next = (index + 1) % els.views.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + els.views.length) % els.views.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = els.views.length - 1;
      else return;
      event.preventDefault();
      setView(els.views[next].dataset.view, true);
    });
  });
  els.filterToggle?.addEventListener('click', () => {
    const open = els.filters.hidden;
    els.filters.hidden = !open;
    els.filterToggle.setAttribute('aria-expanded', String(open));
    if (open) els.search?.focus();
  });
  els.search?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => changeFilter('query', els.search.value.trim()), 140);
  });
  els.topic?.addEventListener('change', () => changeFilter('topic', els.topic.value));
  els.sort?.addEventListener('change', () => changeFilter('sort', els.sort.value));
  els.clear?.addEventListener('click', () => {
    state.query = '';
    state.topic = 'all';
    state.sort = 'new';
    state.page = 1;
    if (els.search) els.search.value = '';
    if (els.topic) els.topic.value = 'all';
    if (els.sort) els.sort.value = 'new';
    changeFilter('topic', 'all');
  });
  els.topics.forEach((button) => {
    button.addEventListener('click', () => {
      if (els.topic) els.topic.value = button.dataset.topic;
      changeFilter('topic', button.dataset.topic);
    });
  });
  els.pagination?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    const filtered = filteredIdeas();
    const { totalPages } = currentPageItems(filtered);
    state.page = clamp(state.page + (button.dataset.page === 'next' ? 1 : -1), 1, totalPages);
    render();
    announceCount(`第 ${state.page} 页，共 ${totalPages} 页。`);
    saveHistory();
    if (els.pagination) {
      const first = els.pagination.querySelector('button:not([disabled])');
      first?.focus({ preventScroll: true });
    }
  });
  els.field?.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    const star = event.target.closest('.idea-star');
    if (!star || state.view !== 'sky') return;
    if (els.stage && els.preview && !els.preview.hidden) clearTimeout(hideTimer);
    scheduleShow(star.dataset.id);
  });
  els.field?.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'touch') return;
    const star = event.target.closest('.idea-star');
    if (!star) return;
    if (star.contains(event.relatedTarget)) return;
    scheduleHide();
  });
  els.field?.addEventListener('focusin', (event) => {
    const star = event.target.closest('.idea-star');
    if (!star) return;
    lastStar = star;
    scheduleShow(star.dataset.id, 100);
  });
  els.field?.addEventListener('focusout', (event) => {
    if (els.stage && els.stage.contains(event.relatedTarget)) return;
    scheduleHide(120);
  });
  els.field?.addEventListener('click', (event) => {
    const star = event.target.closest('.idea-star');
    if (!star) return;
    event.stopPropagation();
    clearTimeout(previewTimer);
    clearTimeout(hideTimer);
    showPreview(star.dataset.id, { pin: true });
  });
  els.preview?.addEventListener('pointerenter', () => {
    clearTimeout(hideTimer);
    clearTimeout(previewTimer);
  });
  els.preview?.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    scheduleHide();
  });
  els.preview?.addEventListener('click', (event) => {
    event.stopPropagation();
    if (event.target.closest('.preview-close')) {
      clearTimeout(hideTimer);
      clearTimeout(previewTimer);
      hidePreview(true);
      if (lastStar) lastStar.focus({ preventScroll: true });
      return;
    }
    const swap = event.target.closest('[data-swap]');
    if (swap) {
      clearTimeout(hideTimer);
      clearTimeout(previewTimer);
      showPreview(swap.dataset.swap, { pin: true });
      const nextSwap = els.preview.querySelector('[data-swap]');
      (nextSwap || els.preview.querySelector('.preview-close'))?.focus({ preventScroll: true });
    }
  });
  els.stage?.addEventListener('click', (event) => {
    if (state.view !== 'sky') return;
    if (event.target.closest('.idea-star') || event.target.closest('.idea-preview')) return;
    if (pinnedId || previewId) {
      hidePreview(true);
      if (lastStar) lastStar.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (els.preview && !els.preview.hidden) {
      hidePreview(true);
      if (lastStar) lastStar.focus({ preventScroll: true });
    }
  });
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const nextSize = matchMedia('(max-width: 760px)').matches ? 10 : 18;
      if (nextSize !== pageSize) {
        pageSize = nextSize;
        state.page = 1;
        render();
      } else if (previewId) {
        drawLines(previewId);
      }
    }, 160);
  });

  function showError() {
    if (els.field) els.field.hidden = true;
    if (els.hint) els.hint.hidden = true;
    if (els.links) els.links.hidden = true;
    if (els.list) els.list.hidden = true;
    if (els.preview) els.preview.hidden = true;
    if (els.pagination) els.pagination.hidden = true;
    if (els.error) {
      els.error.hidden = false;
      els.error.innerHTML =
        '<p>想法暂时没有加载出来。可以稍后再试，或者先订阅 RSS。</p>' +
        '<div style="display:flex;gap:22px;flex-wrap:wrap"><button type="button" class="text-link" id="ideas-retry">重新加载</button><a class="text-link" href="/feed.xml">订阅 RSS <span aria-hidden="true">↗</span></a></div>';
      $('#ideas-retry')?.addEventListener('click', loadIdeas);
    }
    if (els.count) els.count.textContent = '';
  }
  function restoreFromHistory() {
    const saved = history.state && history.state.ideasState;
    if (!saved || typeof saved !== 'object') return;
    if (saved.view === 'sky' || saved.view === 'list') state.view = saved.view;
    if (typeof saved.query === 'string') state.query = saved.query;
    if (saved.topic === 'all' || ['0', '1', '2'].includes(String(saved.topic))) state.topic = String(saved.topic);
    if (saved.sort === 'new' || saved.sort === 'old') state.sort = saved.sort;
    if (Number.isInteger(saved.page) && saved.page > 0) state.page = saved.page;
    if (saved.selectedId && ideas.some((idea) => idea.id === saved.selectedId)) {
      pinnedId = saved.selectedId;
      previewId = pinnedId;
      state.selectedId = pinnedId;
    }
  }
  async function loadIdeas() {
    if (els.error) {
      els.error.hidden = true;
      els.error.innerHTML = '';
    }
    try {
      const response = await fetch('/api/ideas', { cache: 'no-store' });
      if (!response.ok) throw new Error('api');
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('shape');
      ideas = data;
    } catch (error) {
      try {
        if (!['127.0.0.1', 'localhost'].includes(location.hostname)) throw error;
        const response = await fetch('/published-preview.json');
        if (!response.ok) throw error;
        const data = await response.json();
        if (!Array.isArray(data)) throw error;
        ideas = data;
      } catch {
        showError();
        return;
      }
    }
    restoreFromHistory();
    syncControls();
    render();
    if (state.view === 'sky' && pinnedId) showPreview(pinnedId, { pin: true, keepFocus: true });
    if (els.trail && location.hash === '#trail') els.trail.open = true;
  }
  loadIdeas();
}

/* ---------------------------------- reading pages ---------------------------------- */
const radarDemo = document.querySelector('[data-radar-demo]');
if (radarDemo) {
  const scope = radarDemo.closest('.radar-feature') || radarDemo.parentElement || document;
  const toggle = scope.querySelector('[data-radar-toggle]');
  const full = radarDemo.querySelector('[data-radar-full]');
  const short = radarDemo.querySelector('[data-radar-short]');
  const personalValue = radarDemo.querySelector('[data-personal-value]');
  const personalNote = radarDemo.querySelector('[data-personal-note]');
  const live = radarDemo.querySelector('[data-radar-live]');
  let shortMode = false;
  const setRadarMode = (next) => {
    shortMode = next;
    radarDemo.dataset.mode = shortMode ? 'short' : 'full';
    if (full) full.hidden = shortMode;
    if (short) short.hidden = !shortMode;
    if (personalValue) personalValue.textContent = shortMode ? '待核实' : '5 月 8 日';
    if (personalNote) personalNote.textContent = shortMode ? '通知没有写学生截止时间，这一栏先留空。' : '来自原文同一句通知。';
    if (toggle) toggle.textContent = shortMode ? '看含两个日期的通知' : '试试只有报送日期';
    if (live) announceLive(
      shortMode
        ? '示例只写了学院报送日期。个人报名一栏留空，标记为待核实。'
        : '示例包含个人报名和学院报送两个日期。',
      live
    );
  };
  toggle?.addEventListener('click', () => setRadarMode(!shortMode));
}
$$('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    const status = button.parentElement?.querySelector('[role="status"]') || $('#copy-status');
    try {
      await navigator.clipboard.writeText(window.location.href);
      if (status) status.textContent = '链接已复制';
      button.textContent = '已复制链接';
    } catch {
      if (status) status.textContent = '请复制地址栏中的链接';
    }
  });
});

/* ---------------------------------- legacy hash routes on home ---------------------------------- */
const ALIASES = { 'hutb-radar': 'radar', 'the-one-life': 'life' };
function handleLegacyHash() {
  const hash = location.hash;
  if (hash.startsWith('#project/')) {
    let raw = hash.slice('#project/'.length);
    try {
      raw = decodeURIComponent(raw);
    } catch {}
    const id = ALIASES[raw] || raw;
    if (projectMap.has(id)) {
      location.replace(`/projects/${encodeURIComponent(id)}/`);
      return;
    }
    try {
      history.replaceState(null, '', `${location.pathname}${location.search}#projects`);
    } catch {}
    announceLive('没有找到这个项目，已回到作品区。', $('#umbrella-live') || document.body);
    scrollToEl(document.getElementById('projects'));
    return;
  }
  if (hash === '#umbrella') {
    if (selectProject('umbrella', { force: true })) {
      const give = $('#give-umbrella');
      requestAnimationFrame(() => {
        scrollToEl(document.getElementById('projects'));
        give?.focus({ preventScroll: true });
      });
    }
    return;
  }
  if (hash === '#trail') {
    const trail = $('#trail');
    if (trail) trail.open = true;
  }
}
if (document.getElementById('main')?.querySelector('.hero')) {
  window.addEventListener('hashchange', handleLegacyHash);
  handleLegacyHash();
}
