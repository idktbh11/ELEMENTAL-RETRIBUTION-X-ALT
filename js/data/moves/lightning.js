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
})(window.ERX = window.ERX || {});
