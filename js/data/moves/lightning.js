/*
 * LIGHTNING: the whole moveset (format: js/data/kits/_kit.js), drawn with the VFX toolkit (js/render/vfx.js).
 *
 * The mechanic: STATIC. Every lightning hit charges the enemy with static (up to 3: the sparks crackling
 * round them). Hit an enemy that's fully charged and it OVERLOADS: a burst of lightning that arcs on to
 * up to three enemies near it. Charges fade if you leave them alone. Fast hits, many hits, then boom.
 *
 *   M1    Volt Jab           lightning-quick jabs of crackling sparks; every third fires a forked bolt
 *   M1+   Arc Lash           a whip of lightning; whatever it hits, it arcs on to the enemy nearest them
 *   S1    Chain Surge        a bolt that leaps from enemy to enemy, up to five of them
 *   S2    Thunderclap        a crackle of warning, then a colossal bolt from the sky and a shockwave
 *   S3    Blitz              flash straight through everything ahead; a heartbeat later they all get struck
 *   S4    Ion Orb            a drifting orb of lightning that lashes every enemy near it, then bursts
 *   S5    Tesla Coil         plant a coil that arcs at enemies, with a live current between it and you
 *   ULT   Raijin's Wrath     a ring of thunder drums in the sky: every beat calls a bolt, then all at once
 *   DASH+ Thunderbolt Rush   dash as a bolt, leaving a crackling streak that shocks whatever touches it
 *   BLOCK Static Barrier     bolts arcing between two sparks in front of you
 */
(function (ERX) {
  'use strict';

  const K = ERX.Kits, H = ERX.KitHelp, V = ERX.VFX;
  const Phys = () => ERX.GameEngine.Physics;

  // ------------------------------------------------------------------ colours
  const VOLT = ['#1e1206', '#6a3e08', '#c08410', '#ffd23a', '#fff08a', '#ffffff'];   // bolts: amber glow, yellow body, white core
  const PLASMA = ['#c08410', '#ffd23a', '#fff08a', '#ffffff'];                       // the orb (lit from inside: no dark side)
  const SPARK = ['#c08410', '#ffd23a', '#fff08a', '#ffffff'];                        // sparks: white-hot, cooling to amber
  const METAL = ['#1a1a26', '#3a3a4c', '#6a6a80', '#a8a8bc', '#e8e8f8'];
  const GLOW = '#ffd23a', GLOW_HI = '#fff6c0';
  const seed = () => 1 + ((Math.random() * 9999) | 0);
  const zap = (ctx, x0, y0, x1, y1, t, o) => V.lightning(ctx, x0, y0, x1, y1, t, VOLT, o);

  // ------------------------------------------------------------------ STATIC
  function stOf(A) { const m = A.mech; if (!m.st) m.st = new Map(); return m; }
  /** A fully charged enemy got hit again: the static goes off, and arcs on to the enemies near it. */
  const DISCHARGE = {
    life: 0.4,
    spawn(e, g, A) {
      const tg = e.tg, c = A.center(tg);
      e.x = c.x; e.y = c.y; e.links = []; e.seed = seed();
      A.hitR(e, c.x, c.y, 24, { kb: 0.8 });
      for (const o of H.nearby(A, c.x, c.y, 105).filter((o) => o.t !== tg).slice(0, 3)) { A.damage(e, o.t, 0.65, 0.3); e.links.push({ x: o.c.x, y: o.c.y, s: seed() }); }
      A.sfx('bolt'); A.sfx('shockwave', { minGap: 0.1 });
      A.fx.flash(GLOW_HI, 0.14, 0.15);
      A.fx.burst('spark', c.x, c.y, 18, { speed: [90, 220], R: SPARK, glow: 2, life: [0.2, 0.45] });
      A.fx.emit('ringp', c.x, c.y, { size: 3, grow: 22, col: '#fff08a', life: 0.3, lifeJit: 0 });
      A.fx.ripple(c.x, c.y, 40, 0.3, 1);
      A.shake(2.5, 0.12);
      g.floatText(c.x, c.y - 16, 'OVERLOAD!', '#ffd23a');
    },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, f = 1 - k;
      ctx.globalAlpha = Math.min(1, f * 1.5);
      for (const l of e.links) zap(ctx, x, y, l.x + ox, l.y + oy, e.t, { seed: l.s, w: 2, branches: 1, glow: 0.4 });
      for (let i = 0; i < 6; i++) { const a = e.seed + i * 1.05; zap(ctx, x, y, x + Math.cos(a) * 16 * (0.6 + k), y + Math.sin(a) * 16 * (0.6 + k), e.t, { seed: e.seed + i, w: 1, rough: 0.4, depth: 3, branches: 0, glow: 0 }); }
      ctx.globalAlpha = 1;
      V.star(ctx, x, y, 8 * f, VOLT[4], '#ffffff');
      V.light(x, y, 30, GLOW, 0.6 * f);
    },
  };
  /** The charges crackling round every enemy you've charged (drawn with you; world -> screen via F.ox / F.oy). */
  function drawStatic(ctx, F) {
    const m = F.m;
    if (!m.st) return;
    for (const s of m.st.values()) {
      if (!s.tg || s.tg.dead) continue;
      const b = s.tg.box, cx = b.x + b.w / 2 + F.ox, cy = b.y + b.h / 2 + F.oy, r = Math.max(b.w, b.h) * 0.6 + 2, full = s.n >= 3;
      for (let i = 0; i < s.n; i++) {
        const a = F.t * 5 + i * (V.TAU / 3), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.6;
        V.star(ctx, x, y, full ? 2 : 1, VOLT[4], '#ffffff');
        V.light(x, y, full ? 7 : 4, GLOW, 0.4);
      }
      if (full && Math.floor(F.t * 20) % 2) {   // overcharged: arcs snap across them
        const a = F.t * 13;
        zap(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, cx - Math.cos(a) * r, cy - Math.sin(a) * r * 0.6, F.t, { seed: 11, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0.2 });
      }
    }
  }

  // ------------------------------------------------------------ shared effects
  const HIT = {
    life: 0.14,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      V.star(ctx, x, y, e.r * (1 - k), VOLT[4], '#ffffff');
      V.light(x, y, e.r * 2.2, GLOW, 0.5 * (1 - k));
    },
  };
  /** A bolt between two points that crackles for a moment and fades (zaps from the orb, the coil...). */
  const ARC_FX = {
    life: 0.18,
    draw(e, ctx, ox, oy) {
      const f = 1 - e.t / e.life;
      ctx.globalAlpha = Math.min(1, f * 1.6);
      zap(ctx, e.x + ox, e.y + oy, e.x1 + ox, e.y1 + oy, e.t, { seed: e.s, w: e.w || 1, branches: 1, glow: 0.35 });
      ctx.globalAlpha = 1;
      V.light(e.x1 + ox, e.y1 + oy, 12, GLOW, 0.5 * f);
    },
  };
  const sparks = (A, x, y, n, o) => A.fx.burst('spark', x, y, n, Object.assign({ speed: [70, 190], R: SPARK, glow: 2, life: [0.12, 0.35] }, o));

  // ---------------------------------------------------------------- the moves
  const M1 = {
    name: 'Volt Jab', dmg: 7, cd: 0.26, kind: 'custom', life: 0.2,
    desc: 'Lightning-quick jabs of crackling sparks, and every third one fires a forked bolt down the line. Every hit charges them with static.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_voltStep', 0.7);
      e.s = seed();
      H.at(e, A, 5, -1);
      const s = H.sc(e);
      if (e.step === 2) {
        e.life = 0.26; A.p.ab.cd.m1 = 0.42;
        e.L = 84 * s;
        for (let d = 6; d <= e.L; d += 4) {
          if (A.solid(e.x + e.dir * d, e.y)) { e.L = d; break; }
          if (A.targets().some((t) => !t.dead && Phys().rectsOverlap(t.box, { x: e.x + e.dir * d - 2, y: e.y - 6, w: 4, h: 12 }))) { e.L = d + 3; break; }
        }
        A.sfx('bolt', { minGap: 0.05 });
      } else { e.L = 24 * s; A.sfx('swing'); }
    },
    update(e, dt, g, A) {
      H.at(e, A, 5, -1);
      const s = H.sc(e);
      if (e.step < 2) { if (e.t < 0.12) H.melee(e, A, 30 * s, 16 * s, { kb: 0.35 }); }
      else if (!e.fired) {
        e.fired = true;
        const ex = e.x + e.dir * e.L;
        A.hit(e, { x: Math.min(e.x, ex), y: e.y - 6, w: Math.abs(ex - e.x), h: 12 }, { kb: 0.8, mult: 1.6 });
        sparks(A, ex, e.y, 10);
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, k = H.k(e), d = e.dir, s = H.sc(e);
      if (e.step < 2) {
        const L = e.L * Math.min(1, e.t / 0.05), yo = e.step === 0 ? -2 : 2;
        if (k < 0.75) zap(ctx, x, y + yo, x + d * L, y + yo + (e.step === 0 ? -3 : 3), e.t, { seed: e.s, w: 1, rough: 0.35, depth: 3, branches: 1, glow: 0.3 });
        V.star(ctx, x + d * L, y + yo, 4 * (1 - k), VOLT[4], '#ffffff');
        V.light(x + d * L * 0.6, y, 14 * s, GLOW, 0.5 * (1 - k));
      } else {
        const f = 1 - k;
        ctx.globalAlpha = Math.min(1, f * 1.6);
        zap(ctx, x, y, x + d * e.L, y, e.t, { seed: e.s, w: 2, rough: 0.22, branches: 2, glow: 0.4 });
        ctx.globalAlpha = 1;
        V.star(ctx, x + d * e.L, y, 6 * f, VOLT[4], '#ffffff');
        V.light(x + d * e.L * 0.5, y, e.L * 0.5, GLOW, 0.45 * f);
      }
    },
  };

  const M1UP = {
    name: 'Arc Lash', dmg: 9, cd: 0.3, kind: 'custom', life: 0.28,
    desc: 'Crack a whip of lightning. Whatever it hits, it arcs on to the enemy nearest them. Every third crack arcs on to three.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_lashStep');
      e.s = seed(); e.links = [];
      H.at(e, A, 4, -2);
      if (e.step === 2) { A.p.ab.cd.m1 = 0.45; A.sfx('bolt', { minGap: 0.05 }); } else A.sfx('swing');
    },
    path(e, x, y) {
      // a whip: out from your hand along a curve, kinked into lightning
      const s = H.sc(e), ext = Math.min(1, e.t / 0.08) * (e.t > 0.16 ? Math.max(0, 1 - (e.t - 0.16) / 0.12) : 1), L = 52 * s * ext, d = e.dir;
      const bend = e.step === 0 ? -12 : e.step === 1 ? 12 : -18, pts = [], jf = Math.floor(e.t * 30);
      for (let i = 0; i <= 10; i++) {
        const u = i / 10, px = x + d * L * u, py = y + Math.sin(u * Math.PI) * bend * (1 - u * 0.3) * ext;
        const j = i === 0 || i === 10 ? 0 : (V.hash(e.s + jf, i) - 0.5) * 6;
        pts.push(px, py + j);
      }
      return pts;
    },
    update(e, dt, g, A) {
      H.at(e, A, 4, -2);
      if (e.t < 0.16) {
        const s = H.sc(e);
        H.melee(e, A, 54 * s * Math.min(1, e.t / 0.08), 26 * s, {
          kb: 0.5,
          onHit: (t) => {
            const c = A.center(t), taken = new Set([t.uid]);
            for (const o of H.nearby(A, c.x, c.y, 85)) {
              if (taken.has(o.t.uid) || e.links.length >= (e.step === 2 ? 3 : 1)) continue;
              taken.add(o.t.uid); A.damage(e, o.t, 0.7, 0.3);
              e.links.push({ x0: c.x, y0: c.y, x1: o.c.x, y1: o.c.y, s: seed(), t: e.t });
            }
          },
        });
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, pts = M1UP.path(e, x, y);
      if (Math.abs(pts[pts.length - 2] - x) > 2) {
        V.bolt(ctx, pts, VOLT, e.step === 2 ? 2 : 1, 0.3);
        V.star(ctx, pts[pts.length - 2], pts[pts.length - 1], 3, VOLT[4], '#ffffff');
      }
      for (const l of e.links) {
        const f = 1 - (e.t - l.t) / 0.25;
        if (f <= 0) continue;
        ctx.globalAlpha = f;
        zap(ctx, l.x0 + ox, l.y0 + oy, l.x1 + ox, l.y1 + oy, e.t, { seed: l.s, w: 1, branches: 1, glow: 0.35 });
        ctx.globalAlpha = 1;
      }
      V.light(x + e.dir * 26, y, 22, GLOW, 0.35 * (1 - H.k(e)));
    },
  };

  const CHAIN = {
    name: 'Chain Surge', dmg: 12, cd: 4, mp: 5, kind: 'custom', life: 0.9,
    desc: 'A bolt leaps from your hand to the nearest enemy, then jumps from enemy to enemy, up to five of them.',
    spawn(e, g, A) {
      H.at(e, A, 6, -2);
      e.hops = [];
      const done = new Set(), max = e.up ? 6 : 5;
      let fx = e.x, fy = e.y, range = 165;
      for (let i = 0; i < max; i++) {
        const t = A.near(fx, fy, range, done);
        if (!t) break;
        const c = A.center(t);
        done.add(t.uid);
        e.hops.push({ x0: fx, y0: fy, x1: c.x, y1: c.y, tg: t, at: i * 0.07, s: seed() });
        fx = c.x; fy = c.y; range = 115;
      }
      if (!e.hops.length) { const ex = e.x + e.dir * 72, gy = A.ground(ex, e.y); e.hops.push({ x0: e.x, y0: e.y, x1: ex, y1: gy - 1, at: 0, s: seed(), fizzle: true }); }
      A.sfx('bolt');
    },
    update(e, dt, g, A) {
      for (const h of e.hops) {
        if (h.hit || e.t < h.at) continue;
        h.hit = true;
        if (h.tg && !h.tg.dead) A.damage(e, h.tg, 1, 0.5);
        else if (h.fizzle) { A.fx.decal('scorch', h.x1, h.y1 + 1, { w: 10, life: 3 }); sparks(A, h.x1, h.y1, 12, { angle: -Math.PI / 2, spread: 2.4 }); }
        sparks(A, h.x1, h.y1, 8);
        A.sfx('bolt', { minGap: 0.04 });
      }
    },
    draw(e, ctx, ox, oy) {
      for (const h of e.hops) {
        const lt = e.t - h.at;
        if (lt < 0) continue;
        const f = Math.max(0, 1 - lt / 0.45);
        if (f <= 0) continue;
        ctx.globalAlpha = Math.min(1, f * 1.5);
        zap(ctx, h.x0 + ox, h.y0 + oy, h.x1 + ox, h.y1 + oy, e.t, { seed: h.s, w: lt < 0.08 ? 3 : 2, branches: 2, glow: 0.4 });
        ctx.globalAlpha = 1;
        V.star(ctx, h.x1 + ox, h.y1 + oy, 6 * f, VOLT[4], '#ffffff');
        V.light(h.x1 + ox, h.y1 + oy, 18, GLOW, 0.5 * f);
      }
    },
  };

  const THUNDER = {
    name: 'Thunderclap', dmg: 24, cd: 6, mp: 7, kind: 'custom', life: 1.1,
    desc: 'Call down the thunder: a crackle of warning... then a colossal bolt slams down on the enemy ahead with a blinding flash and a shockwave.',
    spawn(e, g, A) {
      const p = A.p;
      H.at(e, A, 0);
      const t = A.near(p.cx + e.dir * 60, p.y + 10, 150);
      e.tx = t ? A.center(t).x : p.cx + e.dir * 70;
      e.gy = t ? A.ground(e.tx, t.box.y + t.box.h - 8) : A.ground(e.tx, p.y);
      e.top = H.sky(A, e.tx, e.gy - 20);
      e.s = seed();
      A.sfx('surge');
      A.fx.decal('glow', e.tx, e.gy, { w: 22, life: 0.5, col: '#fff08a' });
    },
    update(e, dt, g, A) {
      if (e.t >= 0.38 && !e.boom) {
        e.boom = true;
        const s = H.sc(e);
        A.hitR(e, e.tx, e.gy - 14, 30 * s, { kb: 1.2, onHit: (t) => H.launch(t, 200) });
        A.fx.flash(GLOW_HI, 0.5, 0.25);
        A.fx.ripple(e.tx, e.gy - 10, 80, 0.4, 1.4);
        A.shake(5, 0.3);
        A.sfx('bang'); A.sfx('bolt');
        A.fx.decal('crack', e.tx, e.gy, { w: 36, life: 4, glow: '#ffd23a' });
        A.fx.decal('scorch', e.tx, e.gy, { w: 26, life: 5 });
        sparks(A, e.tx, e.gy - 4, 30, { speed: [100, 260], angle: -Math.PI / 2, spread: 2.6, life: [0.3, 0.7] });
        A.fx.burst('debris', e.tx, e.gy - 2, 6, { speed: [80, 180], angle: -Math.PI / 2, spread: 2, col: ['#3a2a28', '#5a4038'], hi: '#7a5a48', size: [1, 3] });
        A.fx.emit('ringp', e.tx, e.gy - 1, { size: 4, grow: 44, col: '#fff08a', sq: 0.3, life: 0.4, lifeJit: 0 });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.tx + ox, gy = e.gy + oy, top = e.top + oy;
      if (e.t < 0.38) {
        // the leader: a thin crackle feeling its way down, the ground glowing where it'll land
        if (Math.floor(e.t * 30) % 3) zap(ctx, x, top, x + Math.sin(e.t * 40) * 3, gy, e.t, { seed: e.s, w: 1, rough: 0.3, branches: 1, glow: 0.2, rate: 30 });
        V.ring(ctx, x, gy - 1, 5 + e.t * 34, VOLT[3], 1, 0.3);
        V.light(x, gy - 2, 10 + e.t * 30, GLOW, 0.4);
        return;
      }
      const lt = e.t - 0.38, f = Math.max(0, 1 - lt / 0.5);
      if (f <= 0) return;
      if (lt < 0.07) { ctx.globalAlpha = 0.85; V.px(ctx, x - 5, top, 10, gy - top, '#ffffff'); ctx.globalAlpha = 1; }
      zap(ctx, x, top, x, gy, e.t, { seed: e.s, w: Math.max(1, Math.round(6 * f)), rough: 0.12, branches: 4, glow: 0.6, rate: 18 });
      V.star(ctx, x, gy - 3, 12 * f, VOLT[4], '#ffffff');
      for (let yy = top; yy < gy; yy += 30) V.light(x, yy, 22, GLOW, 0.4 * f);
      V.light(x, gy - 6, 50, GLOW, 0.6 * f);
      A.fx.lamp(e.tx, e.gy - 30, 120, '#fff08a', f);
    },
  };

  const BLITZ = {
    name: 'Blitz', dmg: 18, cd: 5, mp: 5, kind: 'custom', life: 0.8,
    desc: 'Become lightning: flash straight through everything ahead of you in an instant. A heartbeat later, everything you passed through gets struck.',
    spawn(e, g, A) {
      const p = A.p, Ph = Phys(), L = 112 * H.sc(e);
      e.dir = p.facing; e.sx = p.cx; e.sf = p.feet; e.sy = p.y + 10; e.s = seed();
      let moved = 0;
      for (let d = 4; d <= L; d += 4) { if (Ph.overlapsSolid(g.level, p.x + e.dir * d, p.y, p.w, p.h)) break; moved = d; }
      const box = { x: Math.min(p.x, p.x + e.dir * moved), y: p.y - 2, w: moved + p.w, h: p.h + 4 };
      e.marks = A.targets().filter((t) => !t.dead && Ph.rectsOverlap(t.box, box)).map((t) => ({ t, s: seed() }));
      p.x += e.dir * moved; p.vx = e.dir * 60; if (p.vy > 0) p.vy = 0;
      e.ex = p.cx; e.ey = p.y + 10;
      A.sfx('bolt'); A.sfx('dash');
      sparks(A, e.sx, e.sy, 10); sparks(A, e.ex, e.ey, 12);
      A.fx.flash(GLOW_HI, 0.12, 0.12);
      for (const m of e.marks) { const c = A.center(m.t); sparks(A, c.x, c.y, 6); }
    },
    update(e, dt, g, A) {
      if (e.t >= 0.3 && !e.struck) {
        e.struck = true;
        for (const m of e.marks) { if (m.t.dead) continue; A.damage(e, m.t, 1.3, 0.6); const c = A.center(m.t); sparks(A, c.x, c.y, 12); }
        if (e.marks.length) { A.sfx('bang', { minGap: 0.1 }); A.shake(3, 0.15); }
      }
    },
    draw(e, ctx, ox, oy, A) {
      if (e.t < 0.3) {   // the streak you left, and your afterimage where you started
        const f = 1 - e.t / 0.3;
        ctx.globalAlpha = f;
        zap(ctx, e.sx + ox, e.sy + oy, e.ex + ox, e.ey + oy, e.t, { seed: e.s, w: 3, rough: 0.1, branches: 3, glow: 0.5 });
        ctx.globalAlpha = 0.8 * f;
        H.drawGhost(ctx, A, 'dash', e.sx + ox, e.sf + oy, e.dir, '#ffd23a');
        ctx.globalAlpha = 1;
      }
      for (const m of e.marks) {
        const c = A.center(m.t), x = c.x + ox, y = c.y + oy;
        if (e.t < 0.3) { if (Math.floor(e.t * 24) % 2) zap(ctx, x - 6, y - 4, x + 6, y + 4, e.t, { seed: m.s, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0.2 }); continue; }
        const f = Math.max(0, 1 - (e.t - 0.3) / 0.3);
        if (f <= 0) continue;
        ctx.globalAlpha = f;
        zap(ctx, x, y - 64, x, y + 6, e.t, { seed: m.s, w: 2, branches: 1, glow: 0.4 });
        ctx.globalAlpha = 1;
        V.star(ctx, x, y, 6 * f, VOLT[4], '#ffffff');
      }
    },
  };

  const ORB = {
    name: 'Ion Orb', dmg: 6, cd: 8, mp: 7, kind: 'custom', life: 2.8,
    desc: 'Release a crackling orb of pure lightning. It drifts forward, lashing every enemy near it with bolts, then bursts.',
    spawn(e, g, A) {
      H.at(e, A, 10, -5);
      e.vx = e.dir * 60; e.zt = 0.15; e.s = seed();
      A.sfx('orbHum', { minGap: 0.2 });
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      e.x += e.vx * dt; e.y += Math.sin(e.t * 3) * 6 * dt;
      if (A.solid(e.x + e.dir * 8, e.y)) e.vx = 0;
      if (e.t < e.life - 0.3) {
        e.zt -= dt;
        if (e.zt <= 0) {
          e.zt = 0.3;
          const near = H.nearby(A, e.x, e.y, 92).slice(0, e.up ? 3 : 2);
          for (const o of near) { A.damage(e, o.t, 1, 0.2); A.spawn(e, ARC_FX, { x: e.x, y: e.y, x1: o.c.x, y1: o.c.y, s: seed(), dmg: 0 }); sparks(A, o.c.x, o.c.y, 5); }
          if (near.length) A.sfx('bolt', { minGap: 0.08 });
        }
        if (Math.random() < dt * 20) A.fx.emit('arc', e.x + A.rnd(-8, 8), e.y + A.rnd(-8, 8), { size: 4, R: SPARK, glow: 2, life: 0.12 });
      } else if (!e.pop) {
        e.pop = true;
        A.hitR(e, e.x, e.y, 32 * s, { mult: 2.5, kb: 1 });
        sparks(A, e.x, e.y, 26, { speed: [90, 240] });
        A.fx.flash(GLOW_HI, 0.2, 0.2); A.fx.ripple(e.x, e.y, 50, 0.35, 1.2);
        A.fx.emit('ringp', e.x, e.y, { size: 4, grow: 30, col: '#fff08a', life: 0.3, lifeJit: 0 });
        A.sfx('orbImpact'); A.shake(3, 0.15);
      }
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e), r = 7 * s;
      if (e.pop) {
        const k = (e.t - (e.life - 0.3)) / 0.3;
        V.star(ctx, x, y, 14 * (1 - k), VOLT[4], '#ffffff');
        V.light(x, y, 40, GLOW, 0.6 * (1 - k));
        return;
      }
      const pulse = 1 + Math.sin(e.t * 18) * 0.08;
      V.orb(ctx, x, y, r * pulse, PLASMA);
      for (let i = 0; i < 3; i++) {   // arcs crawling over its surface
        const a = e.t * 7 + i * 2.1 + V.hash(e.s, Math.floor(e.t * 12) + i) * 2;
        zap(ctx, x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, e.t, { seed: e.s + i, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0 });
      }
      V.disc(ctx, x, y, r * 0.35, '#ffffff');
      V.light(x, y, r * 4, GLOW, 0.5);
      V.light(x, y, r * 1.6, GLOW_HI, 0.5);
      A.fx.lamp(e.x, e.y, 80, '#fff08a', 1);
    },
  };

  /** Distance from (x, y) to the segment (ax, ay) - (bx, by). */
  function segDist(x, y, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, u = V.clamp(((x - ax) * dx + (y - ay) * dy) / L2, 0, 1);
    return Math.hypot(x - (ax + dx * u), y - (ay + dy * u));
  }
  const COIL = {
    name: 'Tesla Coil', dmg: 7, cd: 11, mp: 8, kind: 'custom', life: 4.5,
    desc: 'Plant a tesla coil. It fires arcs at every enemy near it, and a live current runs between it and you: lure them across the line!',
    spawn(e, g, A) {
      const p = A.p;
      e.cx = p.cx + p.facing * 22;
      if (A.solid(e.cx, p.y + 10)) e.cx = p.cx;
      e.gy = H.floor(A, e.cx); e.zt = 0.35; e.s = seed();
      A.sfx('anvil', { minGap: 0.2 }); A.sfx('surge');
      A.fx.burst('debris', e.cx, e.gy - 2, 5, { speed: [40, 100], angle: -Math.PI / 2, spread: 1.6, col: ['#3a2a28', '#5a4038'], size: [1, 2] });
    },
    top(e) { return { x: e.cx, y: e.gy - 27 }; },
    update(e, dt, g, A) {
      const tp = COIL.top(e), p = A.p;
      if (e.t < e.life - 0.3) {
        e.zt -= dt;
        if (e.zt <= 0) {
          e.zt = 0.45;
          const near = H.nearby(A, tp.x, tp.y, 118).slice(0, 3);
          for (const o of near) { A.damage(e, o.t, 1, 0.3); A.spawn(e, ARC_FX, { x: tp.x, y: tp.y, x1: o.c.x, y1: o.c.y, s: seed(), w: 2, dmg: 0 }); sparks(A, o.c.x, o.c.y, 6); }
          if (near.length) A.sfx('bolt', { minGap: 0.1 });
        }
        // the live current between the coil and you
        const px = p.cx, py = p.y + 10;
        e.link = Math.hypot(px - tp.x, py - tp.y) < 175;
        if (e.link) for (const t of A.targets()) {
          if (t.dead) continue;
          const c = A.center(t), last = e.hitT.get(t.uid);
          if (segDist(c.x, c.y, tp.x, tp.y, px, py) < 9 && (last === undefined || e.t - last >= 0.3)) { e.hitT.set(t.uid, e.t); A.damage(e, t, 0.6, 0.1); }
        }
      } else e.link = false;
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.cx + ox, gy = e.gy + oy, rise = Math.min(1, e.t / 0.2) * Math.min(1, (e.life - e.t) / 0.3), tp = COIL.top(e);
      const H0 = Math.round(27 * rise);
      if (H0 < 2) return;
      // the coil: a base plate, a post wound with copper, a sphere on top
      V.px(ctx, x - 6, gy - 2, 12, 2, METAL[1]); V.px(ctx, x - 5, gy - 3, 10, 1, METAL[3]);
      V.px(ctx, x - 1, gy - H0, 3, H0 - 2, METAL[2]); V.px(ctx, x - 1, gy - H0, 1, H0 - 2, METAL[3]);
      for (let yy = gy - 6; yy > gy - H0 + 5; yy -= 3) { V.px(ctx, x - 3, yy, 7, 2, '#a85a24'); V.px(ctx, x - 3, yy, 7, 1, '#e8964a'); }
      const sx = x, sy = gy - H0;
      V.orb(ctx, sx, sy, 4, METAL);
      if (rise < 1) return;
      // sparks crawling on the sphere
      if (Math.floor(e.t * 20) % 2) zap(ctx, sx - 4, sy, sx + 4, sy - 2, e.t, { seed: e.s, w: 1, rough: 0.6, depth: 2, branches: 0, glow: 0.2 });
      V.light(sx, sy, 16, GLOW, 0.4 + 0.15 * Math.sin(e.t * 20));
      if (e.link) {
        const p = A.p;
        ctx.globalAlpha = 0.85;
        zap(ctx, tp.x + ox, tp.y + oy, p.cx + ox, p.y + 10 + oy, e.t, { seed: e.s + 7, w: 1, rough: 0.14, branches: 0, glow: 0.25, rate: 30 });
        ctx.globalAlpha = 1;
      }
      A.fx.lamp(tp.x, tp.y, 60, '#fff08a', 0.8);
    },
  };

  // ------------------------------------------------------------- the ultimate
  /** A taiko drum of the thunder god: a wooden barrel, a pale skin with the three-comma crest, gold studs. */
  function drum(ctx, x, y, r, lit) {
    V.disc(ctx, x, y + 1, r, '#2a160a');
    V.disc(ctx, x, y, r, '#7a4a20');
    V.disc(ctx, x, y, r - 2, lit ? '#ffffff' : '#e8d8b0');
    for (let k = 0; k < 3; k++) { const a = k * (V.TAU / 3) + 0.4; V.disc(ctx, x + Math.cos(a) * (r - 2) * 0.42, y + Math.sin(a) * (r - 2) * 0.42, 1.2, '#b02020'); }
    for (let k = 0; k < 8; k++) { const a = k * (V.TAU / 8); V.px(ctx, x + Math.cos(a) * (r - 0.5), y + Math.sin(a) * (r - 0.5), 1, 1, '#ffd23a'); }
    if (lit) V.light(x, y, r * 2.6, GLOW, 0.7);
  }
  const RAIJIN = {
    life: 4.4,
    spawn(e, g, A) {
      const p = A.p;
      e.dir = p.facing; e.cx = p.cx; e.cy = Math.max(A.top() + 50, p.y - 74); e.R = 66;
      e.beats = []; e.beat = 0; e.nextBeat = 0.5; e.s = seed();
      A.sfx('drumroll'); A.sfx('surge');
    },
    drumAt(e, i) { const a = (i / 8) * V.TAU - Math.PI / 2; return { x: e.cx + Math.cos(a) * e.R, y: e.cy + Math.sin(a) * e.R * 0.55 }; },
    update(e, dt, g, A) {
      const t = e.t;
      if (e.beat < 10 && t >= e.nextBeat) {   // ten beats, faster and faster, each calling a bolt down
        const i = e.beat++, dr = RAIJIN.drumAt(e, i % 8);
        e.nextBeat = t + Math.max(0.15, 0.36 - i * 0.024);
        const T = A.targets().filter((o) => !o.dead), tg = T.length ? T[i % T.length] : null;
        const tx = tg ? A.center(tg).x : e.cx + A.rnd(-150, 150), gy = tg ? tg.box.y + tg.box.h : A.ground(tx, e.cy + 40);
        e.beats.push({ d: i % 8, x0: dr.x, y0: dr.y, tx, gy, t, s: seed() });
        if (tg) A.damage(e, tg, 1, 0.6);
        A.sfx('bang', { minGap: 0.05 }); A.sfx('bolt', { minGap: 0.03 });
        A.fx.flash(GLOW_HI, 0.16, 0.12); A.shake(3, 0.1);
        sparks(A, tx, gy - 3, 14, { angle: -Math.PI / 2, spread: 2.6 });
        A.fx.decal('crack', tx, gy, { w: 18, life: 3, glow: '#ffd23a' });
      }
      if (t >= 3.2 && !e.final) {   // every drum at once: the colossal bolt
        e.final = true;
        const p = A.p, tg = A.near(p.cx + e.dir * 60, p.y + 10, 260);
        e.fx = tg ? A.center(tg).x : p.cx + e.dir * 70;
        e.fgy = tg ? tg.box.y + tg.box.h : A.ground(e.fx, p.y);
        e.links = [];
        A.hitR(e, e.fx, e.fgy - 20, 62, { mult: 3, kb: 2, onHit: (o) => H.launch(o, 260) });
        for (const o of H.nearby(A, e.fx, e.fgy - 20, 260)) { if (Math.hypot(o.c.x - e.fx, o.c.y - (e.fgy - 20)) < 62) continue; A.damage(e, o.t, 1.4, 0.6); e.links.push({ x: o.c.x, y: o.c.y, s: seed() }); }
        A.fx.flash('#ffffff', 0.85, 0.5); A.fx.focus(e.fx, e.fgy - 30, 0.45, '#fff6c0'); A.fx.ripple(e.fx, e.fgy - 20, 220, 0.6, 2);
        A.shake(10, 0.7);
        A.sfx('bang'); A.sfx('bangHigh'); A.sfx('shockwave');
        if (A.g.impact) A.g.impact(0.1);
        A.fx.decal('crack', e.fx, e.fgy, { w: 70, life: 6, glow: '#ffd23a' });
        A.fx.decal('scorch', e.fx, e.fgy, { w: 50, life: 7 });
        sparks(A, e.fx, e.fgy - 4, 60, { speed: [120, 320], angle: -Math.PI / 2, spread: 2.8, life: [0.4, 0.9] });
      }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, cx = e.cx + ox, cy = e.cy + oy, appear = Math.min(1, t / 0.4), fade = t > e.life - 0.5 ? Math.max(0, (e.life - t) / 0.5) : 1;
      ctx.globalAlpha = 0.32 * appear * fade; ctx.fillStyle = '#0a0818'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalAlpha = 1;
      // the ring of drums, joined by a rope of lightning
      ctx.globalAlpha = fade;
      for (let i = 0; i < 8; i++) {
        const a = RAIJIN.drumAt(e, i), b = RAIJIN.drumAt(e, (i + 1) % 8);
        if (Math.floor(t * 15 + i) % 3) zap(ctx, cx + (a.x - e.cx) * appear, cy + (a.y - e.cy) * appear, cx + (b.x - e.cx) * appear, cy + (b.y - e.cy) * appear, t, { seed: e.s + i, w: 1, rough: 0.2, depth: 3, branches: 0, glow: 0.2 });
      }
      for (let i = 0; i < 8; i++) {
        const a = RAIJIN.drumAt(e, i), lit = e.beats.some((bt) => bt.d === i && t - bt.t < 0.12) || (e.final && t - 3.2 < 0.25);
        drum(ctx, cx + (a.x - e.cx) * appear, cy + (a.y - e.cy) * appear, lit ? 9 : 7, lit);
      }
      ctx.globalAlpha = 1;
      for (const b of e.beats) {
        const f = 1 - (t - b.t) / 0.3;
        if (f <= 0) continue;
        ctx.globalAlpha = Math.min(1, f * 1.5);
        zap(ctx, b.x0 + ox, b.y0 + oy, b.tx + ox, b.gy + oy, t, { seed: b.s, w: 2, branches: 2, glow: 0.45 });
        ctx.globalAlpha = 1;
        V.light(b.tx + ox, b.gy + oy - 6, 26, GLOW, 0.6 * f);
      }
      if (e.final) {
        const lt = t - 3.2, f = Math.max(0, 1 - lt / 0.9);
        if (f > 0) {
          const x = e.fx + ox, gy = e.fgy + oy, top = Math.min(cy, gy - 120);
          if (lt < 0.1) { ctx.globalAlpha = 0.9; V.px(ctx, x - 9, top, 18, gy - top, '#ffffff'); ctx.globalAlpha = 1; }
          zap(ctx, x, top, x, gy, t, { seed: e.s, w: Math.max(1, Math.round(9 * f)), rough: 0.1, branches: 5, glow: 0.7, rate: 16 });
          ctx.globalAlpha = Math.min(1, f * 1.5);
          for (const l of e.links) zap(ctx, x, gy - 20, l.x + ox, l.y + oy, t, { seed: l.s, w: 2, branches: 1, glow: 0.4 });
          ctx.globalAlpha = 1;
          V.star(ctx, x, gy - 4, 18 * f, VOLT[4], '#ffffff');
          for (let yy = top; yy < gy; yy += 26) V.light(x, yy, 30, GLOW, 0.5 * f);
          V.light(x, gy - 10, 90, GLOW, 0.6 * f);
        }
      }
      V.light(cx, cy, e.R * 1.3, GLOW, 0.15 * appear * fade);
    },
  };

  // ---------------------------------------------------------------- the kit
  K.lightning = {
    status: 'shock', fx: 'sparks', ramp: VOLT, crisp: true,
    block: ['Static Barrier', 'shield'], dash: ['Flash Step', 'blink'],
    m1: M1, m1Up: M1UP,
    s: [CHAIN, THUNDER, BLITZ, ORB, COIL],
    icons: ['chain', 'cloudBolt', 'dash', 'orb', 'teslaCoil'],
    glyphs: {
      teslaCoil: '...ooo.../..o#w#o../...ooo.../....#..../...x#x.../....#..../...x#x.../...###.../..xxxxx..',
    },
    ult: {
      name: "Raijin's Wrath", dmg: 30,
      desc: 'A ring of thunder drums appears in the sky. Every beat calls a bolt down on an enemy, faster and faster... then every drum at once: one colossal bolt that arcs to everything on screen.',
      charge: {
        pose: 'raiseBoth', lift: 14,
        draw(ctx, x, y, k, t) {
          const n = Math.min(8, Math.floor(k * 9)), R = 18 + k * 8, cy = y - 8;
          for (let i = 0; i < n; i++) {
            const a = (i / 8) * V.TAU - Math.PI / 2 + t * 0.6, b = ((i + 1) / 8) * V.TAU - Math.PI / 2 + t * 0.6;
            if (i + 1 < n && Math.floor(t * 15 + i) % 2) zap(ctx, x + Math.cos(a) * R, cy + Math.sin(a) * R * 0.6, x + Math.cos(b) * R, cy + Math.sin(b) * R * 0.6, t, { seed: i + 3, w: 1, rough: 0.3, depth: 3, branches: 0, glow: 0.2 });
          }
          for (let i = 0; i < n; i++) { const a = (i / 8) * V.TAU - Math.PI / 2 + t * 0.6; drum(ctx, x + Math.cos(a) * R, cy + Math.sin(a) * R * 0.6, 3.5, false); }
          if (Math.floor(t * 20) % 2) zap(ctx, x - 4, y - 16, x + 4, y - 22, t, { seed: 9, w: 1, rough: 0.5, depth: 2, branches: 0, glow: 0.3 });
          V.light(x, cy, R * 1.5, GLOW, 0.3 + k * 0.2);
        },
      },
      run(A, e0) { A.spawn(e0, RAIJIN, {}); },
    },
    dashUp: {
      name: 'Thunderbolt Rush', dmg: 12, life: 0.9,
      desc: 'Dash as a bolt of lightning. You leave a crackling streak behind you that keeps shocking whatever touches it.',
      update(e, dt, g, A) {
        const going = H.dashing(e, A);
        if (going) { H.dashBody(e, A, { kb: 0.6 }); const q = H.end(e); if (Math.random() < 0.6) sparks(A, q.x - A.p.facing * 4, q.y + A.rnd(-6, 6), 1, { speed: [30, 90] }); }
        if (e.pts && e.pts.length > 1 && e.t < 0.7) { const sp = H.span(e); A.tick(e, { x: sp.x0, y: e.pts[0].y - 8, w: Math.max(4, sp.x1 - sp.x0), h: 16 }, 0.25, { mult: 0.4, kb: 0.1 }); }
        if (!going && !e.end) { e.end = true; const q = H.end(e); sparks(A, q.x, q.y, 14); A.fx.emit('ringp', q.x, q.y, { size: 3, grow: 16, col: '#fff08a', life: 0.25, lifeJit: 0 }); A.sfx('bolt', { minGap: 0.05 }); }
      },
      draw(e, ctx, ox, oy) {
        if (!e.pts || e.pts.length < 2) return;
        const a = e.pts[0], b = H.end(e), f = e.t < 0.6 ? 1 : Math.max(0, (0.9 - e.t) / 0.3);
        if (f <= 0 || Math.abs(b.x - a.x) < 3) return;
        ctx.globalAlpha = f;
        zap(ctx, a.x + ox, a.y + oy, b.x + ox, b.y + oy, e.t, { seed: 3, w: 2, rough: 0.15, branches: 2, glow: 0.35, rate: 26 });
        ctx.globalAlpha = 1;
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      sparks(A, x, y, sp ? 3 : 5 + Math.min(8, Math.round(dmg / 4)), { speed: [70, 200], life: [0.1, 0.3] });
      if (!sp) A.fx.emit('arc', x, y, { size: 5, R: SPARK, glow: 3, life: 0.15 });
      A.spawn(e, HIT, { x, y, r: 4 + Math.min(9, dmg / 5), dmg: 0 });
    },
    passive: {
      init(m) { m.st = new Map(); },
      update(m, A, dt) {
        if (!m.st) m.st = new Map();
        for (const [uid, s] of m.st) { s.t += dt; if (s.t > 4.5 || !s.tg || s.tg.dead) m.st.delete(uid); }
      },
      onHit(m, A, tg, dmg, e, sp) {
        if (sp || e.static === false || e.isUlt) return;
        if (!m.st) m.st = new Map();
        const s = m.st.get(tg.uid) || { n: 0, t: 0, tg };
        s.t = 0; s.tg = tg;
        if (s.n >= 3) { s.n = 0; m.st.set(tg.uid, s); A.spawn(e, DISCHARGE, { tg, static: false, dmg: Math.max(4, dmg * 0.9) }); return; }
        s.n++;
        m.st.set(tg.uid, s);
        if (s.n === 3) { const c = A.center(tg); A.fx.emit('ringp', c.x, c.y, { size: 2, grow: 12, col: '#fff08a', life: 0.25, lifeJit: 0 }); }
      },
      draw(ctx, F) { drawStatic(ctx, F); },
      hud(ctx, x, y, m, el, t, T) {
        let best = 0;
        if (m.st) for (const s of m.st.values()) best = Math.max(best, s.n);
        for (let i = 0; i < 3; i++) {
          const px = x + i * 6, on = i < best;
          T.rect(ctx, px, y - 1, 5, 5, T.ink);
          T.rect(ctx, px + 1, y, 3, 3, on ? (best >= 3 && Math.floor(t * 8) % 2 ? '#ffffff' : '#ffd23a') : '#3a2a10');
        }
        if (best >= 3) ERX.Font.draw(ctx, 'OVERCHARGED', x + 20, y - 2, { color: '#ffd23a', outline: T.ink });
      },
    },
  };
  // ---------------------------------------------------------------- the block
  if (ERX.Guards) ERX.Guards.lightning = {
    sound: 'shock',
    draw(ctx, G) {
      const { x, bot, h, t, up } = G, hh = h + (up ? 6 : 0), top = bot - hh;
      for (let i = 0; i < 3; i++) zap(ctx, x + (i - 1) * 2, top + 1, x + (i - 1) * 2 + Math.sin(t * 20 + i) * 2, bot - 1, t + i * 0.1, { seed: i + 1, w: i === 1 ? 2 : 1, rough: 0.3, depth: 4, branches: 1, glow: 0.25, rate: 20 });
      V.disc(ctx, x, top, 2, '#fff08a'); V.disc(ctx, x, bot - 1, 2, '#fff08a');
      V.light(x, bot - hh / 2, 22, GLOW, 0.45);
    },
    hit(g, x, y, d) {
      V.burst(g, 'spark', x, y, 18, { speed: [80, 220], angle: d > 0 ? 0 : Math.PI, spread: 2.4, R: SPARK, glow: 2, life: [0.15, 0.35] });
      V.burst(g, 'arc', x, y, 3, { speed: [10, 30], R: SPARK, glow: 3, size: 4, life: 0.15 });
    },
  };

  // ==========================================================================================
  // AWAKENED: VIOLET STORM (format: js/data/awakened/_awk.js; this replaces the kit in awk-1.js)
  // ==========================================================================================
  /*
   * Awakened, your lightning turns VIOLET (and gold where it's hottest): the storm itself answers you.
   *
   * The mechanic: STORMCLOUD. A storm cloud follows you around, growling. Every couple of seconds it calls a
   * bolt down on the nearest enemy, and every hit you land charges it: the harder you fight, the faster it strikes.
   *
   *   M1    Storm Fist          punch, punch (lightning bursts off your fists and arcs on), then a bolt from the sky
   *   S1    Thunder God Hammer  a hammer of lightning forms in your hands; you bring it down and shockwaves race both ways
   *   S2    Plasma Spear        a spear of plasma pierces a line and leaves a live wire in the air... then it all discharges
   *   S3    Storm Avatar        a thunderclap, and you ARE the storm: you hit far harder and lightning lashes anything near
   *   S4    Storm Net           three orbs spin out in a triangle; whatever's caught in the net is dragged, fried, then crushed
   *   S5    Violet Railgun      gold rings spin up in front of your fist, then a beam tears through everything to the wall
   *   ULT   Heaven's Thunder    the sky splits open, a pillar of lightning sweeps the ground... then judgement falls
   *   DASH  Flash Bolt          become a bolt: a crackling line hangs where you went, and thunder where you land
   *   BLOCK Tesla Cage          a cage of violet lightning strung between gold nodes
   */
  const AW = ERX.Awakened, W = ERX.AwkHelp, U = ERX.U, OLD = AW.lightning || {};
  const VIO = ['#0e0618', '#2e1052', '#5a20a0', '#9a50f0', '#d0a8ff', '#ffffff'];   // violet: deep -> white-hot
  const VIO_SPARK = ['#5a20a0', '#9a50f0', '#d0a8ff', '#ffffff'];
  const VIO_ORB = ['#2e1052', '#5a20a0', '#9a50f0', '#d0a8ff', '#ffffff'];
  const GOLD = ['#3a2404', '#7a4a08', '#c08410', '#ffd23a', '#fff08a', '#ffffff'];
  const STORM = ['#06040c', '#120c20', '#221836', '#342a4e', '#4a3e68'];             // storm cloud: belly -> lit tops
  const ROCK = ['#1a1420', '#3a3044', '#5a5068'];
  const VGLOW = '#a060ff', GGLOW = '#ffd23a';
  const vzap = (ctx, x0, y0, x1, y1, t, o) => V.lightning(ctx, x0, y0, x1, y1, t, VIO, o);
  const gzap = (ctx, x0, y0, x1, y1, t, o) => V.lightning(ctx, x0, y0, x1, y1, t, GOLD, o);
  const vsparks = (A, x, y, n, o) => A.fx.burst('spark', x, y, n, Object.assign({ speed: [70, 200], R: VIO_SPARK, glow: 2, life: [0.12, 0.35] }, o));

  /** A vertical column of lightning from y0 down to y1, w px half-wide (rows, a few colours: cheap even when it's huge). */
  function pillar(ctx, x, y0, y1, w, R, t) {
    const n = R.length, L = [[1, Math.max(0, n - 4)], [0.72, n - 3], [0.45, n - 2], [0.2, n - 1]];
    for (const [f, ci] of L) {
      ctx.fillStyle = R[ci];
      for (let y = Math.round(y0); y <= y1; y++) {
        const hw = (w + Math.sin(t * 40 + y * 0.35) * 0.8 + Math.sin(t * 23 - y * 0.21) * 0.6) * f;
        if (hw >= 0.45) ctx.fillRect(Math.round(x - hw), y, Math.max(1, Math.round(hw * 2)), 1);
      }
    }
  }
  /** A ring seen edge-on (rx across, ry tall): the railgun's coils. */
  function coil(ctx, x, y, rx, ry, col) { for (let a = 0; a < V.TAU; a += 0.26) V.px(ctx, x + Math.cos(a) * rx, y + Math.sin(a) * ry, 1, 1, col); }
  function inTri(x, y, P) {
    const s = (a, b) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    const d1 = s(P[0], P[1]), d2 = s(P[1], P[2]), d3 = s(P[2], P[0]);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }

  /** Where a violet hit lands: a star and a gold ring. */
  const V_HIT = {
    life: 0.16,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      V.star(ctx, x, y, e.r * (1 - k), VIO[4], '#ffffff');
      ctx.globalAlpha = 1 - k; V.ring(ctx, x, y, e.r * (0.4 + k), GOLD[3], 1); ctx.globalAlpha = 1;
      V.light(x, y, e.r * 2.2, VGLOW, 0.5 * (1 - k));
    },
  };
  /** The awakened finisher's own mark: the third punch's sky bolt is the show, so just a crack of gold. */
  const V_RING = {
    life: 0.3,
    spawn(e, g, A) { vsparks(A, e.x, e.y, 8); },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      ctx.globalAlpha = 1 - k;
      V.ring(ctx, x, y, e.size * (0.4 + k), GOLD[3], 1);
      V.ring(ctx, x, y, e.size * (0.2 + k * 0.7), VIO[3], 1);
      ctx.globalAlpha = 1;
      V.light(x, y, e.size * 1.4, VGLOW, 0.3 * (1 - k));
    },
  };
  /**
   * A bolt from the sky: from (e.x0, e.y0) (leave out: straight down from the top of the screen) to (e.x, e.y).
   * e.mult (leave out: just for show), e.r reach, e.w thickness, e.kb, e.flash, e.shake.
   */
  const VSTRIKE = {
    life: 0.32,
    spawn(e, g, A) {
      e.seed = seed();
      if (e.y0 === undefined) { e.x0 = e.x + A.rnd(-14, 14); e.y0 = A.top(); }
      if (e.mult) A.hitR(e, e.x, e.y - 6, e.r || 14, { mult: e.mult, kb: e.kb === undefined ? 0.6 : e.kb });
      const gy = A.ground(e.x, e.y - 6);
      vsparks(A, e.x, Math.min(e.y, gy - 2), 10, { speed: [80, 220], angle: -Math.PI / 2, spread: 2.4 });
      if (gy - e.y < 24) {
        A.fx.decal('scorch', e.x, gy, { w: 12 + (e.w || 2) * 4, life: 4 });
        A.fx.emit('ringp', e.x, gy - 1, { size: 2, grow: 10 + (e.w || 2) * 5, col: VIO[4], sq: 0.3, life: 0.3, lifeJit: 0 });
      }
      if (e.flash) A.fx.flash(VIO[4], e.flash, 0.12);
      A.sfx('bolt', { minGap: 0.04 });
      A.shake(e.shake || 1.2, 0.12);
    },
    draw(e, ctx, ox, oy, A) {
      const k = e.t / e.life, f = 1 - k, w = e.w || 2;
      if (k < 0.7) {
        ctx.globalAlpha = Math.min(1, f * 1.8);
        vzap(ctx, e.x0 + ox, e.y0 + oy, e.x + ox, e.y + oy, e.t, { seed: e.seed, w, rough: 0.16, branches: w > 3 ? 4 : 2, glow: 0.45, rate: 30 });
        ctx.globalAlpha = 1;
      }
      V.star(ctx, e.x + ox, e.y + oy, w * 4 * f, VIO[4], '#ffffff');
      V.light(e.x + ox, e.y + oy, 24 + w * 6, VGLOW, 0.6 * f);
      A.fx.lamp(e.x, e.y, (40 + w * 14) * f, VGLOW, f);
    },
  };

  // ------------------------------------------------------------- awakened moves
  const ST_M1 = {
    name: 'Storm Fist', dmg: 8, cd: 0.3, kind: 'custom', life: 0.22,
    desc: 'Punch, punch: violet lightning bursts off your fists and leaps on to the next enemy. The third punch calls a bolt down from the sky on top of them.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_stStep', 1.2);   // (the same window as the awakened finisher, so the two line up)
      H.at(e, A, 6, -1); e.seed = seed(); e.arcs = [];
      const s = H.sc(e);
      if (e.step === 2) {
        e.life = 0.42; A.p.ab.cd.m1 = 0.42;
        const ax = A.aim(e, 80 * s);
        e.bx = ax !== null ? ax : e.x + e.dir * 32 * s; e.gy = H.floor(A, e.bx);
        A.sfx('zap', { minGap: 0.04 });
      } else A.sfx('swing');
    },
    update(e, dt, g, A) {
      H.at(e, A, 6, -1);
      const s = H.sc(e);
      if (e.step < 2) {
        if (e.t < 0.12) H.melee(e, A, 30 * s, 22 * s, {
          kb: 0.4,
          onHit(t) {   // the lightning leaps on to the next one
            if (e.arcs.length) return;
            const c = A.center(t), o = H.nearby(A, c.x, c.y, 64 * s).find((q) => q.t !== t && !e.hit.has(q.t.uid));
            if (!o) return;
            e.hit.add(o.t.uid); A.damage(e, o.t, 0.4, 0.2);
            e.arcs.push({ x0: c.x, y0: c.y, x1: o.c.x, y1: o.c.y, s: seed() });
          },
        });
        return;
      }
      if (e.t > 0.1 && !e.struck) {
        e.struck = true;
        A.spawn(e, VSTRIKE, { x: e.bx, y: e.gy - 3, mult: 1.6, r: 18 * s, w: 3, kb: 0.9, shake: 3 });
        A.fx.decal('crack', e.bx, e.gy, { w: 24, life: 3, col: '#1a0c2a' });
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e), d = e.dir, k = H.k(e);
      if (e.step < 2) {   // a burst of violet arcs off the fist, a gold shock ring racing ahead of it
        const yo = e.step ? 3 : -3, fx = x + d * (8 + Math.min(1, e.t / 0.05) * 14) * s, fy = y + yo, f = 1 - k;
        ctx.globalAlpha = Math.min(1, f * 1.6);
        for (let i = 0; i < 4; i++) { const a = (d > 0 ? 0 : Math.PI) + (i - 1.5) * 0.4; vzap(ctx, fx, fy, fx + Math.cos(a) * 15 * s, fy + Math.sin(a) * 15 * s, e.t, { seed: e.seed + i, w: 1, rough: 0.4, depth: 3, branches: 0, glow: 0.2 }); }
        for (const a of e.arcs) vzap(ctx, a.x0 + ox, a.y0 + oy, a.x1 + ox, a.y1 + oy, e.t, { seed: a.s, w: 2, branches: 1, glow: 0.4 });
        ctx.globalAlpha = 1;
        V.disc(ctx, fx, fy, 3 * s * f, VIO[4]); V.disc(ctx, fx, fy, 1.6 * s * f, '#ffffff');
        if (k < 0.6) { ctx.globalAlpha = 1 - k / 0.6; coil(ctx, fx + d * (3 + k * 16) * s, fy, (1.5 + k * 3) * s, (4 + k * 8) * s, GOLD[3]); ctx.globalAlpha = 1; }
        V.light(fx, fy, 18 * s, VGLOW, 0.55 * f);
        return;
      }
      // the third: your fist goes up and the sky answers (the strike itself draws the bolt)
      if (e.t < 0.12) { const q = e.t / 0.12; gzap(ctx, x + d * 2, y - 10, x + d * 4, y - 10 - 50 * q, e.t, { seed: e.seed, w: 1, rough: 0.3, depth: 3, branches: 0, glow: 0.3 }); }
      V.light(x, y - 10, 16 * s, GGLOW, 0.4 * (1 - k));
    },
  };

  /** A shockwave of lightning crawling along the ground (e.sd: which way). */
  const SHOCK = {
    life: 0.55,
    spawn(e) { e.x0 = e.x; e.seed = seed(); e.gy = e.y; },
    update(e, dt, g, A) {
      e.x += e.sd * 260 * dt; e.gy = A.ground(e.x, e.gy - 12);
      if (A.solid(e.x, e.gy - 6)) e.life = Math.min(e.life, e.t + 0.1);
      A.hit(e, { x: e.x - 8, y: e.gy - 16, w: 16, h: 16 }, { mult: 0.8, kb: 0.8, dir: e.sd });
      if (Math.random() < dt * 40) vsparks(A, e.x, e.gy - 2, 1, { speed: [40, 110], angle: -Math.PI / 2, spread: 1.2 });
    },
    draw(e, ctx, ox, oy, A) {
      const f = A.fade(e, 0.02, 0.2), x = e.x + ox, gy = e.gy + oy, h = 15 * f;
      ctx.globalAlpha = f * 0.6; V.px(ctx, Math.min(x, e.x0 + ox), gy - 1, Math.abs(x - e.x0 - ox), 1, VIO[3]); ctx.globalAlpha = f;
      for (let i = 0; i < 3; i++) vzap(ctx, x - e.sd * i * 4, gy, x - e.sd * i * 6 + e.sd * 2, gy - h * (1 - i * 0.25), e.t, { seed: e.seed + i, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0.3 });
      ctx.globalAlpha = 1;
      V.light(x, gy - 6, 20, VGLOW, 0.5 * f);
    },
  };
  const HAMMER = {
    name: 'Thunder God Hammer', dmg: 32, cd: 8, mp: 7, kind: 'custom', life: 1.0,
    desc: 'A hammer of violet lightning forms in your hands. You bring it down: it craters the ground, launches everything under it, and two shockwaves race away both ways.',
    spawn(e, g, A) { e.seed = seed(); HAMMER.place(e, A); A.sfx('surge'); },
    place(e, A) { const p = A.p; e.dir = p.facing; e.px = p.cx - e.dir * 2; e.py = p.y + 8; e.x = p.cx; },
    /** The hammer's angle from straight up (forward is positive): raised behind you, then over and down. */
    ang(t) { return t < 0.32 ? -0.55 - 0.08 * Math.sin(t * 22) * (1 - t / 0.32) : t < 0.44 ? U.lerp(-0.55, 2.05, W.easeIn((t - 0.32) / 0.12)) : 2.05; },
    update(e, dt, g, A) {
      const s = H.sc(e), L = 30 * s;
      if (e.t < 0.44) HAMMER.place(e, A);   // (it's in your hands until it lands)
      const a = HAMMER.ang(e.t), hx = e.px + e.dir * Math.sin(a) * L, hy = e.py - Math.cos(a) * L;
      if (e.t < 0.32 && Math.random() < dt * 40) vsparks(A, hx + A.rnd(-8, 8) * s, hy + A.rnd(-5, 5) * s, 1, { speed: [20, 60] });
      if (e.t >= 0.44 && !e.slam) {
        e.slam = true;
        const gy = A.ground(hx, e.py - 4);
        A.hitR(e, hx, gy - 12 * s, 26 * s, { kb: 1.2, onHit(t) { H.launch(t, 180); } });
        A.spawn(e, VSTRIKE, { x: hx, y: gy - 2, x0: hx + A.rnd(-10, 10), y0: A.top(), w: 4, flash: 0.2, shake: 6 });
        A.fx.decal('crack', hx, gy, { w: 34 * s, life: 4, col: '#1a0c2a' });
        A.fx.burst('debris', hx, gy - 2, 10, { speed: [60, 160], angle: -Math.PI / 2, spread: 1.6, R: ROCK, life: [0.5, 0.9] });
        A.fx.ripple(hx, gy - 8, 70, 0.4, 1.5);
        A.sfx('crash'); A.sfx('anvil');
        for (const sd of [-1, 1]) A.spawn(e, SHOCK, { x: hx, y: gy, sd });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, t = e.t, L = 30 * s, a = HAMMER.ang(t);
      const f = t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) / 0.25), form = Math.min(1, t / 0.3);
      const px = e.px + ox, py = e.py + oy, hx = px + d * Math.sin(a) * L, hy = py - Math.cos(a) * L;
      const ux = (hx - px) / L, uy = (hy - py) / L, nx = -uy, ny = ux;
      if (t > 0.32 && t < 0.62) {   // the smear of the swing
        const p0 = Math.atan2(-Math.cos(-0.55), d * Math.sin(-0.55));
        let p1 = Math.atan2(-Math.cos(a), d * Math.sin(a));
        while (d > 0 && p1 < p0) p1 += V.TAU;
        while (d < 0 && p1 > p0) p1 -= V.TAU;
        V.slash(ctx, px, py, L + 4 * s, p0, p1, 7 * s, VIO, Math.min(1, (t - 0.32) / 0.3));
      }
      ctx.globalAlpha = f;
      V.line(ctx, px - ux * 4 * s, py - uy * 4 * s, hx, hy, GOLD[1], 3);   // the handle: gold, wrapped
      V.line(ctx, px - ux * 4 * s, py - uy * 4 * s, hx, hy, GOLD[3], 1);
      const hw = 9 * s * form, hd = 5 * s * form;   // the head: a block of violet lightning, gold-capped
      if (hd > 0.5) V.beam(ctx, hx - nx * hw, hy - ny * hw, hx + nx * hw, hy + ny * hw, hd, VIO, t);
      for (const sd of [-1, 1]) V.disc(ctx, hx + nx * hw * sd, hy + ny * hw * sd, Math.max(1, hd * 0.8), GOLD[3]);
      if (Math.floor(t * 24) % 2) vzap(ctx, hx - nx * hw * 1.2, hy - ny * hw * 1.2, hx + nx * hw * 1.2, hy + ny * hw * 1.2, t, { seed: e.seed, w: 1, rough: 0.5, depth: 3, branches: 1, glow: 0.3 });
      ctx.globalAlpha = 1;
      V.light(hx, hy, 24 * s, VGLOW, 0.6 * f);
    },
  };

  const SPEAR = {
    name: 'Plasma Spear', dmg: 22, cd: 5, mp: 6, kind: 'custom', life: 2.4,
    desc: 'Hurl a spear of plasma. It pierces everything in a line and leaves a live wire hanging in the air behind it, zapping whatever touches it... then the whole wire discharges at once.',
    spawn(e, g, A) { H.at(e, A, 8, -3); e.sx = e.x; e.seed = seed(); e.vx = e.dir * 420; A.sfx('whoosh'); A.sfx('zap', { minGap: 0.05 }); },
    update(e, dt, g, A) {
      const s = H.sc(e), y = e.y;
      if (!e.stop) {
        e.x += e.vx * dt;
        A.hit(e, { x: e.x - 7 * s, y: y - 5 * s, w: 14 * s, h: 10 * s }, { kb: 0.5, dir: e.dir });
        if (Math.random() < dt * 50) vsparks(A, e.x - e.dir * 10 * s, y, 1, { speed: [20, 70] });
        if (A.solid(e.x + e.dir * 4, y) || e.t > 0.5) { e.stop = true; e.ex = e.x; e.st = e.t; A.sfx('hitMetal'); vsparks(A, e.x, y, 10); }
        return;
      }
      const x0 = Math.min(e.sx, e.ex), w = Math.max(4, Math.abs(e.ex - e.sx));
      if (e.t < 2.0) A.tick(e, { x: x0, y: y - 6, w, h: 12 }, 0.3, { mult: 0.2, kb: 0 });
      else if (!e.boom) {
        e.boom = true; e.hit.clear();
        A.hit(e, { x: x0, y: y - 12 * s, w, h: 24 * s }, { mult: 1.2, kb: 1 });
        for (let xx = x0; xx <= x0 + w; xx += 16) vsparks(A, xx, y, 2, { speed: [60, 180] });
        A.fx.flash(VIO[4], 0.18, 0.15); A.shake(4, 0.2); A.sfx('bolt'); A.sfx('shockwave', { minGap: 0.1 });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy, sx = e.sx + ox, t = e.t;
      const f = t < 2.0 ? 1 : Math.max(0, 1 - (t - 2.0) / 0.4), boom = e.boom && t < 2.15;
      if (Math.abs(x - sx) > 3 && f > 0) {   // the live wire
        ctx.globalAlpha = f * (e.stop ? 0.9 : 0.6);
        vzap(ctx, sx, y, x - d * 12 * s, y, t, { seed: e.seed, w: boom ? 3 : 1, rough: boom ? 0.12 : 0.06, depth: 5, branches: boom ? 5 : 1, glow: boom ? 0.5 : 0.25, rate: 18 });
        ctx.globalAlpha = 1;
        if (e.stop && !e.boom) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3) % 1, qx = sx + (x - sx) * u; V.px(ctx, qx, y - 1, 2, 2, GOLD[4]); V.light(qx, y, 6, GGLOW, 0.4); }   // gold crawling along it
      }
      if (!e.boom || t < 2.05) {   // the spear: a gold shaft, a head of violet plasma (it quivers where it sticks)
        const tail = x - d * 22 * s, q = e.stop ? Math.sin(t * 60) * Math.max(0, 1 - (t - e.st) * 3) : 0;
        V.line(ctx, tail, y + q, x - d * 6 * s, y, GOLD[1], 3); V.line(ctx, tail, y + q, x - d * 6 * s, y, GOLD[3], 1);
        V.shard(ctx, x - d * 8 * s, y, 11 * s, 3 * s, d > 0 ? 0 : Math.PI, VIO);
        V.orb(ctx, x - d * 6 * s, y, 3 * s, VIO_ORB);
        V.light(x, y, 18 * s, VGLOW, 0.6);
      }
      if (boom) V.light((x + sx) / 2, y, Math.abs(x - sx) * 0.6 + 20, VGLOW, 0.5 * (1 - (t - 2.0) / 0.15));
    },
  };

  const AVATAR = {
    name: 'Storm Avatar', dmg: 14, cd: 16, mp: 6, kind: 'custom', life: 6,
    desc: 'A thunderclap, and you become the storm: a crown of gold lightning, arcs crawling all over you. You hit far harder, and lightning lashes out at anything that comes near.',
    spawn(e, g, A) {
      const p = A.p, s = H.sc(e), T = e.life * (e.up ? 1.4 : 1);
      p.ab.buffs.rage = { t: T, up: e.up, pal: e.pal }; e.life = T; e.zt = 0.3; e.seed = seed(); e.lash = null; e.x = p.cx;
      A.hitR(e, p.cx, p.y + 10, 44 * s, { kb: 1.5 });
      A.spawn(e, VSTRIKE, { x: p.cx, y: p.feet - 2, x0: p.cx, y0: A.top(), w: 4, flash: 0.25, shake: 5 });
      A.fx.emit('ringp', p.cx, p.y + 10, { size: 4, grow: 50 * s, col: VIO[4], life: 0.4, lifeJit: 0 });
      A.fx.ripple(p.cx, p.y + 10, 80, 0.4, 1.5);
      g.floatText(p.cx, p.y - 14, 'STORM AVATAR!', VIO[4]);
      A.sfx('shockwave');
    },
    update(e, dt, g, A) {
      const p = A.p;
      e.x = p.cx; e.y = p.y + 10;
      if (!p.ab.buffs.rage) { e.dead = true; return; }
      e.zt -= dt; if (e.lash) e.lash.t -= dt;
      if (e.zt <= 0) {
        e.zt = 0.5;
        const t = A.near(p.cx, p.y + 10, 100);
        if (t) { const c = A.center(t); A.damage(e, t, 0.5, 0.3); e.lash = { x: c.x, y: c.y, t: 0.14, s: seed() }; A.sfx('zap', { minGap: 0.05 }); vsparks(A, c.x, c.y, 6); }
      }
      if (Math.random() < dt * 14) vsparks(A, p.cx + A.rnd(-6, 6), p.y + A.rnd(2, p.h), 1, { speed: [20, 60] });
    },
    draw(e, ctx, ox, oy, A) {
      const p = A.p, x = p.cx + ox, top = p.y + oy, t = e.t, f = V.clamp((e.life - t) / 0.5, 0, 1);
      ctx.globalAlpha = f;
      // the crown: a ring of gold over your head with lightning standing up off it
      V.ring(ctx, x, top - 3, 7, GOLD[3], 1, 0.35);
      for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.257, cx = x + Math.cos(a) * 7, cy = top - 3 + Math.sin(a) * 2.4; if (Math.sin(a) < 0.3) gzap(ctx, cx, cy, cx + Math.cos(a), cy - 5 - (i % 2) * 2, t, { seed: i + 3, w: 1, rough: 0.5, depth: 2, branches: 0, glow: 0.15 }); }
      if (Math.floor(t * 16) % 3) { const k = Math.floor(t * 16); vzap(ctx, x - 5 + V.hash(k, 1) * 4, top + 4, x + 3 - V.hash(k, 2) * 6, top + p.h - 3, t, { seed: k, w: 1, rough: 0.5, depth: 3, branches: 1, glow: 0.2 }); }   // arcs crawling over you
      if (e.lash && e.lash.t > 0) vzap(ctx, x, top + 10, e.lash.x + ox, e.lash.y + oy, t, { seed: e.lash.s, w: 2, branches: 1, glow: 0.45 });
      ctx.globalAlpha = 1;
      V.light(x, top + 8, 30, VGLOW, 0.35 * f);
      V.light(x, top - 3, 12, GGLOW, 0.35 * f);
    },
  };

  const NET = {
    name: 'Storm Net', dmg: 10, cd: 8, mp: 7, kind: 'custom', life: 2.0,
    desc: 'Three orbs of lightning spin out in a triangle. Everything caught in the net between them is dragged along and fried... then the net collapses on them.',
    spawn(e, g, A) { H.at(e, A, 12, -4); e.cx = e.x; e.cy = e.y; e.seed = seed(); e.pts = []; A.sfx('orbHum'); NET.place(e); },
    place(e) {
      const s = H.sc(e), t = e.t, end = e.life - 0.3;
      e.R = 28 * s * Math.min(1, t / 0.3) * (t > end ? Math.max(0, 1 - (t - end) / 0.15) : 1);
      for (let i = 0; i < 3; i++) { const a = t * 2.6 * e.dir + i * 2.094 - Math.PI / 2; e.pts[i] = { x: e.cx + Math.cos(a) * e.R, y: e.cy + Math.sin(a) * e.R * 0.85 }; }
    },
    update(e, dt, g, A) {
      if (!A.solid(e.cx + e.dir * 10, e.cy)) e.cx += e.dir * 110 * dt;
      e.x = e.cx; e.y = e.cy;
      NET.place(e);
      const end = e.life - 0.3;
      if (e.t < end) {
        for (const t of A.targets()) {
          const c = A.center(t);
          if (!inTri(c.x, c.y, e.pts)) continue;
          H.shove(A, t, e.dir * 90 * dt + (e.cx - c.x) * Math.min(1, dt * 3), 0);   // dragged along with it
          const last = e.hitT.get(t.uid);
          if (last === undefined || e.t - last >= 0.25) { e.hitT.set(t.uid, e.t); A.damage(e, t, 0.5, 0); A.sfx('zap', { minGap: 0.08 }); }
        }
      } else if (e.t >= end + 0.15 && !e.boom) {
        e.boom = true;
        A.hitR(e, e.cx, e.cy, 30 * H.sc(e), { mult: 1.4, kb: 1 });
        vsparks(A, e.cx, e.cy, 18, { speed: [80, 220] });
        A.fx.emit('ringp', e.cx, e.cy, { size: 3, grow: 30, col: VIO[4], life: 0.3, lifeJit: 0 });
        A.fx.ripple(e.cx, e.cy, 50, 0.3, 1.2);
        A.sfx('bolt'); A.shake(3, 0.15);
      }
    },
    draw(e, ctx, ox, oy, A) {
      if (!e.pts.length) return;
      const s = H.sc(e), t = e.t, f = A.fade(e, 0.1, 0.25), P = e.pts.map((q) => ({ x: q.x + ox, y: q.y + oy }));
      if (e.R > 2) {   // the net: a faint violet sheet, lightning strung between the orbs, threads across it
        ctx.globalAlpha = 0.14 * f; ctx.fillStyle = VIO[3];
        ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.lineTo(P[2].x, P[2].y); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = f;
        for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; vzap(ctx, a.x, a.y, b.x, b.y, t, { seed: e.seed + i, w: 1, rough: 0.18, depth: 4, branches: 0, glow: 0.3, rate: 20 }); }
        if (Math.floor(t * 12) % 2) for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3], c = P[(i + 2) % 3]; vzap(ctx, a.x, a.y, (b.x + c.x) / 2, (b.y + c.y) / 2, t, { seed: e.seed + 7 + i, w: 1, rough: 0.35, depth: 3, branches: 0, glow: 0 }); }
        ctx.globalAlpha = 1;
      }
      for (const q of P) { V.orb(ctx, q.x, q.y, 3.5 * s, VIO_ORB); V.light(q.x, q.y, 12 * s, VGLOW, 0.5 * f); }
      if (e.boom) { const k = V.clamp((t - (e.life - 0.15)) / 0.15, 0, 1); V.star(ctx, e.cx + ox, e.cy + oy, 14 * s * (1 - k), VIO[4], '#ffffff'); V.light(e.cx + ox, e.cy + oy, 40 * s, VGLOW, 0.6 * (1 - k)); }
    },
  };

  const RAIL = {
    name: 'Violet Railgun', dmg: 36, cd: 9, mp: 8, kind: 'custom', life: 1.1,
    desc: 'Gold rings spin up in front of your fist... and you fire a beam of violet lightning that tears straight through everything ahead, all the way to the wall.',
    spawn(e, g, A) { H.at(e, A, 10, -2); e.seed = seed(); A.sfx('orbHum'); A.sfx('surge'); },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.t < 0.35) {
        H.at(e, A, 10, -2);
        if (Math.random() < dt * 60) { const a = Math.random() * V.TAU, r = A.rnd(14, 26) * s; A.fx.emit('spark', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, { vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 4, R: VIO_SPARK, glow: 2, life: 0.25 }); }
        return;
      }
      if (!e.fired) {
        e.fired = true;
        let L = 420;
        for (let d = 8; d <= 420; d += 6) if (A.solid(e.x + e.dir * d, e.y)) { L = d; break; }
        e.L = L;
        const h = 14 * s;
        A.hit(e, { x: e.dir > 0 ? e.x : e.x - L, y: e.y - h / 2, w: L, h }, { kb: 2.2, dir: e.dir });
        A.fx.flash(VIO[4], 0.25, 0.15); A.shake(5, 0.25); A.sfx('bang'); A.sfx('bolt');
        vsparks(A, e.x + e.dir * L, e.y, 16, { speed: [80, 220], angle: e.dir > 0 ? Math.PI : 0, spread: 2 });
        for (let d = 0; d < L; d += 20) A.fx.emit('mote', e.x + e.dir * d, e.y + A.rnd(-4, 4), { vx: A.rnd(-10, 10), vy: A.rnd(-20, -5), R: VIO_SPARK, glow: 2, life: 0.8 });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy, t = e.t;
      if (t < 0.35) {   // spinning up: gold coils in front of your fist, faster and brighter
        const k = t / 0.35;
        for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.4 + 0.6 * k; coil(ctx, x + d * (6 + i * 7) * s, y, 1.6 * s, (4 + i * 1.5) * s * (0.5 + 0.5 * k), Math.floor(t * 30 + i) % 2 ? GOLD[3] : GOLD[4]); }
        ctx.globalAlpha = 1;
        V.orb(ctx, x, y, (2 + k * 3) * s, VIO_ORB);
        V.light(x, y, (10 + k * 20) * s, VGLOW, 0.4 + 0.4 * k);
        return;
      }
      const L = e.L || 0, q = (t - 0.35) / 0.2;
      if (q < 1) {   // the shot: a beam, a gold helix wound round it, lightning down the middle
        const w = 6 * s * (1 - q * 0.6);
        V.beam(ctx, x, y, x + d * L, y, w, VIO, t);
        for (let i = 0; i < L; i += 2) { const ph = i * 0.2 - t * 50; V.px(ctx, x + d * i, y + Math.sin(ph) * (w + 2), 1, 1, GOLD[4]); V.px(ctx, x + d * i, y - Math.sin(ph) * (w + 2), 1, 1, GOLD[3]); }
        vzap(ctx, x, y, x + d * L, y, t, { seed: e.seed, w: 1, rough: 0.05, branches: 4, glow: 0.4 });
        V.star(ctx, x + d * L, y, 10 * s * (1 - q), VIO[4], '#ffffff');
        V.light(x + d * L / 2, y, L / 2 + 20, VGLOW, 0.5 * (1 - q));
        V.light(x, y, 30 * s, '#ffffff', 0.5 * (1 - q));
      } else {   // the air it went through, still ionized
        const f = Math.max(0, 1 - (t - 0.55) / 0.55);
        ctx.globalAlpha = f * 0.7;
        if (Math.floor(t * 20) % 3) vzap(ctx, x, y, x + d * L, y, t, { seed: e.seed + 3, w: 1, rough: 0.08, depth: 6, branches: 2, glow: 0.2, rate: 14 });
        ctx.globalAlpha = 1;
      }
    },
  };

  // ------------------------------------------------------------- Heaven's Thunder
  /** Behind everything: the storm boils over the sky, and the sky splits open. */
  const HEAVEN_SKY = {
    life: 4.2, layer: 'back',
    draw(e, ctx, ox, oy, A) {
      const t = e.t, f = Math.min(1, t / 0.5, (e.life - t) / 0.6), V0 = A.g.view || { width: 480, height: 270 }, W0 = V0.width, H0 = V0.height;
      ctx.globalAlpha = 0.72 * f; V.px(ctx, 0, 0, W0, H0, STORM[1]); ctx.globalAlpha = 1;
      if (V.hash(Math.floor(t * 12), 3) > 0.82) { ctx.globalAlpha = 0.22 * f; V.px(ctx, 0, 0, W0, 70, VIO[3]); ctx.globalAlpha = 1; }   // sheet lightning
      ctx.globalAlpha = f;
      for (let i = 0; i < 9; i++) { const cx = (((i * 61 + t * (i % 2 ? 10 : -7)) % (W0 + 80)) + W0 + 80) % (W0 + 80) - 40; V.cloud(ctx, cx, 36 + (i % 3) * 7, 78, 24, t, STORM, i + 1); }   // (below the letterbox)
      ctx.globalAlpha = 1;
      // the crack across the sky: it opens, widens until the judgement, then closes
      const open = V.clamp((t - 0.2) / 0.5, 0, 1) * f;
      if (open <= 0) return;
      const wide = t < 3.0 ? 1 + (t / 3.0) * 2.5 : Math.max(1, 3.5 - (t - 3.0) * 5), x0 = W0 * (0.5 - open * 0.55), x1 = W0 * (0.5 + open * 0.55);
      ctx.globalAlpha = 0.07 * open; ctx.fillStyle = VIO[4];
      for (let i = 0; i < 6; i++) {   // god light pouring out of it
        const bx = W0 * (0.14 + i * 0.15) + Math.sin(t * 0.8 + i) * 8, sp = 14 + (i % 3) * 6;
        ctx.beginPath(); ctx.moveTo(bx, 58); ctx.lineTo(bx + sp, 58); ctx.lineTo(bx + sp * 2.2 - 20 + i * 6, H0); ctx.lineTo(bx - sp * 0.6 - 20 + i * 6, H0); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
      V.bolt(ctx, V.boltPath(x0, 58, x1, 54, 7, 0.06, 6), GOLD, Math.round(wide), 0.4);
      V.light(W0 / 2, 56, 120 * open, GGLOW, 0.3 * open);
    },
  };
  /** The storm itself: a pillar of lightning sweeps the ground, branches striking off it... then judgement. */
  const HEAVEN = {
    life: 4.2,
    spawn(e, g, A) {
      const p = A.p;
      e.x0 = p.cx - e.dir * 200; e.x1 = p.cx + e.dir * 220; e.gy = p.feet; e.bt = 0; e.sc = 0; e.seed = seed();
      A.spawn(e, HEAVEN_SKY, {});
      A.sfx('rumble', { dur: 3.8 }); A.sfx('surge');
    },
    at(e, t) { return U.lerp(e.x0, e.x1, W.ease(V.clamp((t - 0.7) / 2.2, 0, 1))); },
    update(e, dt, g, A) {
      const p = A.p, t = e.t, top = A.top();
      if (t > 0.7 && t < 2.9) {
        const x = HEAVEN.at(e, t), gy = A.ground(x, e.gy - 40);
        e.x = x;
        A.tick(e, { x: x - 12, y: top, w: 24, h: gy - top }, 0.12, { mult: 0.5, kb: 0.15 });
        if (!e.on) { e.on = true; A.fx.flash('#ffffff', 0.4, 0.15); A.sfx('bolt'); A.sfx('crash'); }
        A.shake(2.2, 0.05);
        if (Math.random() < dt * 60) vsparks(A, x + A.rnd(-6, 6), gy - 2, 2, { speed: [80, 220], angle: -Math.PI / 2, spread: 2.6 });
        e.sc -= dt; if (e.sc <= 0) { e.sc = 0.06; A.fx.decal('scorch', x, gy, { w: 18, life: 6 }); }
        e.bt -= dt;
        if (e.bt <= 0) {   // branches strike off it
          e.bt = 0.16;
          const bx = x + (Math.random() < 0.5 ? -1 : 1) * A.rnd(30, 110);
          A.spawn(e, VSTRIKE, { x: bx, y: A.ground(bx, e.gy - 40) - 2, x0: x + A.rnd(-8, 8), y0: top + A.rnd(30, 70), mult: 0.35, r: 12, w: 1 });
        }
        A.sfx('zap', { minGap: 0.07 });
      }
      if (t > 3.0 && !e.judged) {   // JUDGEMENT
        e.judged = true; e.x = p.cx;
        A.fx.flash('#ffffff', 0.7, 0.3); A.fx.flash(VGLOW, 0.4, 0.9);
        A.fx.focus(p.cx, p.y, 0.5, VIO[4]);
        A.shake(12, 0.7); A.sfx('boom'); A.sfx('crash'); A.sfx('bolt');
        if (A.g.impact) A.g.impact(0.08);
        if (ERX.ElementSfx) ERX.ElementSfx.boom('lightning', 120, true, true);
        const hit = H.nearby(A, p.cx, p.y, 320);
        for (const o of hit) { A.damage(e, o.t, 2.6, 1.2); A.spawn(e, VSTRIKE, { x: o.c.x, y: A.ground(o.c.x, o.c.y) - 2, x0: o.c.x + A.rnd(-20, 20), y0: top, w: 5 }); }
        for (let i = -3; i <= 3; i++) { const bx = p.cx + i * 70 + A.rnd(-12, 12); A.spawn(e, VSTRIKE, { x: bx, y: A.ground(bx, e.gy - 40) - 2, x0: bx, y0: top, w: 3 }); }
        A.fx.ripple(p.cx, e.gy - 20, 220, 0.6, 2.5);
      }
      if (p.ultHold && t > 3.1) W.release(A);
    },
    draw(e, ctx, ox, oy, A) {
      const t = e.t;
      if (t < 0.55 || t > 3.05) return;
      const wx = HEAVEN.at(e, t), x = wx + ox, top = A.top() + oy, gy = A.ground(wx, e.gy - 40) + oy;
      if (t < 0.7) {   // it's coming: a thread of light reaches down
        vzap(ctx, x, top, x, top + (gy - top) * ((t - 0.55) / 0.15), t, { seed: e.seed, w: 1, branches: 1, glow: 0.3 });
        return;
      }
      const f = t < 2.9 ? 1 : Math.max(0, 1 - (t - 2.9) / 0.15);
      pillar(ctx, x, top, gy, 10 * f, VIO, t);
      ctx.globalAlpha = f;
      for (let i = 0; i < 2; i++) vzap(ctx, x + (i ? 8 : -8), top, x + (i ? -6 : 6), gy, t, { seed: e.seed + i, w: 1, rough: 0.12, branches: 2, glow: 0.3, rate: 26 });
      ctx.globalAlpha = 1;
      V.ellipse(ctx, x, gy - 1, 20 * f, 3, VIO[4]); V.ellipse(ctx, x, gy - 1, 11 * f, 2, '#ffffff');   // where it meets the ground
      V.light(x, gy - 10, 60, VGLOW, 0.7 * f); V.light(x, (top + gy) / 2, 50, VGLOW, 0.4 * f);
      A.fx.lamp(wx, gy - oy - 20, 160 * f, VGLOW, f);
    },
  };

  AW.lightning = {
    color: '#b06aff', up: '#ffd23a', status: 'shock', fx: 'sparks', crisp: true, ramp: VIO,
    block: ['Tesla Cage', 'shield'],
    icons: ['hammer', 'plasma', 'overcharge', 'net', 'railgun'],
    glyphs: { railgun: '........./..o....../.o#o...../o#w#wwwww/.o#o...../..o....../........./.x.x.x.x./.........' },
    // the look: violet arcs jumping from your hand to your head, your eyes lit
    look: {
      fx(ctx, F) {
        if (Math.floor(F.t * 7) % 3 === 0) { const a = F.at('handF'), b = F.at('headTop'); vzap(ctx, a.x, a.y, b.x + F.d * 2, b.y + 4, F.t, { seed: 5, w: 1, rough: 0.45, depth: 3, branches: 0, glow: 0.2 }); }
        const ey = F.at('eye'); V.px(ctx, ey.x, ey.y, 1, 1, VIO[4]); V.light(ey.x, ey.y, 6, VGLOW, 0.5);
      },
    },
    idle: {
      pose: OLD.idle ? OLD.idle.pose : (t) => W.IDLE.menace(t, { fist: true }),
      fx(ctx, F) {   // fists crackling, and now and then a gold arc snaps between them
        for (const hd of ['handF', 'handB']) {
          const q = F.at(hd), k = Math.floor(F.t * 16 + (hd === 'handF' ? 0 : 5));
          if (k % 3) { const a = V.hash(k, 1) * V.TAU; vzap(ctx, q.x, q.y, q.x + Math.cos(a) * 5, q.y + Math.sin(a) * 5, F.t, { seed: k, w: 1, rough: 0.5, depth: 2, branches: 0, glow: 0.2 }); }
          V.light(q.x, q.y, 6, VGLOW, 0.4);
        }
        if (Math.floor(F.t * 3) % 4 === 0) { const a = F.at('handF'), b = F.at('handB'); gzap(ctx, a.x, a.y, b.x, b.y, F.t, { seed: 9, w: 1, rough: 0.4, depth: 3, branches: 0, glow: 0.2 }); }
      },
    },
    run: {
      pose: OLD.run ? OLD.run.pose : (ph) => W.RUN.dart(ph),
      back(ctx, F) { for (let k = 0; k < 2; k++) { const y = F.y - 9 - k * 7; vzap(ctx, F.x - F.d * 4, y, F.x - F.d * (20 + k * 6), y + (k ? 3 : -2), F.t, { seed: 3 + k, w: 1, rough: 0.35, depth: 3, branches: 0, glow: 0.25, rate: 18 }); } },
      step(A, p, dt) { if (W.every(p, 'vspark', 0.05, dt)) vsparks(A, p.cx - p.facing * 6, p.y + A.rnd(4, p.h), 1, { speed: [30, 80], angle: p.facing > 0 ? Math.PI : 0, spread: 0.8 }); },
    },
    dash: {
      name: 'Flash Bolt', style: 'blink', dmg: 14, life: 1.3,
      update(e, dt, g, A) {
        if (H.dashing(e, A)) {
          H.dashBody(e, A, { kb: 0.6 });
          const q = H.end(e);
          if (Math.random() < 0.7) vsparks(A, q.x - A.p.facing * 4, q.y + A.rnd(-6, 6), 1, { speed: [30, 90] });
          return;
        }
        if (!e.done) {   // thunder where you land
          e.done = true; e.seed = seed();
          const q = H.end(e);
          A.spawn(e, VSTRIKE, { x: q.x, y: q.f - 2, mult: 0.5, r: 22, w: 2, kb: 1, shake: 2.5 });
          A.fx.emit('ringp', q.x, q.y, { size: 3, grow: 22, col: GOLD[4], life: 0.25, lifeJit: 0 });
        }
        if (e.pts.length > 1 && H.since(e) < 1.0) { const sp = H.span(e); A.tick(e, { x: sp.x0, y: e.pts[0].y - 8, w: Math.max(4, sp.x1 - sp.x0), h: 16 }, 0.3, { mult: 0.3, kb: 0.1 }); }
      },
      draw(e, ctx, ox, oy) {   // the line you left in the air, still crackling
        if (!e.pts || e.pts.length < 2) return;
        const a = e.pts[0], b = H.end(e), f = e.over ? Math.max(0, 1 - H.since(e) / 1.0) : 1;
        if (f <= 0 || Math.abs(b.x - a.x) < 3) return;
        ctx.globalAlpha = f;
        vzap(ctx, a.x + ox, a.y + oy, b.x + ox, b.y + oy, e.t, { seed: e.seed || 3, w: e.over ? 1 : 3, rough: 0.12, branches: e.over ? 1 : 3, glow: 0.4, rate: e.over ? 14 : 30 });
        ctx.globalAlpha = 1;
        for (const q of [a, b]) { V.disc(ctx, q.x + ox, q.y + oy, 1.5, GOLD[3]); V.light(q.x + ox, q.y + oy, 8, GGLOW, 0.4 * f); }
      },
    },
    guard: {
      name: 'Tesla Cage', sound: 'zap',
      draw(ctx, G) {
        const { x, bot, h, t, up } = G, hh = h + (up ? 6 : 0), top = bot - hh, N = [[x - 3, top], [x + 3, top + 2], [x + 3, bot - 1], [x - 3, bot - 3]];
        for (let i = 0; i < 4; i++) { const a = N[i], b = N[(i + 1) % 4]; vzap(ctx, a[0], a[1], b[0], b[1], t + i * 0.1, { seed: i + 1, w: 1, rough: 0.4, depth: 3, branches: 0, glow: 0.25, rate: 20 }); }
        if (Math.floor(t * 18) % 2) { vzap(ctx, N[0][0], N[0][1], N[2][0], N[2][1], t, { seed: 7, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0.2 }); vzap(ctx, N[1][0], N[1][1], N[3][0], N[3][1], t, { seed: 8, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0.2 }); }
        for (const n of N) { V.disc(ctx, n[0], n[1], 1.5, GOLD[3]); V.px(ctx, n[0], n[1], 1, 1, '#ffffff'); }
        V.light(x, bot - hh / 2, 22, VGLOW, 0.45);
      },
      hit(g, x, y, d) {
        V.burst(g, 'spark', x, y, 18, { speed: [80, 220], angle: d > 0 ? 0 : Math.PI, spread: 2.4, R: VIO_SPARK, glow: 2, life: [0.15, 0.35] });
        V.burst(g, 'arc', x, y, 3, { speed: [10, 30], R: VIO_SPARK, glow: 3, size: 4, life: 0.15 });
      },
    },
    m1: ST_M1,
    s: [HAMMER, SPEAR, AVATAR, NET, RAIL],
    ult: {
      name: "Heaven's Thunder", dmg: 20,
      desc: 'The storm boils over the sky and the sky splits open. A pillar of lightning sweeps the ground, branches striking off it... then judgement falls on every enemy at once.',
      charge: {
        pose: OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', lift: 6,
        draw(ctx, x, y, k, t, A) {
          const cy = y - 50, f = A.p.facing;
          ctx.globalAlpha = Math.min(1, k * 2);
          V.cloud(ctx, x, cy, 30 + k * 50, 10 + k * 8, t, STORM, 5);
          ctx.globalAlpha = 1;
          V.rune(ctx, x, y - 14, 12 + k * 6, t * 2, GOLD[3], VIO[4], 3, 1);   // a gold sigil behind you
          const n = Math.floor(t * 14);
          if (k > 0.45 && n % 2) vzap(ctx, x + (V.hash(n, 1) - 0.5) * 40 * k, cy + 6, x + f * 5, y - 26, t, { seed: n, w: 1, rough: 0.3, depth: 4, branches: 1, glow: 0.35 });
          V.light(x, cy, 30 + k * 30, VGLOW, 0.3 + k * 0.2);
        },
      },
      run(A, e0) {
        W.hold(A, OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', 6, 3.3);
        A.spawn(e0, HEAVEN, {});
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      vsparks(A, x, y, sp ? 3 : 5 + Math.min(8, Math.round(dmg / 4)));
      if (!sp) A.fx.emit('arc', x, y, { size: 5, R: VIO_SPARK, glow: 3, life: 0.15 });
      A.spawn(e, V_HIT, { x, y, r: 4 + Math.min(9, dmg / 5), dmg: 0 });
    },
    /** Every third awakened punch: a crack of gold (the sky bolt does the rest). */
    finish(A, e, x, y) { A.spawn(e, V_RING, { x, y, size: 14 * (e.up ? 1.4 : 1) }); },
    passive: {
      // STORMCLOUD: a storm cloud follows you; every 1.8 s it strikes the nearest enemy, and every hit you land charges it
      init(m) { m.cd = 1.8; m.flick = 0; },
      update(m, A, dt) {
        m.flick = Math.max(0, (m.flick || 0) - dt);
        m.cd = (m.cd === undefined ? 1.8 : m.cd) - dt;
        if (m.cd > 0) return;
        const p = A.p, g = A.g, el = g.element && g.element(), tg = el ? A.near(p.cx, p.y + 10, 150) : null;
        if (!tg) { m.cd = 0.25; return; }   // (it waits, growling, until something comes near)
        m.cd = 1.8; m.flick = 0.15;
        const c = A.center(tg), cx = p.cx, cy = p.feet - 38;
        const base = { pal: ERX.Abilities.palette(el, AW.lightning, false), dmg: 9 * (1 + 0.06 * ((p.level || 1) - 1)), status: 'shock', potency: 0, up: false, isUlt: false, isAwk: true, el: el.id, crisp: true, dir: p.facing, x: cx, y: cy };
        A.spawn(base, VSTRIKE, { x: c.x, y: c.y, x0: cx, y0: cy, mult: 1, r: 10, w: 2, kb: 0.3, cloud: true });
      },
      onHit(m, A, tg, dmg, e, sp) { if (!sp && !e.cloud) m.cd = Math.max(0.15, (m.cd === undefined ? 1.8 : m.cd) - 0.12); },
      draw(ctx, F) {
        const m = F.m, x = F.x + Math.sin(F.t * 1.3) * 3, y = F.y - 42 + Math.sin(F.t * 2.1) * 1.5, ch = 1 - V.clamp((m.cd === undefined ? 1.8 : m.cd) / 1.8, 0, 1);
        V.cloud(ctx, x, y, 24, 9, F.t, STORM, 3);
        if (m.flick > 0 || V.hash(Math.floor(F.t * 10), 2) > 0.93) { vzap(ctx, x - 7, y, x + 6, y + 2, F.t, { seed: 4, w: 1, rough: 0.5, depth: 3, branches: 0, glow: 0.3 }); V.light(x, y, 22, VGLOW, 0.5); }
        for (let i = 0; i < Math.round(ch * 4); i++) { const a = F.t * 3 + i * 1.57; V.px(ctx, x + Math.cos(a) * 7, y + 1 + Math.sin(a) * 2, 1, 1, i % 2 ? VIO[4] : GOLD[4]); }   // charging
        V.light(x, y, 14, VGLOW, 0.15 + 0.25 * ch);
      },
    },
  };
})(window.ERX = window.ERX || {});
