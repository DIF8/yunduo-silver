// Shared by the desktop renderer, the browser extension and the offline preview.
// This module owns only its shadow tree. No selectors depend on message contents.
function mountYunduo({ asset, options = {}, desktop = false }) {
  const M = YunduoMotion;
  const prefs = { level: 25, intro: true, motion: true, ...options };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const host = document.createElement('div');
  host.id = 'yunduo-silver';
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483600;pointer-events:none;overflow:hidden';
  const root = host.attachShadow({ mode: 'closed' });
  const node = (tag, parent, style) => {
    const item = document.createElement(tag);
    item.style.cssText = style;
    parent.append(item);
    return item;
  };
  const full = 'position:absolute;inset:0;width:100%;height:100%;';
  const art = node('div', root, full + 'pointer-events:none;opacity:0;');
  art.setAttribute('aria-hidden', 'true');
  document.documentElement.append(host);
  const events = new AbortController();
  const on = (target, name, fn, config = {}) =>
    target.addEventListener(name, fn, { ...config, signal: events.signal });

  let portrait, movie, curtain, outside, ring, url, watchdog, timer, frame;
  let disposed = false, intro = !!prefs.intro && !reduce.matches;
  let age = intro ? -1 : 4.5, last, painted = -1, portraitFailed = false;
  let previousPath, allowed = true;
  const still = () => !prefs.motion || reduce.matches;
  const level = () => Math.min(.36, M.clamp(Number(prefs.level) / 100 || 0));
  const canRun = () => !document.hidden && allowed && !disposed;
  function route() {
    const path = location.pathname;
    if (path === previousPath) return;
    previousPath = path;
    allowed = desktop
      ? !/^\/(settings|login|auth|onboarding|detached-window|graphics-prewarmer)\b/.test(path)
      : /^\/(?:$|c\/|g\/|codex(?:\/|$)|project\/|t\/)/.test(path);
    host.hidden = !allowed;
    host.style.display = allowed ? 'block' : 'none';
    if (!allowed && intro) finish(true);
    sync();
  }
  function fit() {
    const { scale, x, y } = M.camera(innerWidth, innerHeight, 0);
    const rect = 'position:absolute;left:' + x + 'px;top:' + y +
      'px;width:' + 1920*scale + 'px;height:' + 1080*scale + 'px;';
    const soft = 'linear-gradient(transparent,#000 18%,#000 76%,transparent)';
    const mask = x > 1 ? soft + ',linear-gradient(90deg,transparent,#000 29%,#000 92%,transparent)' : soft;
    const paintStyle = rect + 'mask-image:' + mask + ';mask-composite:intersect;pointer-events:none;';
    if (portrait) portrait.node.style.cssText = paintStyle;
    if (outside) outside.style.cssText = paintStyle;
    if (movie) {
      const edge = Math.min(85 * scale, Math.max(x,y) * 1.4);
      movie.style.cssText = rect + 'object-fit:contain;pointer-events:none;';
      if (edge > 1) movie.style.maskImage = 'linear-gradient(' + (x > 1 ? '90deg' : '180deg') +
        ',transparent,black ' + edge + 'px,black calc(100% - ' + edge + 'px),transparent)';
    }
    if (ring) {
      const dpr = Math.min(devicePixelRatio, 2, 2560 / Math.max(1, innerWidth));
      ring.width = Math.round(innerWidth * dpr);
      ring.height = Math.round(innerHeight * dpr);
      ring.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
    }
  }
  function sweep() {
    const { cx, cy, r, scale } = M.camera(innerWidth, innerHeight, age);
    const disc = 'circle at ' + cx + 'px ' + cy + 'px,transparent ' + r + 'px,#000 ' + (r + 1) + 'px';
    curtain.style.maskImage = 'radial-gradient(' + disc + ')';
    if (portrait) {
      const ctx = outside.getContext('2d');
      ctx.clearRect(0,0,1440,810);
      ctx.drawImage(portrait.node,0,0);
      outside.parentNode.style.opacity = M.ease(.01,.53,age);
    }
    const ctx = ring.getContext('2d');
    ctx.clearRect(0,0,innerWidth,innerHeight);
    ctx.beginPath();
    ctx.arc(cx,cy,r,0,Math.PI*2);
    const widths = [110,76,52,34,21,13,8,5,2.5];
    const alpha = [5,9,15,24,44,72,124,216,246];
    for (let i=0; i<widths.length; i++) {
      ctx.lineWidth = widths[i] * scale;
      ctx.strokeStyle = i < 6 ? '#ab97ff' : '#eee9ff';
      ctx.globalAlpha = M.clamp(age/.075) * alpha[i] / 255;
      ctx.stroke();
    }
  }
  function cancel() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clearTimeout(watchdog);
    last = undefined;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    events.abort();
    cancel();
    clearInterval(routeTimer);
    freeMovie();
    portrait?.dispose();
    host.remove();
  }
  function freeMovie() {
    if (movie) {
      movie.onerror = movie.onended = null;
      movie.pause();
      movie.removeAttribute('src');
      movie.load();
    }
    if (url) URL.revokeObjectURL(url);
    url = movie = curtain = outside = ring = null;
    root.querySelector('button')?.remove();
  }
  function finish(skip) {
    if (disposed || !intro) return;
    intro = false;
    if (skip) age = 4.5;
    freeMovie();
    if (portraitFailed) { dispose(); return; }
    sync();
  }
  function paint() {
    if (!portrait || age < 0) return;
    const strength = M.opacity(age, level());
    if (art.style.opacity !== String(strength)) art.style.opacity = strength;
    const t = still() ? 0 : age;
    if (strength > 0 && painted !== t) {
      portrait.draw(t);
      painted = t;
    }
  }
  function tick(now) {
    if (!canRun()) return;
    try {
      if (intro && movie) {
        age = movie.currentTime - M.reveal;
        if (age >= M.duration) { finish(false); return; }
        if (age >= 0) { paint(); sweep(); }
      } else if (!intro) {
        if (last !== undefined) age += Math.max(0, now - last) / 1000;
        paint();
      }
      last = now;
      if (intro || age < 3.04) frame = requestAnimationFrame(tick);
      else if (!still() && level() > 0) {
        const t = age % 12;
        const blink = (t > 1.98 && t < 2.45) || (t > 6.48 && t < 6.98) || (t > 9.97 && t < 10.40);
        if (blink) frame = requestAnimationFrame(tick);
        else timer = setTimeout(() => { frame = requestAnimationFrame(tick); }, 28);
      }
    } catch { dispose(); }
  }
  function sync() {
    cancel();
    if (!canRun()) { movie?.pause(); return; }
    if (intro && movie) {
      watchdog = setTimeout(() => finish(true), 12500);
      movie.play().catch(() => {
        if (canRun() && movie?.paused) finish(true);
      });
    }
    if (movie || portrait) frame = requestAnimationFrame(tick);
  }
  function open(blob) {
    if (!intro || disposed) return;
    const skip = node('button', root, full +
      'padding:0;border:0;display:block;background:transparent;pointer-events:auto;cursor:pointer;-webkit-app-region:no-drag;');
    skip.type = 'button';
    skip.setAttribute('aria-label','跳过云朵片头');
    curtain = node('div', skip, full + 'background:black;pointer-events:none;');
    movie = node('video', curtain, full);
    movie.muted = true;
    movie.playsInline = true;
    movie.disablePictureInPicture = true;
    movie.onerror = movie.onended = () => finish(true);
    movie.src = url = URL.createObjectURL(blob);
    const black = node('div', curtain, full + 'background:black;opacity:0;');
    outside = node('canvas', black, '');
    outside.width = 1440;
    outside.height = 810;
    ring = node('canvas', skip, full + 'pointer-events:none;');
    skip.onclick = () => finish(true);
    fit();
    sync();
  }
  function update(next) {
    Object.assign(prefs, next);
    if (intro && (!prefs.intro || reduce.matches)) finish(true);
    else sync();
  }
  on(window, 'resize', fit);
  on(document, 'visibilitychange', sync);
  on(reduce, 'change', () => update({}));
  on(window, 'pagehide', e => { if (!e.persisted) dispose(); });
  on(window, 'pageshow', sync);
  on(window, 'keydown', e => {
    if (!intro || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      // Do not take typing away from an editor that was already focused.
      if (e.key !== 'Escape' && (e.target?.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName))) {
        finish(true);
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      finish(true);
    } else if (e.key.length === 1) finish(true);
  }, { capture:true });
  // Prefer the Navigation API on current Chromium. Fall back for older hosts.
  const routeTimer = window.navigation ? null : setInterval(route, 650);
  if (window.navigation) on(window.navigation, 'currententrychange', route);
  route();
  const ready = Promise.resolve().then(() => asset('Yunduo.dat'))
    .then(blob => YunduoPortrait.create(blob, reduce.matches))
    .then(result => {
      if (disposed) { result.dispose(); return; }
      portrait = result;
      art.append(portrait.node);
      fit();
      sync();
    }).catch(() => {
      portraitFailed = true;
      if (!intro) dispose();
    });
  if (intro) Promise.resolve().then(() => asset('SilverLayer.mp4')).then(open).catch(() => finish(true));
  return { dispose, update, ready };
}
