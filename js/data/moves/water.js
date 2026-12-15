/*
 * WATER: the whole moveset (format: js/data/kits/_kit.js), drawn with the VFX toolkit (js/render/vfx.js).
 *
 * The mechanic: FLOW, and PUDDLES.
 *   Chain DIFFERENT water skills one after another to build Flow (up to 3: the water orbs circling you).
 *   Each orb is +12% damage. Stop fighting and the orbs drain away one by one.
 *   Water moves leave PUDDLES. Enemies standing in one are soaked (slowed), and Surging Geysers
 *   erupt out of every puddle near you, so splash the ground first, then set it off.
 *
 *   M1    Tide Lash          a whip of water: lash, lash, then an overhead crash that splashes a puddle
 *   M1+   Riptide Blades     spinning discs of water that fly out and come back to you
 *   S1    Bubble Trap        a big wobbling bubble drifts out; whatever it touches is trapped inside, lifted... POP
 *   S2    Rogue Wave         a real wave rolls out from behind you, carrying enemies along, and crashes
 *   S3    Maelstrom          a whirlpool drags enemies in, then a waterspout blasts up out of it
 *   S4    Hydro Cannon       a high-pressure beam of water that hoses enemies back
 *   S5    Surging Geysers    geysers burst up under the nearest enemies AND out of every puddle
 *   ULT   Leviathan Tsunami  the world floods, a leviathan made of water breaches through it, then a tsunami
 *   DASH+ Riptide Rush       surf a wave that bowls enemies over and leaves a trail of puddles
 *   BLOCK Tide Wall          a wall of water surging up out of the ground
 */
(function (ERX) {
  'use strict';

  const K = ERX.Kits, H = ERX.KitHelp, V = ERX.VFX;
  const Phys = () => ERX.GameEngine.Physics;

  // ------------------------------------------------------------------ colours
  const WATER = ['#06122e', '#0b2f6b', '#1556b0', '#2a8ae0', '#5ec4ff', '#b8ecff', '#f4feff'];   // the deep -> foam
  const DEEP = ['#020816', '#061a40', '#0b2f6b', '#1556b0', '#2a8ae0', '#7ad4ff'];               // the leviathan, the beam's sheath
  const FOAM = ['#1556b0', '#2a8ae0', '#5ec4ff', '#b8ecff', '#f4feff'];                           // spray: white when it leaves, blue as it falls
  const GLOW = '#2a9cff', GLOW_HI = '#b8ecff';
  const flip = (a, d) => (d > 0 ? a : Math.PI - a);

  // ------------------------------------------------------- FLOW and PUDDLES
  /** Your mechanic state (safe to call when another element borrowed this move). */
  function mechOf(A) { const m = A.mech; if (!m.puddles) { m.puddles = []; m.flow = m.flow || 0; m.idle = 0; } return m; }
  /** A skill went off: a different one from last time builds Flow. */
  function flow(A, id) {
    const m = mechOf(A);
    m.idle = 0;
    if (m.last && m.last !== id && m.flow < 3) {
      m.flow++;
      const p = A.p;
      A.fx.burst('drop', p.cx, p.y + 8, 8, { speed: [40, 90], R: FOAM, life: [0.3, 0.5] });
      if (m.flow === 3) { p.game.floatText(p.cx, p.y - 14, 'FULL FLOW!', '#8ad8ff'); A.sfx('surge', { minGap: 0.2 }); }
    }
    m.last = id;
  }
  /** Leave a puddle on the ground at (x, gy). */
  function puddle(A, x, gy, w, life) {
    const m = mechOf(A);
    life = life || 9;
    const d = A.fx.decal('puddle', x, gy, { w, life, R: WATER.slice(1) });
    m.puddles.push({ x, gy, w, t: 0, life, d });
    if (m.puddles.length > 10) { const old = m.puddles.shift(); if (old.d) old.d.life = Math.min(old.d.life, old.d.t + 0.4); }
  }
  /** A splash where water hits the ground: spray, a ring of foam, a ripple, a puddle. */
  function splash(A, x, gy, size, o) {
    o = o || {};
    A.fx.burst('drop', x, gy - 2, Math.round(6 + size * 0.6), { speed: [60, 110 + size * 4], angle: -Math.PI / 2, spread: 1.7, R: FOAM, life: [0.5, 0.9] });
    A.fx.burst('puff', x, gy - 3, Math.round(3 + size / 6), { speed: [15, 45], angle: -Math.PI / 2, spread: 2.6, col: '#d8f4ff', size: 2, grow: 3 + size * 0.1, a: 0.55, life: 0.45 });
    A.fx.emit('ringp', x, gy - 1, { size: 2, grow: size * 1.3, col: '#b8ecff', sq: 0.3, life: 0.45, lifeJit: 0 });
    A.fx.ripple(x, gy - 6, size * 2, 0.35, 0.8);
    A.sfx('waterSplash', { minGap: 0.05 });
    if (o.puddle !== false) puddle(A, x, gy, Math.max(14, size * 1.2));
  }

  // ------------------------------------------------------- drawing water
  /** Points along a curve from (x0, y0) to (x1, y1), bent towards (cx, cy). */
  function bez(x0, y0, cx, cy, x1, y1, n) {
    const out = [];
    for (let i = 0; i <= n; i++) { const u = i / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; out.push(a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1); }
    return out;
  }
  /** A rope of water through pts ([x, y, ...] from its root to its tip): r0 thick at the root, r1 at the tip. */
  function rope(ctx, pts, r0, r1, R, t) {
    const m = pts.length / 2, seg = [];
    let total = 0;
    for (let i = 0; i < m - 1; i++) { const L = Math.hypot(pts[i * 2 + 2] - pts[i * 2], pts[i * 2 + 3] - pts[i * 2 + 1]); seg.push(L); total += L; }
    if (total < 1) return;
    for (let pass = 0; pass < 3; pass++) {
      let acc = 0;
      for (let i = 0; i < m - 1; i++) {
        const x0 = pts[i * 2], y0 = pts[i * 2 + 1], dx = pts[i * 2 + 2] - x0, dy = pts[i * 2 + 3] - y0, L = seg[i];
        for (let s = 0; s < L; s++) {
          const u = (acc + s) / total, x = x0 + (dx * s) / L, y = y0 + (dy * s) / L;
          const r = Math.max(0.6, r0 + (r1 - r0) * u + Math.sin(t * 18 - u * 14) * 0.45);
          if (pass === 0) V.disc(ctx, x, y + 0.5, r, R[2]);
          else if (pass === 1) V.disc(ctx, x, y - r * 0.2, r * 0.6, R[4]);
          else if (Math.floor(acc + s) % 3 === 0 && r > 1.1) V.px(ctx, x - r * 0.3, y - r * 0.5, 1, 1, R[6]);
        }
        acc += L;
      }
    }
  }
  /** A column of water blasting up from the ground: h tall, w wide, with a foaming crown. */
  function spout(ctx, x, gy, h, w, t, R, seed) {
    if (h < 1) return;
    for (let i = 0; i < h; i++) {
      const q = i / h, yy = gy - i;
      const sway = Math.sin(t * 10 + i * 0.25 + seed) * (0.6 + q * 1.8);
      const hw = (w / 2) * (0.78 + 0.22 * Math.sin(t * 16 + i * 0.5 + seed)) * (q > 0.82 ? 1 + (q - 0.82) * 2.2 : 1) * (q < 0.06 ? 1.3 : 1);
      const cx = x + sway;
      V.px(ctx, cx - hw, yy, hw * 2, 1, R[2]);
      V.px(ctx, cx - hw * 0.7, yy, hw * 1.25, 1, R[3]);
      V.px(ctx, cx - hw * 0.55, yy, Math.max(1, hw * 0.4), 1, R[4]);
      if ((i + Math.floor(t * 34 + seed * 3)) % 7 === 0) V.px(ctx, cx - hw * 0.1, yy, 1, 3, R[6]);   // streaks rushing up it
    }
    const top = gy - h;
    for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * 0.45, L = w * 0.55 + (j % 2) * 2; V.disc(ctx, x + Math.cos(a) * L, top + 2 + Math.sin(a) * L * 0.55, 2.2, j % 2 ? R[5] : R[6]); }
    V.disc(ctx, x, top + 1, w * 0.4, R[6]);
  }
  /** A soap-film bubble: see-through, a bright rim, a highlight up and to the left. */
  function bubble(ctx, x, y, r, t, R) {
    const wob = Math.sin(t * 9) * 0.7, rx = r + wob, ry = r - wob;
    ctx.globalAlpha = 0.2; V.ellipse(ctx, x, y, rx, ry, R[4]); ctx.globalAlpha = 1;
    V.ring(ctx, x, y, rx, R[4], 1, ry / rx);
    for (let a = 0.15; a < 1.5; a += 0.12) V.px(ctx, x + Math.cos(a) * (rx - 1.5), y + Math.sin(a) * (ry - 1.5), 1, 1, R[5]);    // light caught low on the far side
    for (let a = -2.7; a < -1.45; a += 0.1) V.px(ctx, x + Math.cos(a) * (rx - 2), y + Math.sin(a) * (ry - 2), 1, 1, R[6]);        // the curved highlight
    V.px(ctx, x - rx * 0.42, y - ry * 0.55, 2, 2, '#ffffff');
  }

  // ------------------------------------------------------------ shared effects
  const HIT = {
    life: 0.18,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      ctx.globalAlpha = 1 - k;
      V.ring(ctx, x, y, e.r * (0.4 + k), WATER[5], 1);
      if (k < 0.4) V.disc(ctx, x, y, e.r * 0.4 * (1 - k * 2), WATER[6]);
      ctx.globalAlpha = 1;
      V.light(x, y, e.r * 2, GLOW, 0.4 * (1 - k));
    },
  };

  // ---------------------------------------------------------------- the moves
  const M1 = {
    name: 'Tide Lash', dmg: 8, cd: 0.32, kind: 'custom', life: 0.34,
    desc: 'Lash out with a whip of water: lash, lash, then an overhead crash that splashes down and leaves a puddle.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_waterStep');
      H.at(e, A, 3, -1);
      if (e.step === 2) { e.life = 0.44; A.p.ab.cd.m1 = 0.5; A.sfx('whoosh', { minGap: 0.05 }); } else A.sfx('swing');
    },
    /** Where the whip's tip is (and the bend in it), in screen-angle terms facing right. */
    shape(e) {
      const s = H.sc(e), ph = Math.min(1, e.t / 0.3);
      if (e.step < 2) {
        const ext = e.t < 0.1 ? e.t / 0.1 : Math.max(0, 1 - (e.t - 0.14) / 0.2);
        const [a0, a1] = e.step === 0 ? [-0.95, 0.3] : [0.85, -0.35];
        const ease = 1 - Math.pow(1 - Math.min(1, ph * 1.8), 2), a = a0 + (a1 - a0) * ease;
        return { a, L: 40 * s * ext, bend: (e.step === 0 ? -0.75 : 0.75) * (1 - ease), ext };
      }
      // the overhead crash: up and back, over, and down onto the ground in front
      const sw = Math.min(1, e.t / 0.16), a = -2.3 + 3.25 * (1 - Math.pow(1 - sw, 2)), ext = e.t < 0.3 ? 1 : Math.max(0, 1 - (e.t - 0.3) / 0.14);
      return { a, L: 34 * s * ext, bend: -0.6 * (1 - sw), ext };
    },
    update(e, dt, g, A) {
      H.at(e, A, 3, -1);
      const s = H.sc(e), sh = M1.shape(e), tipA = flip(sh.a, e.dir), tx = e.x + Math.cos(tipA) * sh.L, ty = e.y + Math.sin(tipA) * sh.L;
      if (e.step < 2) {
        if (e.t < 0.22) H.melee(e, A, Math.max(14, sh.L + 6), 22 * s, { kb: 0.5 });
      } else if (e.t >= 0.15 && !e.crashed) {
        e.crashed = true;
        const gy = A.ground(tx, e.y - 4);
        e.cx = tx; e.gy = gy;
        A.hitR(e, tx, Math.min(ty, gy - 8), 18 * s, { mult: 1.6, kb: 0.8, onHit: (t) => H.launch(t, 150) });
        if (gy - e.y < 40) splash(A, tx, gy, 15 * s); else A.fx.burst('drop', tx, ty, 10, { speed: [50, 140], R: FOAM });
        A.shake(2, 0.1);
      }
      if (sh.ext > 0.3 && Math.random() < dt * 60) A.fx.emit('drop', tx, ty, { vx: A.rnd(-40, 40) + e.dir * 30, vy: A.rnd(-90, -20), R: FOAM, life: 0.5 });
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e), sh = M1.shape(e);
      if (sh.L < 2) return;
      const tipA = flip(sh.a, e.dir), bendA = flip(sh.a + sh.bend, e.dir);
      const tx = x + Math.cos(tipA) * sh.L, ty = y + Math.sin(tipA) * sh.L;
      const cx = x + Math.cos(bendA) * sh.L * 0.6, cy = y + Math.sin(bendA) * sh.L * 0.6;
      rope(ctx, bez(x, y, cx, cy, tx, ty, 12), 3 * s, 1.1 * s, WATER, e.t);
      V.disc(ctx, tx, ty, 1.6 * s, WATER[6]);
      V.light(tx, ty, 10 * s, GLOW, 0.45 * sh.ext);
      V.light(x + (tx - x) * 0.5, y + (ty - y) * 0.5, 16 * s, GLOW, 0.25 * sh.ext);
    },
  };

  const M1UP = {
    name: 'Riptide Blades', dmg: 10, cd: 0.36, kind: 'custom', life: 1.2,
    desc: 'Throw spinning discs of water that slice out... and come back to you, cutting through everything both ways. Every third throw is a big one.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_ripStep');
      H.at(e, A, 8, -1);
      e.big = e.step === 2 ? 1.4 : 1;
      e.vx = e.dir * 320; e.vy = 0;
      if (e.step === 2) A.p.ab.cd.m1 = 0.55;
      A.sfx('swing');
    },
    update(e, dt, g, A) {
      const p = A.p, s = H.sc(e) * e.big, r = 7 * s;
      if (!e.back) {
        e.vx -= e.dir * 640 * dt;
        if (Math.sign(e.vx) !== e.dir || A.solid(e.x + e.dir * r, e.y)) { e.back = true; e.hitT.clear(); }
        e.x += e.vx * dt;
      } else {
        // home back in on your chest
        const dx = p.cx - e.x, dy = p.y + 10 - e.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(380, 120 + (e.t - 0.4) * 600);
        e.x += (dx / d) * sp * dt; e.y += (dy / d) * sp * dt;
        if (d < 9) { e.dead = true; A.fx.burst('drop', p.cx, p.y + 10, 6, { speed: [30, 80], R: FOAM }); }
      }
      A.tick(e, { x: e.x - r, y: e.y - r * 0.7, w: r * 2, h: r * 1.4 }, 0.25, { kb: 0.4 });
      if (Math.random() < dt * 40) A.fx.emit('drop', e.x, e.y + A.rnd(-2, 2), { vx: A.rnd(-30, 30), vy: A.rnd(-40, 10), R: FOAM, life: 0.4 });
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e) * e.big, r = 7 * s, rot = e.t * 24 * (e.back ? -1 : 1) * e.dir;
      V.slash(ctx, x, y, r, rot, rot + 2.3, 3 * s, WATER, 0.36);
      V.slash(ctx, x, y, r, rot + Math.PI, rot + Math.PI + 2.3, 3 * s, WATER, 0.36);
      V.disc(ctx, x, y, 1.5 * s, WATER[6]);
      V.light(x, y, r * 2, GLOW, 0.4);
    },
  };

  const BUBBLE = {
    name: 'Bubble Trap', dmg: 16, cd: 5, mp: 5, kind: 'custom', life: 3,
    desc: 'Blow a big wobbling bubble that drifts forward. The first enemy it touches is trapped inside and lifted helplessly... until it POPS.',
    spawn(e, g, A) {
      H.at(e, A, 11, -4);
      e.vx = e.dir * 100; e.r = 9 * H.sc(e); e.r0 = e.r;
      flow(A, 's1');
      A.sfx('pop'); A.sfx('waterWade', { minGap: 0.1 });
      A.fx.burst('drop', e.x, e.y, 6, { speed: [20, 60], R: FOAM, life: 0.4 });
    },
    update(e, dt, g, A) {
      if (e.popT !== undefined) { if (e.t - e.popT > 0.4) e.dead = true; return; }
      if (!e.caught) {
        e.x += e.vx * dt * (e.up ? 1.15 : 1);
        e.y += (Math.sin(e.t * 4) * 10 - 5) * dt;
        for (const t of A.targets()) {
          if (t.dead) continue;
          const c = A.center(t);
          if (Math.hypot(c.x - e.x, c.y - e.y) < e.r + 7) { e.caught = t; e.ct = e.t; A.damage(e, t, 0.25, 0); A.sfx('waterWade'); break; }
        }
        if (A.solid(e.x + Math.sign(e.vx) * e.r, e.y) || A.solid(e.x, e.y - e.r) || e.t > 2.1) BUBBLE.pop(e, A);
      } else {
        const t = e.caught;
        e.r += (Math.max(e.r0, Math.max(t.box.w, t.box.h) * 0.66) - e.r) * Math.min(1, dt * 10);
        if (!A.solid(e.x, e.y - e.r - 2)) e.y -= 16 * dt;   // it rises with them inside
        if (!t.dead && !t.immovable && !t.tutorial) { const c = A.center(t); H.shove(A, t, e.x - c.x, e.y - c.y); t.vx = 0; t.vy = 0; }
        if (t.dead || e.t - e.ct > 1.15) BUBBLE.pop(e, A);
      }
    },
    pop(e, A) {
      e.popT = e.t;
      A.hitR(e, e.x, e.y, e.r + 12, { mult: e.caught ? 1.9 : 1.1, kb: 0.7 });
      A.fx.burst('drop', e.x, e.y, 22, { speed: [60, 170], R: FOAM, life: [0.4, 0.8] });
      A.fx.burst('puff', e.x, e.y, 6, { speed: [20, 60], col: '#d8f4ff', size: 2, grow: 4, a: 0.5, life: 0.4 });
      A.fx.ripple(e.x, e.y, 40, 0.35, 1);
      A.sfx('pop'); A.sfx('waterSplash', { minGap: 0.05 });
      A.shake(2, 0.1);
      const gy = A.ground(e.x, e.y);
      if (gy - e.y < 90) puddle(A, e.x, gy, 22);
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy;
      if (e.popT !== undefined) {
        // the film bursting: a ring of droplets flying apart
        const k = (e.t - e.popT) / 0.4, r = e.r * (1 + k * 0.8);
        ctx.globalAlpha = 1 - k;
        for (let i = 0; i < 16; i++) { const a = i * (V.TAU / 16) + k; V.px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 2, i % 2 ? WATER[5] : WATER[6]); }
        ctx.globalAlpha = 1;
        V.light(x, y, e.r * 2, GLOW_HI, 0.4 * (1 - k));
        return;
      }
      bubble(ctx, x, y, e.r, e.t, WATER);
      V.light(x, y, e.r * 1.6, GLOW, 0.3);
    },
  };
  // pop needs to be callable as BUBBLE.pop from update (the game wraps moves, so `this` isn't the move)

  const WAVE = {
    name: 'Rogue Wave', dmg: 14, cd: 6, mp: 6, kind: 'custom', life: 2,
    desc: 'A real wave rears up behind you and rolls forward, sweeping up every enemy in its way, then crashes down in a huge splash.',
    spawn(e, g, A) {
      const p = A.p;
      e.dir = p.facing; e.gy = H.floor(A, p.cx);
      e.front = p.cx - e.dir * 4; e.len = 58 * H.sc(e); e.h = 0;
      flow(A, 's2');
      A.sfx('surge'); A.sfx('waterSplash', { minGap: 0.05 });
      A.fx.burst('drop', p.cx, e.gy - 2, 10, { speed: [60, 140], angle: -Math.PI / 2, spread: 1.4, R: FOAM });
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.crashT === undefined) {
        const sp = 180 * (e.up ? 1.15 : 1), nf = e.front + e.dir * sp * dt, ngy = A.ground(nf, e.gy - 10);
        if (A.solid(nf, e.gy - 10) || Math.abs(ngy - e.gy) > 10 || e.t > 1.25) { WAVE.crash(e, A); return; }
        e.front = nf;
        e.h = Math.min(32 * s, e.h + 150 * dt);
        // the face of the wave hits and carries whatever it meets
        const face = { x: e.dir > 0 ? e.front - e.len * 0.45 : e.front, y: e.gy - e.h, w: e.len * 0.45, h: e.h };
        A.tick(e, face, 0.3, { kb: 0.2, mult: 0.45 });
        for (const t of A.targets()) if (Phys().rectsOverlap(t.box, face)) H.shove(A, t, e.dir * sp * dt, 0);
        const cx = e.front - e.dir * e.len * 0.14;
        if (Math.random() < dt * 50) A.fx.emit('drop', cx + A.rnd(-4, 4), e.gy - e.h, { vx: e.dir * A.rnd(20, 90), vy: A.rnd(-120, -40), R: FOAM, life: 0.6 });
        if (Math.random() < dt * 12) A.fx.emit('puff', cx, e.gy - e.h + 2, { vx: e.dir * 20, vy: -15, col: '#f4feff', size: 1, grow: 3, a: 0.35, life: 0.35 });
      }
    },
    crash(e, A) {
      const s = H.sc(e), x = e.front - e.dir * 8;
      e.crashT = e.t; e.life = e.t + 0.45;
      A.hitR(e, x, e.gy - 14, 32 * s, { mult: 1.5, kb: 1.6, dir: e.dir });
      splash(A, x, e.gy, 30 * s);
      puddle(A, x - e.dir * 30, e.gy, 20);
      A.shake(3.5, 0.22);
      A.fx.burst('drop', x, e.gy - e.h, 16, { speed: [80, 200], angle: -Math.PI / 2 + e.dir * 0.5, spread: 1.4, R: FOAM, life: [0.5, 1] });
    },
    draw(e, ctx, ox, oy) {
      const k = e.crashT === undefined ? 0 : (e.t - e.crashT) / 0.45;
      const h = e.h * (1 - k), len = e.len * (1 - k * 0.3);
      if (h < 1) return;
      V.wave(ctx, e.front - e.dir * len + ox, e.gy + oy, len, h, e.dir, e.t, WATER);
      V.light(e.front - e.dir * len * 0.3 + ox, e.gy - h * 0.6 + oy, len * 0.5, GLOW, 0.3 * (1 - k));
    },
  };

  const MAELSTROM = {
    name: 'Maelstrom', dmg: 5, cd: 8, mp: 7, kind: 'custom', life: 2.4,
    desc: 'A whirlpool opens in the ground ahead and drags enemies into it... then a waterspout blasts up out of the middle, launching them sky-high.',
    spawn(e, g, A) {
      H.at(e, A, 0);
      const ax = A.aim(e, 150);
      e.cx = ax !== null ? ax : A.p.cx + e.dir * 70;
      e.gy = A.ground(e.cx, A.p.y + 2);
      e.R = 36 * H.sc(e);
      flow(A, 's3');
      A.sfx('azureMaelstrom', { minGap: 0.3 });
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.t < 1.6) {
        for (const t of A.targets()) {
          const c = A.center(t), dx = e.cx - c.x;
          if (Math.abs(dx) < e.R * 1.7 && Math.abs(c.y - (e.gy - 10)) < 40) H.shove(A, t, Math.sign(dx) * Math.min(Math.abs(dx), 75 * dt), 0);
        }
        A.tick(e, { x: e.cx - e.R, y: e.gy - 16, w: e.R * 2, h: 16 }, 0.3, { kb: 0 });
        if (Math.random() < dt * 40) { const a = Math.random() * V.TAU, r = e.R * A.rnd(0.5, 1); A.fx.emit('puff', e.cx + Math.cos(a) * r, e.gy - 2 + Math.sin(a) * r * 0.28, { vx: -Math.sin(a) * 70, vy: Math.cos(a) * 18, col: '#d8f4ff', size: 1, grow: 2, a: 0.7, life: 0.35 }); }
      } else if (!e.spoutT) {
        e.spoutT = e.t;
        A.hit(e, { x: e.cx - 12 * s, y: e.gy - 84 * s, w: 24 * s, h: 84 * s }, { mult: 4, kb: 0.3, onHit: (t) => H.launch(t, 280) });
        splash(A, e.cx, e.gy, 30);
        A.sfx('azureGeyser', { minGap: 0.1 }); A.shake(4, 0.25);
      }
      if (e.spoutT && e.t - e.spoutT < 0.5 && Math.random() < dt * 60) A.fx.emit('drop', e.cx + A.rnd(-6, 6), e.gy - 84 * s * 0.9, { vx: A.rnd(-90, 90), vy: A.rnd(-120, -30), R: FOAM, life: 0.9 });
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.cx + ox, gy = e.gy + oy, s = H.sc(e);
      const shrink = e.spoutT ? Math.max(0, 1 - (e.t - e.spoutT) / 0.2) : 1, R = e.R * Math.min(1, e.t / 0.35) * shrink;
      if (R > 1) {
        ctx.globalAlpha = 0.85; V.ellipse(ctx, x, gy - 1, R, R * 0.28, WATER[1]); ctx.globalAlpha = 1;
        V.spiral(ctx, x, gy - 1, R, -e.t * 7, WATER, 3, 0.28);
        V.ring(ctx, x, gy - 1, R, WATER[5], 1, 0.28);
        // a little funnel of spray turning above the eye of it
        for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.6 - i * 0.08; V.ring(ctx, x + Math.sin(e.t * 6 + i) * 1.5, gy - 4 - i * 4, R * (0.32 - i * 0.035) + 1, WATER[4 + (i % 3 === 0 ? 1 : 0)], 1, 0.3); }
        ctx.globalAlpha = 1;
        V.light(x, gy - 4, R * 1.2, GLOW, 0.35);
      }
      if (e.spoutT) {
        const lt = e.t - e.spoutT, k = lt / 0.75;
        if (k < 1) {
          const h = 84 * s * Math.min(1, lt / 0.1) * (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1);
          spout(ctx, x, gy, h, 15 * s, e.t, WATER, 3);
          V.light(x, gy - h * 0.5, 30, GLOW, 0.5 * (1 - k));
          A.fx.lamp(e.cx, e.gy - h * 0.5, 60, '#5ec4ff', 1 - k);
        }
      }
    },
  };

  const CANNON = {
    name: 'Hydro Cannon', dmg: 3, cd: 7, mp: 7, kind: 'custom', life: 1.15,
    desc: 'Blast a high-pressure jet of water that blasts straight through enemies and hoses them back. It floods the ground where it lands.',
    spawn(e, g, A) {
      H.at(e, A, 9, -2);
      e.L = 0; e.max = 150 * (e.up ? 1.15 : 1);
      flow(A, 's4');
      A.sfx('surge'); A.sfx('waterSplash', { minGap: 0.05 });
      A.fx.burst('drop', e.x, e.y, 8, { speed: [40, 100], angle: e.dir > 0 ? 0 : Math.PI, spread: 1.2, R: FOAM });
    },
    update(e, dt, g, A) {
      H.at(e, A, 9, -2);
      const live = e.t < e.life - 0.2, s = H.sc(e);
      if (live) {
        e.L = Math.min(e.max, e.L + 950 * dt);
        for (let d = 4; d <= e.L; d += 4) if (A.solid(e.x + e.dir * d, e.y)) { e.L = d; break; }
        A.tick(e, { x: e.dir > 0 ? e.x : e.x - e.L, y: e.y - 7 * s, w: e.L, h: 14 * s }, 0.1, { kb: 1.3 });
        const ex = e.x + e.dir * e.L;
        if (Math.random() < dt * 70) A.fx.emit('drop', ex, e.y + A.rnd(-3, 3), { vx: -e.dir * A.rnd(20, 90), vy: A.rnd(-130, -30), R: FOAM, life: 0.6 });
        if (Math.random() < dt * 14) A.fx.emit('puff', ex, e.y, { vx: -e.dir * 20, vy: -10, col: '#e8faff', size: 2, grow: 4, a: 0.6, life: 0.35 });
        if (e.t > 0.45 && !e.pud) { const gy = A.ground(ex, e.y); if (gy - e.y < 34) { e.pud = true; puddle(A, ex - e.dir * 6, gy, 24); } }
        A.p.vx -= e.dir * 30 * dt;   // the kick of it
      }
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.x + ox, y = e.y + oy, d = e.dir, s = H.sc(e), L = e.L;
      const w = 5 * s * (e.t < e.life - 0.2 ? Math.min(1, e.t / 0.08) : Math.max(0, (e.life - e.t) / 0.2));
      if (w < 0.5 || L < 2) return;
      V.beam(ctx, x, y, x + d * L, y, w * 1.35, DEEP, e.t + 3);
      V.beam(ctx, x, y, x + d * L, y, w, WATER, e.t);
      // rings of pressure racing along it
      ctx.globalAlpha = 0.75;
      for (let q = (e.t * 320) % 14; q < L - 4; q += 14) V.line(ctx, x + d * q, y - w - 2, x + d * (q + 2), y + w + 2, WATER[6], 1);
      ctx.globalAlpha = 1;
      V.disc(ctx, x, y, w + 1, WATER[6]);
      V.wobble(ctx, x + d * L, y, w * 1.7, WATER[5], 0.3, e.t * 3);
      V.disc(ctx, x + d * L, y, w * 0.9, WATER[6]);
      for (let q = 0; q < L; q += 24) V.light(x + d * q, y, 14 * s, GLOW, 0.3);
      A.fx.lamp(e.x + d * L * 0.5, e.y, L, '#5ec4ff', 0.8);
    },
  };

  const GEYSERS = {
    name: 'Surging Geysers', dmg: 15, cd: 9, mp: 8, kind: 'custom', life: 2,
    desc: 'Geysers burst up under the nearest enemies, AND out of every puddle near you, launching everything above them. Splash the ground first!',
    spawn(e, g, A) {
      const p = A.p, m = mechOf(A), s = H.sc(e), spots = [];
      flow(A, 's5');
      for (const o of H.nearby(A, p.cx, p.y + 10, 210).slice(0, 3)) spots.push({ x: o.c.x, gy: A.ground(o.c.x, o.t.box.y + o.t.box.h - 8) });
      for (const q of m.puddles) {
        if (Math.abs(q.x - p.cx) > 250 || spots.some((sp) => Math.abs(sp.x - q.x) < 14)) continue;
        spots.push({ x: q.x, gy: q.gy, pud: true }); q.used = true;
        if (q.d) q.d.life = Math.min(q.d.life, q.d.t + 0.5);
      }
      m.puddles = m.puddles.filter((q) => !q.used);
      if (!spots.length) spots.push({ x: p.cx + p.facing * 34, gy: H.floor(A, p.cx + p.facing * 34) });
      e.spots = spots.slice(0, 9).map((sp, i) => Object.assign(sp, { t0: 0.3 + i * 0.08, seed: Math.random() * 9 }));
      e.life = 0.3 + e.spots.length * 0.08 + 0.85;
      e.h = 72 * s;
      A.sfx('rumble', { minGap: 0.2 });
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      for (const sp of e.spots) {
        const lt = e.t - sp.t0;
        if (lt < 0) { if (Math.random() < dt * 30) A.fx.emit('bubble', sp.x + A.rnd(-6, 6), sp.gy - 2, { vy: -20, col: '#8ad8ff', size: 1, life: 0.4 }); continue; }
        if (!sp.boom) {
          sp.boom = true;
          A.sfx('azureGeyser', { minGap: 0.06 }); A.shake(1.8, 0.1);
          A.fx.burst('drop', sp.x, sp.gy - 4, 12, { speed: [150, 270], angle: -Math.PI / 2, spread: 0.6, R: FOAM, life: [0.6, 1] });
          A.fx.emit('ringp', sp.x, sp.gy - 1, { size: 3, grow: 14, col: '#b8ecff', sq: 0.3, life: 0.4, lifeJit: 0 });
        }
        if (lt < 0.45) A.hit(e, { x: sp.x - 9 * s, y: sp.gy - e.h, w: 18 * s, h: e.h }, { kb: 0.3, onHit: (t) => H.launch(t, 255) });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const s = H.sc(e);
      for (const sp of e.spots) {
        const lt = e.t - sp.t0, x = sp.x + ox, gy = sp.gy + oy;
        if (lt < 0) {   // the ground bubbling, about to blow
          const w = 1 + (lt + sp.t0) * 6;
          ctx.globalAlpha = 0.8; V.ellipse(ctx, x, gy - 1, 3 + w, 1.5, WATER[2]); ctx.globalAlpha = 1;
          V.ring(ctx, x, gy - 1, 3 + w + Math.sin(e.t * 30) * 0.6, WATER[5], 1, 0.3);
          continue;
        }
        const k = lt / 0.8;
        if (k >= 1) continue;
        const h = e.h * Math.min(1, lt / 0.08) * (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1);
        spout(ctx, x, gy, h, 13 * s, e.t, WATER, sp.seed);
        V.light(x, gy - h * 0.5, 26, GLOW, 0.45 * (1 - k));
        A.fx.lamp(sp.x, sp.gy - h * 0.5, 50, '#5ec4ff', 1 - k);
      }
    },
  };

  // ------------------------------------------------------------- the ultimate
  /** The leviathan: a sea serpent made of water, breaching up through the flood in an arc. */
  const LEVIATHAN = {
    life: 1.8,
    spawn(e) { e.body = []; e.wasUp = false; },
    update(e, dt, g, A) {
      const ph = Math.min(1, e.t / 1.5), surf = e.surf;
      e.hx = e.x0 + e.dir * (-70 + ph * 330);
      e.hy = surf + 26 - Math.sin(ph * Math.PI) * 104;
      e.body.unshift({ x: e.hx, y: e.hy });
      if (e.body.length > 48) e.body.length = 48;
      if (ph < 1) A.hitR(e, e.hx, e.hy, 20, { mult: 1.4, kb: 1, onHit: (t) => H.launch(t, 230) });
      const up = e.hy < surf;
      if (up !== e.wasUp && e.t > 0.05) {   // bursting out of the water / crashing back in
        A.fx.burst('drop', e.hx, surf, 26, { speed: [90, 230], angle: -Math.PI / 2, spread: 1.6, R: FOAM, life: [0.6, 1.2] });
        A.fx.ripple(e.hx, surf, 70, 0.45, 1.2);
        A.sfx('waterSplash'); A.shake(3, 0.2);
      }
      e.wasUp = up;
    },
    draw(e, ctx, ox, oy) {
      const B = e.body, n = B.length;
      if (n < 2) return;
      for (let i = n - 1; i >= 1; i--) {   // tail first, so the head is on top
        const b = B[i], u = i / 48, r = 14 * (1 - u * 0.78), x = b.x + ox, y = b.y + oy;
        ctx.globalAlpha = b.y > e.surf ? 0.4 : 1;   // under the surface: deep, murky
        V.blob(ctx, x, y, r, DEEP, 3, 0, 0);
        V.disc(ctx, x, y + r * 0.42, r * 0.45, DEEP[5]);   // the pale belly
        if (i % 5 === 0) {   // fins of foam along its back
          const a = Math.atan2(B[i - 1].y - b.y, B[i - 1].x - b.x) - Math.PI / 2;
          V.line(ctx, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x + Math.cos(a) * (r + 5) - Math.cos(a + Math.PI / 2) * 4, y + Math.sin(a) * (r + 5) - Math.sin(a + Math.PI / 2) * 4, WATER[6], 2);
        }
        ctx.globalAlpha = 1;
      }
      // the head
      const h = B[0], nb = B[Math.min(3, n - 1)], ang = Math.atan2(h.y - nb.y, h.x - nb.x), ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
      const x = h.x + ox, y = h.y + oy, side = e.dir > 0 ? -1 : 1;   // which way is "up" off its spine
      ctx.globalAlpha = h.y > e.surf ? 0.45 : 1;
      V.blob(ctx, x, y, 15, DEEP, 3, 0, 0);
      V.blob(ctx, x + ux * 11, y + uy * 11, 9, DEEP, 3, 0, 0);   // the snout
      // jaws open: a dark mouth with teeth
      const mx = x + ux * 14 - nx * side * 4, my = y + uy * 14 - ny * side * 4;
      V.disc(ctx, mx, my, 4, DEEP[0]);
      for (let i = 0; i < 4; i++) V.px(ctx, mx - ux * (i * 2 - 2) + nx * side * 3, my - uy * (i * 2 - 2) + ny * side * 3, 1, 2, '#ffffff');
      // the glowing eye, and horns of foam swept back
      const exx = x + ux * 3 + nx * side * 7, eyy = y + uy * 3 + ny * side * 7;
      V.disc(ctx, exx, eyy, 2, '#e8fbff'); V.px(ctx, exx, eyy, 1, 1, '#2a9cff');
      for (let i = 0; i < 3; i++) V.line(ctx, x + nx * side * (8 + i * 2), y + ny * side * (8 + i * 2), x - ux * (14 + i * 4) + nx * side * (13 + i * 3), y - uy * (14 + i * 4) + ny * side * (13 + i * 3), WATER[5 + (i % 2)], 1);
      ctx.globalAlpha = 1;
      V.light(exx, eyy, 12, '#7ad4ff', 0.7);
      V.light(x, y, 40, GLOW, 0.3);
    },
  };
  /** The tsunami: a wall of water the size of the screen. */
  const TSUNAMI_WAVE = {
    life: 1.5,
    spawn(e, g, A) { e.len = 170; e.h = 96; A.sfx('surge'); A.sfx('rumble'); },
    update(e, dt, g, A) {
      const k = Math.min(1, e.t / 1.3);
      e.front = e.x0 + e.dir * (k * (e.span + e.len));
      const face = { x: e.dir > 0 ? e.front - e.len * 0.5 : e.front, y: e.gy - e.h, w: e.len * 0.5, h: e.h };
      A.hit(e, face, { mult: 2.6, kb: 2.2, dir: e.dir });
      for (const t of A.targets()) if (Phys().rectsOverlap(t.box, face)) H.shove(A, t, e.dir * 260 * dt, 0);
      if (Math.random() < dt * 80) A.fx.emit('drop', e.front - e.dir * e.len * 0.14 + A.rnd(-8, 8), e.gy - e.h, { vx: e.dir * A.rnd(40, 140), vy: A.rnd(-160, -40), R: FOAM, life: 0.8 });
      A.shake(3, 0.06);
    },
    draw(e, ctx, ox, oy) {
      const f = e.t > e.life - 0.2 ? (e.life - e.t) / 0.2 : 1;
      V.wave(ctx, e.front - e.dir * e.len + ox, e.gy + oy, e.len, e.h * f, e.dir, e.t, WATER);
      V.light(e.front - e.dir * e.len * 0.3 + ox, e.gy - e.h * 0.5 + oy, 90, GLOW, 0.4 * f);
    },
  };
  /** The whole Ultimate: the flood rises, the leviathan breaches, the tsunami, then it drains away. */
  const FLOOD = {
    life: 4.6,
    spawn(e, g, A) {
      const p = A.p;
      e.dir = p.facing; e.gy = H.floor(A, p.cx); e.x0 = p.cx; e.level = 0;
      e.seed = 1 + ((Math.random() * 997) | 0);
      A.sfx('rumble'); A.sfx('waterWade');
      A.fx.flash('#2a9cff', 0.25, 0.4);
    },
    update(e, dt, g, A) {
      const t = e.t;
      e.level = t < 0.7 ? 36 * (1 - Math.pow(1 - t / 0.7, 2)) : t < 3.7 ? 36 : 36 * Math.max(0, 1 - (t - 3.7) / 0.7);
      const surf = e.gy - e.level, cam = A.g.camera, vw = (A.g.view && A.g.view.width) || 480;
      // everything under the water is soaked, and hurts
      if (e.level > 4) A.tick(e, { x: cam.ix - 20, y: surf, w: vw + 40, h: e.level + 4 }, 0.45, { mult: 0.3, kb: 0, onHit: (tg) => { if (tg.applyStatus) tg.applyStatus('wet', 0); } });
      if (t > 0.55 && !e.lev) { e.lev = true; A.spawn(e, LEVIATHAN, { x0: e.x0, dir: e.dir, surf, dmg: e.dmg }); A.sfx('azureRoar', { minGap: 0.5 }); }
      if (t > 2.15 && !e.wave) {
        e.wave = true;
        const back = e.dir > 0 ? cam.ix - 60 : cam.ix + vw + 60;
        A.spawn(e, TSUNAMI_WAVE, { x0: back, dir: e.dir, gy: e.gy, span: vw + 120, dmg: e.dmg });
      }
      if (t > 3.9 && !e.pud) {
        e.pud = true;
        for (let i = 0; i < 7; i++) { const x = cam.ix + (i + 0.5) * (vw / 7) + A.rnd(-10, 10), gy = A.ground(x, e.gy - 30); if (Math.abs(gy - e.gy) < 40 && !A.solid(x, gy - 6)) puddle(A, x, gy, 26, 10); }
      }
      if (e.level > 4 && Math.random() < dt * 20) A.fx.emit('bubble', cam.ix + Math.random() * vw, surf + A.rnd(4, e.level), { vy: -24, col: '#8ad8ff', size: 1, life: 0.6 });
    },
    draw(e, ctx, ox, oy) {
      if (e.level < 0.5) return;
      const W = ctx.canvas.width, Hh = ctx.canvas.height, top = Math.round(e.gy - e.level + oy), t = e.t;
      if (top >= Hh) return;
      ctx.globalAlpha = 0.5; ctx.fillStyle = WATER[1]; ctx.fillRect(0, top, W, Hh - top);
      ctx.globalAlpha = 0.35; ctx.fillStyle = WATER[3]; ctx.fillRect(0, top + 1, W, 5);
      ctx.globalAlpha = 1;
      // light dancing under the surface
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 30; i++) {
        const cx = ((V.hash(e.seed, i) * W * 1.3 - ox * 0.6 + t * 14 * ((i % 3) - 1)) % W + W) % W, cy = top + 4 + V.hash(e.seed + 1, i) * Math.max(2, Hh - top - 6);
        V.px(ctx, cx, cy, 2 + (i % 3), 1, WATER[4]);
      }
      ctx.globalAlpha = 1;
      // the surface: a moving line of light and foam
      for (let x = 0; x < W; x++) {
        const wx = x - ox, wy = top + Math.round(Math.sin(wx * 0.09 + t * 5) * 1.5 + Math.sin(wx * 0.23 - t * 7) * 0.8);
        V.px(ctx, x, wy, 1, 1, ((wx | 0) + Math.floor(t * 20)) % 11 < 2 ? WATER[6] : WATER[4]);
      }
      V.light(W / 2, top, W * 0.4, GLOW, 0.15);
    },
  };

  // ---------------------------------------------------------------- the kit
  K.water = {
    status: 'wet', fx: 'droplets', ramp: WATER, crisp: true,
    block: ['Tide Wall', 'wall'], dash: ['Riptide', 'ghost'],
    m1: M1, m1Up: M1UP,
    s: [BUBBLE, WAVE, MAELSTROM, CANNON, GEYSERS],
    icons: ['bubbles', 'wave', 'whirl', 'beam', 'geyser'],
    ult: {
      name: 'Leviathan Tsunami', dmg: 30,
      desc: 'The whole world floods. A leviathan made of water breaches up through it, then a tsunami the size of the screen sweeps everything away. Leaves puddles everywhere.',
      charge: {
        pose: 'raise', lift: 18,
        draw(ctx, x, y, k, t, A) {
          const f = A.p.facing, bx = x + f * 3, by = y - 24 - k * 4, r = 2 + k * 9;
          // streams of water spiralling up into a growing orb
          for (let s2 = 0; s2 < 3; s2++) {
            const pts = [];
            for (let i = 0; i <= 18; i++) { const q = i / 18, a = t * 4 + s2 * 2.1 + q * 5.5, rr = r + 24 * q; pts.push(bx + Math.cos(a) * rr, by + 34 * q + Math.sin(a) * rr * 0.3); }
            V.trail(ctx, pts, 2.5, 1, WATER);
          }
          V.orb(ctx, bx, by, r, WATER);
          V.px(ctx, bx - r * 0.4, by - r * 0.5, 2, 1, '#ffffff');
          V.light(bx, by, r * 3 + 6, GLOW, 0.55);
        },
      },
      run(A, e0) { A.spawn(e0, FLOOD, {}); },
    },
    dashUp: {
      name: 'Riptide Rush', dmg: 13, life: 0.8,
      desc: 'Dash surfing a wave that bowls over everything in your way and leaves a trail of puddles behind you.',
      update(e, dt, g, A) {
        if (H.dashing(e, A)) {
          const q = H.end(e), p = A.p;
          H.dashBody(e, A, { kb: 1.4 });
          A.fx.emit('drop', q.x - p.facing * 10, q.f - 3, { vx: -p.facing * A.rnd(40, 130), vy: A.rnd(-150, -50), R: FOAM, life: 0.6 });
          return;
        }
        if (!e.done) {
          e.done = true;
          const q = H.end(e);
          splash(A, q.x + A.p.facing * 6, q.f, 16, { puddle: false });
          H.along(e, 26, (x, y, f) => puddle(A, x, f, 16, 6));
        }
      },
      draw(e, ctx, ox, oy) {
        if (!e.pts || e.over) return;
        const p = e.game.player, x = p.cx + ox, gy = p.feet + oy;
        V.wave(ctx, x - p.facing * 30, gy + 1, 34, 13, p.facing, e.t, WATER);
        V.light(x, gy - 6, 20, GLOW, 0.4);
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      A.fx.burst('drop', x, y, sp ? 3 : 5 + Math.min(8, Math.round(dmg / 4)), { speed: [50, 150], R: FOAM, life: [0.3, 0.6] });
      A.spawn(e, HIT, { x, y, r: 4 + Math.min(9, dmg / 5), dmg: 0 });
    },
    passive: {
      init(m) { m.flow = 0; m.idle = 0; m.puddles = []; m.last = null; },
      update(m, A, dt) {
        m.idle += dt;
        if (m.flow > 0 && m.idle > 4) { m.flow--; m.idle = 3; }   // drains one orb a second once you stop
        if (!m.puddles) m.puddles = [];
        for (const q of m.puddles) q.t += dt;
        m.puddles = m.puddles.filter((q) => q.t < q.life);
        m.soakT = (m.soakT || 0) - dt;
        if (m.soakT <= 0 && m.puddles.length) {   // whatever stands in a puddle gets soaked
          m.soakT = 0.5;
          for (const tg of A.targets()) {
            if (!tg.applyStatus || tg.dead) continue;
            const c = A.center(tg), feet = tg.box.y + tg.box.h;
            if (m.puddles.some((q) => Math.abs(c.x - q.x) < q.w / 2 + 2 && Math.abs(feet - q.gy) < 8)) tg.applyStatus('wet', 0);
          }
        }
      },
      onHit(m, A, tg, dmg, e, sp) { if (!sp) m.idle = Math.min(m.idle, 1.5); },
      power(m) { return 1 + (m.flow || 0) * 0.12; },
      // the Flow orbs circle you: the far half of the circle behind you, the near half in front
      back(ctx, F) { WATER_ORBS(ctx, F, false); },
      draw(ctx, F) { WATER_ORBS(ctx, F, true); },
      hud(ctx, x, y, m, el, t, T) {
        for (let i = 0; i < 3; i++) {
          const px = x + i * 7, on = i < (m.flow || 0);
          T.rect(ctx, px, y - 1, 5, 5, T.ink);
          T.rect(ctx, px + 1, y, 3, 3, on ? WATER[4] : '#16264a');
          if (on) T.rect(ctx, px + 1, y, 1, 1, WATER[6]);
        }
        if ((m.flow || 0) >= 3) ERX.Font.draw(ctx, 'FLOW', x + 23, y - 2, { color: Math.floor(t * 4) % 2 ? '#ffffff' : '#8ad8ff', outline: T.ink });
      },
    },
  };
  function WATER_ORBS(ctx, F, front) {
    const n = F.m.flow || 0;
    for (let i = 0; i < n; i++) {
      const a = F.t * 3 + i * (V.TAU / n), near = Math.sin(a) > 0;
      if (near !== front) continue;
      const x = F.x + Math.cos(a) * 11, y = F.y - 13 + Math.sin(a) * 4;
      V.orb(ctx, x, y, 2, WATER);
      V.light(x, y, 6, GLOW, 0.3);
    }
  }

  // ---------------------------------------------------------------- the block
  if (ERX.Guards) ERX.Guards.water = {
    sound: 'splash',
    draw(ctx, G) {
      const { x, bot, h, t, d, up } = G, hh = h + (up ? 6 : 0);
      // a wall of water surging up out of the ground, curling over at the top
      for (let i = 0; i < hh; i++) {
        const q = i / hh, yy = bot - i, sway = Math.sin(t * 6 + i * 0.3) * 1.2 * q, hw = 3.5 + (1 - q) * 2 + Math.sin(t * 9 + i * 0.5) * 0.6, cx = x + sway;
        V.px(ctx, cx - hw, yy, hw * 2, 1, WATER[2]);
        V.px(ctx, cx - hw * 0.5, yy, hw, 1, WATER[3]);
        V.px(ctx, d > 0 ? cx + hw - 1 : cx - hw, yy, 1, 1, WATER[5]);
        if ((i + Math.floor(t * 28)) % 6 === 0) V.px(ctx, cx - 1, yy, 1, 2, WATER[6]);
      }
      for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + d * j * 0.42; V.disc(ctx, x + Math.cos(a) * 4 + d * 2, bot - hh + 2 + Math.sin(a) * 3, 2, j % 2 ? WATER[5] : WATER[6]); }
      V.light(x, bot - hh / 2, 20, GLOW, 0.35);
      const A = G.A, p = A.p;
      if (Math.random() < 0.2) A.fx.emit('drop', p.cx + d * 13, p.y - 2, { vx: d * A.rnd(10, 40), vy: A.rnd(-40, 0), R: FOAM, life: 0.5 });
    },
    hit(g, x, y, d) {
      V.burst(g, 'drop', x, y, 18, { speed: [60, 170], angle: d > 0 ? -0.5 : Math.PI + 0.5, spread: 1.8, R: FOAM, life: [0.4, 0.8] });
      V.burst(g, 'puff', x, y, 4, { speed: [10, 40], col: '#e8faff', size: 2, grow: 4, a: 0.6, life: 0.35 });
    },
  };

  // ===========================================================================================
  // AWAKENED: THE ABYSS (format: js/data/awakened/_awk.js; this replaces the kit in awk-1.js)
  // ===========================================================================================
  /*
   * Awakened, your water comes from the very bottom of the sea: black water, crushing pressure, and the
   * glow of the things that live down there (sharks, jellyfish, the kraken... and the Leviathan).
   *
   * The mechanic: THE DEEP TAKES THEM. A hit that leaves an enemy barely alive (under 15%) drowns it
   * on the spot (not bosses).
   *
   *   M1    Abyss Fang        palm, palm, then the jaws of the deep snap shut in front of you
   *   S1    Trident Hurl      a glowing trident skewers everything in a line, then its chain yanks them all back to you
   *   S2    Shark Fin         a fin cuts through the floor toward an enemy... and a shark bursts up under it, jaws first
   *   S3    Kraken Grasp      tentacles burst out of the floor, wrap up your enemies, haul them up and slam them down
   *   S4    Jellyfish Swarm   glowing jellyfish pulse after your enemies and sting whatever they touch
   *   S5    Whale Tail        a colossal whale tail rises out of the deep and slams down; the water crashes out both ways
   *   ULT   Leviathan's Wrath the abyss swallows everything, an eye the size of the sky opens... and the jaws close
   *   DASH  Abyssal Surge     become a torrent of black water and bowl through them
   *   BLOCK Abyssal Wall      a wall of black water (with a little fish in it)
   */
  const AW = ERX.Awakened, W = ERX.AwkHelp, U = ERX.U, OLD = AW.water || {};
  const ABYSS = ['#01040e', '#03112e', '#062a5e', '#0b4a9a', '#1a7ad8', '#4ac0ff'];                 // black-blue -> blue
  const ABYSS7 = ['#01040e', '#03112e', '#062a5e', '#0b4a9a', '#1a7ad8', '#4ac0ff', '#a8e8ff'];     // (for ropes, beams and waves)
  const AWAVE = ['#03112e', '#062a5e', '#0b4a9a', '#1a7ad8', '#4ac0ff', '#a8e8ff', '#f0fcff'];
  const ASPRAY = ['#0b4a9a', '#1a7ad8', '#4ac0ff', '#a8e8ff', '#f0fcff'];
  const BIO = ['#06323a', '#0a6a70', '#14b0a8', '#3ae8d0', '#a8fff0', '#f0fffc'];                   // the glow of deep things
  const KRAKEN = ['#07030f', '#160a2a', '#2a1448', '#43206a', '#64348e', '#9060c0'];
  const BONE = ['#3a3a4a', '#7a7a8a', '#c8c8d4', '#ecece8', '#ffffff'];
  const SHARK_R = ['#05070d', '#0e1420', '#1a2638', '#2a3c56', '#46607e', '#9ab0c8'];
  const WHALE_R = ['#06080f', '#101826', '#1c2a40', '#2c4060', '#4a6688', '#8aa4c0'];
  const BIO_GLOW = '#2affd8', DEEP_GLOW = '#1a6aff';

  /** Black water hits the ground: dark spray, glowing motes, a ring, a ripple. */
  function abyssSplash(A, x, gy, size) {
    A.fx.burst('drop', x, gy - 2, Math.round(6 + size * 0.6), { speed: [60, 110 + size * 4], angle: -Math.PI / 2, spread: 1.7, R: ASPRAY, life: [0.5, 0.9] });
    A.fx.burst('mote', x, gy - 4, Math.round(3 + size / 5), { speed: [20, 60], angle: -Math.PI / 2, spread: 2.4, R: BIO.slice(2), glow: 2, life: [0.6, 1.2] });
    A.fx.emit('ringp', x, gy - 1, { size: 2, grow: size * 1.3, col: BIO[4], sq: 0.3, life: 0.45, lifeJit: 0 });
    A.fx.ripple(x, gy - 6, size * 2, 0.35, 0.8);
    A.sfx('waterSplash', { minGap: 0.05 });
  }
  const AB_HIT = {
    life: 0.2,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      ctx.globalAlpha = 1 - k;
      V.ring(ctx, x, y, e.r * (0.4 + k), BIO[4], 1);
      V.ring(ctx, x, y, e.r * (0.2 + k * 0.6), ABYSS[4], 1);
      ctx.globalAlpha = 1;
      V.light(x, y, e.r * 2, BIO_GLOW, 0.4 * (1 - k));
    },
  };
  /** A burst of black water (just for show): e.size. */
  const AB_BURST = {
    life: 0.55,
    spawn(e, g, A) { e.seed = 1 + ((Math.random() * 997) | 0); A.fx.burst('bubble', e.x, e.y, 8, { speed: [30, 90], R: ASPRAY, life: [0.4, 0.9] }); A.fx.burst('mote', e.x, e.y, 6, { speed: [20, 70], R: BIO.slice(2), glow: 2, life: [0.5, 1] }); A.fx.ripple(e.x, e.y, e.size * 2, 0.35, 1); A.sfx('waterSplash', { minGap: 0.05 }); },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      V.explosion(ctx, x, y, e.size, k, ABYSS7, e.seed);
      ctx.globalAlpha = 1 - k; V.ring(ctx, x, y, e.size * (0.4 + k), BIO[4], 1); ctx.globalAlpha = 1;
      V.light(x, y, e.size * 1.6, BIO_GLOW, 0.45 * (1 - k));
    },
  };
  const INK = '#02040a', INK_R = [INK, INK, INK, INK];   // (outlines, so the deep things read on any background)
  /** A row of fangs, drawn in one go (a few colours, many rows): each [x, y root, len, w half-wide at the root, sg (1 points down), lean px per px]. */
  const TOOTH = ['#2a2420', '#6a5e50', '#cbbfa6', '#eee6d2', '#fffaf0'];   // ivory (bone-white teeth read as icicles)
  function fangs(ctx, list) {
    const R = (v) => Math.round(v);
    ctx.fillStyle = INK;
    for (const [x, y, len, w, sg, ln] of list) {
      const n = Math.max(2, R(len));
      for (let i = 0; i <= n; i++) { const hw = w * Math.pow(1 - i / n, 0.85), cx = x + ln * i; ctx.fillRect(R(cx - hw - 1), R(y + sg * i), Math.max(1, R(hw * 2 + 2)), 1); }
    }
    const layer = (col, fn) => { ctx.fillStyle = col; for (const f of list) fn(...f); };
    const rows = (x, y, len, w, sg, ln, fn) => { const n = Math.max(2, R(len)); for (let i = 0; i < n; i++) fn(x + ln * i, R(y + sg * i), w * Math.pow(1 - i / n, 0.85), i / n); };
    layer(TOOTH[3], (...f) => rows(...f, (cx, yy, hw) => { if (hw >= 0.5) ctx.fillRect(R(cx - hw), yy, Math.max(1, R(hw)), 1); }));   // the lit side
    layer(TOOTH[2], (...f) => rows(...f, (cx, yy, hw) => { if (hw >= 0.5) ctx.fillRect(R(cx), yy, Math.max(1, R(hw)), 1); }));        // the shaded side
    layer(TOOTH[4], (...f) => rows(...f, (cx, yy, hw, q) => { if (q > 0.12) ctx.fillRect(R(cx), yy, 1, 1); }));                       // the ridge
    layer(TOOTH[1], (...f) => rows(...f, (cx, yy, hw, q) => { if (q <= 0.12) ctx.fillRect(R(cx - hw), yy, Math.max(1, R(hw * 2)), 1); }));   // the root, in the gum's shadow
  }
  /** The awakened finisher's own mark: the jaws are the show, so just a pulse of pressure (e.size). */
  const AB_PULSE = {
    life: 0.35,
    spawn(e, g, A) { A.fx.burst('bubble', e.x, e.y, 6, { speed: [30, 80], R: ASPRAY, life: [0.3, 0.7] }); A.fx.ripple(e.x, e.y, e.size * 2, 0.3, 0.8); },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      ctx.globalAlpha = 1 - k;
      V.ring(ctx, x, y, e.size * (0.5 + k * 0.9), BIO[4], 1);
      V.ring(ctx, x, y, e.size * (0.3 + k * 0.7), ASPRAY[2], 1);
      ctx.globalAlpha = 1;
      V.light(x, y, e.size * 1.4, BIO_GLOW, 0.3 * (1 - k));
    },
  };
  /** One of the jaws of the deep: its biting edge at y, span half-wide, k its scale (1 = the Leviathan's; the M1 uses a small one).
   *  A solid jaw that's deepest in the middle: a crimson gum at the bite, scaled blue-black hide, a bright rim along its outer
   *  edge (so it reads against the dark), its shadow in the water beyond; rows of ivory fangs pointing at the bite (leaning in
   *  toward the middle), the corners curling toward the other jaw, and a line of glowing spots. */
  function jaw(ctx, x, y, span, upper, t, k) {
    const sg = upper ? 1 : -1, A0 = ctx.globalAlpha, C = 26 * k, col = Math.max(1, Math.round(3 * k)), R = Math.round;
    const D = (u) => 62 * k * Math.pow(Math.max(0, 1 - u * u), 0.6), edge = (u) => y + sg * C * u * u;
    const cols = [];
    for (let cx = -span; cx < span; cx += col) { const u = (cx + col / 2) / span, d = D(u); if (d > 1) cols.push([x + cx, edge(u), d, cx]); }
    const band = (fill, a0, a1, al) => {   // a band from depth a0 to a1 (functions of the column) in one colour
      ctx.globalAlpha = A0 * al; ctx.fillStyle = fill;
      for (const c of cols) { const y0 = c[1] - sg * a0(c), y1 = c[1] - sg * a1(c); ctx.fillRect(R(c[0]), R(Math.min(y0, y1)), col, Math.max(1, R(Math.abs(y1 - y0)))); }
    };
    const gum = 5 * k;
    band(ABYSS[0], (c) => c[2], (c) => c[2] + (16 + Math.sin(t * 2.6 + c[3] * 0.045) * 3 + V.hash(c[3], 3) * 4) * k, 0.4);   // its shadow in the water
    band(ABYSS[3], () => gum, (c) => c[2], 1);                       // the hide
    band(ABYSS[2], (c) => c[2] * 0.62, (c) => c[2] - 2, 1);          //   darker toward its outer edge
    band('#3a0a26', () => 0, () => gum, 1);                          // the gum
    band(ABYSS[5], (c) => c[2] - 1, (c) => c[2], 1);                 // the rim, lit
    band(ABYSS[4], () => gum, () => gum + 1, 1);                     // the lip over the gum
    ctx.globalAlpha = A0; ctx.fillStyle = ABYSS[1];                  // scales, in staggered rows
    const sx = Math.max(3, 7 * k), sy = Math.max(3, 6 * k);
    for (const c of cols) {
      const ci = Math.floor((c[3] + span) / sx), cx0 = -span + ci * sx;
      if (c[3] - cx0 >= col) continue;   // (one column per scale)
      for (let dd = gum + sy, r = 0; dd < c[2] - 3; dd += sy, r++) ctx.fillRect(R(c[0] + (r % 2 ? sx / 2 : 0)), R(c[1] - sg * dd), Math.max(1, R(sx * 0.45)), 1);
    }
    const gapT = Math.max(3, 13 * k), n = Math.floor((2 * span) / gapT), list = [];
    for (let i = 0; i <= n; i++) {
      const cx = -span + (upper ? gapT * 0.25 : gapT * 0.75) + i * gapT, u = cx / span;   // (the two rows interlock)
      if (Math.abs(u) > 0.95) continue;
      const th = Math.pow(Math.max(0, 1 - u * u), 0.35), kind = i % 5, big = kind === 2, med = kind === 0 || kind === 4;
      const len = (big ? 30 : med ? 21 : 14) * k * (0.45 + 0.55 * th) * (0.9 + 0.2 * V.hash(i, upper ? 7 : 9));
      list.push([x + cx, edge(u) - sg, Math.max(3, len), Math.max(1, (big ? 5.5 : med ? 4.2 : 3) * k * (0.6 + 0.4 * th)), sg, -Math.sign(u) * 0.3 * Math.abs(u)]);
    }
    fangs(ctx, list);
    const m = Math.max(2, Math.round(span / Math.max(8, 30 * k)));
    for (let i = 0; i < m; i++) {   // the glowing spots along it
      const u = -0.85 + (1.7 * (i + 0.5)) / m, gx = x + u * span, gyy = edge(u) - sg * D(u) * 0.55, pulse = 0.6 + 0.4 * Math.sin(t * 4 + i * 1.3);
      ctx.globalAlpha = A0 * pulse; V.px(ctx, gx - (k > 0.6 ? 1 : 0), gyy, k > 0.6 ? 2 : 1, k > 0.6 ? 2 : 1, BIO[4]); ctx.globalAlpha = A0;
      V.light(gx, gyy, Math.max(4, 9 * k), BIO_GLOW, 0.45 * pulse * A0);
    }
    ctx.globalAlpha = A0;
  }
  /** A shark of black water: its nose at (x, y), heading ang, L long; gape: how wide its mouth is open (radians). */
  function sharkOf(ctx, x, y, ang, L, gape, t) {
    const ca = Math.cos(ang), sa = Math.sin(ang), fl = ca < 0 ? -1 : 1;
    const P = (f, s) => [x - ca * f + sa * fl * s, y - sa * f - ca * fl * s];   // f back from the nose, s up (its back)
    const prof = (u) => (u < 0.3 ? 0.55 + (u / 0.3) * 0.45 : 1 - ((u - 0.3) / 0.7) * 0.82);
    const ab = Math.atan2(-sa, -ca);   // pointing at its tail
    const [tx, ty] = P(L, 0), tw = Math.max(1, L * 0.07);
    for (const sd of [-1, 1]) { V.shard(ctx, tx, ty, L * 0.34 + 1, tw + 1, ab + sd * 0.65, INK_R); V.shard(ctx, tx, ty, L * 0.32, tw, ab + sd * 0.65, SHARK_R); }   // the tail
    const [fx, fy] = P(L * 0.38, L * 0.15), up = Math.atan2(-ca * fl, sa * fl), fa = Math.atan2(Math.sin(up) * 0.85 - sa * 0.5, Math.cos(up) * 0.85 - ca * 0.5), fw = Math.max(1, L * 0.08);
    V.shard(ctx, fx, fy, L * 0.34 + 1, fw + 1, fa, INK_R); V.shard(ctx, fx, fy, L * 0.32, fw, fa, SHARK_R);   // the dorsal fin
    // the body, in passes: an outline, the blue-grey hide, its darker back, the pale belly, and the glow of the deep down its spine
    for (let pass = 0; pass < 5; pass++) for (let f = 0; f <= L; f += 1) {
      const r = L * 0.17 * prof(f / L);
      if (pass === 0) { const [bx, by] = P(f, 0); V.disc(ctx, bx, by, r + 1, INK); }
      else if (pass === 1) { const [bx, by] = P(f, 0); V.disc(ctx, bx, by, r, SHARK_R[3]); }
      else if (pass === 2) { const [kx, ky] = P(f, r * 0.35); V.disc(ctx, kx, ky, r * 0.62, SHARK_R[2]); }
      else if (pass === 3) { const [lx, ly] = P(f, -r * 0.45); V.disc(ctx, lx, ly, r * 0.5, '#c8d6e4'); }
      else if (f % 2 === 0 && f > L * 0.08 && f < L * 0.88) { const [rx, ry] = P(f, r * 0.9); V.px(ctx, rx, ry, 1, 1, BIO[3]); }
    }
    const [jx, jy] = P(L * 0.2, -L * 0.07), ja = ang + gape * fl, jw = Math.max(1, L * 0.055);
    if (gape > 0.2) V.shard(ctx, jx, jy, L * 0.17, Math.max(1, L * 0.05), ang + gape * fl * 0.45, ['#05020a', '#2a0610', '#4a1020', '#6a1a2a']);   // the inside of its mouth
    V.shard(ctx, jx, jy, L * 0.2 + 1, jw + 1, ja, INK_R); V.shard(ctx, jx, jy, L * 0.2, jw, ja, SHARK_R);   // the lower jaw, dropping open
    for (let f = L * 0.03; f < L * 0.17; f += 2) { const [qx, qy] = P(f, -L * 0.045); V.px(ctx, qx, qy, 1, 2, '#ffffff'); }   // teeth
    if (gape > 0.2) for (let i = 1; i < 4; i++) V.px(ctx, jx + Math.cos(ja) * L * 0.045 * i, jy + Math.sin(ja) * L * 0.045 * i - 1, 1, 1, '#ffffff');
    for (let i = 0; i < 3; i++) { const [gx, gy] = P(L * (0.24 + i * 0.035), 0); V.px(ctx, gx, gy - 1, 1, 3, SHARK_R[1]); }   // gills
    const [ex, ey] = P(L * 0.11, L * 0.05);
    V.px(ctx, ex, ey, 2, 1, INK); V.px(ctx, ex, ey, 1, 1, BIO[5]); V.light(ex, ey, 7, BIO_GLOW, 0.7);
  }
  /** A tentacle from its root (x0, y0) to its tip (x1, y1), bending through (cx, cy); r0 thick at the root. */
  function tentacle(ctx, x0, y0, cx, cy, x1, y1, r0) {
    const pts = bez(x0, y0, cx, cy, x1, y1, 26), n = pts.length / 2;
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
      const u = i / (n - 1), x = pts[i * 2], y = pts[i * 2 + 1], r = Math.max(0.8, r0 * (1 - u * 0.85));
      if (pass === 0) V.disc(ctx, x, y + 0.5, r, KRAKEN[2]);
      else if (pass === 1) V.disc(ctx, x - r * 0.25, y - r * 0.3, r * 0.55, KRAKEN[4]);
      else if (i % 3 === 1 && r > 1.4 && i < n - 1) {   // suckers down one side, glowing spots down the other
        const tx = pts[i * 2 + 2] - x, ty = pts[i * 2 + 3] - y, L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L;
        V.px(ctx, x + nx * r * 0.7, y + ny * r * 0.7, 1, 1, '#d8b0f0');
        if (i % 6 === 1) { V.px(ctx, x - nx * r * 0.6, y - ny * r * 0.6, 1, 1, BIO[4]); V.light(x - nx * r * 0.6, y - ny * r * 0.6, 4, BIO_GLOW, 0.4); }
      }
    }
  }
  /** A whale's tail standing out of the floor at (x, gy): it leans `lean` (radians from straight up), S big. */
  const FLUKE = ['#0a1220', '#2c4060', '#4a6688', '#d4e0ec', '#f4f8fc'];   // (dark on top, the pale underside of the flukes showing)
  function whaleTail(ctx, x, gy, lean, S, t) {
    const L = S * 2.4, tx = x + Math.sin(lean) * L, ty = gy - Math.cos(lean) * L, a = lean - Math.PI / 2, n = Math.round(L);
    for (const sd of [-1, 1]) {   // the flukes, swept back, mottled, dripping
      const fa = a + sd * (Math.PI / 2 + 0.3), ux = Math.cos(fa), uy = Math.sin(fa);
      V.shard(ctx, tx, ty, S * 1.65 + 1, S * 0.5 + 1, fa, INK_R);
      V.shard(ctx, tx, ty, S * 1.65, S * 0.5, fa, FLUKE);
      for (let j = 0; j < 3; j++) V.px(ctx, tx + ux * S * (0.5 + j * 0.32), ty + uy * S * (0.5 + j * 0.32) + 1 + (j % 2), 2, 1, FLUKE[2]);   // its markings
      const lx = tx + ux * S * 1.45, ly = ty + uy * S * 1.45;
      for (let j = 0; j < 4; j++) V.px(ctx, lx - ux * j * S * 0.33, ly - uy * j * S * 0.33 + ((t * 60 + j * 7) % 14), 1, 2, ASPRAY[1 + (j % 4)]);
    }
    const seg = (fn) => { for (let i = 0; i <= n; i++) { const u = i / n; fn(x + (tx - x) * u, gy + (ty - gy) * u, S * (0.45 - 0.25 * u), u, i); } };
    seg((cx, cy, r) => V.disc(ctx, cx, cy, r + 1, INK));                                   // the stalk, thick at the water: an outline,
    seg((cx, cy, r) => V.disc(ctx, cx, cy, r, WHALE_R[3]));                                //   its hide,
    seg((cx, cy, r) => V.disc(ctx, cx - r * 0.35, cy - r * 0.1, r * 0.55, WHALE_R[4]));    //   lit from one side,
    seg((cx, cy, r, u, i) => { if (i % 3 === 0) V.px(ctx, cx + r * 0.55, cy, 2, 1, WHALE_R[2]); if (i % 4 === 2 && u < 0.9) { V.px(ctx, cx + r * 0.85, cy, 1, 1, BIO[3]); V.light(cx + r * 0.85, cy, 4, BIO_GLOW, 0.3); } });   // grooves, glow
    for (let j = 0; j < 3; j++) {   // water sheeting off it
      const u = 1 - ((t * 1.4 + j * 0.33) % 1), cx = x + (tx - x) * u, cy = gy + (ty - gy) * u, r = S * (0.45 - 0.25 * u);
      V.px(ctx, cx - r * 0.8 + j, cy, 1, 3, ASPRAY[3]);
    }
    for (let i = 0; i < 4; i++) V.px(ctx, x + Math.sin(lean) * L * (0.2 + i * 0.17) + (i % 2 ? 2 : -2), gy - Math.cos(lean) * L * (0.2 + i * 0.17), 2, 1, '#d8e0e8');   // barnacles
  }
  /** The deep takes them: black water swallows what's left of an enemy (the mechanic). */
  const DROWN = {
    life: 0.6,
    spawn(e, g, A) { A.fx.burst('bubble', e.x, e.y, 12, { speed: [20, 70], R: ASPRAY, life: [0.4, 1] }); A.sfx('waterWade', { minGap: 0.1 }); },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, r = 14 * (1 - W.easeIn(k));
      ctx.globalAlpha = Math.min(1, (1 - k) * 2);
      V.blob(ctx, x, y, r, ABYSS, 2, 0.12, e.t * 4);
      V.ring(ctx, x, y, r + 2, BIO[4], 1);
      ctx.globalAlpha = 1;
      V.light(x, y, 22, BIO_GLOW, 0.5 * (1 - k));
    },
  };
  function drown(A, tg) {
    const p = A.p, g = A.g, el = g.element(), c = A.center(tg);
    if (!el) return;
    tg.hurt(Math.ceil(tg.hp) + 1, c.x >= p.cx ? 1 : -1, false, 0);
    A.spawn({ pal: ERX.Abilities.palette(el, AW.water, false), dmg: 0, status: null, potency: 0, up: false, isUlt: false, isAwk: true, el: el.id, crisp: true, dir: p.facing, x: c.x, y: c.y }, DROWN, { x: c.x, y: c.y });
    if ((g.t || 0) - (g._drownT || -9) > 0.5) { g._drownT = g.t || 0; g.floatText(c.x, c.y - 16, 'DROWNED', BIO[4]); }
  }

  // ------------------------------------------------------------- awakened moves
  const AB_M1 = {
    name: 'Abyss Fang', dmg: 9, cd: 0.34, kind: 'custom', life: 0.3,
    desc: 'Two palm strikes that burst with black water, then the jaws of the deep snap shut on whatever is in front of you.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_abStep', 1.2);
      H.at(e, A, 6, -1);
      if (e.step === 2) { const s = H.sc(e); e.life = 0.5; e.noGlow = true; A.p.ab.cd.m1 = 0.45; e.jx = e.x + e.dir * 20 * s; e.gy = H.floor(A, e.jx); A.sfx('azureRoar', { minGap: 0.1 }); }
      else { A.sfx('swing'); A.fx.burst('bubble', e.x + e.dir * 10, e.y, 4, { speed: [30, 70], angle: e.dir > 0 ? 0 : Math.PI, spread: 1, R: ASPRAY, life: [0.4, 0.8] }); }
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.step < 2) { H.at(e, A, 6, -1); if (e.t < 0.14) H.melee(e, A, 30 * s, 26 * s, { kb: 0.7 }); return; }
      if (e.t >= 0.14 && !e.snap) {
        e.snap = true;
        A.hit(e, { x: e.jx - 18 * s, y: e.gy - 38 * s, w: 36 * s, h: 38 * s }, { mult: 1.9, kb: 0.4, onHit(t) { H.launch(t, 170); } });
        abyssSplash(A, e.jx, e.gy, 14 * s);
        A.shake(2.5, 0.12);
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir;
      if (e.step < 2) {   // a palm of black water bursting forward, pressure rings racing ahead of it
        const k = H.k(e), x = e.x + ox + d * 6 * s, y = e.y + oy + (e.step ? -2 : 2);
        ctx.globalAlpha = 1 - k;
        V.blob(ctx, x + d * k * 10 * s, y, (5 + k * 4) * s, ABYSS, 3, 0.15, e.t * 3);
        for (let i = 0; i < 2; i++) { const q = V.clamp(k * 1.4 - i * 0.25, 0, 1); if (q > 0) V.ring(ctx, x + d * (6 + q * 20) * s, y, (2 + q * 3) * s, i ? BIO[4] : ASPRAY[3], 1, 2.6); }
        ctx.globalAlpha = 1;
        V.light(x + d * 8 * s, y, 18 * s, BIO_GLOW, 0.4 * (1 - k));
        return;
      }
      const x = e.jx + ox, my = e.gy + oy - 17 * s, close = W.easeIn(V.clamp(e.t / 0.14, 0, 1)), f = 1 - V.clamp((e.t - 0.3) / 0.2, 0, 1), gap = (1 - close) * 26 * s;
      ctx.globalAlpha = f;
      jaw(ctx, x, my - 4 * s - gap, 19 * s, true, e.t, 0.3 * s);
      jaw(ctx, x, my + 4 * s + gap * 0.8, 19 * s, false, e.t, 0.3 * s);
      ctx.globalAlpha = 1;
      V.light(x, my, 30 * s, BIO_GLOW, 0.45 * f);
    },
  };

  const TRIDENT = {
    name: 'Trident Hurl', dmg: 22, cd: 5, mp: 6, kind: 'custom', life: 1.8,
    desc: 'Hurl a glowing trident. It skewers everyone in a line... then its chain of water yanks it back to you, dragging them all along.',
    spawn(e, g, A) { H.at(e, A, 8, -3); e.vx = e.dir * 430; e.held = []; e.phase = 0; A.sfx('whoosh'); },
    update(e, dt, g, A) {
      const s = H.sc(e), p = A.p;
      if (e.phase === 0) {
        e.x += e.vx * dt;
        for (const t of A.targets()) {
          if (t.tutorial || e.held.includes(t) || !Phys().rectsOverlap(t.box, { x: e.x - 6, y: e.y - 5, w: 12, h: 10 })) continue;
          e.held.push(t); A.damage(e, t, 0.7, 0);
          A.fx.burst('mote', e.x, e.y, 5, { speed: [20, 60], R: BIO.slice(2), glow: 2, life: [0.3, 0.6] });
        }
        if (A.solid(e.x + e.dir * 6, e.y) || e.t > 0.42) { e.phase = 1; e.pt = e.t; A.sfx('waterWade'); }
        return;
      }
      // yanked back: the chain hauls it home, and everything stuck on it
      const back = p.cx + e.dir * 10, sp = Math.min(560, 140 + (e.t - e.pt) * 900), dx = back - e.x, step = Math.sign(dx) * Math.min(Math.abs(dx), sp * dt);
      e.x += step; e.y = U.lerp(e.y, p.y + 7, Math.min(1, dt * 8));
      for (const t of e.held) if (!t.dead) H.shove(A, t, step, 0);
      if (Math.abs(dx) < 6) {
        for (const t of e.held) if (!t.dead) A.damage(e, t, 0.6, 0.6);
        abyssSplash(A, e.x, H.floor(A, e.x), 12 * s);
        e.dead = true;
      }
    },
    draw(e, ctx, ox, oy, A) {
      const s = H.sc(e), x = e.x + ox, y = e.y + oy, d = e.dir, p = A.p;
      // the chain of black water back to your hand
      const hx = p.cx + ox + d * 4, hy = p.y + 9 + oy, sag = Math.min(18, Math.abs(x - hx) * 0.12) * (e.phase ? 0.35 : 1);
      rope(ctx, bez(hx, hy, (x + hx) / 2, (y + hy) / 2 + sag, x - d * 18 * s, y, 14), 1.4, 1.1, ABYSS7, e.t);
      // the trident: a shaft and three glowing prongs
      V.line(ctx, x - d * 18 * s, y, x, y, BIO[2], 2);
      V.line(ctx, x - d * 18 * s, y, x, y, BIO[4], 1);
      V.line(ctx, x, y - 4 * s, x, y + 4 * s, BIO[3], 1);
      for (const dy of [-4, 0, 4]) V.shard(ctx, x, y + dy * s, (dy ? 6 : 8) * s, 1.4 * s, d > 0 ? 0 : Math.PI, BIO);
      V.light(x, y, 18 * s, BIO_GLOW, 0.5);
    },
  };

  const SHARK = {
    name: 'Shark Fin', dmg: 26, cd: 6, mp: 6, kind: 'custom', life: 1.6,
    desc: 'A fin cuts through the floor toward the nearest enemy... then a shark of black water bursts up under it, jaws first.',
    spawn(e, g, A) {
      const p = A.p, o = H.nearby(A, p.cx, p.y, 220).find((q) => (q.c.x - p.cx) * p.facing > 0);
      e.tg = o ? o.t : null; e.fx = p.cx + p.facing * 14; e.gy = H.floor(A, e.fx); e.phase = 0;
      A.sfx('waterWade');
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.phase === 0) {
        const tx = e.tg && !e.tg.dead ? A.center(e.tg).x : e.fx + e.dir * 100, dx = tx - e.fx;
        e.fx += Math.sign(dx) * Math.min(Math.abs(dx), 230 * dt);
        e.gy = A.ground(e.fx, e.gy - 10);
        if (Math.random() < dt * 30) A.fx.emit('drop', e.fx - e.dir * 4, e.gy - 2, { vx: -e.dir * A.rnd(20, 60), vy: A.rnd(-80, -30), R: ASPRAY, life: 0.5 });
        if (Math.abs(dx) < 6 || e.t > 0.85) { e.phase = 1; e.bt = e.t; e.bx = e.fx; A.sfx('azureRoar'); abyssSplash(A, e.bx, e.gy, 18 * s); }
        return;
      }
      const q = (e.t - e.bt) / 0.55;
      if (q > 0 && q < 1 && Math.random() < dt * 45) { const hx = e.bx + e.dir * (q - 0.3) * 30 * s, hy = e.gy - Math.sin(q * Math.PI) * 52 * s; A.fx.emit('drop', hx - e.dir * A.rnd(0, 24 * s), hy + A.rnd(-5, 5), { vx: A.rnd(-30, 30), vy: A.rnd(-40, 10), R: ASPRAY, life: 0.6 }); }
      if (q > 0.22 && !e.bit) { e.bit = true; A.hitR(e, e.bx, e.gy - 28 * s, 22 * s, { kb: 0.5, onHit(t) { H.launch(t, 260); } }); A.shake(3, 0.15); }
      if (q >= 1 && !e.splashed) { e.splashed = true; abyssSplash(A, e.bx + e.dir * 12, e.gy, 14 * s); e.life = Math.min(e.life, e.t + 0.25); }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir;
      if (e.phase === 0) {   // the fin, and its wake
        const x = e.fx + ox, gy = e.gy + oy;
        for (let i = 1; i < 7; i++) { ctx.globalAlpha = 1 - i / 7; V.px(ctx, x - d * i * 4, gy - 1 - (i % 2), 2, 1, ASPRAY[3]); V.px(ctx, x - d * i * 4, gy - 1, 2, 1, ASPRAY[1]); }
        ctx.globalAlpha = 1;
        V.shard(ctx, x, gy, 10 * s, 3 * s, -Math.PI / 2 - d * 0.35, SHARK_R);
        V.px(ctx, x - 4 * s, gy - 1, 9 * s, 1, ASPRAY[4]);
        return;
      }
      const q = V.clamp((e.t - e.bt) / 0.55, 0, 1), x = e.bx + ox, gy = e.gy + oy;
      // up out of the floor in an arc, jaws wide, SNAP, and back down
      const ang = -Math.PI / 2 + d * q * Math.PI * 0.95, hy = gy - Math.sin(q * Math.PI) * 52 * s, hx = x + d * (q - 0.3) * 30 * s;
      ctx.save(); ctx.beginPath(); ctx.rect(x - 200, gy - 200, 400, 201); ctx.clip();   // (nothing shows under the floor)
      sharkOf(ctx, hx, hy, ang, 40 * s, q < 0.22 ? 0.6 : 0.05, e.t);
      ctx.restore();
      V.light(hx, hy, 32 * s, BIO_GLOW, 0.4);
    },
  };

  /** One of the Kraken's tentacles: it bursts up, grabs whatever is nearest its tip, hauls it up and slams it down. */
  const ARM = {
    life: 1.7,
    spawn(e, g, A) { e.gy = A.ground(e.x, e.y - 10); e.seed = Math.random() * 6; },
    tip(e, t) {   // where the tip is at time t
      const s = H.sc(e), d = e.dir, x = e.x, gy = e.gy;
      if (t < 0.3) { const q = W.easeOut(t / 0.3); return { x: x + d * 6 * s * q, y: gy - 44 * s * q }; }
      if (t < 0.9) { const q = (t - 0.3) / 0.6; return { x: x + d * (6 - q * 4) * s + Math.sin(t * 7 + e.seed) * 3, y: gy - (44 + q * 12) * s }; }
      if (t < 1.05) { const q = W.easeIn((t - 0.9) / 0.15), a = -Math.PI / 2 + d * q * Math.PI * 0.55; return { x: x + Math.cos(a) * 56 * s * (0.6 + 0.4 * q), y: gy - 2 + Math.sin(a) * 56 * s * (0.6 + 0.4 * q) }; }
      const q = V.clamp((t - 1.05) / 0.6, 0, 1), sx = x + d * 31 * s;
      return { x: U.lerp(sx, x, q), y: U.lerp(gy - 4, gy + 6, q) };
    },
    update(e, dt, g, A) {
      const t = e.t - (e.delay || 0), s = H.sc(e);
      if (t < 0) return;
      if (!e.up0) { e.up0 = true; abyssSplash(A, e.x, e.gy, 12 * s); A.fx.decal('crack', e.x, e.gy, { w: 22, life: 3, col: '#0a0614' }); }
      const tip = ARM.tip(e, t);
      if (t > 0.2 && t < 0.6 && !e.held) {
        const o = H.nearby(A, tip.x, tip.y, 24 * s)[0] || H.nearby(A, e.x, e.gy - 20, 30 * s)[0];
        if (o && !o.t.tutorial) { e.held = o.t; A.damage(e, o.t, 0.4, 0); }
      }
      if (e.held && !e.held.dead && t < 1.05) { const c = A.center(e.held); H.shove(A, e.held, (tip.x - c.x) * Math.min(1, dt * 14), (tip.y - c.y) * Math.min(1, dt * 14)); }
      if (t > 1.05 && !e.slam) {
        e.slam = true;
        const sx = e.x + e.dir * 31 * s;
        A.hitR(e, sx, e.gy - 8, 18 * s, { mult: 2.2, kb: 0.6 });
        if (e.held && !e.held.dead) A.damage(e, e.held, 1, 0.5);
        abyssSplash(A, sx, e.gy, 16 * s);
        A.fx.decal('crack', sx, e.gy, { w: 30, life: 4, col: '#0a0614' });
        A.shake(3, 0.15); A.sfx('crash', { minGap: 0.06 });
      }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t - (e.delay || 0), s = H.sc(e);
      if (t < 0) return;
      const tip = ARM.tip(e, t), x = e.x + ox, gy = e.gy + oy, tx = tip.x + ox, ty = tip.y + oy, d = e.dir;
      const f = t > 1.4 ? Math.max(0, 1 - (t - 1.4) / 0.3) : 1;
      ctx.globalAlpha = f;
      tentacle(ctx, x, gy + 2, x - d * 10 * s + Math.sin(t * 5 + e.seed) * 4, (gy + ty) / 2 - 6 * s, tx, ty, 5.5 * s);
      ctx.globalAlpha = 1;
      V.ellipse(ctx, x, gy, 7 * s, 1.5, ABYSS[1]);   // the hole it came out of
    },
  };
  const KRAKEN_S = {
    name: 'Kraken Grasp', dmg: 10, cd: 8, mp: 7, kind: 'custom', life: 0.2,
    desc: 'Giant tentacles burst out of the floor, wrap around your enemies, haul them into the air... and slam them down.',
    spawn(e, g, A) {
      const p = A.p, s = H.sc(e), n = e.up ? 4 : 3;
      const ts = H.nearby(A, p.cx + p.facing * 50, p.y, 150).filter((o) => (o.c.x - p.cx) * p.facing > -10).slice(0, n);
      for (let i = 0; i < n; i++) {
        const o = ts[i], x = o ? o.c.x - p.facing * 8 * s : p.cx + p.facing * (30 + i * 26) * s;
        A.spawn(e, ARM, { x, y: p.y + 10, delay: i * 0.08, life: 1.75 + i * 0.08 });
      }
      A.sfx('rumble'); A.shake(2, 0.3);
    },
    draw() {},
  };

  /** One jellyfish: pulses after the nearest enemy, stings what it touches, pops at the end. */
  const JELLY = {
    life: 3.4,
    spawn(e) { e.seed = Math.random() * 6; e.vx = e.dir * (40 + Math.random() * 60); e.vy = -30 - Math.random() * 40; },
    update(e, dt, g, A) {
      const s = H.sc(e), pulse = Math.max(0, Math.sin(e.t * 6 + e.seed)), t = A.near(e.x, e.y, 170);
      if (t) { const c = A.center(t), dx = c.x - e.x, dy = c.y - 6 - e.y, L = Math.hypot(dx, dy) || 1; e.vx += (dx / L) * 150 * dt * (0.4 + pulse); e.vy += (dy / L) * 150 * dt * (0.4 + pulse); }
      e.vx *= Math.pow(0.35, dt); e.vy *= Math.pow(0.35, dt); e.vy -= pulse * 30 * dt;
      e.x += e.vx * dt; e.y += e.vy * dt;
      A.tickR(e, e.x, e.y + 5 * s, 8 * s, 0.4, { mult: 0.5, kb: 0.1 });
      if (e.t > e.life - 0.25 && !e.pop) { e.pop = true; A.hitR(e, e.x, e.y, 14 * s, { mult: 0.8, kb: 0.5 }); A.fx.burst('mote', e.x, e.y, 10, { speed: [20, 80], R: BIO.slice(2), glow: 2, life: [0.4, 0.8] }); A.sfx('pop', { minGap: 0.05 }); }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), x = e.x + ox, y = e.y + oy, f = e.pop ? Math.max(0, (e.life - e.t) / 0.25) : Math.min(1, e.t / 0.2);
      const pulse = Math.sin(e.t * 6 + e.seed), r = 6 * s * (1 + pulse * 0.14), h = 5 * s * (1 - pulse * 0.16);
      ctx.globalAlpha = f;
      for (let i = 0; i < 4; i++) {   // trailing tentacles
        const bx = x + (i - 1.5) * r * 0.45; let px = bx, py = y;
        for (let j = 1; j <= 6; j++) { const nx = bx + Math.sin(e.t * 5 + j * 0.8 + i) * 0.6 * j - e.vx * 0.02 * j, ny = y + j * 2.2 * s; V.line(ctx, px, py, nx, ny, j < 3 ? BIO[3] : BIO[2], 1); px = nx; py = ny; }
      }
      ctx.globalAlpha = f * 0.8;   // the bell: a glowing see-through dome
      for (let yy = 0; yy < h; yy++) { const q = yy / h, hw = r * Math.sqrt(1 - q * q); V.px(ctx, x - hw, y - yy, hw * 2, 1, q > 0.7 ? BIO[4] : q > 0.35 ? BIO[3] : BIO[2]); }
      ctx.globalAlpha = f;
      V.px(ctx, x - r, y, r * 2, 1, BIO[4]);
      for (let i = 0; i < 3; i++) V.px(ctx, x - r * 0.6 + i * r * 0.6, y - h * 0.4, 1, 1, BIO[5]);
      V.px(ctx, x - r * 0.3, y - h * 0.75, 2, 1, '#ffffff');
      V.light(x, y - h * 0.4, 16 * s, BIO_GLOW, 0.55 * f);
      ctx.globalAlpha = 1;
    },
  };
  const JELLIES = {
    name: 'Jellyfish Swarm', dmg: 9, cd: 8, mp: 6, kind: 'custom', life: 0.3,
    desc: 'A swarm of glowing jellyfish drifts up out of the deep. They pulse after your enemies and sting whatever they touch.',
    spawn(e, g, A) {
      const n = e.up ? 7 : 5;
      for (let i = 0; i < n; i++) A.spawn(e, JELLY, { x: e.x + A.rnd(-10, 10), y: e.y - A.rnd(0, 16), life: 3.2 + i * 0.12 });
      A.fx.burst('bubble', e.x, e.y, 10, { speed: [20, 60], R: ASPRAY, life: [0.4, 0.9] });
      A.sfx('waterWade');
    },
    draw() {},
  };

  /** The water a whale's tail throws out, rolling away along the floor. */
  const AB_SURGE = {
    life: 0.7,
    spawn(e, g, A) { e.gy = A.ground(e.x, e.y - 10); },
    update(e, dt, g, A) {
      const s = H.sc(e), front = e.x + e.sd * (16 + e.t * 200 * s);
      A.hit(e, { x: front - (e.sd > 0 ? 20 : 0), y: e.gy - 18, w: 20, h: 18 }, { mult: 0.5, kb: 1.4, dir: e.sd });
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), k = e.t / e.life;
      ctx.globalAlpha = 1 - k * 0.6;
      V.wave(ctx, e.x + ox, e.gy + oy, 16 + e.t * 200 * s, 16 * s * (1 - k * 0.7), e.sd, e.t, AWAVE);
      ctx.globalAlpha = 1;
    },
  };
  const WHALE = {
    name: 'Whale Tail', dmg: 34, cd: 9, mp: 8, kind: 'custom', life: 1.5,
    desc: 'The floor heaves. A colossal whale tail rises out of the deep, hangs there dripping... and slams down, sending water crashing out both ways.',
    spawn(e, g, A) {
      const s = H.sc(e), ax = A.aim(e, 140);
      e.tx = ax !== null ? ax - e.dir * 24 * s : A.p.cx + e.dir * 46 * s; e.gy = A.ground(e.tx, A.p.y);
      abyssSplash(A, e.tx, e.gy, 16 * s); A.sfx('rumble'); A.shake(2, 0.4);
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.t < 0.45 && Math.random() < dt * 40) A.fx.emit('drop', e.tx + A.rnd(-8, 8), e.gy - A.rnd(10, 40), { vx: A.rnd(-20, 20), vy: A.rnd(-20, 30), R: ASPRAY, life: 0.6 });
      if (e.t > 0.62 && !e.slam) {
        e.slam = true;
        const sx = e.tx + e.dir * 36 * s;
        A.hitR(e, sx, e.gy - 12, 50 * s, { kb: 1.6, onHit(t) { H.launch(t, 150); } });
        abyssSplash(A, sx, e.gy, 30 * s);
        A.fx.ripple(sx, e.gy - 10, 120, 0.5, 2);
        A.shake(6, 0.35); A.sfx('crash');
        for (const sd of [-1, 1]) A.spawn(e, AB_SURGE, { x: sx, y: e.gy - 4, sd });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), t = e.t, x = e.tx + ox, gy = e.gy + oy, d = e.dir, S = 17 * s;
      // up out of the floor (0 - 0.42), hang, then over and down (0.5 - 0.62); then it slides back under (0.8 - 1.5)
      let lean = -d * 0.15, rise = Math.min(1, W.easeOut(t / 0.42));
      if (t > 0.5) lean = -d * 0.15 + d * W.easeIn(Math.min(1, (t - 0.5) / 0.12)) * 1.75;
      if (t > 0.8) rise = Math.max(0, 1 - (t - 0.8) / 0.6);
      if (rise <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(x - 200, gy - 200, 400, 200); ctx.clip();   // (nothing shows under the floor)
      whaleTail(ctx, x, gy + (1 - rise) * S * 3.2, lean, S, t);
      ctx.restore();
      V.ellipse(ctx, x, gy, S * 0.9, 2, ABYSS[2]);
      V.light(x, gy - S * 2, S * 3, DEEP_GLOW, 0.3);
    },
  };

  // ------------------------------------------------------------- the Leviathan
  /** Behind everything: the abyss floods in, light filtering down from far above, and the eye. */
  const LEVI_DEEP = {
    life: 4.6, layer: 'back',
    draw(e, ctx, ox, oy, A) {
      const t = e.t, f = Math.min(1, t / 0.5, (e.life - t) / 0.6), V0 = A.g.view || { width: 480, height: 270 };
      ctx.globalAlpha = 0.72 * f; V.px(ctx, 0, 0, V0.width, V0.height, ABYSS[1]); ctx.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {   // shafts of light from the surface, far above
        const bx = ((i * 97 + t * 8) % (V0.width + 80)) - 40;
        ctx.globalAlpha = 0.07 * f; for (let w = 0; w < 14; w++) V.line(ctx, bx + w, 0, bx + w - 50, V0.height, ABYSS[5], 1); ctx.globalAlpha = 1;
      }
      // the eye opens in the dark (0.5 - 1.3 s), watches, and shuts as the jaws close
      const open = Math.min(W.ease((t - 0.5) / 0.8), 1 - W.ease((t - 2.05) / 0.25)) * f;
      if (open > 0.02) {
        const ex = e.ex + ox, ey = e.ey + oy, w = 70, hh = 26 * open;
        V.ellipse(ctx, ex, ey, w + 4, hh + 3, '#000000');
        V.ellipse(ctx, ex, ey, w, hh, BIO[1]);
        V.ellipse(ctx, ex + e.dir * 6, ey, 28 * Math.min(1, open * 1.4), Math.min(hh, 24), BIO[3]);
        V.ellipse(ctx, ex + e.dir * 6, ey, 20 * Math.min(1, open * 1.4), Math.min(hh, 18), BIO[4]);
        V.ellipse(ctx, ex + e.dir * 6, ey, 4, Math.min(hh, 22), '#000000');   // the slit
        V.light(ex, ey, 90, BIO_GLOW, 0.35 * open);
      }
    },
  };
  /** The jaws: up from under the floor and down from the sky, and they close on everything. */
  const LEVI = {
    life: 4.4,
    /** Where the jaws' biting edges are at time t: rising (1.3 - 2.2), shut (2.2 - 3.0, juddering), opening and sinking away (3.0 - 3.6). */
    edges(e, t) {
      const close = t < 2.2 ? W.easeIn(V.clamp((t - 1.3) / 0.9, 0, 1)) : t < 3.0 ? 1 : Math.max(0, 1 - (t - 3.0) / 0.6);
      const mid = e.gy - 16, gap = (1 - close) * 170, jud = t > 2.2 && t < 3 ? Math.sin(t * 60) * 1.5 : 0;
      return { close, up: mid - 14 - gap + jud, lo: mid + 14 + gap * 0.9 - jud };
    },
    spawn(e, g, A) {
      const p = A.p;
      e.cx = p.cx + e.dir * 70; e.jx = p.cx + e.dir * 30; e.gy = p.feet; e.top = A.top();
      A.spawn(e, LEVI_DEEP, { ex: p.cx + e.dir * 60, ey: Math.max(A.top() + 50, p.y - 70) });
      A.sfx('azureRoar'); A.sfx('rumble', { dur: 3.6 });
    },
    update(e, dt, g, A) {
      const p = A.p;
      if (e.t > 1.3 && e.t < 2.2) A.shake(1 + (e.t - 1.3) * 3, 0.05);
      if (e.t > 1.3 && e.t < 3.4 && Math.random() < dt * 50) {   // black water streaming off the jaws
        const J = LEVI.edges(e, e.t), x = e.jx + A.rnd(-230, 230);
        A.fx.emit('drop', x, J.up + 2, { vx: A.rnd(-10, 10), vy: A.rnd(20, 70), R: ASPRAY, life: 0.7 });
        if (Math.random() < 0.4) A.fx.emit('mote', x, J.lo - 3, { vx: A.rnd(-10, 10), vy: A.rnd(-40, -10), R: BIO.slice(2), glow: 2, life: 0.8 });
      }
      if (e.t > 2.2 && !e.bite) {
        e.bite = true;
        for (const o of H.nearby(A, e.cx, e.gy - 40, 300)) A.damage(e, o.t, 2.8, 0);
        A.fx.flash('#ffffff', 0.6, 0.25); A.fx.flash(DEEP_GLOW, 0.4, 0.9);
        A.fx.focus(e.cx, e.gy - 40, 0.5, BIO[4]);
        A.shake(14, 0.8); A.sfx('crash'); A.sfx('boom');
        if (A.g.impact) A.g.impact(0.07);
      }
      if (e.t > 3.2 && !e.drain) {
        e.drain = true;
        for (let i = -4; i <= 4; i++) abyssSplash(A, e.cx + i * 50, A.ground(e.cx + i * 50, e.gy - 30), 20);
      }
      if (p.ultHold && e.t > 1.0) W.release(A);
    },
    draw(e, ctx, ox, oy) {
      const t = e.t;
      if (t < 1.3 || t > 3.6) return;
      const J = LEVI.edges(e, t), x = e.jx + ox;
      ctx.globalAlpha = t > 3.0 ? Math.max(0, 1 - (t - 3.0) / 0.6) : 1;
      jaw(ctx, x, J.up + oy, 300, true, t, 1);
      jaw(ctx, x, J.lo + oy, 300, false, t, 1);
      ctx.globalAlpha = 1;
      V.light(x, (J.up + J.lo) / 2 + oy, 140, BIO_GLOW, 0.25 * J.close);
    },
  };

  AW.water = {
    color: '#1a5aff', up: '#7affff', status: 'wet', fx: 'droplets', crisp: true, ramp: ABYSS,
    block: ['Abyssal Wall', 'wall'],
    icons: ['trident', 'shark', 'kraken', 'jelly', 'whale'],
    glyphs: { kraken: 'o......o./#o....o#./.#..o.#../.#.o#.#../.#.#..#../.#.#.#..o/.#.#.#.o#/x#x#x#x#x/xxxxxxxxx' },
    // the look: bioluminescent motes circling you, the faint glow of the deep on your face
    look: {
      fx(ctx, F) {
        for (let i = 0; i < 4; i++) { const a = F.t * 1.8 + i * 1.57, x = F.x + Math.cos(a) * 10, y = F.y - 12 + Math.sin(a) * 5; V.px(ctx, x, y, 1, 1, i % 2 ? BIO[4] : BIO[5]); V.light(x, y, 5, BIO_GLOW, 0.35); }
      },
    },
    idle: {
      pose: OLD.idle ? OLD.idle.pose : (t) => W.IDLE.flow(t),
      fx(ctx, F) {   // a ribbon of black water flowing between your hands
        const a = F.at('handF'), b = F.at('handB'), pts = [];
        for (let i = 0; i <= 10; i++) { const q = i / 10; pts.push(U.lerp(b.x, a.x, q), U.lerp(b.y, a.y, q) - Math.sin(q * Math.PI) * 8 + Math.sin(F.t * 4 + q * 6) * 1.5); }
        rope(ctx, pts, 1.2, 1.2, ABYSS7, F.t);
        V.px(ctx, pts[10], pts[11], 1, 1, BIO[5]);
      },
    },
    run: {
      pose: OLD.run ? OLD.run.pose : (ph) => W.RUN.surf(ph),
      back(ctx, F) { V.wave(ctx, F.x - F.d * 18, F.y + 2, 24, 7 + Math.sin(F.t * 8), F.d, F.t, AWAVE); },   // the black wave you ride
      step(A, p, dt) { if (W.every(p, 'spray', 0.07, dt)) A.fx.emit('drop', p.cx - p.facing * 10, p.feet - 2, { vx: -p.facing * A.rnd(20, 80), vy: A.rnd(-120, -40), R: ASPRAY, life: 0.5 }); },
    },
    dash: {
      name: 'Abyssal Surge', dmg: 12, life: 1.2,
      update(e, dt, g, A) {
        if (H.dashing(e, A)) {
          H.dashBody(e, A, { kb: 1.6 });
          const q = H.end(e), p = A.p;
          A.fx.emit('bubble', q.x - p.facing * 6, q.y + A.rnd(-6, 8), { vx: -p.facing * A.rnd(20, 60), vy: A.rnd(-20, 10), R: ASPRAY, life: 0.6 });
          if (Math.random() < 0.5) A.fx.emit('mote', q.x - p.facing * 8, q.y + A.rnd(-8, 8), { vx: -p.facing * 30, R: BIO.slice(2), glow: 2, life: 0.6 });
          return;
        }
        if (!e.done) { e.done = true; const q = H.end(e); abyssSplash(A, q.x + A.p.facing * 6, q.f, 16); }
      },
      draw(e, ctx, ox, oy, A) {   // you're inside a torrent of black water
        if (!e.pts || e.over) return;
        const p = A.p, x = p.cx + ox, y = p.y + 12 + oy, d = p.facing;
        V.beam(ctx, x + d * 6, y, x - d * 34, y, 7, ABYSS7, e.t);
        V.light(x, y, 22, BIO_GLOW, 0.35);
      },
    },
    guard: {
      name: 'Abyssal Wall', sound: 'splash',
      draw(ctx, G) {
        const { x, bot, h, t, d, up } = G, hh = h + (up ? 6 : 0);
        for (let i = 0; i < hh; i++) {
          const q = i / hh, yy = bot - i, hw = 3 + (1 - q) * 2 + Math.sin(i * 0.3 + t * 5) * 0.8, cx = x + Math.sin(t * 6 + i * 0.3) * q;
          V.px(ctx, cx - hw, yy, hw * 2, 1, ABYSS[2]);
          V.px(ctx, cx - hw * 0.5, yy, hw, 1, ABYSS[3]);
          if ((i + Math.floor(t * 20)) % 9 === 0) V.px(ctx, cx - 1, yy, 1, 2, ABYSS[5]);
        }
        for (let i = 0; i < 3; i++) { const by = bot - ((t * 18 + i * 9) % hh); V.px(ctx, x + Math.sin(t * 3 + i) * 2, by, 1, 1, BIO[4]); }   // things glowing in it
        const fy = bot - ((t * 16) % hh); V.px(ctx, x - 2, fy, 3, 1, '#ffd34d'); V.px(ctx, x + 1, fy - 1, 1, 1, '#ffd34d');   // a little fish swims by
        V.light(x, bot - hh / 2, 20, BIO_GLOW, 0.3);
      },
      hit(g, x, y, d) {
        V.burst(g, 'drop', x, y, 18, { speed: [60, 170], angle: d > 0 ? -0.5 : Math.PI + 0.5, spread: 1.8, R: ASPRAY, life: [0.4, 0.8] });
        V.burst(g, 'mote', x, y, 5, { speed: [20, 60], R: BIO.slice(2), glow: 2, life: [0.4, 0.8] });
      },
    },
    m1: AB_M1,
    s: [TRIDENT, SHARK, KRAKEN_S, JELLIES, WHALE],
    ult: {
      name: "Leviathan's Wrath", dmg: 18,
      desc: 'The abyss floods in and swallows the light. An eye the size of the sky opens in the dark... then jaws rise out of the floor and fall from above, and close on everything.',
      charge: {
        pose: OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', lift: 6,
        draw(ctx, x, y, k, t) {
          const cx = x, cy = y - 30 - k * 6, r = 4 + k * 13, open = V.clamp((k - 0.4) / 0.5, 0, 1);
          V.spiral(ctx, cx, cy, r * 2, t * 4, ABYSS7.slice(2), 4, 0.8);   // the deep pouring in
          V.orb(ctx, cx, cy, r, ABYSS);
          if (open > 0) { V.ellipse(ctx, cx, cy, r * 0.62, r * 0.36 * open, BIO[3]); V.ellipse(ctx, cx, cy, 1, r * 0.3 * open, '#000000'); }   // ...and something in it opens its eye
          V.light(cx, cy, r * 2.5, BIO_GLOW, 0.4 * k);
        },
      },
      run(A, e0) { W.hold(A, 'raiseBoth', 6, 2); A.spawn(e0, LEVI, {}); },
    },
    hitFx(A, x, y, dmg, e, splash) {
      A.fx.burst('drop', x, y, splash ? 3 : 5 + Math.min(8, Math.round(dmg / 4)), { speed: [50, 150], R: ASPRAY, life: [0.3, 0.6] });
      if (!splash) A.fx.burst('mote', x, y, 2, { speed: [10, 40], R: BIO.slice(2), glow: 2 });
      A.spawn(e, AB_HIT, { x, y, r: 4 + Math.min(10, dmg / 5), dmg: 0 });
    },
    finish(A, e, x, y) { A.spawn(e, AB_PULSE, { x, y, size: 16 * (e.up ? 1.4 : 1) }); },
    passive: {
      // THE DEEP TAKES THEM: a hit that leaves an enemy barely alive drowns it (never bosses or dummies)
      init(m) { m.doomed = []; },
      update(m, A) {
        if (!m.doomed.length) return;
        for (const tg of m.doomed) if (!tg.dead && tg.hp > 0) drown(A, tg);
        m.doomed.length = 0;
      },
      onHit(m, A, tg, dmg) {
        if (tg.tutorial || tg.boss || tg.immovable || !tg.maxHp || !(tg.hp > 0)) return;
        const D = ERX.Enemies && ERX.Enemies.TYPES.dummy;
        if (D && tg instanceof D) return;
        if (tg.hp - dmg > 0 && tg.hp - dmg <= tg.maxHp * 0.15 && !m.doomed.includes(tg)) m.doomed.push(tg);
      },
    },
  };
})(window.ERX = window.ERX || {});
