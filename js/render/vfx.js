/*
 * VFX — the toolkit behind how the element moves look.
 *
 * Crisp pixel shapes shaded through colour RAMPS (dark -> bright, never one colour plus white),
 * additive LIGHT, PARTICLES that behave like what they are (embers rise and cool, sparks streak and
 * bounce, smoke billows, drops splash), MARKS left on the ground (scorch, puddles, frost, cracks) and
 * a few SCREEN tricks (shockwave ripples, heat haze, coloured flashes, focus lines).
 *
 * Moves reach it as A.fx (js/game/abilities.js): the same functions, with the game filled in.
 *
 * Shapes draw in SCREEN pixels (world + ox / oy, like every move's draw). Particles, marks, ripples and
 * lamps live in WORLD pixels.
 *
 *   VFX.ramp([...hex])                     a ramp, dark -> bright; ramp.at(k) picks along it (banded)
 *   VFX.light(x, y, r, col, a)             additive glow (screen px), drawn over the moves this frame
 *   VFX.lamp(g, x, y, r, col, i)           light up dark places (world px), this frame
 *   VFX.burst(g, type, x, y, n, o)         a burst of particles (types: see PART below)
 *   VFX.emit(g, type, x, y, o)             one particle
 *   VFX.decal(g, kind, x, y, o)            a mark on the ground (kind: 'scorch' 'puddle' 'frost' 'crack' 'glow', or a draw fn)
 *   VFX.ripple(g, x, y, r, dur, amp)       a shockwave ripple through the picture
 *   VFX.haze(g, x, y, w, h, dur, amp)      heat haze over a box
 *   VFX.flash(g, col, a, dur)              a coloured flash over the whole view (additive)
 *   VFX.focus(g, x, y, dur, col)           anime focus lines rushing in to a point
 *   shapes: line disc ellipse ring blob flame tongue blaze fireball explosion boltPath bolt lightning
 *           slash beam wave orb trail shard cloud rune star crack rock spiral
 */
(function (ERX) {
  'use strict';

  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const low = () => !!(ERX.Settings && ERX.Settings.get('video.lowDetail'));
  /** A repeatable 0..1 number from two integers. */
  function hash(a, b) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return h.length === 4 ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

  // ================================================================== RAMPS
  /** A colour ramp, dark -> bright. ramp.at(k): the colour k (0..1) of the way up, in bands. */
  function ramp(cols) {
    const r = cols.slice();
    r.at = (k) => r[clamp(Math.floor(k * r.length), 0, r.length - 1)];
    r.top = r[r.length - 1];
    return r;
  }

  // ================================================================= PIXELS
  function px(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  /** A crisp pixel line, w px thick. */
  function line(ctx, x0, y0, x1, y1, col, w) {
    if (!(isFinite(x0) && isFinite(y0) && isFinite(x1) && isFinite(y1))) return;
    w = w || 1; ctx.fillStyle = col;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = w >> 1;
    let err = dx - dy, n = dx + dy + 2;
    while (n-- > 0) {
      ctx.fillRect(x0 - o, y0 - o, w, w);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  /** A filled disc. */
  function disc(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    const cx = Math.round(x), cy = Math.round(y);
    if (r < 0.75) { ctx.fillRect(cx, cy, 1, 1); return; }
    const R = Math.round(r);
    for (let dy = -R; dy <= R; dy++) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); }
  }
  /** A filled ellipse. */
  function ellipse(ctx, x, y, rx, ry, col) {
    ctx.fillStyle = col;
    const cx = Math.round(x), cy = Math.round(y), R = Math.round(ry);
    if (R < 1) { ctx.fillRect(Math.round(cx - rx), cy, Math.max(1, Math.round(rx * 2)), 1); return; }
    for (let dy = -R; dy <= R; dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)))); ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); }
  }
  /** A ring w px thick; sq squashes it flat (0.35 = a ring on the ground). */
  function ring(ctx, x, y, r, col, w, sq) {
    w = w || 1; sq = sq || 1; ctx.fillStyle = col;
    if (r < 1) { ctx.fillRect(Math.round(x), Math.round(y), 1, 1); return; }
    const cx = Math.round(x), cy = Math.round(y), ri = r - w, R = Math.ceil(r * sq);
    for (let dy = -R; dy <= R; dy++) {
      const yy = dy / sq, xo = Math.sqrt(Math.max(0, r * r - yy * yy));
      const l = Math.round(cx - xo), rr = Math.round(cx + xo);
      if (ri <= 0 || Math.abs(yy) >= ri) { ctx.fillRect(l, cy + dy, rr - l + 1, 1); continue; }
      const xi = Math.sqrt(ri * ri - yy * yy), li = Math.round(cx - xi), ri2 = Math.round(cx + xi);
      ctx.fillRect(l, cy + dy, Math.max(1, li - l), 1);
      ctx.fillRect(ri2 + (ri2 - li > 0 ? 1 : 0), cy + dy, Math.max(1, rr - ri2), 1);
    }
  }
  /** A round blob, shaded: a shadow under it, a highlight up and to the left. R[i] is its colour. */
  function blob(ctx, x, y, r, R, i, wob, t) {
    const n = R.length; i = clamp(Math.round(i), 0, n - 1);
    const lo = R[Math.max(0, i - 1)], hi = R[Math.min(n - 1, i + 1)];
    if (wob) { wobble(ctx, x + r * 0.15, y + r * 0.15, r, lo, wob, t); wobble(ctx, x, y, r * 0.86, R[i], wob, t + 1); }
    else { disc(ctx, x + r * 0.15, y + r * 0.18, r, lo); disc(ctx, x, y, r * 0.86, R[i]); }
    if (r >= 2) disc(ctx, x - r * 0.3, y - r * 0.32, r * 0.42, hi);
  }
  /** A disc whose edge wobbles (fire, water, goo). */
  function wobble(ctx, x, y, r, col, amt, t) {
    ctx.fillStyle = col;
    const cx = Math.round(x), cy = Math.round(y), R = Math.round(r * (1 + amt));
    for (let dy = -R; dy <= R; dy++) {
      const rr = r * (1 + amt * Math.sin(t * 13 + dy * 0.9) * 0.9);
      const hw = Math.sqrt(Math.max(0, rr * rr - dy * dy));
      if (hw <= 0) continue;
      const sh = Math.sin(t * 9 + dy * 0.6) * amt * r * 0.4;
      ctx.fillRect(Math.round(cx - hw + sh), cy + dy, Math.max(1, Math.round(hw * 2)), 1);
    }
  }

  // ================================================================== LIGHT
  // Additive glows in 6 dithered bands (soft, but still pixels). Queued by the moves as they draw,
  // put on the picture once they're all down (game-screen.js calls VFX.flush).
  const glowCache = new Map();
  function glowSprite(col, r) {
    const key = col + '|' + r;
    let cv = glowCache.get(key);
    if (cv) return cv;
    const s = r * 2 + 1;
    cv = ERX.makeCanvas(s, s);
    const c = cv.getContext('2d'), img = c.createImageData(s, s), d = img.data, rgb = hexRgb(col);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const q = Math.hypot(x - r, y - r) / (r + 0.5);
      if (q >= 1) continue;
      const lv = Math.pow(1 - q, 1.8) * 6, band = Math.floor(lv), a = (band + (lv - band > ERX.bayer(x, y) ? 1 : 0)) / 6;
      if (a <= 0) continue;
      const i = (y * s + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = Math.round(a * 255);
    }
    c.putImageData(img, 0, 0);
    if (glowCache.size > 700) glowCache.clear();
    glowCache.set(key, cv);
    return cv;
  }
  const qr = (r) => (r <= 12 ? Math.max(1, Math.round(r)) : r <= 40 ? Math.round(r / 2) * 2 : Math.min(160, Math.round(r / 6) * 6));
  const LQ = [];
  /** Additive glow at (x, y) screen px. */
  function light(x, y, r, col, a) {
    if (LQ.length >= 3000 || !(r >= 1) || !isFinite(x) || !isFinite(y)) return;
    LQ.push(x, y, r, col, a === undefined ? 0.5 : a);
  }
  /** Put every queued glow onto ctx (and empty the queue). */
  function flush(ctx) {
    if (!LQ.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < LQ.length; i += 5) {
      const a = clamp(LQ[i + 4], 0, 1);
      if (a < 0.01) continue;
      const r = qr(LQ[i + 2]), cv = glowSprite(LQ[i + 3], r);
      ctx.globalAlpha = a;
      ctx.drawImage(cv, Math.round(LQ[i] - r), Math.round(LQ[i + 1] - r));
    }
    ctx.restore();
    LQ.length = 0;
  }
  /** Light up dark places this frame (world px): read by the game's lighting (game-screen.js _lights). */
  function lamp(g, x, y, r, col, inten) {
    const L = g._vfxLamps || (g._vfxLamps = []);
    if (L.length < 40) L.push({ x, y, r, color: col || null, intensity: inten === undefined ? 1 : inten });
  }
  /** (game-screen.js) The lamps lit since last frame; empties the list. */
  function takeLamps(g) { const L = g._vfxLamps; g._vfxLamps = null; return L || []; }

  // ============================================================== PARTICLES
  // Each type: how it moves (defaults) and how it's drawn (the switch in drawPart).
  const PART = {
    ember: { life: 0.8, grav: -40, drag: 1.2, add: true },     // rises, flickers, cools down the ramp
    spark: { life: 0.35, grav: 260, drag: 0.6, add: true, bounce: 0.4 },   // a streak that falls and bounces
    smoke: { life: 1.1, grav: -14, drag: 1.8, size: 3, grow: 6, a: 0.55 },  // a billow that swells and fades
    puff: { life: 0.5, grav: 0, drag: 3, size: 2, grow: 4, a: 0.8 },       // dust / steam / foam
    debris: { life: 1.2, grav: 420, drag: 0.4, size: 2, bounce: 0.35 },    // a chunk that tumbles and bounces
    drop: { life: 1, grav: 420, drag: 0.2, splash: true },     // a drop that splashes when it lands
    mote: { life: 1, grav: -6, drag: 1, add: true, wob: 6 },   // a floaty speck of light
    flake: { life: 1.6, grav: 22, drag: 1.4, wob: 8 },         // snow
    leaf: { life: 1.6, grav: 40, drag: 1.6, wob: 14 },         // leaves, petals, feathers
    glint: { life: 0.3, add: true, size: 3 },                  // a 4-point twinkle
    ringp: { life: 0.4, size: 2, grow: 12 },                   // a thin ring that spreads out
    streak: { life: 0.25, drag: 0.5, size: 8 },                // a speed line
    arc: { life: 0.25, add: true, size: 5 },                   // a little crackle of lightning
    bubble: { life: 1, grav: -30, drag: 1.2, wob: 10, size: 2 }, // a rising bubble that pops
    shard: { life: 0.9, grav: 360, drag: 0.4, size: 3, bounce: 0.3 },   // glass / ice / crystal, spinning
  };
  const CAP = 1600;
  function parts(g) { return g._vfxParts || (g._vfxParts = []); }
  /** One particle. o: vx vy life size col R (a ramp: drawn from its top down over its life) grav drag add glow grow a ... */
  function emit(g, type, x, y, o) {
    const L = parts(g);
    if (L.length >= CAP) return null;
    const p = { type, x, y, vx: 0, vy: 0, t: 0, life: 0.6, size: 1, grav: 0, drag: 0, a: 1, seed: (Math.random() * 1e6) | 0, rot: Math.random() * TAU, vr: rnd(-8, 8) };
    Object.assign(p, PART[type], o);
    p.life *= o && o.lifeJit === 0 ? 1 : rnd(0.8, 1.2);
    L.push(p);
    return p;
  }
  /**
   * A burst of n particles flying out of (x, y).
   * o: speed [lo, hi], angle (radians; omit = all round), spread (radians, default all round), jitter (px),
   *    vx / vy (added to every one), life [lo, hi], size [lo, hi] or n, plus anything emit takes.
   */
  function burst(g, type, x, y, n, o) {
    o = o || {};
    if (low()) n = Math.ceil(n * 0.5);
    const sp = o.speed || [20, 80], spread = o.spread === undefined ? TAU : o.spread, j = o.jitter || 0;
    const base = Object.assign({}, o);
    delete base.speed; delete base.angle; delete base.spread; delete base.jitter;
    for (let i = 0; i < n; i++) {
      const a = o.angle === undefined ? Math.random() * TAU : o.angle + (Math.random() - 0.5) * spread, s = rnd(sp[0], sp[1]);
      const p = Object.assign({}, base, { vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s + (o.vy || 0) });
      if (Array.isArray(o.life)) p.life = rnd(o.life[0], o.life[1]);
      if (Array.isArray(o.size)) p.size = Math.round(rnd(o.size[0], o.size[1]));
      if (Array.isArray(o.col)) p.col = o.col[(Math.random() * o.col.length) | 0];
      emit(g, type, x + rnd(-j, j), y + rnd(-j, j), p);
    }
  }
  function solidAt(g, x, y) { const L = g.level; return !!(L && L.isSolid && L.isSolid(Math.floor(x / 16), Math.floor(y / 16))); }
  function updateParts(g, dt) {
    const L = g._vfxParts;
    if (!L || !L.length) return;
    let w = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.t += dt;
      if (p.t >= p.life) continue;
      if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; }
      p.vy += p.grav * dt;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if ((p.bounce !== undefined || p.splash) && p.vy > 0 && solidAt(g, nx, ny)) {
        if (p.splash) {
          for (let k = 0; k < 2; k++) emit(g, 'drop', p.x, p.y - 1, { vx: rnd(-40, 40), vy: rnd(-70, -30), life: 0.25, col: p.col, R: p.R, splash: false, size: 1 });
          continue;
        }
        p.vy = -p.vy * p.bounce; p.vx *= 0.6; p.vr *= 0.5;
        if (Math.abs(p.vy) < 12) { p.vy = 0; p.grav = 0; p.vx *= 0.5; }
      } else { p.x = nx; p.y = ny; }
      if (p.wob) p.x += Math.sin(p.t * 5 + p.seed) * p.wob * dt;
      p.rot += p.vr * dt;
      L[w++] = p;
    }
    L.length = w;
  }
  function colOf(p, k) { if (p.R) { const R = p.R; return R[clamp(Math.floor((1 - k) * R.length), 0, R.length - 1)]; } return p.col || '#ffffff'; }
  function drawPart(ctx, p, ox, oy) {
    const k = p.t / p.life, x = p.x + ox, y = p.y + oy;
    switch (p.type) {
      case 'ember': {
        if (Math.random() < 0.12) return;   // flicker
        const c = colOf(p, k);
        px(ctx, x, y, p.size > 1 && k < 0.4 ? 2 : 1, p.size > 1 && k < 0.4 ? 2 : 1, c);
        if (p.glow) light(x, y, p.glow * (1 - k * 0.6), c, 0.3 * (1 - k));
        return;
      }
      case 'spark': {
        const c = colOf(p, k), L = Math.max(1, Math.min(6, Math.hypot(p.vx, p.vy) * 0.022));
        const sp = Math.hypot(p.vx, p.vy) || 1;
        line(ctx, x - (p.vx / sp) * L, y - (p.vy / sp) * L, x, y, c, 1);
        if (p.glow) light(x, y, p.glow, c, 0.35 * (1 - k));
        return;
      }
      case 'smoke': case 'puff': {
        const r = p.size + (p.grow || 0) * Math.sqrt(k), c = colOf(p, k);
        ctx.globalAlpha = p.a * (1 - k) * (k < 0.15 ? k / 0.15 : 1);
        disc(ctx, x, y, r, c);
        if (r > 3 && p.R) { ctx.globalAlpha *= 0.6; disc(ctx, x - r * 0.3, y - r * 0.35, r * 0.45, p.R[Math.min(p.R.length - 1, 1 + Math.floor((1 - k) * (p.R.length - 1)))]); }
        ctx.globalAlpha = 1;
        return;
      }
      case 'debris': {
        const c = colOf(p, k), s = p.size, flip = Math.sin(p.rot) > 0;
        ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
        px(ctx, x - (s >> 1), y - (s >> 1), flip ? s : Math.max(1, s - 1), flip ? Math.max(1, s - 1) : s, c);
        if (s > 1 && p.hi) px(ctx, x - (s >> 1), y - (s >> 1), 1, 1, p.hi);
        ctx.globalAlpha = 1;
        return;
      }
      case 'drop': {
        const c = colOf(p, k);
        px(ctx, x, y, 1, p.size > 1 || Math.abs(p.vy) > 120 ? 2 : 1, c);
        return;
      }
      case 'mote': {
        if (Math.random() < 0.05) return;
        const c = colOf(p, k);
        ctx.globalAlpha = Math.min(1, (1 - k) * 2);
        px(ctx, x, y, p.size, p.size, c);
        ctx.globalAlpha = 1;
        if (p.glow) light(x, y, p.glow, c, 0.35 * (1 - k));
        return;
      }
      case 'flake': { ctx.globalAlpha = Math.min(1, (1 - k) * 3); px(ctx, x, y, 1, 1, colOf(p, k)); if (p.size > 1) { px(ctx, x - 1, y, 1, 1, colOf(p, k)); px(ctx, x + 1, y, 1, 1, colOf(p, k)); px(ctx, x, y - 1, 1, 1, colOf(p, k)); px(ctx, x, y + 1, 1, 1, colOf(p, k)); } ctx.globalAlpha = 1; return; }
      case 'leaf': {
        const c = colOf(p, k), f = Math.sin(p.t * 9 + p.seed);
        ctx.globalAlpha = Math.min(1, (1 - k) * 3);
        if (f > 0.3) px(ctx, x - 1, y, 2, 1, c); else if (f < -0.3) px(ctx, x, y - 1, 1, 2, c); else px(ctx, x, y, 1, 1, c);
        if (p.hi && p.size > 1) px(ctx, x, y, 1, 1, p.hi);
        ctx.globalAlpha = 1;
        return;
      }
      case 'glint': { const s = Math.round(p.size * Math.sin(Math.PI * k)); star(ctx, x, y, s, colOf(p, k), '#ffffff'); if (p.glow) light(x, y, p.glow, colOf(p, k), 0.4 * (1 - k)); return; }
      case 'ringp': { ctx.globalAlpha = 1 - k; ring(ctx, x, y, p.size + (p.grow || 0) * k, colOf(p, k), 1, p.sq || 1); ctx.globalAlpha = 1; return; }
      case 'streak': {
        const sp = Math.hypot(p.vx, p.vy) || 1, L = p.size * (1 - k);
        ctx.globalAlpha = 1 - k * 0.7;
        line(ctx, x - (p.vx / sp) * L, y - (p.vy / sp) * L, x, y, colOf(p, k), 1);
        ctx.globalAlpha = 1;
        return;
      }
      case 'arc': {
        const c = colOf(p, k), s = p.size;
        let ax = x + rnd(-s, s), ay = y + rnd(-s, s);
        for (let i = 0; i < 3; i++) { const bx = x + rnd(-s, s), by = y + rnd(-s, s); line(ctx, ax, ay, bx, by, c, 1); ax = bx; ay = by; }
        if (p.glow) light(x, y, p.glow, c, 0.3);
        return;
      }
      case 'bubble': {
        const c = colOf(p, k), r = p.size;
        if (k > 0.92) { ring(ctx, x, y, r + 1, c, 1); return; }
        ring(ctx, x, y, r, c, 1);
        px(ctx, x - Math.max(0, r - 1), y - Math.max(0, r - 1), 1, 1, '#ffffff');
        return;
      }
      case 'shard': {
        const c = colOf(p, k), L = p.size, ca = Math.cos(p.rot) * L * 0.5, sa = Math.sin(p.rot) * L * 0.5;
        ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
        line(ctx, x - ca, y - sa, x + ca, y + sa, c, 1);
        if (Math.sin(p.rot * 2) > 0.85) px(ctx, x, y, 1, 1, '#ffffff');
        ctx.globalAlpha = 1;
        return;
      }
      default: px(ctx, x, y, p.size, p.size, colOf(p, k));
    }
  }
  /** Draw the particles: smoke and dust first (underneath), then the rest, then the additive ones. */
  function renderParts(ctx, g, ox, oy) {
    const L = g._vfxParts;
    if (!L || !L.length) return;
    for (const p of L) if (p.type === 'smoke') drawPart(ctx, p, ox, oy);
    for (const p of L) if (p.type !== 'smoke' && !p.add) drawPart(ctx, p, ox, oy);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of L) if (p.add) drawPart(ctx, p, ox, oy);
    ctx.restore();
  }

  // ================================================================= DECALS
  /**
   * A mark on the ground (world px; y = the ground). kind: 'scorch' | 'puddle' | 'frost' | 'crack' | 'glow',
   * or your own draw(ctx, d, x, y, fade). o: w (width), life (s), col / R, seed...
   */
  function decal(g, kind, x, y, o) {
    const L = g._vfxDecals || (g._vfxDecals = []);
    if (L.length >= 48) L.shift();
    const d = Object.assign({ kind, x, y, t: 0, life: 4, w: 16, seed: (Math.random() * 1e6) | 0 }, o);
    L.push(d);
    return d;
  }
  const DECAL = {
    scorch(ctx, d, x, y, f) {
      const w = d.w;
      ctx.globalAlpha = 0.75 * f;
      ellipse(ctx, x, y - 1, w * 0.55, 2.2, '#140a0c');
      ctx.globalAlpha = 0.5 * f;
      ellipse(ctx, x, y - 1, w * 0.75, 1.4, '#22100e');
      ctx.globalAlpha = 1;
      // embers still glowing in it, going out
      const hot = clamp(1 - d.t / (d.life * 0.6), 0, 1);
      if (hot > 0) for (let i = 0; i < Math.round(w / 3); i++) {
        if (hash(d.seed, i) > hot + 0.25) continue;
        const ex = x + (hash(d.seed + 1, i) - 0.5) * w, c = Math.sin(d.t * 6 + i * 1.7) > 0 ? '#ff7a1e' : '#c8361a';
        px(ctx, ex, y - 1 - (hash(d.seed + 2, i) > 0.6 ? 1 : 0), 1, 1, c);
        light(ex, y - 1, 3, '#ff6a1a', 0.25 * hot);
      }
    },
    puddle(ctx, d, x, y, f) {
      const w = d.w * (d.t < 0.25 ? 0.4 + d.t * 2.4 : 1), R = d.R || ['#0a1a3a', '#12408a', '#1e78d8', '#3ab4ff', '#8ae0ff', '#f0fcff'];
      ctx.globalAlpha = 0.85 * f;
      ellipse(ctx, x, y - 1, w * 0.5, 1.6, R[2]);
      px(ctx, x - w * 0.5, y - 1, w, 1, R[3]);
      ctx.globalAlpha = f;
      const sh = ((d.t * 14 + d.seed) % w) - w / 2;   // a glint sliding across it
      px(ctx, x + sh * 0.8, y - 2, 2, 1, R[R.length - 1]);
      // ripples
      const rk = (d.t * 1.2) % 1;
      ctx.globalAlpha = (1 - rk) * 0.7 * f;
      ring(ctx, x + (hash(d.seed, Math.floor(d.t * 1.2)) - 0.5) * w * 0.6, y - 1, 1 + rk * 5, R[4], 1, 0.3);
      ctx.globalAlpha = 1;
    },
    frost(ctx, d, x, y, f) {
      const w = d.w;
      ctx.globalAlpha = 0.8 * f;
      px(ctx, x - w / 2, y - 1, w, 1, '#c8f0ff');
      px(ctx, x - w / 2 + 2, y - 2, w - 4, 1, '#eaf8ff');
      for (let i = 0; i < Math.round(w / 4); i++) {
        const sx = x + (hash(d.seed, i) - 0.5) * w, h = 1 + Math.round(hash(d.seed + 3, i) * 3);
        px(ctx, sx, y - 1 - h, 1, h, '#ffffff');
      }
      ctx.globalAlpha = 1;
    },
    crack(ctx, d, x, y, f) {
      const w = d.w, col = d.col || '#140c10';
      ctx.globalAlpha = f;
      let cx = x - w / 2, cy = y;
      for (let i = 0; i < w; i += 3) {
        const nx = cx + 3, ny = y + Math.round((hash(d.seed, i) - 0.5) * 2);
        line(ctx, cx, cy, nx, ny, col, 1);
        if (hash(d.seed + 5, i) > 0.7) line(ctx, nx, ny, nx + 2, ny - 2 - hash(d.seed + 6, i) * 3, col, 1);
        cx = nx; cy = ny;
      }
      if (d.glow) { const hot = clamp(1 - d.t / d.life, 0, 1); ctx.globalAlpha = hot; px(ctx, x - w / 2, y - 1, w, 1, d.glow); light(x, y - 1, w * 0.4, d.glow, 0.35 * hot); }
      ctx.globalAlpha = 1;
    },
    glow(ctx, d, x, y, f) { light(x, y - 2, d.w * 0.6, d.col || '#ffffff', 0.45 * f); },
  };
  function renderDecals(ctx, g, ox, oy) {
    const L = g._vfxDecals;
    if (!L || !L.length) return;
    for (const d of L) {
      const f = clamp(Math.min(d.t / 0.08, (d.life - d.t) / (d.life * 0.35)), 0, 1);
      const fn = typeof d.kind === 'function' ? d.kind : DECAL[d.kind];
      if (fn) fn(ctx, d, d.x + ox, d.y + oy, f);
    }
  }

  // ========================================================== SCREEN TRICKS
  function ripple(g, x, y, r, dur, amp) { (g._vfxRip || (g._vfxRip = [])).push({ x, y, r: r || 60, dur: dur || 0.45, amp: amp === undefined ? 1 : amp, t: 0 }); }
  function haze(g, x, y, w, h, dur, amp) { (g._vfxHaze || (g._vfxHaze = [])).push({ x, y, w, h, dur: dur || 0.5, amp: amp || 1, t: 0 }); }
  function flash(g, col, a, dur) { (g._vfxFlash || (g._vfxFlash = [])).push({ col: col || '#ffffff', a: a === undefined ? 0.5 : a, dur: dur || 0.25, t: 0 }); }
  function focus(g, x, y, dur, col) { (g._vfxFocus || (g._vfxFocus = [])).push({ x, y, dur: dur || 0.4, col: col || '#ffffff', t: 0, seed: (Math.random() * 1e6) | 0 }); }
  const tickList = (L, dt) => { if (!L) return L; let w = 0; for (const o of L) { o.t += dt; if (o.t < (o.dur !== undefined ? o.dur : o.life)) L[w++] = o; } L.length = w; return L; };

  let scratch = null;
  /** (game-screen.js) After the world is drawn: ripples, haze, flashes, focus lines. view = the view canvas. */
  function post(ctx, g, view, vw, vh, ox, oy) {
    const rip = g._vfxRip, hz = g._vfxHaze;
    if ((rip && rip.length) || (hz && hz.length)) {
      if (!scratch) scratch = ERX.makeCanvas(vw, vh);
      if (scratch.width !== vw || scratch.height !== vh) { scratch.width = vw; scratch.height = vh; }
      const s = scratch.getContext('2d');
      s.imageSmoothingEnabled = false; s.globalCompositeOperation = 'copy'; s.drawImage(view, 0, 0); s.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (hz) for (const h of hz) {
        const f = clamp(Math.min(h.t / 0.1, (h.dur - h.t) / 0.25), 0, 1) * h.amp, x0 = Math.round(h.x + ox), y0 = Math.round(h.y + oy);
        for (let yy = 0; yy < h.h; yy += 2) {
          const sh = Math.round(Math.sin(g.t * 14 + (y0 + yy) * 0.45) * f * 1.4);
          if (sh) ctx.drawImage(scratch, x0, y0 + yy, h.w, 2, x0 + sh, y0 + yy, h.w, 2);
        }
      }
      if (rip) for (const r of rip) {
        const k = r.t / r.dur, R = r.r * (0.15 + 0.85 * (1 - Math.pow(1 - k, 2))), w = 3 + r.r * 0.06, x = r.x + ox, y = r.y + oy;
        const z = 1 + 0.05 * r.amp * (1 - k);
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y, R + w, 0, TAU); ctx.arc(x, y, Math.max(0, R - w), 0, TAU, true); ctx.clip();
        ctx.drawImage(scratch, x - x * z, y - y * z, vw * z, vh * z);
        ctx.restore();
      }
      ctx.restore();
    }
    const fl = g._vfxFlash;
    if (fl && fl.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const f of fl) { ctx.globalAlpha = f.a * Math.pow(1 - f.t / f.dur, 1.5); ctx.fillStyle = f.col; ctx.fillRect(0, 0, vw, vh); }
      ctx.restore();
    }
    const fo = g._vfxFocus;
    if (fo && fo.length) for (const f of fo) {
      const k = f.t / f.dur, x = f.x + ox, y = f.y + oy, D = Math.hypot(vw, vh);
      ctx.globalAlpha = (1 - k) * 0.85;
      for (let i = 0; i < 26; i++) {
        const a = hash(f.seed, i) * TAU, r0 = D * (0.18 + 0.2 * hash(f.seed + 1, i)) * (1 - k * 0.4);
        line(ctx, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * D, y + Math.sin(a) * D, f.col, hash(f.seed + 2, i) > 0.7 ? 2 : 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ================================================================= SHAPES
  /**
   * One tongue of fire standing on (x, y), w wide and h tall. R: a ramp dark -> bright (R[0] isn't used:
   * it's for smoke). Hotter shells sit inside and lower down; the tip breaks up into licks.
   */
  function flame(ctx, x, y, w, h, t, R, seed) {
    seed = seed || 0;
    const n = R.length;
    for (let i = 0; i < h; i++) {
      const q = i / h;
      if (q > 0.55 && Math.sin(t * 21 + seed * 7 + i * 1.9) > 1.7 - q * 1.7) continue;
      const sway = (Math.sin(t * 8 + seed + q * 3.5) * 0.5 + Math.sin(t * 15 + seed * 2.3 + q * 7) * 0.25) * q * w * 0.7;
      const hw = (w / 2) * Math.pow(1 - q, 0.6) * (q < 0.12 ? 0.75 + q * 2 : 1);
      if (hw < 0.45) continue;
      const cx = x + sway, yy = Math.round(y - i);
      for (let s = 1; s < n; s++) {
        if (q > 1.05 - (s - 1) * (0.9 / (n - 1))) break;
        const sw = hw * (1 - (s - 1) / (n - 1) * 0.85);
        if (sw < 0.45) break;
        ctx.fillStyle = R[s];
        ctx.fillRect(Math.round(cx - sw), yy, Math.max(1, Math.round(sw * 2)), 1);
      }
    }
  }
  /** A flame tongue pointing any way: from its root (x, y) along angle ang, len long and w wide at the root. */
  function tongue(ctx, x, y, len, w, ang, t, R, seed) {
    seed = seed || 0;
    const n = R.length, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const flat = Math.abs(uy) < 0.35, tall = Math.abs(ux) < 0.35;
    for (let i = 0; i < len; i++) {
      const q = i / len;
      if (q > 0.55 && Math.sin(t * 21 + seed * 7 + i * 1.9) > 1.7 - q * 1.7) continue;
      const sway = (Math.sin(t * 9 + seed + q * 3.5) * 0.6 + Math.sin(t * 17 + seed * 2.3 + q * 7) * 0.3) * q * w * 0.6;
      const hw = (w / 2) * Math.pow(1 - q, 0.6);
      if (hw < 0.45) continue;
      const cx = x + ux * i + nx * sway, cy = y + uy * i + ny * sway;
      for (let s = 1; s < n; s++) {
        if (q > 1.05 - (s - 1) * (0.9 / (n - 1))) break;
        const sw = hw * (1 - (s - 1) / (n - 1) * 0.85);
        if (sw < 0.45) break;
        ctx.fillStyle = R[s];
        if (flat) ctx.fillRect(Math.round(cx), Math.round(cy - sw), 1, Math.max(1, Math.round(sw * 2)));
        else if (tall) ctx.fillRect(Math.round(cx - sw), Math.round(cy), Math.max(1, Math.round(sw * 2)), 1);
        else line(ctx, cx - nx * sw, cy - ny * sw, cx + nx * sw, cy + ny * sw, R[s], 1);
      }
    }
  }
  /** A patch of fire: n tongues of different heights along w px of ground at (x, y). */
  function blaze(ctx, x, y, w, h, t, R, seed, n) {
    n = n || Math.max(2, Math.round(w / 5));
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1), fx = x - w / 2 + u * w;
      const fh = h * (0.55 + 0.45 * hash(seed || 1, i)) * (0.85 + 0.15 * Math.sin(t * 7 + i * 2.1));
      flame(ctx, fx, y, Math.max(3, w / n * 1.7), fh, t, R, (seed || 0) + i * 1.37);
    }
  }
  /** A fireball heading along ang: a roiling ball with a tail of flame streaming behind it. */
  function fireball(ctx, x, y, r, t, R, ang) {
    const n = R.length, ux = Math.cos(ang), uy = Math.sin(ang);
    tongue(ctx, x - ux * r * 0.3, y - uy * r * 0.3, r * 3.4, r * 1.8, ang + Math.PI, t, R, 3);
    tongue(ctx, x - ux * r * 0.2, y - uy * r * 0.2 - r * 0.4, r * 2.2, r * 1.1, ang + Math.PI - 0.25, t + 1.3, R, 7);
    for (let s = 1; s < n; s++) {
      const f = 1 - ((s - 1) / (n - 1)) * 0.82;
      wobble(ctx, x + ux * (s - 1) * r * 0.09, y + uy * (s - 1) * r * 0.09 - (s - 1) * 0.3, r * f, R[s], 0.12, t * 1.4 + s);
    }
  }
  /** An explosion at k (0 -> 1 over its life): a white flash, hot puffs rolling out, cooling to smoke that rises. */
  function explosion(ctx, x, y, size, k, R, seed) {
    seed = seed || 1;
    const n = R.length, e = 1 - Math.pow(1 - Math.min(1, k * 1.7), 3);
    if (k < 0.16) disc(ctx, x, y, size * (0.35 + k * 3), R[n - 1]);
    const m = 10;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < m; i++) {
      const outer = pass === 0;
      const a = seed * 2.4 + i * (TAU / m) + (hash(seed, i) - 0.5) * 0.6 + (outer ? 0 : 0.3);
      const d = size * (outer ? 0.38 + 0.32 * hash(seed + 1, i) : 0.12 + 0.18 * hash(seed + 2, i)) * e;
      const r = size * (outer ? 0.26 + 0.14 * hash(seed + 3, i) : 0.3 + 0.12 * hash(seed + 4, i)) * (1 - k * 0.4) * (0.6 + 0.4 * e);
      const heat = clamp((outer ? 0.9 : 1.15) - k * 1.35 - hash(seed + 7, i) * 0.18, 0, 1);
      const rise = k * k * size * 0.5;
      blob(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75 - rise, r, R, heat * (n - 1), heat > 0.2 ? 0.1 : 0, k * 6 + i);
    }
  }
  /** A jagged path from (x0, y0) to (x1, y1) (midpoint displacement); the same seed gives the same path. */
  function boltPath(x0, y0, x1, y1, seed, rough, depth) {
    let s = (seed * 2654435761) >>> 0 || 1;
    const rr = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
    let pts = [x0, y0, x1, y1], amp = Math.hypot(x1 - x0, y1 - y0) * (rough === undefined ? 0.25 : rough);
    depth = depth || 5;
    for (let d = 0; d < depth; d++) {
      const out = [];
      for (let i = 0; i < pts.length - 2; i += 2) {
        const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3];
        const nl = Math.hypot(bx - ax, by - ay) || 1, off = (rr() - 0.5) * amp;
        out.push(ax, ay, (ax + bx) / 2 + (-(by - ay) / nl) * off, (ay + by) / 2 + ((bx - ax) / nl) * off);
      }
      out.push(pts[pts.length - 2], pts[pts.length - 1]);
      pts = out;
      amp *= 0.55;
    }
    return pts;
  }
  /** Draw a jagged path: a glow, a body and a white-hot core. R: ramp (its top three colours are used). */
  function bolt(ctx, pts, R, w, glowA) {
    const n = R.length;
    w = w || 1;
    for (let i = 0; i < pts.length - 2; i += 2) line(ctx, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], R[Math.max(0, n - 3)], w + 2);
    for (let i = 0; i < pts.length - 2; i += 2) line(ctx, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], R[n - 2], w);
    if (w > 1) for (let i = 0; i < pts.length - 2; i += 2) line(ctx, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], R[n - 1], Math.max(1, w - 2));
    if (glowA) for (let i = 0; i < pts.length; i += 8) light(pts[i], pts[i + 1], 5 + w * 3, R[Math.max(0, n - 3)], glowA);
  }
  /** A flickering bolt of lightning with branches (it re-forks `rate` times a second). o: seed w rough depth branches glow rate */
  function lightning(ctx, x0, y0, x1, y1, t, R, o) {
    o = o || {};
    const seed = (o.seed || 1) * 7919 + Math.floor(t * (o.rate || 22));
    const pts = boltPath(x0, y0, x1, y1, seed, o.rough === undefined ? 0.22 : o.rough, o.depth || 5);
    bolt(ctx, pts, R, o.w || 1, o.glow === undefined ? 0.35 : o.glow);
    const nb = o.branches === undefined ? 2 : o.branches, L = Math.hypot(x1 - x0, y1 - y0), a0 = Math.atan2(y1 - y0, x1 - x0);
    for (let b = 0; b < nb; b++) {
      const i = 2 * (1 + Math.floor(hash(seed, b) * (pts.length / 2 - 3)));
      const len = L * (0.15 + 0.22 * hash(seed + 1, b)), a = a0 + (hash(seed + 2, b) - 0.5) * 2;
      const bp = boltPath(pts[i], pts[i + 1], pts[i] + Math.cos(a) * len, pts[i + 1] + Math.sin(a) * len, seed + b * 31, 0.35, 3);
      bolt(ctx, bp, R, Math.max(1, (o.w || 1) - 2), 0);
    }
    return pts;
  }
  /**
   * A crescent slash around (x, y): radius r, from angle a0 to a1 (screen angles: y points down), w px thick in
   * the middle. k: 0 -> 1 over its life (it sweeps in, then thins away from its start). Bright edge outside.
   */
  function slash(ctx, x, y, r, a0, a1, w, R, k) {
    const n = R.length, head = Math.min(1, k * 2.8), tail = clamp((k - 0.28) / 0.72, 0, 1);
    if (head <= tail) return;
    const span = a1 - a0, steps = Math.ceil(Math.abs(span) * r * 1.4) + 2;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      if (u > head || u < tail) continue;
      const a = a0 + span * u, ca = Math.cos(a), sa = Math.sin(a);
      const v = (u - tail) / (head - tail);
      const th = Math.max(1, w * Math.pow(Math.sin(Math.PI * v), 0.6) * (1 - tail * 0.5));
      for (let d = 0; d < th; d++) {
        const q = d / th;
        ctx.fillStyle = R[clamp(n - 1 - Math.floor(q * (n - 1)), 1, n - 1)];
        ctx.fillRect(Math.round(x + ca * (r - d)), Math.round(y + sa * (r - d)), 1, 1);
      }
    }
  }
  /**
   * A tapered stroke from (x0, y0) to (x1, y1), w px half-thick in the middle, that draws itself in and then
   * thins away (k: 0 -> 1 over its life). Bright down the middle (claws, cuts, rakes).
   */
  function stroke(ctx, x0, y0, x1, y1, w, R, k) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 1) return;
    const n = R.length, ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
    const head = Math.min(1, (k === undefined ? 1 : k) * 3), tail = k === undefined ? 0 : clamp((k - 0.45) / 0.55, 0, 1);
    for (let s = Math.floor(tail * L); s <= head * L; s++) {
      const q = s / L, th = Math.max(0.5, w * Math.pow(Math.sin(Math.PI * q), 0.7) * (1 - tail * 0.7));
      for (let d = -Math.ceil(th); d <= Math.ceil(th); d++) {
        const a = Math.abs(d) / th;
        if (a > 1.15) continue;
        ctx.fillStyle = a < 0.35 ? R[n - 1] : a < 0.75 ? R[n - 2] : R[Math.max(1, n - 3)];
        ctx.fillRect(Math.round(x0 + ux * s + nx * d), Math.round(y0 + uy * s + ny * d), 1, 1);
      }
    }
  }
  /** A beam from (x0, y0) to (x1, y1), w px half-thick: an outer sheath, the body, a white-hot core; its edges churn. */
  function beam(ctx, x0, y0, x1, y1, w, R, t) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 1) return;
    const ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux, n = R.length, flat = Math.abs(uy) < 0.3;
    const layers = [[1, Math.max(0, n - 4)], [0.72, n - 3], [0.45, n - 2], [0.2, n - 1]];
    for (let s = 0; s <= L; s++) {
      const wob = Math.sin(t * 40 + s * 0.35) * 0.7 + Math.sin(t * 23 - s * 0.21) * 0.5;
      const hw = w * (s < 5 ? 0.55 + s * 0.09 : 1) + wob;
      const cx = x0 + ux * s, cy = y0 + uy * s;
      for (const [f, ci] of layers) {
        const hh = hw * f;
        if (hh < 0.45) continue;
        if (flat) { ctx.fillStyle = R[ci]; ctx.fillRect(Math.round(cx), Math.round(cy - hh), 1, Math.max(1, Math.round(hh * 2))); }
        else line(ctx, cx - nx * hh, cy - ny * hh, cx + nx * hh, cy + ny * hh, R[ci], 1);
      }
    }
  }
  /**
   * A wave rolling along the ground: its foot at gy, from x (the back) to x + dir * len (the front), h px tall
   * at the crest, curling over at the front with foam on top. R: ramp, deep water -> foam.
   */
  function wave(ctx, x, gy, len, h, dir, t, R) {
    const n = R.length, foam = R[n - 1], foam2 = R[n - 2], big = h > 24, tf = Math.floor(t * 7);
    const tops = [];
    for (let i = 0; i <= len; i++) {
      const u = i / len, v = Math.min(1, u / 0.86);
      // a full, rounded swell up to the crest, then the steep face
      const top = h * Math.pow(Math.sin((v * Math.PI) / 2), 1.6) * (u > 0.86 ? Math.max(0, 1 - (u - 0.86) * 4.5) : 1) + Math.sin(t * 9 + i * 0.4) * 1.1 * u;
      tops.push(top);
      if (top < 1) continue;
      const cx = Math.round(x + dir * i), T = Math.round(top);
      // deep at the bottom, lighter going up; the bands ripple instead of running dead straight
      const b1 = Math.round(T * (0.4 + 0.07 * Math.sin(i * 0.16 + t * 3))), b2 = Math.round(T * (0.74 + 0.05 * Math.sin(i * 0.11 - t * 2.3)));
      ctx.fillStyle = R[1]; ctx.fillRect(cx, gy - b1, 1, b1);
      ctx.fillStyle = R[2]; ctx.fillRect(cx, gy - b2, 1, b2 - b1);
      ctx.fillStyle = R[3]; ctx.fillRect(cx, gy - T, 1, T - b2);
      if (big && u > 0.55) { const b3 = Math.round(T * (0.12 + 0.2 * (u - 0.55))); ctx.fillStyle = R[Math.min(n - 3, 4)]; ctx.fillRect(cx, gy - T, 1, b3); }   // light shining through the thin water near the lip
      // streaks of foam running up the face, here and there, drifting
      if (T > 6 && hash(i + tf * 3, 77) > (big ? 0.9 : 0.86)) { const sl = Math.round(T * (0.2 + 0.35 * hash(i, tf))); ctx.fillStyle = foam2; ctx.fillRect(cx, gy - T + 2, 1, sl); }
      ctx.fillStyle = foam; ctx.fillRect(cx, gy - T, 1, T > 4 ? (big ? 3 : 2) : 1);
    }
    // the lip curling over the front (big waves: rolled right over, with a dark barrel under it)
    const crest = Math.round(len * 0.86), ch = tops[crest] || 0;
    if (ch > 5) {
      const lip = Math.max(3, Math.round(ch * 0.4));
      if (big) { const bx = x + dir * (crest + lip * 0.45), by = gy - ch + lip * 0.55; ellipse(ctx, bx, by, lip * 0.42, lip * 0.32, R[1]); }
      for (let j = 0; j < lip; j++) {
        const lx = Math.round(x + dir * (crest + j)), ly = Math.round(gy - ch + j * j * 0.45 / Math.max(1, lip * 0.25));
        ctx.fillStyle = R[3]; ctx.fillRect(lx, ly, 1, big ? 4 : 3);
        ctx.fillStyle = foam; ctx.fillRect(lx, ly, 1, big ? 2 : 1);
      }
    }
  }
  /** A shaded sphere (cached), lit from the upper left, with a rim of light round its far edge. */
  const orbCache = new Map();
  function orbSprite(r, R) {
    const key = r + '|' + R.join();
    let cv = orbCache.get(key);
    if (cv) return cv;
    const s = r * 2 + 1, n = R.length;
    cv = ERX.makeCanvas(s, s);
    const c = cv.getContext('2d');
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const nx = (x - r) / (r + 0.5), ny = (y - r) / (r + 0.5), d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const nz = Math.sqrt(1 - d2);
      let l = clamp(-0.5 * nx - 0.62 * ny + 0.6 * nz, 0, 1) * 0.85 + 0.12;
      if (nz < 0.3 && nx + ny > 0.4) l = Math.max(l, 0.55);   // rim light
      const lv = l * (n - 1), b = Math.floor(lv), ci = clamp(b + (lv - b > ERX.bayer(x, y) ? 1 : 0), 0, n - 1);
      c.fillStyle = R[ci]; c.fillRect(x, y, 1, 1);
    }
    if (orbCache.size > 200) orbCache.clear();
    orbCache.set(key, cv);
    return cv;
  }
  function orb(ctx, x, y, r, R) { r = Math.max(1, Math.round(r)); ctx.drawImage(orbSprite(r, R), Math.round(x) - r, Math.round(y) - r); }
  /** A ribbon through pts ([x, y, x, y...] newest first): w0 thick at the head, thinning to w1, cooling down the ramp. */
  function trail(ctx, pts, w0, w1, R) {
    const n = R.length, m = pts.length / 2;
    for (let i = m - 2; i >= 0; i--) {
      const u = i / Math.max(1, m - 1), w = Math.max(1, Math.round(w0 + (w1 - w0) * u));
      line(ctx, pts[i * 2], pts[i * 2 + 1], pts[i * 2 + 2], pts[i * 2 + 3], R[clamp(Math.round((1 - u) * (n - 1)), 1, n - 1)], w);
    }
  }
  /** A crystal shard from (x, y) along ang: len long, w px half-wide; a lit facet, a dark facet, a bright ridge. */
  function shard(ctx, x, y, len, w, ang, R) {
    const n = R.length, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    for (let s = 0; s <= len; s++) {
      const q = s / len, hw = w * (q < 0.28 ? q / 0.28 : 1 - (q - 0.28) / 0.72);
      const cx = x + ux * s, cy = y + uy * s;
      for (let d = -Math.ceil(hw); d <= Math.ceil(hw); d++) {
        if (Math.abs(d) > hw + 0.35) continue;
        ctx.fillStyle = d === 0 ? R[n - 1] : (d < 0) === (ny < 0 || (ny === 0 && nx > 0)) ? R[n - 2] : R[Math.max(1, n - 4)];
        ctx.fillRect(Math.round(cx + nx * d), Math.round(cy + ny * d), 1, 1);
      }
    }
  }
  /** A puffy cloud w x h: lumps lit from above, a dark belly. */
  function cloud(ctx, x, y, w, h, t, R, seed) {
    seed = seed || 1;
    const n = R.length, m = Math.max(3, Math.round(w / 7));
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < m; i++) {
      const u = (i + 0.5) / m, bx = x - w / 2 + u * w + Math.sin(t * 0.8 + i) * 1.5;
      const br = h * (0.35 + 0.25 * hash(seed, i)) * (1 - Math.abs(u - 0.5) * 0.9);
      const by = y + h * 0.15 - Math.sin(u * Math.PI) * h * 0.3;
      const ci = [0, Math.floor(n / 2), n - 1][pass];
      disc(ctx, bx + (pass === 0 ? 1 : 0), by + (pass === 0 ? br * 0.35 : pass === 2 ? -br * 0.3 : 0), br * (pass === 2 ? 0.55 : 1), R[ci]);
    }
  }
  /** A magic circle: a ring, an inner ring of ticks, a turning polygon. */
  function rune(ctx, x, y, r, t, col, col2, sides, sq) {
    sq = sq || 1;
    ring(ctx, x, y, r, col, 1, sq);
    ring(ctx, x, y, r - 3, col2 || col, 1, sq);
    const k = sides || 3;
    for (let j = 0; j < 2; j++) {
      const off = t * (j ? -1.2 : 0.9) + j * Math.PI / k;
      for (let i = 0; i < k; i++) {
        const a0 = off + (i / k) * TAU, a1 = off + ((i + 1) / k) * TAU;
        line(ctx, x + Math.cos(a0) * (r - 3), y + Math.sin(a0) * (r - 3) * sq, x + Math.cos(a1) * (r - 3), y + Math.sin(a1) * (r - 3) * sq, j ? col2 || col : col, 1);
      }
    }
    for (let i = 0; i < 12; i++) { const a = t * 0.5 + (i / 12) * TAU; px(ctx, x + Math.cos(a) * (r - 1.5), y + Math.sin(a) * (r - 1.5) * sq, 1, 1, col2 || col); }
  }
  /** A 4-point twinkle. */
  function star(ctx, x, y, r, col, core) {
    r = Math.round(r);
    if (r < 1) { px(ctx, x, y, 1, 1, core || col); return; }
    px(ctx, x - r, y, r * 2 + 1, 1, col); px(ctx, x, y - r, 1, r * 2 + 1, col);
    if (r > 2) { const h = Math.round(r * 0.35); px(ctx, x - h, y - h, 1, 1, col); px(ctx, x + h, y - h, 1, 1, col); px(ctx, x - h, y + h, 1, 1, col); px(ctx, x + h, y + h, 1, 1, col); }
    px(ctx, x, y, 1, 1, core || col);
    if (r > 1 && core) { px(ctx, x - 1, y, 3, 1, core); px(ctx, x, y - 1, 1, 3, core); }
  }
  /** A jagged crack along the ground from (x, y), dir +-1, len px; glows (col2) if given. */
  function crack(ctx, x, y, len, dir, seed, col, col2) {
    let cx = x, cy = y;
    for (let i = 0; i < len; i += 2) {
      const nx = x + dir * Math.min(len, i + 2), ny = y + Math.round((hash(seed, i) - 0.5) * 3);
      if (col2) line(ctx, cx, cy - 1, nx, ny - 1, col2, 1);
      line(ctx, cx, cy, nx, ny, col, 1);
      if (hash(seed + 9, i) > 0.82) line(ctx, nx, ny, nx + dir * 2, ny - 2 - Math.round(hash(seed + 3, i) * 3), col, 1);
      cx = nx; cy = ny;
    }
  }
  /** A lumpy rock w x h centred on (x, y), lit from the upper left. R: dark -> light. */
  function rock(ctx, x, y, w, h, R, seed) {
    seed = seed || 1;
    const n = R.length, cx = Math.round(x), cy = Math.round(y), H = Math.round(h / 2);
    for (let dy = -H; dy <= H; dy++) {
      const v = dy / (h / 2);
      const hw = (w / 2) * Math.sqrt(Math.max(0, 1 - v * v)) * (0.85 + 0.15 * hash(seed, dy + 50));
      if (hw < 0.5) continue;
      const l = Math.round(cx - hw), r = Math.round(cx + hw);
      for (let xx = l; xx <= r; xx++) {
        const u = (xx - cx) / (w / 2), sh = -u * 0.5 - v * 0.7 + (hash(seed + xx, dy) - 0.5) * 0.3;
        let ci = sh > 0.45 ? n - 1 : sh > 0.05 ? n - 2 : sh > -0.4 ? n - 3 : Math.max(0, n - 4);
        if (xx === l || xx === r || dy === -H || dy === H) ci = 0;
        ctx.fillStyle = R[clamp(ci, 0, n - 1)]; ctx.fillRect(xx, cy + dy, 1, 1);
      }
    }
  }
  /** A spiral of `arms` arms around (x, y) out to r, turning with t (whirlpools, vortexes). */
  function spiral(ctx, x, y, r, t, R, arms, sq) {
    arms = arms || 3; sq = sq || 1;
    const n = R.length;
    for (let a = 0; a < arms; a++) for (let i = 0; i < r * 3; i++) {
      const q = i / (r * 3), ang = t + a * (TAU / arms) + q * 5.5, rr = q * r;
      ctx.fillStyle = R[clamp(Math.round(n - 1 - q * (n - 2)), 1, n - 1)];
      ctx.fillRect(Math.round(x + Math.cos(ang) * rr), Math.round(y + Math.sin(ang) * rr * sq), q > 0.6 ? 2 : 1, 1);
    }
  }

  /**
   * A blade of air / light shaped like a crescent moon: part of the circle (x, y, r) around the angle ang, w px thick in
   * the middle, `span` radians each way. Brightest along its outer edge.
   */
  function crescent(ctx, x, y, r, ang, w, R, span) {
    span = span || 1.2;
    const n = R.length, steps = Math.ceil(span * 2 * r * 1.4) + 2;
    for (let i = 0; i <= steps; i++) {
      const v = i / steps, a = ang - span + v * 2 * span, ca = Math.cos(a), sa = Math.sin(a), th = Math.max(1, w * Math.pow(Math.sin(Math.PI * v), 0.7));
      for (let d = 0; d < th; d++) {
        ctx.fillStyle = R[clamp(n - 1 - Math.floor((d / th) * (n - 1)), 1, n - 1)];
        ctx.fillRect(Math.round(x + ca * (r - d)), Math.round(y + sa * (r - d)), 1, 1);
      }
    }
  }
  /**
   * A tornado standing on (x, gy): h tall, w0 half-wide at the foot and w1 at the top. Streaks of wind race round
   * it, each ring at its own speed and its own width, so the edge is ragged and the whole thing churns.
   * o: a (how solid, 0..1), sway (px), speed, bands (how busy the streaks are).
   */
  function funnel(ctx, x, gy, h, w0, w1, t, R, o) {
    o = o || {};
    const n = R.length, A0 = ctx.globalAlpha, sway = o.sway === undefined ? w1 * 0.35 : o.sway, sp = o.speed || 9, B = o.bands || 4, solid = o.a === undefined ? 0.4 : o.a;
    const RH = Math.max(3, Math.min(5, Math.round(h / 22)));   // (how tall one ring of wind is)
    for (let i = 0; i < h; i++) {
      const q = i / h, ring = Math.floor((i + Math.sin(t * 2 + q * 5) * 2) / RH), r1 = hash(ring, 3), r2 = hash(ring, 7);
      const jut = 1 + (r1 - 0.5) * 0.34 + Math.sin(t * 7 + ring * 1.9) * 0.07, hw = Math.max(1, (w0 + (w1 - w0) * Math.pow(q, 1.45)) * jut);
      const cx = x + Math.sin(t * 2.6 + q * 4) * sway * q + (r2 - 0.5) * hw * 0.22, y = Math.round(gy - i), x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
      const spin = t * sp * (0.8 + r2 * 0.5), lip = (i % RH) === 0;
      let run = x0, last = -2;
      const st = hw > 26 ? 2 : 1;
      for (let X = x0; X <= x1 + st; X += st) {
        let c = -1;
        if (X <= x1) {
          const u = clamp((X - cx) / hw, -1, 1), an = Math.asin(u);
          const tex = Math.sin(an * 2 - spin + ring * 2.4) + Math.sin(an * (B * 0.5 + 1) - spin * 1.3 + r1 * 9 - i * 0.12) * 0.7;
          const v = tex * 0.5 + (0.55 - Math.abs(u + 0.25) * 0.9) + (lip ? -0.45 : 0);
          c = v > 1.02 ? n - 1 : v > 0.6 ? n - 2 : v > 0.12 ? n - 3 : v > -0.45 ? 2 : v > -1 ? 1 : -1;   // (-1: a gap you can see through)
        }
        if (c !== last) {
          if (last >= 0 && X > run) { ctx.globalAlpha = A0 * (last >= n - 2 ? 1 : last === n - 3 ? Math.min(1, solid + 0.35) : solid); ctx.fillStyle = R[last]; ctx.fillRect(run, y, X - run, 1); }
          run = X; last = c;
        }
      }
    }
    // wisps thrown off the rim
    for (let i = 0; i < 5; i++) {
      const a = t * sp * 0.5 + i * 1.26, s = Math.sin(a), tx = x + Math.sin(t * 2.6 + 4) * sway + Math.cos(a) * w1 * 1.1;
      ctx.globalAlpha = A0 * (s > 0 ? 0.9 : 0.4); ctx.fillStyle = R[s > 0 ? n - 1 : n - 3]; ctx.fillRect(Math.round(tx - w1 * 0.16), Math.round(gy - h + s * w1 * 0.14), Math.max(2, Math.round(w1 * 0.34 * Math.abs(s))), 1);
    }
    ctx.globalAlpha = A0;
  }
  /** A gust: a line of wind len long that ends in a curl of radius r (up: which side it curls to), drawing itself in and then away (k 0 -> 1). */
  function curl(ctx, x, y, len, r, dir, k, col, up) {
    const turn = 5.2, total = len + r * 4, head = Math.min(1, k * 1.9) * total, tail = clamp(k * 1.9 - 0.8, 0, 1) * total, sg = up === -1 ? -1 : 1;
    ctx.fillStyle = col;
    for (let s = tail; s < head; s++) {
      let px0, py0;
      if (s < len) { px0 = x + dir * s; py0 = y + Math.sin(s * 0.07) * 1.5 * (1 - s / len); }
      else { const q = (s - len) / (r * 4), a = Math.PI / 2 - q * turn, rr = r * (1 - q * 0.72); px0 = x + dir * (len + Math.cos(a) * rr); py0 = y - sg * (r - Math.sin(a) * rr); }
      ctx.fillRect(Math.round(px0), Math.round(py0), 1, s > len * 0.3 && s < len + r * 2 ? 2 : 1);
    }
  }
  /** A feather from its quill (x, y) along ang: len long, w px half-wide. */
  function feather(ctx, x, y, len, w, ang, R) {
    const n = R.length, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    for (let s = 0; s <= len; s += 0.6) {
      const q = s / len, hw = w * (q < 0.15 ? 0.15 + q * 3 : q < 0.72 ? 0.6 + q * 0.55 : Math.pow(Math.max(0, 1 - (q - 0.72) / 0.28), 0.6)), cx = x + ux * s, cy = y + uy * s;
      const nick = hash(Math.round(s / 2), Math.round(len)) > 0.88 ? 1 : 0;   // (a barb out of place here and there)
      for (let d = -Math.ceil(hw); d <= Math.ceil(hw); d += 0.6) {
        if (Math.abs(d) > hw - nick + 0.3) continue;
        ctx.fillStyle = Math.abs(d) < 0.5 ? R[n - 1] : Math.abs(d) > hw - 0.9 && hw > 1.6 ? R[Math.max(0, n - 4)] : d < 0 ? R[n - 2] : R[Math.max(0, n - 3)];
        ctx.fillRect(Math.round(cx + nx * d), Math.round(cy + ny * d), 1, 1);
      }
    }
  }
  /** A picture that's drawn once and kept (for big or detailed shapes): fn(c, w, h) paints it on a w x h canvas. */
  const pics = new Map();
  function pic(key, w, h, fn) {
    let cv = pics.get(key);
    if (cv) return cv;
    cv = ERX.makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    fn(cv.getContext('2d'), cv.width, cv.height);
    if (pics.size > 260) pics.clear();
    pics.set(key, cv);
    return cv;
  }
  /** Draw a picture with the point (ax, ay) of it (0..1, default its middle) at (x, y): turned by ang, mirrored if flip, scaled by sc. */
  function put(ctx, cv, x, y, o) {
    o = o || {};
    const ax = (o.ax === undefined ? 0.5 : o.ax) * cv.width, ay = (o.ay === undefined ? 0.5 : o.ay) * cv.height;
    if (!o.ang && !o.flip && !o.sc && !o.sx && !o.sy) { ctx.drawImage(cv, Math.round(x - ax), Math.round(y - ay)); return; }
    const sm = ctx.imageSmoothingEnabled;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (o.ang) ctx.rotate(o.ang);
    ctx.scale((o.flip ? -1 : 1) * (o.sx || o.sc || 1), o.sy || o.sc || 1);
    ctx.drawImage(cv, -Math.round(ax), -Math.round(ay));
    ctx.restore(); ctx.imageSmoothingEnabled = sm;
  }
  /**
   * A chunk of something hard (rock, ice, crystal), as a picture w x h: a polygon broken into flat facets, lit from the
   * upper left, with a dark outline. Same key = same picture, so give every different one its own key.
   * o: R (ramp, dark -> light), seed, P (the outline, [x, y, x, y...] in 0..1 of the picture; default a lumpy boulder),
   *    n (how many facets), strata (px: bands running through it), moss [colours] (grows along the top), snow (moss, but deeper),
   *    line (0..1: how far down the moss or snow goes), veins [colours] (glowing cracks through it), vn (how many)
   */
  function crag(key, w, h, o) {
    return pic('crag' + key, w, h, (c, W, H) => {
      const R = o.R, n = R.length, seed = o.seed || 1, N = o.n || Math.max(5, Math.round((W * H) / 75));
      let P = o.P;
      if (!P) { P = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.2, r = 0.42 + hash(seed + 11, i) * 0.085; P.push(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r); } }
      const X = P.map((v, i) => (i % 2 ? v * (H - 1) : v * (W - 1)));
      const inside = (x, y) => { let k = false; for (let i = 0, j = X.length - 2; i < X.length; j = i, i += 2) if (X[i + 1] > y !== X[j + 1] > y && x < ((X[j] - X[i]) * (y - X[i + 1])) / (X[j + 1] - X[i + 1]) + X[i]) k = !k; return k; };
      const M = new Uint8Array(W * H), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : M[y * W + x]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) M[y * W + x] = inside(x + 0.01, y + 0.01) ? 1 : 0;
      const S = []; for (let i = 0; i < N; i++) S.push([hash(seed + 1, i) * W, hash(seed + 2, i) * H, hash(seed + 3, i) - 0.5]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!at(x, y)) continue;
        if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) { c.fillStyle = R[0]; c.fillRect(x, y, 1, 1); continue; }
        let d0 = 1e9, d1 = 1e9, f = 0;
        for (let i = 0; i < N; i++) { const q = (S[i][0] - x) * (S[i][0] - x) + (S[i][1] - y) * (S[i][1] - y) * 1.5; if (q < d0) { d1 = d0; d0 = q; f = i; } else if (q < d1) d1 = q; }
        let l = 0.86 - (x / W) * 0.42 - (y / H) * 0.5 + S[f][2] * 0.5;
        if (o.strata) l += Math.floor((y + Math.sin(x * 0.16 + seed) * 1.6 + x * 0.12) / o.strata) % 2 ? -0.14 : 0.05;
        let i = clamp(1 + Math.floor(l * (n - 1)), 1, n - 1);
        if (Math.sqrt(d1) - Math.sqrt(d0) < 0.85) i = Math.max(1, i - 1);                       // the seam between two facets
        if (!at(x, y - 2) && at(x + 1, y - 1)) i = Math.min(n - 1, i + 1);                       // the lit rim
        c.fillStyle = R[i]; c.fillRect(x, y, 1, 1);
      }
      if (o.veins) {   // (drawn only where there's rock already)
        c.save(); c.globalCompositeOperation = 'source-atop';
        const Q = o.veins, vn = o.vn || Math.max(1, Math.round((W * H) / 420));
        for (let i = 0; i < vn; i++) {
          const a = hash(seed + 21, i) * TAU, L = Math.max(W, H) * (0.4 + 0.5 * hash(seed + 22, i)), x0 = W * (0.15 + 0.7 * hash(seed + 23, i)), y0 = H * (0.15 + 0.7 * hash(seed + 24, i)), B = boltPath(x0, y0, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L, seed + i * 7, 0.4, 3);
          for (let j = 2; j < B.length; j += 2) { line(c, B[j - 2], B[j - 1] + 1, B[j], B[j + 1] + 1, Q[0], 1); line(c, B[j - 2], B[j - 1], B[j], B[j + 1], j > B.length * 0.6 ? Q[1] : Q[Q.length - 1], 1); }
        }
        c.restore();
      }
      const G = o.moss || o.snow;
      if (G) for (let x = 0; x < W; x++) {
        let y = 0; while (y < H && !at(x, y)) y++;
        const lim = H * (o.line || 0.75);
        if (y >= lim) continue;
        const deep = ((o.snow ? H * 0.1 + 2 : 2) + hash(seed + 5, x >> 1) * (o.snow ? H * 0.14 : 3.4)) * (o.line ? 1.3 - y / lim : 1);
        for (let j = 0; j < deep && at(x, y + j); j++) { c.fillStyle = G[j < 1 ? G.length - 1 : j < deep - 1.5 ? Math.min(1, G.length - 1) : 0]; c.fillRect(x, y + j, 1, 1); }
        if (o.moss && hash(seed + 6, x) > 0.6 && y > 0) { c.fillStyle = G[G.length - 1]; c.fillRect(x, y - 1, 1, 1); }
      }
    });
  }
  /**
   * A piece of ICE, w x h (drawn once and kept): a sharp outline cut into long flat facets, clear in the middle (you can
   * see through it), bright along its edges, with bands of light lying across it.
   * P: the outline (0..1), R: ramp (dark -> bright), n: how many facets, ax: which way they run (radians, default up),
   * a: how solid the inside is (0..1), band: px between the bands of light (0 = none),
   * tint: other colours that show in some of the facets, like an opal ([colours]), ta: how strongly (0..1).
   */
  function ice(key, w, h, o) {
    return pic('ice' + key, w, h, (c, W, H) => {
      const R = o.R, n = R.length, seed = o.seed || 1, N = o.n || Math.max(4, Math.round((W * H) / 120)), al = o.a === undefined ? 0.74 : o.a;
      const ax = o.ax === undefined ? -Math.PI / 2 : o.ax, ca = Math.cos(ax), sa = Math.sin(ax), band = o.band === undefined ? Math.max(11, Math.round((W + H) * 0.24)) : o.band;
      const P = o.P || [0.5, 0, 0.85, 0.24, 1, 0.9, 0.82, 1, 0.16, 1, 0, 0.86, 0.18, 0.3];
      const X = P.map((v, i) => (i % 2 ? v * (H - 1) : v * (W - 1)));
      const inside = (x, y) => { let k = false; for (let i = 0, j = X.length - 2; i < X.length; j = i, i += 2) if (X[i + 1] > y !== X[j + 1] > y && x < ((X[j] - X[i]) * (y - X[i + 1])) / (X[j + 1] - X[i + 1]) + X[i]) k = !k; return k; };
      const M = new Uint8Array(W * H), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : M[y * W + x]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) M[y * W + x] = inside(x + 0.01, y + 0.01) ? 1 : 0;
      const S = []; for (let i = 0; i < N; i++) S.push([hash(seed + 1, i) * W, hash(seed + 2, i) * H, hash(seed + 3, i) - 0.5]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!at(x, y)) continue;
        const lit = !at(x - 1, y) || !at(x, y - 1), dim = !at(x + 1, y) || !at(x, y + 1);
        if (lit || dim) { c.globalAlpha = 1; c.fillStyle = lit && !(dim && x > W * 0.6) ? R[n - 1] : R[Math.min(2, n - 1)]; c.fillRect(x, y, 1, 1); continue; }
        let d0 = 1e9, d1 = 1e9, f = 0;
        for (let i = 0; i < N; i++) { const dx = x - S[i][0], dy = y - S[i][1], u = dx * ca + dy * sa, v = dy * ca - dx * sa, q = u * u * 0.11 + v * v; if (q < d0) { d1 = d0; d0 = q; f = i; } else if (q < d1) d1 = q; }
        let i = clamp(1 + Math.floor((0.56 + S[f][2] * 0.8 - (x / W) * 0.2 - (y / H) * 0.16) * (n - 1)), 1, n - 2), solid = al;
        if (Math.sqrt(d1) - Math.sqrt(d0) < 0.7) { i = Math.min(n - 2, i + 1); solid = Math.min(1, al + 0.16); }                    // the edge between two facets catches the light
        if (band && (x + y * 0.6 + seed * 5) % band < 2.2) { i = Math.min(n - 1, i + 1); solid = Math.min(1, al + 0.2); }              // a band of light lying across it
        if (!at(x - 2, y) && at(x - 1, y)) { i = Math.min(n - 1, i + 2); solid = 1; }                                                  // the near edge has some thickness
        c.globalAlpha = solid; c.fillStyle = R[i]; c.fillRect(x, y, 1, 1);
        if (o.tint && hash(seed + 4, f) > 0.42) { c.globalAlpha = (o.ta || 0.38) * (0.55 + 0.45 * ((x * ca + y * sa) % 9 < 0 ? 1 : ((x + y) % 7) / 7)); c.fillStyle = o.tint[Math.floor(hash(seed + 5, f) * o.tint.length)]; c.fillRect(x, y, 1, 1); }
      }
      c.globalAlpha = 1;
    });
  }
  /**
   * A SNOWFLAKE: six arms with branches, r px from the middle to a tip, turned by ang. k (0..1) is how far it has grown,
   * out from the middle. No two seeds make the same one. Over about 20 px it gets plates, double lines and tips.
   */
  function flake(ctx, x, y, r, ang, k, R, seed) {
    const n = R.length, out = r * k, big = r > 17, A0 = R[n - 1], A1 = R[n - 2], A2 = R[Math.max(1, n - 3)], A3 = R[Math.max(0, n - 4)];
    if (out < 1) return;
    const kind = Math.floor(hash(seed, 7) * 3), m = big ? (r > 33 ? 3 : 2) : r > 9 ? 2 : 1, B = [];
    // where the branches leave the arm, and how long they are (each kind has its own shape: a fern, a star, a fan)
    for (let j = 0; j < m; j++) {
      const q = big ? 0.36 + (0.46 * j) / Math.max(1, m - 1) + (hash(seed, j) - 0.5) * 0.05 : 0.3 + (0.5 * j) / m;
      B.push([q, big ? [0.36 - j * 0.06, 0.2 + j * 0.06, 0.42 - Math.abs(j - 1) * 0.16][kind] * (0.9 + 0.2 * hash(seed + 3, j)) : 0.36 - j * 0.1]);
    }
    const dia = (px0, py0, ux, uy, t, col, core) => { poly(ctx, [px0 + ux * t * 1.7, py0 + uy * t * 1.7, px0 - uy * t, py0 + ux * t, px0 - ux * t * 1.7, py0 - uy * t * 1.7, px0 + uy * t, py0 - ux * t], col); if (core) px(ctx, px0, py0, 1, 1, core); };
    for (let pass = big ? 0 : 1; pass < 2; pass++) for (let i = 0; i < 6; i++) {   // (a dark edge first, so that the arms stand out from each other)
      const a = ang + (i * TAU) / 6, ux = Math.cos(a), uy = Math.sin(a), ex = x + ux * out, ey = y + uy * out;
      for (const [q, l] of B) {
        const from = q * r; if (from > out) continue;
        const L = l * r * Math.min(1, (out - from) / (l * r * 0.8)), bx = x + ux * from, by = y + uy * from;
        for (const s of [-1, 1]) {
          const a2 = a + (s * TAU) / 6, c2 = Math.cos(a2), s2 = Math.sin(a2), fx = bx + c2 * L, fy = by + s2 * L;
          if (!pass) { line(ctx, bx, by, fx, fy, A3, 3); continue; }
          line(ctx, bx, by, fx, fy, big ? A1 : A1, 1);
          if (big && L > 4) dia(fx, fy, c2, s2, r > 33 ? 1.8 : 1.2, A1, A0);
        }
      }
      if (!pass) { line(ctx, x, y, ex, ey, A3, r > 33 ? 5 : 4); continue; }
      if (big) { line(ctx, x, y, ex, ey, A2, r > 33 ? 3 : 2); line(ctx, x, y, ex, ey, A0, 1); if (k > 0.9) dia(x + ux * (out - 1), y + uy * (out - 1), ux, uy, r * 0.075, A1, A0); } else line(ctx, x, y, ex, ey, A0, 1);
    }
    if (big) for (const [q, col] of [[0.24, A1], [0.13, A0]]) {   // the plates in the middle
      const rr = Math.min(out, r * q);
      for (let i = 0; i < 6; i++) { const a = ang + ((i + (kind === 1 ? 0 : 0.5)) * TAU) / 6, b = a + TAU / 6; line(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, x + Math.cos(b) * rr, y + Math.sin(b) * rr, col, 1); }
    }
    if (r > 5) disc(ctx, x, y, big ? 2 : 1, A0);
  }
  /** Fill a polygon ([x, y, x, y...]) in one colour, pixel by pixel (no soft edges). */
  function poly(ctx, P, col) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < P.length; i += 2) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
    ctx.fillStyle = col;
    for (let y = Math.round(lo); y <= Math.round(hi); y++) {
      const X = [];
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
        const y0 = P[j + 1], y1 = P[i + 1], yy = y + 0.01;
        if ((y0 <= yy && y1 > yy) || (y1 <= yy && y0 > yy)) X.push(P[j] + ((yy - y0) / (y1 - y0)) * (P[i] - P[j]));
      }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) ctx.fillRect(Math.round(X[i]), y, Math.max(1, Math.round(X[i + 1]) - Math.round(X[i])), 1);
    }
  }

  /** A copy of everything drawn on this canvas so far. */
  function snapshot(ctx) { const a = ctx.canvas, cv = ERX.makeCanvas(a.width, a.height), c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(a, 0, 0); return cv; }
  /**
   * BREAK a picture: n straight cuts through it, all passing near (cx, cy), or your own (cuts: [[x, y, angle], ...]).
   * Gives its pieces, each { cv, x, y, ax, ay, P }: draw one where it belongs with put(ctx, p.cv, p.x, p.y, { ax: p.ax, ay: p.ay }),
   * then move it and turn it however you like. edge: a colour for the broken edges.
   */
  function shatter(cv, cx, cy, n, seed, edge, cuts) {
    const w = cv.width, h = cv.height, m = cuts ? cuts.length : n;
    let L = [[0, 0, w, 0, w, h, 0, h]];
    for (let i = 0; i < m; i++) {
      const [lx, ly, a] = cuts ? cuts[i] : [cx + (hash(seed, i) - 0.5) * w * 0.42, cy + (hash(seed + 1, i) - 0.5) * h * 0.42, ((i + hash(seed + 2, i) * 0.9) * Math.PI) / n];
      const nx = -Math.sin(a), ny = Math.cos(a), N = [];
      for (const P of L) for (const s of [1, -1]) {
        const Q = [];
        for (let j = 0; j < P.length; j += 2) {
          const k = (j + 2) % P.length, d0 = ((P[j] - lx) * nx + (P[j + 1] - ly) * ny) * s, d1 = ((P[k] - lx) * nx + (P[k + 1] - ly) * ny) * s;
          if (d0 >= 0) Q.push(P[j], P[j + 1]);
          if (d0 >= 0 !== d1 >= 0) { const q = d0 / (d0 - d1); Q.push(P[j] + (P[k] - P[j]) * q, P[j + 1] + (P[k + 1] - P[j + 1]) * q); }
        }
        if (Q.length >= 6) N.push(Q);
      }
      L = N;
    }
    const out = [];
    for (const P of L) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, sx = 0, sy = 0;
      for (let j = 0; j < P.length; j += 2) { x0 = Math.min(x0, P[j]); x1 = Math.max(x1, P[j]); y0 = Math.min(y0, P[j + 1]); y1 = Math.max(y1, P[j + 1]); sx += P[j]; sy += P[j + 1]; }
      x0 = Math.floor(x0); y0 = Math.floor(y0); const pw = Math.ceil(x1) - x0 + 1, ph = Math.ceil(y1) - y0 + 1;
      if (pw < 3 || ph < 3) continue;
      const pc = ERX.makeCanvas(pw, ph), c = pc.getContext('2d'), Q = P.map((v, j) => v - (j % 2 ? y0 : x0)), mx = (sx * 2) / P.length, my = (sy * 2) / P.length;
      c.imageSmoothingEnabled = false; poly(c, Q, '#ffffff'); c.globalCompositeOperation = 'source-in'; c.drawImage(cv, -x0, -y0);
      if (edge) { c.globalCompositeOperation = 'source-atop'; for (let j = 0; j < Q.length; j += 2) { const k = (j + 2) % Q.length; line(c, Q[j], Q[j + 1], Q[k], Q[k + 1], edge, 1); } }
      out.push({ cv: pc, x: mx, y: my, ax: (mx - x0) / pw, ay: (my - y0) / ph, P });
    }
    return out.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  }

  // ================================================================= UPDATE
  /** (game-screen.js) Every frame. */
  function update(g, dt) {
    updateParts(g, dt);
    const D = g._vfxDecals;
    if (D && D.length) { let w = 0; for (const d of D) { d.t += dt; if (d.t < d.life) D[w++] = d; } D.length = w; }
    tickList(g._vfxRip, dt); tickList(g._vfxHaze, dt); tickList(g._vfxFlash, dt); tickList(g._vfxFocus, dt);
  }
  /** (game-screen.js) A new level: nothing carries over. */
  function reset(g) { g._vfxParts = null; g._vfxDecals = null; g._vfxRip = null; g._vfxHaze = null; g._vfxFlash = null; g._vfxFocus = null; g._vfxLamps = null; LQ.length = 0; }

  /** The same toolkit with the game filled in (what moves get as A.fx). */
  function bind(g) {
    if (g._vfxBound) return g._vfxBound;
    const B = Object.assign({}, VFX, {
      burst: (type, x, y, n, o) => burst(g, type, x, y, n, o),
      emit: (type, x, y, o) => emit(g, type, x, y, o),
      decal: (kind, x, y, o) => decal(g, kind, x, y, o),
      ripple: (x, y, r, dur, amp) => ripple(g, x, y, r, dur, amp),
      haze: (x, y, w, h, dur, amp) => haze(g, x, y, w, h, dur, amp),
      flash: (col, a, dur) => flash(g, col, a, dur),
      focus: (x, y, dur, col) => focus(g, x, y, dur, col),
      lamp: (x, y, r, col, i) => lamp(g, x, y, r, col, i),
    });
    g._vfxBound = B;
    return B;
  }

  const VFX = {
    TAU, hash, rnd, clamp, ramp, hexRgb,
    px, line, disc, ellipse, ring, blob, wobble,
    light, flush, lamp, takeLamps, glowSprite,
    PART, emit, burst, renderParts,
    DECAL, decal, renderDecals,
    ripple, haze, flash, focus, post,
    flame, tongue, blaze, fireball, explosion, boltPath, bolt, lightning, slash, stroke, beam, wave, orb, orbSprite, trail, shard, cloud, rune, star, crack, rock, spiral,
    crescent, funnel, curl, feather, pic, put, poly, crag, ice, flake, snapshot, shatter,
    update, reset, bind,
  };
  ERX.VFX = VFX;
})(window.ERX = window.ERX || {});
