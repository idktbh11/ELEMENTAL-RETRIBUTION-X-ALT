/*
 * WIND: the whole moveset (format: js/data/kits/_kit.js), drawn with the VFX toolkit (js/render/vfx.js).
 *
 * The mechanic: JUGGLE. Wind throws things into the air, and anything that's off the ground takes more damage
 * from you and gets bounced back up by every hit. Keep an enemy up for five hits and the wind SLAMS it into the
 * floor, and the crash knocks everything around it up too.
 *
 *   M1    Wind Slash      two flying blades of air, then a tall one that throws them up
 *   M1+   Wind Lasso      a loop of wind flies out, snares whoever it finds and flings them up and over to you
 *   S1    Great Fan       a giant war fan snaps open and sweeps everything in front of you off its feet
 *   S2    Twister         a tornado wanders off ahead, carrying whatever it catches round and round, then throws it
 *   S3    Windmill        a four-bladed pinwheel flies out, hangs there shredding, then whirls back to your hand
 *   S4    Updraft         columns of rising air burst out under three enemies and hold them up there (ride them!)
 *   S5    Skydancer       leap from enemy to enemy on the wind, one cut each
 *   ULT   Divine Tempest  two tornadoes sweep in from both sides and become one; then six sky blades cut it apart
 *   DASH+ Jet Stream      punch through the air, leaving rings of wind and a current that sweeps things along
 *   BLOCK Wind Barrier    a whirling ball of wind with leaves caught in it
 */
(function (ERX) {
  'use strict';

  const K = ERX.Kits, H = ERX.KitHelp, V = ERX.VFX, U = ERX.U;
  const Phys = () => ERX.GameEngine.Physics;

  // ------------------------------------------------------------------ colours
  const WIND = ['#0e2a3a', '#2a6a88', '#5ab0d0', '#9ae8ff', '#d8f8ff', '#ffffff'];   // deep sky -> white
  const WSPARK = ['#5ab0d0', '#9ae8ff', '#d8f8ff', '#ffffff'];
  const DUST = ['#5a7a88', '#8ab0bc', '#c8e4ea'];
  const LEAF = ['#4a8a3a', '#8ac84a', '#d8e86a'];      // the leaves it picks up
  const GLOW = '#9ae8ff';

  const leaves = (A, x, y, n, o) => A.fx.burst('leaf', x, y, n, Object.assign({ speed: [40, 130], col: LEAF, life: [0.7, 1.4], size: 2 }, o));
  const gusts = (A, x, y, n, o) => A.fx.burst('streak', x, y, n, Object.assign({ speed: [90, 220], R: WSPARK, size: [7, 13], life: [0.15, 0.35] }, o));
  const dust = (A, x, gy, n, o) => A.fx.burst('puff', x, gy - 2, n, Object.assign({ speed: [20, 90], angle: -Math.PI / 2, spread: 2.8, R: DUST, size: [1, 3], grow: 4, life: [0.3, 0.6], a: 0.55 }, o));
  const airborne = (t) => !t.immovable && (t.flying || t.onGround === false);
  /** Pull a target toward (x, y), weightless (carried by the wind). */
  function carry(A, t, x, y, rate, dt) {
    if (t.immovable || t.tutorial || t.dead) return;
    const c = A.center(t), q = Math.min(1, dt * rate);
    H.shove(A, t, (x - c.x) * q, (y - c.y) * q);
    t.vy = -15; t.onGround = false;   // (gravity: 900 px/s2, so this just about floats)
  }

  // ------------------------------------------------------------ the mechanic
  /** The fifth hit in the air: the wind drives them into the floor. */
  const SLAM = {
    life: 1.2,
    spawn(e, g, A) { A.sfx('whoosh'); e.tr = []; },
    update(e, dt, g, A) {
      if (e.down) return;
      const t = e.tg, c = A.center(t);
      if (!t.dead) { e.x = c.x; e.y = c.y; }
      e.tr.unshift(e.y); if (e.tr.length > 9) e.tr.length = 9;
      const stuck = t.dead || t.immovable || t.flying;
      if (!stuck) t.vy = 480;
      if (!stuck && !(t.onGround && e.t > 0.05) && e.t < 0.5) return;
      e.down = e.t; e.life = e.t + 0.45; e.gy = A.ground(e.x, e.y); e.seed = Math.random() * 9;
      A.hitR(e, e.x, e.gy - 10, 36, { mult: 1.3, kb: 0.9 });
      A.fx.ripple(e.x, e.gy - 6, 64, 0.35, 1.3); A.shake(4, 0.18);
      A.sfx('crash', { minGap: 0.1 }); A.sfx('shockwave', { minGap: 0.1 });
      dust(A, e.x, e.gy, 16, { speed: [50, 160], spread: 3 }); gusts(A, e.x, e.gy - 4, 10, { angle: -Math.PI / 2, spread: 3 });
      A.fx.decal('crack', e.x, e.gy, { w: 26, life: 3, col: '#1a2a34' });
      g.floatText(e.x, e.gy - 34, 'SLAM!', '#d8f8ff');
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox;
      if (!e.down) {   // a cone of wind pressing down on them
        for (let i = 0; i < e.tr.length; i++) { ctx.globalAlpha = 1 - i / 9; V.crescent(ctx, x, e.tr[i] + oy - 6, 15 - i, Math.PI / 2, 4, WIND, 1); }
        ctx.globalAlpha = 1;
        V.light(x, e.y + oy, 24, GLOW, 0.4);
        return;
      }
      const k = Math.min(1, (e.t - e.down) / 0.42), gy = e.gy + oy;
      ctx.globalAlpha = 1 - k;
      V.ring(ctx, x, gy - 1, 8 + k * 40, WIND[5], 2, 0.28); V.ring(ctx, x, gy - 1, 4 + k * 28, WIND[3], 1, 0.28);
      ctx.globalAlpha = 1;
      for (const d of [-1, 1]) V.curl(ctx, x + d * 6, gy - 3, 26, 7, d, k, WIND[4]);
      V.light(x, gy - 6, 40, GLOW, 0.5 * (1 - k));
    },
  };

  // ------------------------------------------------------------ shared effects
  /** Where wind hits: a quick cut and a puff. */
  const CUT = {
    life: 0.16,
    spawn(e) { e.a = Math.random() * Math.PI; },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, L = e.r * 1.6, c = Math.cos(e.a) * L, s = Math.sin(e.a) * L;
      V.stroke(ctx, x - c, y - s, x + c, y + s, 1.6, WIND, 0.3 + k * 0.7);
      V.light(x, y, e.r * 2, GLOW, 0.4 * (1 - k));
    },
  };
  /** A blade of air that flies (the M1): e.r how big, e.vx, e.tilt, e.w how thick. */
  const BLADE = {
    life: 0.5,
    spawn(e) { e.tr = []; },
    update(e, dt, g, A) {
      e.x += e.vx * dt;
      e.tr.unshift(e.x); if (e.tr.length > 5) e.tr.length = 5;
      A.hit(e, { x: e.x - 7, y: e.y - e.r * 0.85, w: 14, h: e.r * 1.7 }, { dir: e.dir, kb: e.kb || 0.6, mult: e.mult || 1 });
      if (Math.random() < dt * 22) A.fx.emit('leaf', e.x - e.dir * 6, e.y + A.rnd(-e.r, e.r) * 0.7, { vx: e.vx * 0.3, vy: A.rnd(-20, 10), col: LEAF[(Math.random() * 3) | 0], life: 0.7 });
      if (A.solid(e.x + e.dir * 4, e.y)) { e.dead = true; dust(A, e.x, e.y, 6, { spread: 6.28 }); gusts(A, e.x, e.y, 5); }
    },
    draw(e, ctx, ox, oy, A) {
      const y = e.y + oy, a = (e.dir > 0 ? 0 : Math.PI) + e.dir * (e.tilt || 0), f = A.fade(e, 0.02, 0.14), cx = (x) => x + ox - Math.cos(a) * e.r * 0.8, cy = y - Math.sin(a) * e.r * 0.8;
      for (let i = e.tr.length - 1; i > 0; i -= 2) { ctx.globalAlpha = f * 0.28 * (1 - i / 6); V.crescent(ctx, cx(e.tr[i]), cy, e.r, a, e.w * 0.7, WIND, 1); }
      ctx.globalAlpha = f;
      V.crescent(ctx, cx(e.x), cy, e.r, a, e.w, WIND, 1.1);
      ctx.globalAlpha = 1;
      V.light(e.x + ox, y, e.r * 1.3, GLOW, 0.4 * f);
    },
  };

  // ---------------------------------------------------------------- the moves
  const M1 = {
    name: 'Wind Slash', dmg: 8, cd: 0.34, kind: 'custom', life: 0.24,
    desc: 'Swing, and a blade of air flies off your hand. Every third one is as tall as a door and throws whatever it hits into the air.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_windStep', 0.8);
      H.at(e, A, 4, 0);
      const s = H.sc(e), big = e.step === 2;
      if (big) { e.life = 0.3; A.p.ab.cd.m1 = 0.46; }
      A.spawn(e, BLADE, { x: e.x + e.dir * 12, y: e.y - (big ? 5 : 0), r: (big ? 21 : 13) * s, w: (big ? 7 : 4.5) * s, vx: e.dir * (big ? 290 : 340), tilt: e.step === 0 ? 0.3 : e.step === 1 ? -0.3 : 0, mult: big ? 1.5 : 1, kb: big ? 1 : 0.6, life: big ? 0.6 : 0.45 });
      A.sfx('swing'); if (big) A.sfx('whoosh', { minGap: 0.1 });
    },
    update(e, dt, g, A) { H.at(e, A, 4, 0); },
    draw(e, ctx, ox, oy) {   // the swing itself
      const x = e.x + ox, y = e.y + oy, d = e.dir, k = H.k(e), s = H.sc(e), flip = (a) => (d > 0 ? a : Math.PI - a);
      if (e.step === 2) { V.slash(ctx, x, y, 26 * s, flip(1.5), flip(-1.7), 6 * s, WIND, k); V.curl(ctx, x - d * 4, y + 12, 18 * s, 5, d, k, WIND[4]); }
      else V.slash(ctx, x, y, 19 * s, flip(e.step ? 1.3 : -1.5), flip(e.step ? -1.3 : 1.1), 4 * s, WIND, k);
    },
  };

  const M1UP = {
    name: 'Wind Lasso', dmg: 15, cd: 0.6, kind: 'custom', life: 0.8,
    desc: 'Throw out a loop of wind. It drops over whoever it finds, pulls tight, and flings them up and back to you. Yeehaw.',
    spawn(e, g, A) { H.at(e, A, 8, -3); e.lx = e.x; e.ly = e.y; e.held = null; e.phase = 0; A.sfx('whoosh'); },
    update(e, dt, g, A) {
      const p = A.p, s = H.sc(e), hx = p.cx + e.dir * 8, hy = p.y + 7;
      e.x = hx; e.y = hy;
      if (e.phase === 0) {
        const q = Math.min(1, e.t / 0.22);
        e.lx = hx + e.dir * 96 * s * Math.sin(q * Math.PI * 0.5); e.ly = hy - Math.sin(q * Math.PI) * 16;
        const t = A.targets().find((o) => Phys().rectsOverlap(o.box, { x: e.lx - 11, y: e.ly - 14, w: 22, h: 30 }));
        if (t) { e.held = t; e.phase = 1; e.pt = e.t; A.damage(e, t, 0.5, 0); A.sfx('orbHum'); }
        else if (q >= 1 || A.solid(e.lx, e.ly)) { e.phase = 2; e.pt = e.t; }
        return;
      }
      const q = Math.min(1, (e.t - e.pt) / (e.phase === 1 ? 0.3 : 0.2));
      if (e.phase === 1) {
        const c = A.center(e.held);
        if (q < 1 && !e.held.dead) { carry(A, e.held, hx + e.dir * 24, hy - 22 * Math.sin(q * Math.PI), 11, dt); e.lx = c.x; e.ly = c.y; return; }
        if (!e.flung) {
          e.flung = true;
          if (!e.held.dead) { A.damage(e, e.held, 0.9, 0); H.launch(e.held, 300); }
          gusts(A, c.x, c.y, 12); leaves(A, c.x, c.y, 8, { angle: -Math.PI / 2, spread: 2 }); A.sfx('swing'); A.fx.ripple(c.x, c.y, 34, 0.25, 0.8);
          e.phase = 2; e.pt = e.t;
        }
      } else { e.lx = U.lerp(e.lx, hx, q); e.ly = U.lerp(e.ly, hy, q); if (q >= 1) e.dead = true; }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, lx = e.lx + ox, ly = e.ly + oy, tight = e.phase === 1, r = tight ? 10 : 12 * H.sc(e), L = Math.max(1, Math.hypot(lx - x, ly - y));
      for (let k = 0; k < 2; k++) {   // two strands twisting round each other
        ctx.fillStyle = WIND[k ? 5 : 3];
        for (let i = 0; i < L; i++) { const q = i / L, w = Math.sin(q * Math.PI) * Math.sin(i * 0.28 - e.t * 34 + k * Math.PI) * 2.4; ctx.fillRect(Math.round(x + (lx - x) * q), Math.round(y + (ly - y) * q + w - Math.sin(q * Math.PI) * 4), 2, 1); }
      }
      for (let k = 0; k < 3; k++) V.ring(ctx, lx, ly + (k - 1) * (tight ? 5 : 2), r - k, WIND[5 - k], 1, 0.35 + 0.1 * Math.sin(e.t * 22 + k * 2));
      for (let i = 0; i < 4; i++) { const a = e.t * 20 + i * 1.57; V.px(ctx, lx + Math.cos(a) * (r + 2), ly + Math.sin(a) * (r + 2) * 0.4, 3, 1, '#ffffff'); }
      V.light(lx, ly, 20, GLOW, 0.45);
    },
  };

  /** The fan, opened `open` (0..1): paper panels between ribs, a swirl painted on it. Its pivot is the middle of the left edge. */
  const FAN_R = 46;
  function fan(open) {
    const st = Math.round(open * 10);
    return V.pic('warfan' + st, FAN_R + 4, FAN_R * 2 + 4, (c) => {
      const span = Math.max(0.12, (st / 10) * 1.18), py = FAN_R + 2, n = 9;
      for (let a = -span; a <= span; a += 0.8 / FAN_R) {
        const u = ((a + span) / (span * 2)) * (n - 1), panel = Math.floor(u), f = u - panel;
        for (let r = 5; r < FAN_R; r++) {
          const edge = r > FAN_R - 3 + (Math.abs(f - 0.5) * 3 - 1), x = 2 + Math.cos(a) * r, y = py + Math.sin(a) * r;
          if (edge) continue;
          let col = r < 15 ? null : r > FAN_R - 8 ? '#ffffff' : r > FAN_R - 11 ? '#2a6a88' : f < 0.5 ? '#9ae8ff' : '#6ac4e0';
          if (f < 0.1 || f > 0.93) col = r > 15 ? '#d8f8ff' : '#6a3a2a';
          if (f < 0.1 && r <= 15) col = '#a8623a';
          if (col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
        }
      }
      if (st > 6) {   // the swirl painted across it
        for (let i = 0; i < 70; i++) { const q = i / 70, a = q * 8.5, r = 1 + q * 9; c.fillStyle = '#ffffff'; c.fillRect(Math.round(2 + 27 + Math.cos(a) * r), Math.round(py + Math.sin(a) * r), 2, 1); }
        for (const sg of [-1, 1]) for (let i = 0; i < 26; i++) { const a = sg * (0.5 + i * 0.016), r = 27 + Math.sin(i * 0.4) * 1.5; c.fillStyle = '#ffffff'; c.fillRect(Math.round(2 + Math.cos(a) * r), Math.round(py + Math.sin(a) * r), 1, 1); }
      }
      c.fillStyle = '#ffd34d'; c.fillRect(1, py - 1, 3, 3); c.fillStyle = '#c8283a'; c.fillRect(0, py + 2, 2, 6);
    });
  }
  const FAN = {
    name: 'Great Fan', dmg: 17, cd: 6, mp: 6, kind: 'custom', life: 0.75,
    desc: 'A giant war fan snaps open in your hand and sweeps down. Everything in front of you leaves. In a hurry. Into the air.',
    spawn(e, g, A) { H.at(e, A, 4, -2); A.sfx('cloth', { minGap: 0.1 }); A.sfx('swing'); e.seed = Math.random() * 99; },
    update(e, dt, g, A) {
      if (e.t < 0.3) H.at(e, A, 4, -2);
      if (e.t > 0.2 && !e.blown) {
        e.blown = true;
        const s = H.sc(e), L = 118 * s;
        A.hit(e, { x: e.dir > 0 ? e.x - 6 : e.x - L + 6, y: e.y - 44 * s, w: L, h: 66 * s }, { kb: 2.6, dir: e.dir, onHit: (t) => { H.launch(t, 250); } });
        A.sfx('whoosh'); A.shake(3.5, 0.2); A.fx.ripple(e.x + e.dir * 40, e.y, 90, 0.4, 1.4);
        const a = e.dir > 0 ? 0 : Math.PI;
        gusts(A, e.x + e.dir * 22, e.y - 4, 22, { angle: a, spread: 1.1, speed: [160, 380], jitter: 14, life: [0.2, 0.45] });
        leaves(A, e.x + e.dir * 20, e.y, 14, { angle: a, spread: 1.2, speed: [90, 260], jitter: 12 });
        dust(A, e.x + e.dir * 26, H.floor(A, e.x), 12, { angle: a - e.dir * 0.4, spread: 0.8, speed: [60, 220] });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, t = e.t, x = e.x + ox, y = e.y + oy;
      const open = U.clamp(t / 0.1, 0, 1), sw = t < 0.12 ? 0 : U.clamp((t - 0.12) / 0.12, 0, 1), ease = sw * sw * (3 - 2 * sw), f = U.clamp((0.6 - t) / 0.16, 0, 1);
      const a = -1.15 + ease * 1.5;
      for (let i = 0; i < 7; i++) {   // the gale it throws
        const k = (t - 0.17 - i * 0.022) / 0.5;
        if (k > 0 && k < 1) V.curl(ctx, x + d * (20 + (i % 3) * 9), y - 34 * s + i * 10 * s, (44 + ((i * 17) % 38)) * s, (5 + (i % 3) * 2) * s, d, k, WIND[3 + (i % 3)], i % 2 ? 1 : -1);
      }
      if (f > 0) {
        ctx.globalAlpha = f;
        if (sw > 0.05 && sw < 1) { ctx.globalAlpha = 0.35; V.put(ctx, fan(open), x, y, { ax: 0.04, ang: d * (a - 0.35), flip: d < 0, sc: s }); ctx.globalAlpha = f; }
        V.put(ctx, fan(open), x, y, { ax: 0.04, ang: d * a, flip: d < 0, sc: s });
        ctx.globalAlpha = 1;
      }
      V.light(x + d * 24, y, 44 * s, GLOW, 0.4 * f);
    },
  };

  const TWISTER = {
    name: 'Twister', dmg: 4, cd: 8, mp: 8, kind: 'custom', life: 3.2,
    desc: 'A tornado wanders off ahead of you. Whatever it catches goes round and round and up... and when it blows out, everything gets thrown.',
    spawn(e, g, A) { H.at(e, A, 30, 0); e.gy = H.floor(A, e.x); e.in = []; A.sfx('whoosh'); A.sfx('rumble', { dur: 1.2 }); },
    update(e, dt, g, A) {
      const s = H.sc(e), nx = e.x + e.dir * 72 * dt;
      if (!A.solid(nx + e.dir * 8, e.gy - 10)) e.x = nx;
      e.gy = A.ground(e.x, e.gy - 20); e.y = e.gy - 30;
      if (e.t < e.life - 0.35) {
        for (const t of A.targets()) {
          if (t.immovable || t.tutorial || e.in.some((o) => o.t === t) || e.in.length >= 6) continue;
          const c = A.center(t);
          if (Math.abs(c.x - e.x) < 34 * s && c.y > e.gy - 90 * s && c.y < e.gy + 6) e.in.push({ t, a: c.x < e.x ? Math.PI : 0, h: 18 });
        }
        for (const o of e.in) { o.a += dt * 7; o.h = Math.min((44 + (o.t.uid % 4) * 9) * s, o.h + dt * 70); carry(A, o.t, e.x + Math.cos(o.a) * (6 + o.h * 0.24) , e.gy - o.h, 16, dt); }
        A.tick(e, { x: e.x - 20 * s, y: e.gy - 84 * s, w: 40 * s, h: 84 * s }, 0.3, { kb: 0 });
      } else if (!e.out) {   // it blows out: everything goes flying
        e.out = true; e.hit.clear();
        A.hit(e, { x: e.x - 34 * s, y: e.gy - 90 * s, w: 68 * s, h: 90 * s }, { mult: 3, kb: 2, onHit: (t) => H.launch(t, 300) });
        gusts(A, e.x, e.gy - 40, 26, { speed: [120, 320] }); leaves(A, e.x, e.gy - 40, 16, { speed: [80, 220] }); A.sfx('whoosh'); A.shake(3, 0.2); A.fx.ripple(e.x, e.gy - 40, 80, 0.35, 1.2);
      }
      if (Math.random() < dt * 24) dust(A, e.x + A.rnd(-10, 10), e.gy, 1, { speed: [20, 70] });
      if (Math.random() < dt * 8) leaves(A, e.x, e.gy - A.rnd(8, 60), 1);
    },
    draw(e, ctx, ox, oy, A) {
      const s = H.sc(e), x = e.x + ox, gy = e.gy + oy, g0 = Math.min(1, e.t / 0.35), out = e.out ? Math.max(0, (e.life - e.t) / 0.35) : 1;
      ctx.globalAlpha = out;
      V.funnel(ctx, x, gy, Math.round(84 * s * g0), 3 * s, (21 + (1 - out) * 24) * s * g0, e.t, WIND, { a: 0.42 });
      for (let i = 0; i < 7; i++) {   // leaves and bits of floor going round with it
        const a = e.t * (6 + (i % 3)) + i * 1.9, h = ((i * 13 + e.t * 22) % 76) * s * g0, r = (6 + h * 0.3) , z = Math.sin(a);
        V.px(ctx, x + Math.cos(a) * r, gy - h - 3, z > 0 ? 3 : 2, z > 0 ? 2 : 1, i % 2 ? LEAF[i % 3] : DUST[1]);
      }
      ctx.globalAlpha = out * 0.7;
      for (let i = 0; i < 2; i++) { const q = (e.t * 1.6 + i * 0.5) % 1; V.ring(ctx, x, gy - 1, (6 + q * 18) * s, WIND[4], 1, 0.25); }
      ctx.globalAlpha = 1;
      V.light(x, gy - 40 * s, 42 * s, GLOW, 0.25 * out);
    },
  };

  const MILL = {
    name: 'Windmill', dmg: 7, cd: 5.5, mp: 5, kind: 'custom', life: 2.2,
    desc: 'Throw a pinwheel made of four blades of wind. It hangs in the air shredding whatever is there, then whirls back to your hand (through them, again).',
    spawn(e, g, A) { H.at(e, A, 12, -3); e.sp = 0; e.vx = e.dir * 330; e.back = false; e.tr = []; A.sfx('swing'); A.sfx('whoosh'); },
    update(e, dt, g, A) {
      const s = H.sc(e), p = A.p;
      e.sp += dt * (e.back ? 26 : 20);
      if (!e.back) {
        e.vx *= Math.exp(-2.9 * dt);
        if (!A.solid(e.x + Math.sign(e.vx) * 12, e.y)) e.x += e.vx * dt; else e.vx = 0;
        for (const t of A.targets()) { const c = A.center(t); if (airborne(t) && Math.hypot(c.x - e.x, c.y - e.y) < 34 * s) carry(A, t, e.x, e.y, 3, dt); }   // it holds what's in the air
        if (e.t > 1.15) { e.back = true; e.hitT.clear(); A.sfx('whoosh'); }
      } else {
        const dx = p.cx - e.x, dy = p.y + 8 - e.y, L = Math.hypot(dx, dy) || 1, v = Math.min(430, 90 + (e.t - 1.15) * 900);
        e.x += (dx / L) * Math.min(L, v * dt); e.y += (dy / L) * Math.min(L, v * dt);
        if (L < 12) { e.dead = true; gusts(A, p.cx, p.y + 8, 6); A.sfx('swing', { minGap: 0.05 }); }
      }
      e.tr.unshift(e.x, e.y); if (e.tr.length > 14) e.tr.length = 14;
      A.tickR(e, e.x, e.y, 19 * s, 0.17, { mult: 0.62, kb: 0.15 });
      if (Math.random() < dt * 20) gusts(A, e.x, e.y, 1, { speed: [60, 140] });
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), x = e.x + ox, y = e.y + oy, g0 = Math.min(1, e.t / 0.12), r = 11 * s * g0;
      for (let i = 4; i < e.tr.length; i += 4) { ctx.globalAlpha = 0.2; V.ring(ctx, e.tr[i] + ox, e.tr[i + 1] + oy, r * 1.4, WIND[3], 1); }
      ctx.globalAlpha = 0.3; V.disc(ctx, x, y, r * 1.6, WIND[2]); ctx.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {   // four sails
        const a = e.sp + i * Math.PI / 2;
        V.crescent(ctx, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.95, a + 1.1, 5 * s, WIND, 1.25);
      }
      V.ring(ctx, x, y, r * 1.8, WIND[4], 1);
      V.disc(ctx, x, y, 2.4 * s, WIND[5]); V.ring(ctx, x, y, 4 * s, WIND[1], 1);
      V.light(x, y, 30 * s, GLOW, 0.45);
    },
  };

  /** One column of rising air: it bursts up under somebody and holds them there. */
  const THERMAL = {
    life: 1.9,
    spawn(e, g, A) { e.seed = Math.random() * 9; },
    update(e, dt, g, A) {
      const t = e.t - e.delay, s = H.sc(e), p = A.p, w = 13 * s;
      if (t < 0.16) return;
      if (!e.up0) {
        e.up0 = true;
        A.hit(e, { x: e.x - w, y: e.gy - 78 * s, w: w * 2, h: 78 * s }, { kb: 0, onHit: (o) => H.launch(o, 320) });
        A.sfx('whoosh', { minGap: 0.06 }); dust(A, e.x, e.gy, 12, { speed: [40, 130], spread: 3 }); leaves(A, e.x, e.gy - 6, 7, { angle: -Math.PI / 2, spread: 0.7, speed: [120, 260] }); A.shake(1.5, 0.1);
      }
      if (e.t > e.life - 0.25) return;
      for (const o of A.targets()) { const c = A.center(o); if (Math.abs(c.x - e.x) < w + 4 && c.y > e.gy - 84 * s && t > 0.35) carry(A, o, e.x, e.gy - (48 + Math.sin(e.t * 4 + e.seed) * 5) * s, 5, dt); }
      A.tick(e, { x: e.x - w, y: e.gy - 78 * s, w: w * 2, h: 78 * s }, 0.35, { mult: 0.2, kb: 0 });
      if (Math.abs(p.cx - e.x) < w && p.feet > e.gy - 70 * s && p.feet < e.gy - 1 && p.vy > -190) p.vy -= 1900 * dt;   // (jump in: it carries you as well)
      if (Math.random() < dt * 14) gusts(A, e.x + A.rnd(-w, w) * 0.8, e.gy - A.rnd(0, 20), 1, { angle: -Math.PI / 2, spread: 0.1, speed: [160, 280] });
    },
    draw(e, ctx, ox, oy) {
      const t = e.t - e.delay, s = H.sc(e), x = e.x + ox, gy = e.gy + oy, w = 12 * s;
      if (t < 0) return;
      if (t < 0.16) { const k = t / 0.16; for (let i = 0; i < 2; i++) V.ring(ctx, x, gy - 1, w * (1.8 - k) * (1 - i * 0.35), WIND[4 - i], 1, 0.3); return; }
      const g0 = Math.min(1, (t - 0.16) / 0.12), f = U.clamp((e.life - e.t) / 0.25, 0, 1), h = 78 * s * g0;
      ctx.globalAlpha = 0.22 * f;
      for (let i = 0; i < h; i++) V.px(ctx, x - w * (1 + i / h * 0.25), gy - i, w * 2 * (1 + i / h * 0.25), 1, i > h * 0.75 ? WIND[2] : WIND[3]);
      ctx.globalAlpha = f;
      for (let i = 0; i < 11; i++) {   // streaks of air rushing up it
        const q = (t * (1.5 + V.hash(i, 2)) + V.hash(i, 4)) % 1, sy = q * (h + 16), L = 10 + V.hash(i, 6) * 16, sx = x + (V.hash(i, 8) - 0.5) * w * 2;
        for (let j = 0; j < L; j++) { const yy = sy - j; if (yy > 0 && yy < h) V.px(ctx, sx, gy - yy, 1, 1, j < 3 ? WIND[5] : j < L * 0.5 ? WIND[4] : WIND[3]); }
      }
      for (let b = 0; b < 2; b++) for (let i = 0; i < h; i++) {   // two ribbons winding up round them, broken by the gusts
        const a = i * 0.085 - t * 11 + b * Math.PI + Math.sin(i * 0.05 + t * 3) * 0.5, z = Math.sin(a), bx = x + Math.cos(a) * w * (1 + (i / h) * 0.25);
        if (z < -0.1 || V.hash(Math.floor((i - t * 60) / 9), b + e.delay * 50) > 0.72) continue;
        V.px(ctx, bx - 1, gy - i, z > 0.6 ? 3 : 2, 1, z > 0.5 ? WIND[5] : WIND[3]);
      }
      for (const d of [-1, 1]) { V.curl(ctx, x + d * w * 0.6, gy - h + 3, 8 * s, 5 * s, d, 0.42 + 0.06 * Math.sin(t * 9 + d), WIND[5], 1); }
      V.ring(ctx, x, gy - 1, w * (1 + (t * 2 % 1) * 0.8), WIND[4], 1, 0.28);
      ctx.globalAlpha = 1;
      V.light(x, gy - h * 0.5, 34 * s, GLOW, 0.3 * f);
    },
  };
  const UPDRAFT = {
    name: 'Updraft', dmg: 15, cd: 6, mp: 6, kind: 'custom', life: 0.4,
    desc: 'Columns of rising air burst out of the floor under the three nearest enemies and hold them up there, helpless. Jump into one and it will carry you, too.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0);
      const near = H.nearby(A, e.x, e.y, 190).filter((o) => !o.t.dead), xs = [];
      for (const o of near) { if (xs.length >= (e.up ? 4 : 3)) break; if (xs.every((x) => Math.abs(x - o.c.x) > 18)) xs.push(o.c.x); }
      for (let i = 1; xs.length < 3 && i < 8; i++) { const x = e.x + e.dir * i * 40; if (xs.every((q) => Math.abs(q - x) > 26)) xs.push(x); }
      xs.forEach((x, i) => A.spawn(e, THERMAL, { x, gy: A.ground(x, A.p.y + 4), delay: i * 0.12, life: 1.8 + i * 0.12 }));
      A.sfx('swing');
    },
    draw(e, ctx, ox, oy) { const k = H.k(e); V.curl(ctx, e.x + ox - 8, e.y + oy + 12, 14, 8, e.dir, k, WIND[4]); V.curl(ctx, e.x + ox + 8, e.y + oy + 8, 14, 8, -e.dir, k, WIND[3]); },
  };

  const DANCER = {
    name: 'Skydancer', dmg: 12, cd: 7, mp: 6, kind: 'custom', life: 1.1,
    desc: 'Ride the wind from enemy to enemy, cutting each one as you pass. Nobody home? You still look great doing it.',
    spawn(e, g, A) {
      const p = A.p, n = e.up ? 6 : 4;
      e.dir = p.facing;
      const near = H.nearby(A, p.cx, p.y + 10, 175).slice(0, n).map((o) => o.t);
      e.seq = [];
      if (near.length) for (let i = 0; i < n; i++) e.seq.push(near[i % near.length]);
      else for (let i = 0; i < 3; i++) e.seq.push(null);
      e.i = 0; e.nt = 0; e.hops = [];
      A.sfx('dash');
    },
    update(e, dt, g, A) {
      const p = A.p;
      e.nt -= dt;
      if (e.i < e.seq.length) { p.invulnT = Math.max(p.invulnT || 0, 0.15); p.vy = 0; p.vx = 0; }
      if (e.nt > 0 || e.i >= e.seq.length) return;
      const t = e.seq[e.i], from = { x: p.cx, y: p.y + 10, f: p.feet }, side = e.i % 2 ? -1 : 1;
      e.nt = 0.105;
      let nx = p.x + e.dir * 34, ny = p.y, cx = p.cx + e.dir * 17, cy = p.y + 6;
      if (t && !t.dead) { const c = A.center(t); nx = c.x + side * 17 * e.dir - p.w / 2; ny = c.y - p.h / 2 - 3; cx = c.x; cy = c.y; }
      else if (t) { e.i++; e.nt = 0; return; }
      if (!Phys().overlapsSolid(g.level, nx, ny, p.w, p.h)) { p.x = nx; p.y = ny; } else if (!Phys().overlapsSolid(g.level, nx, p.y, p.w, p.h)) p.x = nx;
      p.facing = t ? (cx >= p.cx ? 1 : -1) : e.dir;
      if (t) { A.damage(e, t, 1, 0); H.launch(t, 190); }
      e.hops.push({ a: from, b: { x: p.cx, y: p.y + 10, f: p.feet }, x: cx, y: cy, t: e.t, an: e.i * 1.1 + 0.5, fc: p.facing });
      gusts(A, cx, cy, 7); if (e.i % 2 === 0) leaves(A, cx, cy, 4);
      A.sfx('swing', { minGap: 0.04 });
      if (++e.i >= e.seq.length) { p.vy = -150; A.sfx('whoosh'); A.fx.ripple(cx, cy, 40, 0.3, 0.9); }
    },
    draw(e, ctx, ox, oy, A) {
      for (const h of e.hops) {
        const k = (e.t - h.t) / 0.4;
        if (k >= 1) continue;
        V.stroke(ctx, h.a.x + ox, h.a.y + oy, h.b.x + ox, h.b.y + oy, 2.6, WIND, 0.34 + k * 0.66);
        ctx.globalAlpha = 0.6 * (1 - k); H.drawGhost(ctx, A, 'dash', h.a.x + ox, h.a.f + oy, h.fc, WIND[3]); ctx.globalAlpha = 1;
        for (const s of [-1, 1]) { const c = Math.cos(h.an * s) * 20, q = Math.sin(h.an * s) * 20; V.stroke(ctx, h.x + ox - c, h.y + oy - q, h.x + ox + c, h.y + oy + q, 2.4, WIND, 0.25 + k * 0.75); }
        V.light(h.x + ox, h.y + oy, 26, GLOW, 0.5 * (1 - k));
      }
    },
  };

  // --------------------------------------------------------- Divine Tempest
  /** Behind everything: the sky goes dark and the wind streams across it. */
  const T_SKY = {
    life: 4.7, layer: 'back',
    draw(e, ctx, ox, oy, A) {
      const t = e.t, f = Math.min(1, t / 0.4, (e.life - t) / 0.6), W0 = ctx.canvas.width, H0 = ctx.canvas.height;
      ctx.globalAlpha = 0.66 * f; V.px(ctx, 0, 0, W0, H0, '#0a1c2a');
      for (let i = 0; i < 46; i++) {   // the jet stream
        const sp = 260 + (i * 37) % 300, L = 20 + (i * 23) % 60, x = ((i * 97 + t * sp) % (W0 + 140)) - 80, y = (i * 53) % H0;
        ctx.globalAlpha = (0.12 + (i % 4) * 0.05) * f; V.px(ctx, x, y, L, 1, WIND[3 + (i % 2)]);
      }
      ctx.globalAlpha = f * 0.5;
      for (let i = 0; i < 5; i++) { const k = (t * 0.55 + i * 0.2) % 1; V.curl(ctx, W0 * ((i * 0.23) % 0.9) - 30, 46 + (i * 61) % 130, 90, 13 + (i % 3) * 5, 1, k, WIND[3], i % 2 ? 1 : -1); }
      ctx.globalAlpha = 1;
    },
  };
  const TEMPEST = {
    life: 4.6,
    /** How far in the two tornadoes are (1: at the edges, 0: joined). */
    gap(t) { const q = U.clamp((t - 0.35) / 1.5, 0, 1); return 1 - q * q * (3 - 2 * q); },
    spawn(e, g, A) {
      const p = A.p;
      e.cx = p.cx + e.dir * 54; e.fy = A.ground(e.cx, p.y); e.cuts = []; e.next = 2.2; e.ph = {};
      A.spawn(e, T_SKY, {}); A.sfx('whoosh'); A.sfx('rumble', { dur: 3.6 });
    },
    update(e, dt, g, A) {
      const t = e.t, gap = TEMPEST.gap(t) * 225, one = gap < 8;
      if (t > 0.35 && t < 3.55) {
        A.shake(one ? 2.4 : 1.4, 0.05);
        for (const sd of one ? [0] : [-1, 1]) A.tick(e, { x: e.cx + sd * gap - (one ? 46 : 28), y: e.fy - 200, w: one ? 92 : 56, h: 204 }, 0.2, { mult: 0.3, kb: 0 });
        for (const o of A.targets()) {   // everything is dragged in, then goes round and round
          const c = A.center(o), dx = c.x - e.cx;
          if (o.immovable || Math.abs(dx) > 300) continue;
          if (!one && Math.abs(dx) < gap - 24) continue;
          const a = (e.ph[o.uid] = (e.ph[o.uid] === undefined ? (dx < 0 ? Math.PI : 0) : e.ph[o.uid]) + dt * 6);
          if (one) carry(A, o, e.cx + Math.cos(a) * 36, e.fy - 66 - (o.uid % 4) * 16, 9, dt);
          else carry(A, o, e.cx + Math.sign(dx || 1) * gap, e.fy - 34, 7, dt);
        }
        if (Math.random() < dt * 40) leaves(A, e.cx + A.rnd(-1, 1) * (gap + 30), e.fy - A.rnd(0, 90), 1, { speed: [80, 200] });
        if (Math.random() < dt * 40) for (const sd of one ? [0] : [-1, 1]) dust(A, e.cx + sd * gap + A.rnd(-12, 12), e.fy, 1, { speed: [40, 140] });
      }
      if (t >= e.next && e.cuts.length < 6) {   // the six sky blades, one after the other
        const i = e.cuts.length;
        e.next = t + 0.19;
        e.cuts.push({ t, a: [-0.22, 0.3, -0.5, 0.12, 0.55, -0.1][i], y: e.fy - [62, 44, 78, 92, 56, 34][i], d: i % 2 ? -1 : 1 });
        for (const o of H.nearby(A, e.cx, e.fy - 50, 250)) A.damage(e, o.t, 0.5, 0);
        A.fx.flash('#d8f8ff', 0.14, 0.1); A.shake(4, 0.12); A.sfx('swing'); A.sfx('whoosh', { minGap: 0.05 });
      }
      if (t > 3.55 && !e.fin) {   // and the last one splits the storm
        e.fin = true; e.x = e.cx;
        for (const o of H.nearby(A, e.cx, e.fy - 50, 300)) { A.damage(e, o.t, 2.5, 2.4); H.launch(o.t, 340); }
        A.fx.flash('#ffffff', 0.75, 0.35); A.fx.focus(e.cx, e.fy - 60, 0.45, WIND[4]); A.fx.ripple(e.cx, e.fy - 50, 240, 0.7, 2.4); A.shake(11, 0.6);
        if (A.g.impact) A.g.impact(0.08);
        A.sfx('crash'); A.sfx('shockwave'); A.sfx('whoosh');
        gusts(A, e.cx, e.fy - 50, 60, { speed: [160, 460], size: [10, 22], life: [0.3, 0.7] }); leaves(A, e.cx, e.fy - 50, 40, { speed: [100, 340], life: [1, 2] }); dust(A, e.cx, e.fy, 30, { speed: [80, 260], spread: 3.1 });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const t = e.t, x = e.cx + ox, gy = e.fy + oy, gap = TEMPEST.gap(t) * 225, one = gap < 8, hy = Math.max(58, gy - 150);
      const grow = U.clamp((t - 0.2) / 0.5, 0, 1), f = t < 3.55 ? 1 : Math.max(0, 1 - (t - 3.55) / 0.35);
      // six blades waiting in the sky, turning like a wheel
      for (let i = e.cuts.length; i < 6; i++) {
        const a = t * 1.8 + (i / 6) * V.TAU, r = 30 * Math.min(1, t / 0.4);
        V.crescent(ctx, x + Math.cos(a) * r * 0.5, hy + Math.sin(a) * r * 0.5, r * 0.8, a, 6, WIND, 1);
        V.light(x + Math.cos(a) * r, hy + Math.sin(a) * r, 14, GLOW, 0.3);
      }
      if (f > 0) {
        ctx.globalAlpha = f;
        const open = t > 3.55 ? (t - 3.55) * 160 : 0;
        if (one) V.funnel(ctx, x, gy, Math.round(gy + 4), 9 + open, 64 + open, t, WIND, { a: 0.5, bands: 7, sway: 16 });
        else for (const sd of [-1, 1]) V.funnel(ctx, x + sd * gap, gy, Math.round(150 * grow), 5, 34 * grow, t * sd, WIND, { a: 0.48, bands: 5 });
        ctx.globalAlpha = 1;
        V.light(x, gy - 60, 110, GLOW, one ? 0.35 * f : 0.1);
      }
      for (const c of e.cuts) {   // each cut crosses the whole screen
        const k = (t - c.t) / 0.34;
        if (k >= 1) continue;
        const L = 260, cx = Math.cos(c.a) * L * c.d, cy = Math.sin(c.a) * L * c.d;
        V.stroke(ctx, x - cx, c.y + oy - cy, x + cx, c.y + oy + cy, 6, WIND, k);
        V.light(x, c.y + oy, 120, GLOW, 0.4 * (1 - k));
      }
      if (e.fin) {
        const k = (t - 3.55) / 0.6;
        if (k < 1) {
          for (const s of [-1, 1]) V.stroke(ctx, x - 190, gy - 50 - s * 120, x + 190, gy - 50 + s * 120, 11, WIND, 0.2 + k * 0.8);
          ctx.globalAlpha = 1 - k; V.ring(ctx, x, gy - 50, 20 + k * 190, WIND[5], 3); V.ring(ctx, x, gy - 50, 10 + k * 140, WIND[3], 2); ctx.globalAlpha = 1;
          for (let i = 0; i < 6; i++) V.curl(ctx, x + (i % 2 ? 1 : -1) * 30, gy - 10 - i * 18, 90, 11, i % 2 ? 1 : -1, k, WIND[4]);
        }
      }
    },
  };

  // ---------------------------------------------------------------- the kit
  K.wind = {
    status: 'launch', fx: 'gusts', ramp: WIND, crisp: true,
    block: ['Wind Barrier', 'swirl'], dash: ['Tailwind', 'ghost'],
    m1: M1, m1Up: M1UP,
    s: [FAN, TWISTER, MILL, UPDRAFT, DANCER],
    icons: ['warfan', 'tornado', 'pinwheel', 'up', 'skydance'],
    glyphs: {
      warfan: '.#######./#ooooooo#/#o#o#o#o#/.#o#o#o#./..#o#o#../...#o#.../....#..../....w..../....w....',
      pinwheel: '..##...../..#o#..../..#oo#.##/...#o#oo#/...#w#.../#oo#o#.../##.#oo#../....#o#../.....##..',
      skydance: '.......##/.....##o./...##o.../##o...#../.o##..o##/...o##.../##...o##./o##....o#/...##....',
    },
    ult: {
      name: 'Divine Tempest', dmg: 24,
      desc: 'Two tornadoes sweep in from both sides of the battlefield, drag everything together and become one. Then six blades fall out of the sky, each cutting clean across the screen... and the last one splits the storm.',
      charge: {
        pose: 'raiseBoth', lift: 10,
        draw(ctx, x, y, k, t) {
          V.spiral(ctx, x, y + 14, 14 + k * 22, t * 8, WIND, 4, 0.35);
          for (let b = 0; b < 3; b++) for (let i = 0; i < 46; i++) {   // a coil of wind climbing round you
            const a = i * 0.34 - t * 12 + b * 2.09, z = Math.sin(a), r = 9 + i * 0.28 * k;
            if (i > 46 * Math.min(1, k * 1.6)) break;
            V.px(ctx, x + Math.cos(a) * r, y + 14 - i, z > 0 ? 3 : 1, 1, z > 0 ? WIND[5] : WIND[2]);
          }
          const n = Math.floor(k * 6.9);
          for (let i = 0; i < n; i++) { const a = t * 2.2 + (i / 6) * V.TAU; V.crescent(ctx, x + Math.cos(a) * 13, y - 4 + Math.sin(a) * 13, 17, a, 4, WIND, 0.8); }   // the blades, one by one
          for (let i = 0; i < 8; i++) { const a = t * 5 + i * 0.8, r = 18 + (i * 7) % 16; V.px(ctx, x + Math.cos(a) * r, y + 4 + Math.sin(a * 1.3) * 12, 2, 1, LEAF[i % 3]); }
          V.light(x, y, 34 + k * 16, GLOW, 0.3 + k * 0.25);
        },
      },
      run(A, e0) { A.spawn(e0, TEMPEST, {}); },
    },
    dashUp: {
      name: 'Jet Stream', dmg: 12, life: 1.2,
      desc: 'Punch straight through the air. You leave rings of wind hanging behind you, and a current that sweeps everything along it and up.',
      update(e, dt, g, A) {
        if (!e.rings) { e.rings = []; e.dd = A.p.facing; A.sfx('whoosh'); }
        if (H.dashing(e, A)) {
          H.dashBody(e, A, { kb: 0.8, onHit: (t) => H.launch(t, 260) });
          const q = H.end(e), L = e.rings[e.rings.length - 1];
          if (!L || Math.abs(L.x - q.x) > 15) e.rings.push({ x: q.x, y: q.y, t: e.t });
          gusts(A, q.x - e.dd * 8, q.y + A.rnd(-9, 9), 1, { angle: e.dd > 0 ? Math.PI : 0, spread: 0.3 });
          return;
        }
        const sp = H.span(e);
        if (H.since(e) < 0.7) {
          for (const t of A.targets()) { const c = A.center(t); if (!t.immovable && c.x > sp.x0 - 12 && c.x < sp.x1 + 12 && Math.abs(c.y - e.pts[0].y) < 22) H.shove(A, t, e.dd * 150 * dt, 0); }
          A.tick(e, { x: sp.x0, y: e.pts[0].y - 10, w: Math.max(4, sp.x1 - sp.x0), h: 22 }, 0.25, { mult: 0.3, kb: 0, dir: e.dd });
        }
        if (!e.end) { e.end = true; const q = H.end(e); leaves(A, q.x, q.y, 10, { angle: e.dd > 0 ? 0 : Math.PI, spread: 1.6, speed: [60, 190] }); }
      },
      draw(e, ctx, ox, oy) {
        if (!e.pts || !e.rings) return;
        for (const r of e.rings) {   // sonic rings, seen nearly edge-on
          const k = (e.t - r.t) / 0.75, R = 7 + k * 13;
          if (k >= 1) continue;
          ctx.globalAlpha = 1 - k;
          for (let a = 0; a < V.TAU; a += 0.9 / R) { const b = Math.cos(a) < 0; V.px(ctx, r.x + ox + Math.cos(a) * R * 0.32, r.y + oy + Math.sin(a) * R, b ? 1 : 2, 1, b ? WIND[2] : WIND[5]); }
        }
        ctx.globalAlpha = 1;
        const a = e.pts[0], b = H.end(e), f = e.over ? Math.max(0, 1 - H.since(e) / 0.8) : 1, L = Math.abs(b.x - a.x);
        if (f <= 0 || L < 4) return;
        ctx.globalAlpha = f;
        for (let i = 0; i < 6; i++) { const q = ((e.t * 2.4 + i * 0.17) % 1), x = a.x + (b.x - a.x) * q, w = 10 + (i % 3) * 7; V.px(ctx, Math.min(x, x - e.dd * w) + ox, a.y + oy - 9 + i * 4, w, 1, WIND[3 + (i % 3)]); }
        ctx.globalAlpha = 1;
        V.light((a.x + b.x) / 2 + ox, a.y + oy, L * 0.5 + 10, GLOW, 0.25 * f);
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      gusts(A, x, y, sp ? 2 : 4 + Math.min(7, Math.round(dmg / 5)));
      if (!sp && Math.random() < 0.6) leaves(A, x, y, 2);
      A.spawn(e, CUT, { x, y, r: 5 + Math.min(9, dmg / 4), dmg: 0 });
    },
    passive: {
      // JUGGLE: what's in the air takes more, bounces on every hit, and gets slammed on the fifth
      init(m) { m.j = new Map(); },
      power(m, e, tg) { return airborne(tg) && !e.isUlt ? 1.35 : 1; },
      update(m, A, dt) { for (const [uid, s] of m.j) { s.t += dt; if (s.tg.dead || s.t > 1.3 || (s.t > 0.12 && !airborne(s.tg))) m.j.delete(uid); } },
      onHit(m, A, tg, dmg, e, sp) {
        if (sp || e.slam || e.isUlt || !airborne(tg)) return;
        const s = m.j.get(tg.uid) || { n: 0, t: 0, tg };
        if (s.last !== undefined && (A.g.t || 0) - s.last < 0.09) return;   // (streams of tiny hits don't count five times at once)
        s.n++; s.t = 0; s.last = A.g.t || 0;
        if (s.n >= 5) { m.j.delete(tg.uid); A.spawn(e, SLAM, { tg, slam: true, dmg: Math.max(10, dmg * 1.1) }); return; }
        m.j.set(tg.uid, s);
      },
      draw(ctx, F) {   // a whirl of wind under everything you're keeping up, a tick for every hit
        for (const s of F.m.j.values()) {
          const b = s.tg.box, x = b.x + b.w / 2 + F.ox, y = b.y + b.h + 3 + F.oy;
          for (let i = 0; i < 3; i++) { const r = 10 - i * 2.6, a = F.t * 14 + i; for (let q = 0; q < 2.6; q += 0.2) V.px(ctx, x + Math.cos(a + q) * r, y + i * 3 + Math.sin(a + q) * r * 0.3, 2, 1, WIND[5 - i]); }
          for (let i = 0; i < s.n; i++) V.px(ctx, x - 9 + i * 4, b.y - 7 + F.oy, 3, 2, i === 3 ? '#ffffff' : WIND[3]);
        }
      },
      hud(ctx, x, y, m, el, t, T) {
        let best = 0;
        for (const s of m.j.values()) best = Math.max(best, s.n);
        for (let i = 0; i < 5; i++) { T.rect(ctx, x + i * 5, y - 1, 4, 5, T.ink); T.rect(ctx, x + i * 5 + 1, y, 2, 3, i < best ? (best === 4 && Math.floor(t * 8) % 2 ? '#ffffff' : '#9ae8ff') : '#1a3240'); }
        if (best) ERX.Font.draw(ctx, 'JUGGLE', x + 28, y - 2, { color: '#9ae8ff', outline: T.ink });
      },
    },
  };
  // ---------------------------------------------------------------- the block
  if (ERX.Guards) ERX.Guards.wind = {
    sound: 'whoosh',
    draw(ctx, G) {
      const { x, bot, h, t, up } = G, R = h * 0.5 + (up ? 4 : 1), cy = bot - h * 0.5;
      ctx.globalAlpha = 0.25; V.ellipse(ctx, x, cy, R * 0.62, R, WIND[2]); ctx.globalAlpha = 1;
      for (let b = 0; b < 5; b++) {   // bands whirling round it at different heights
        const v = (b - 2) / 2.6, r = R * 0.64 * Math.sqrt(1 - v * v), yy = cy + v * R, a0 = t * (13 + b) + b * 1.7;
        for (let q = 0; q < 3.6; q += 0.12) { const a = a0 + q, z = Math.sin(a); V.px(ctx, x + Math.cos(a) * r, yy + z * r * 0.28, z > 0 ? 2 : 1, 1, z > 0 ? WIND[q > 2.6 ? 5 : 4] : WIND[2]); }
      }
      for (let i = 0; i < 4; i++) { const a = t * 9 + i * 1.57; V.px(ctx, x + Math.cos(a) * R * 0.7, cy + Math.sin(a * 0.7 + i) * R * 0.7, 2, 1, LEAF[i % 3]); }
      V.light(x, cy, R * 1.4, GLOW, 0.35);
    },
    hit(g, x, y, d) {
      V.burst(g, 'streak', x, y, 16, { speed: [120, 280], angle: d > 0 ? 0 : Math.PI, spread: 2.2, R: WSPARK, size: [8, 14], life: [0.15, 0.35] });
      V.burst(g, 'leaf', x, y, 7, { speed: [60, 170], angle: d > 0 ? 0 : Math.PI, spread: 2, col: LEAF, size: 2, life: [0.6, 1.1] });
    },
  };

  // ==================================================================
  // AWAKENED: the Jade Seraph
  // ==================================================================
  /*
   * Wings of jade wind open on your back. Passive: SECOND WIND, every hit you land is cut again a moment later.
   *
   *   M1    Wing Beat           one wing, then the other, then both clap together and blow a gale
   *   S1    Sky Splitter        a crescent as tall as the sky: it leaves a seam in the air, and the seam tears OPEN
   *   S2    Pressure Bomb       all the air in the room squeezed into a marble... then let go
   *   S3    Tempest Feathers    a peacock's fan of blades opens behind you, and each one picks somebody
   *   S4    Downburst           the clouds part and the sky itself falls on them, then rolls away along the floor
   *   S5    Air Prison          a bubble lifts them off the ground while blades orbit through it
   *   ULT   Celestial Cyclone   a cyclone up to heaven with half the battlefield in it... and one beat of colossal wings
   *   DASH  Zephyr Slip         you come apart into feathers and come together somewhere else
   *   BLOCK Gale Shroud         your wings fold shut around you
   */
  const AW = ERX.Awakened, W = ERX.AwkHelp, OLD = AW.wind || {};
  const JADE = ['#04241e', '#0a5a4a', '#14a884', '#2affc8', '#b0ffe8', '#ffffff'];
  const JSPARK = ['#14a884', '#2affc8', '#b0ffe8', '#ffffff'];
  const PLUME = ['#3a9a88', '#8ae0cc', '#d4fff2', '#ffffff'];        // a feather: shadow edge -> quill
  const PLUME_HI = ['#6ac8b4', '#b8f4e6', '#f0fffa', '#ffffff'];     // the short ones along the top
  const PLUME_D = ['#0a5a4a', '#1e8a74', '#4ac4a8', '#b0ffe8'];      // the wing on the far side
  const SKYC = ['#1a3a44', '#3a6a74', '#7ab0b4', '#c8ecec', '#ffffff'];
  const JGLOW = '#2affc8';
  const jgusts = (A, x, y, n, o) => gusts(A, x, y, n, Object.assign({ R: JSPARK }, o));

  /** Loose feathers that drift down (cosmetic). */
  const DOWN = {
    noGlow: true,
    spawn(e, g, A) { e.q = A.rnd(0, 6); e.len = A.rnd(5, 9); e.life = A.rnd(0.8, 1.5); },
    update(e, dt) { e.vx *= Math.exp(-3 * dt); e.vy = e.vy * Math.exp(-3 * dt) + 34 * dt; e.x += (e.vx + Math.sin(e.t * 4 + e.q) * 18) * dt; e.y += (e.vy + 10) * dt; },
    draw(e, ctx, ox, oy) { ctx.globalAlpha = Math.min(1, (e.life - e.t) / 0.4); V.feather(ctx, e.x + ox, e.y + oy, e.len, 1.4, Math.sin(e.t * 4 + e.q) * 0.7 + 0.4, PLUME); ctx.globalAlpha = 1; },
  };
  const plumes = (A, e, x, y, n, sp) => { for (let i = 0; i < n; i++) { const a = A.rnd(0, V.TAU), v = A.rnd(0.3, 1) * (sp || 90); A.spawn(e, DOWN, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: 0 }); } };

  /**
   * A wing, opened `open` (0 folded .. 1 wide): long flight feathers, two rows of short ones, and the arm.
   * The shoulder is at (WX, WY). far: the wing on the far side (darker). big: three times the size, with more feathers (the ultimate).
   */
  const WW = 66, WH = 84, WX = 5, WY = 50;
  function wing(open, far, big) {
    const N = big ? 6 : 8, st = Math.round(V.clamp(open, 0, 1) * N), K = big ? 3 : 1;
    return V.pic('jwing' + st + (far ? 'f' : '') + (big ? 'B' : ''), WW * K, WH * K, (c) => {
      const o = st / N, X = WX * K, Y = WY * K, n = big ? 15 : 9;
      const el = [X + (9 + o * 8) * K, Y - (6 + o * 14) * K], hand = [el[0] + (2 + o * 15) * K, el[1] - (2 + o * 5) * K];
      const arm = (q) => (q < 0.5 ? [X + (el[0] - X) * q * 2, Y + (el[1] - Y) * q * 2] : [el[0] + (hand[0] - el[0]) * (q * 2 - 1), el[1] + (hand[1] - el[1]) * (q * 2 - 1)]);
      for (let i = 0; i < n; i++) {   // flight feathers, root first (so the leading ones lie on top)
        const q = i / (n - 1), b = arm(0.12 + q * 0.88), a = 1.62 - q * (0.5 + o * 2.0), L = (15 + q * 12 + Math.sin(q * Math.PI) * 4) * (0.75 + o * 0.25) * K;
        V.feather(c, b[0], b[1], L, (2.6 + q * 0.5) * (big ? 2.2 : 1), a, far ? PLUME_D : PLUME);
      }
      for (let row = 0; row < (big ? 2 : 1); row++) for (let i = 0; i < n - 1; i++) {
        const q = i / (n - 2), b = arm(q * 0.95), a = 1.5 - q * (0.45 + o * 1.7);
        V.feather(c, b[0], b[1], (row ? 5 : 8 + q * 3) * K, 2.1 * (big ? 2 : 1), a, far ? PLUME_D : PLUME_HI);
      }
      for (let i = 0; i <= 26 * K; i++) { const q = i / (26 * K), b = arm(q); V.disc(c, b[0], b[1], (1.8 - q * 0.6) * (big ? 2.4 : 1), far ? '#1e8a74' : '#2affc8'); V.px(c, b[0], b[1] - (big ? 4 : 1), big ? 2 : 1, 1, far ? '#4ac4a8' : '#ffffff'); }
    });
  }
  /** Draw a wing with its shoulder at (x, y), reaching toward d. */
  const putWing = (ctx, x, y, d, open, ang, sc, far) => V.put(ctx, wing(open, far), x, y, { ax: WX / WW, ay: WY / WH, ang: d * (ang || 0), flip: d < 0, sc: sc || 1 });

  /** Second Wind: the cut that comes a moment after yours. */
  const ECHO = {
    life: 0.75,
    spawn(e) { e.a = Math.random() < 0.5 ? 0.6 : -0.6; },
    update(e, dt, g, A) {
      if (e.done) return;
      if (e.tg.dead) { e.dead = true; return; }
      const c = A.center(e.tg); e.x = c.x; e.y = c.y;
      if (e.t >= 0.42) { e.done = true; A.damage(e, e.tg, 1, 0); A.sfx('swing', { minGap: 0.06 }); jgusts(A, e.x, e.y, 5); if (Math.random() < 0.5) plumes(A, e, e.x, e.y, 1, 60); }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy;
      if (!e.done) {   // the wind closing in on them
        const q = Math.min(1, e.t / 0.42);
        ctx.globalAlpha = 0.3 + q * 0.5;
        for (let i = 0; i < 3; i++) { const a = e.t * 9 + i * 2.09, r = 16 * (1 - q) + 4; V.px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 1, JADE[3 + (i % 3)]); }
        ctx.globalAlpha = 1; return;
      }
      const k = U.clamp((e.t - 0.42) / 0.33, 0, 1), c = Math.cos(e.a) * 17, s = Math.sin(e.a) * 17;
      V.stroke(ctx, x - c, y - s, x + c, y + s, 2.4, JADE, 0.2 + k * 0.8);
      V.light(x, y, 18, JGLOW, 0.45 * (1 - k));
    },
  };
  /** Where jade wind hits. */
  const J_HIT = {
    life: 0.2, noGlow: true,
    draw(e, ctx, ox, oy) { const k = e.t / e.life, x = e.x + ox, y = e.y + oy; V.crescent(ctx, x - Math.cos(e.a) * e.r, y - Math.sin(e.a) * e.r, e.r * (1 + k * 0.5), e.a, 3 * (1 - k) + 0.6, JADE, 1); V.light(x, y, e.r * 2, JGLOW, 0.35 * (1 - k)); },
  };

  // ---------------------------------------------------------------- M1
  /** The gale off a wing: a crescent of air, or (the third) a wall of it. */
  const GALE = {
    life: 0.42,
    spawn(e) { e.tr = []; },
    update(e, dt, g, A) {
      e.x += e.vx * dt; e.vx *= Math.exp(-2.4 * dt); e.r += (e.big ? 40 : 20) * dt;
      e.tr.unshift(e.x); if (e.tr.length > 6) e.tr.length = 6;
      A.hit(e, { x: e.x - 8, y: e.y - e.r * 0.9, w: 16, h: e.r * 1.8 }, { dir: e.dir, kb: e.big ? 2 : 0.7, mult: e.big ? 1.5 : 0.55 });
      if (A.solid(e.x + e.dir * 4, e.y)) e.dead = true;
    },
    draw(e, ctx, ox, oy, A) {
      const a = e.dir > 0 ? 0 : Math.PI, f = A.fade(e, 0.02, 0.2), y = e.y + oy;
      for (let i = e.tr.length - 1; i >= 0; i -= e.big ? 1 : 2) { ctx.globalAlpha = f * (i ? 0.4 * (1 - i / 6) : 1); V.crescent(ctx, e.tr[i] + ox - e.dir * e.r * 0.8, y, e.r, a, (e.big ? 6 : 4) * (i ? 0.6 : 1), JADE, 1.05); }
      ctx.globalAlpha = 1; V.light(e.x + ox, y, e.r * 1.4, JGLOW, 0.35 * f);
    },
  };
  const WB_M1 = {
    name: 'Wing Beat', dmg: 10, cd: 0.36, kind: 'custom', life: 0.28,
    desc: 'Hit them with a wing. Then the other wing. Then clap both together and blow them off the map.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_wingStep', 0.85);
      H.at(e, A, 2, -2);
      const s = H.sc(e), d = e.dir, big = e.step === 2;
      if (big) { e.life = 0.36; A.p.ab.cd.m1 = 0.5; }
      A.hit(e, { x: d > 0 ? e.x - 4 : e.x - 42 * s, y: e.y - 24 * s, w: 46 * s, h: 44 * s }, { kb: big ? 1.6 : 0.5, mult: big ? 1.3 : 1, dir: d });
      A.spawn(e, GALE, { x: e.x + d * 24, y: e.y, vx: d * (big ? 360 : 260), r: (big ? 20 : 13) * s, big });
      A.mech.beat = 0.3;
      A.sfx('whoosh', { minGap: 0.05 });
      if (big) { A.sfx('shockwave', { minGap: 0.1 }); A.shake(2.5, 0.14); plumes(A, e, e.x + d * 20, e.y, 4, 120); }
      jgusts(A, e.x + d * 18, e.y, big ? 12 : 5, { angle: d > 0 ? 0 : Math.PI, spread: 1.2 });
    },
    update(e, dt, g, A) { H.at(e, A, 2, -2); },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, d = e.dir, s = H.sc(e), k = H.k(e), q = Math.min(1, k * 2.2), ease = 1 - (1 - q) * (1 - q), f = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, flip = (a) => (d > 0 ? a : Math.PI - a);
      ctx.globalAlpha = f;
      if (e.step === 2) {   // both, from above and from below, clapping together in front of you
        putWing(ctx, x, y - 2, d, 1, -0.9 + ease * 1.35, 0.95 * s, true);
        V.put(ctx, wing(1), x, y + 2, { ax: WX / WW, ay: WY / WH, ang: d * (1.3 - ease * 1.0), flip: d < 0, sx: 0.95 * s, sy: -0.95 * s });
        ctx.globalAlpha = 1; V.slash(ctx, x, y, 40 * s, flip(-1.6), flip(-0.1), 5, JADE, k); V.slash(ctx, x, y, 40 * s, flip(1.6), flip(0.1), 5, JADE, k);
      } else if (e.step === 0) { putWing(ctx, x, y, d, 0.9, -0.7 + ease * 1.6, 0.9 * s); ctx.globalAlpha = 1; V.slash(ctx, x, y, 38 * s, flip(-1.7), flip(0.7), 4, JADE, k); }
      else { putWing(ctx, x, y, d, 0.9, 0.95 - ease * 1.7, 0.9 * s); ctx.globalAlpha = 1; V.slash(ctx, x, y, 38 * s, flip(0.9), flip(-1.5), 4, JADE, k); }
      ctx.globalAlpha = 1;
      V.light(x + d * 20, y, 40 * s, JGLOW, 0.4 * f);
    },
  };

  // ---------------------------------------------------------------- skills
  const SPLITTER = {
    name: 'Sky Splitter', dmg: 20, cd: 6, mp: 6, kind: 'custom', life: 1.5, RIP: 0.85,
    desc: 'Swing a wing so hard that it cuts the SKY. A crescent as tall as the room tears forward and leaves a seam hanging in the air... which then rips open.',
    spawn(e, g, A) {
      H.at(e, A, 14, -4);
      const ax = A.aim(e, 130);
      e.sx = ax === null ? e.x + e.dir * 66 : ax; e.gy = H.floor(A, e.sx); e.x0 = e.x;
      A.mech.beat = 0.4; A.sfx('swing'); A.sfx('whoosh');
    },
    update(e, dt, g, A) {
      const s = H.sc(e), w = 22 * s, RIP = SPLITTER.RIP;
      if (e.t > 0.14 && !e.cut) {
        e.cut = true;
        A.hit(e, { x: Math.min(e.x0, e.sx - w), y: e.gy - 130, w: Math.abs(e.sx - e.x0) + w * 2, h: 132 }, { kb: 0.2, mult: 0.9 });
        A.shake(4, 0.18); A.fx.flash('#b0ffe8', 0.2, 0.12); A.sfx('crash', { minGap: 0.1 });
        A.fx.decal('crack', e.sx, e.gy, { w: 34, life: 3, col: '#06342a', glow: '#2affc8' });
      }
      if (e.cut && e.t < RIP) {   // the gap breathes in
        for (const o of H.nearby(A, e.sx, e.gy - 30, 80 * s)) H.shove(A, o.t, U.clamp(e.sx - o.c.x, -110 * dt, 110 * dt), 0);
        if (Math.random() < dt * 40) jgusts(A, e.sx + A.rnd(-60, 60), e.gy - A.rnd(0, 110), 1, { speed: [10, 30] });
      }
      if (e.t > RIP && !e.burst) {   // and then it rips
        e.burst = true; e.hit.clear();
        A.hit(e, { x: e.sx - 46 * s, y: e.gy - 140, w: 92 * s, h: 142 }, { kb: 1.8, mult: 1.3, onHit: (t) => H.launch(t, 310) });
        A.shake(7, 0.35); A.fx.flash('#ffffff', 0.35, 0.2); A.fx.ripple(e.sx, e.gy - 50, 130, 0.5, 1.8); A.sfx('shockwave'); A.sfx('boom');
        for (let i = 0; i < 7; i++) jgusts(A, e.sx, e.gy - 10 - i * 16, 6, { speed: [140, 380], size: [9, 18] });
        plumes(A, e, e.sx, e.gy - 50, 12, 190); dust(A, e.sx, e.gy, 14, { speed: [60, 200] });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), gy = e.gy + oy, sx = e.sx + ox, d = e.dir, RIP = SPLITTER.RIP;
      if (e.t < 0.34) {   // the crescent
        const q = U.clamp((e.t - 0.04) / 0.15, 0, 1), r = 92 * s, x = U.lerp(e.x0, e.sx + d * 26, q) + ox, f = e.t > 0.2 ? Math.max(0, 1 - (e.t - 0.2) / 0.14) : 1;
        for (let i = 3; i >= 0; i--) { ctx.globalAlpha = f * (i ? 0.3 - i * 0.06 : 1); V.crescent(ctx, x - d * (r + i * 13), gy - 60, r, d > 0 ? 0 : Math.PI, (i ? 8 : 15) * s, JADE, 0.95); }
        ctx.globalAlpha = 1; V.light(x, gy - 60, 90, JGLOW, 0.5 * f);
      }
      if (!e.cut) return;
      // the seam: a hairline, trembling... then wide open, with another sky behind it
      const u = e.t - RIP, tall = 142 * s, grown = Math.min(1, (e.t - 0.14) / 0.08);
      const open = u < 0 ? 1 + 2.5 * U.clamp((e.t - 0.14) / 0.7, 0, 1) + Math.sin(e.t * 70) * 0.5 : (3.5 + 20 * s * Math.min(1, u / 0.1)) * (1 - U.clamp((u - 0.22) / 0.36, 0, 1));
      if (open < 0.4) return;
      for (let i = 0; i < tall * grown; i++) {
        const q = i / tall, hw = open * Math.sin(Math.min(1, 0.18 + q * 0.9) * Math.PI) + Math.sin(i * 0.7) * 0.8, y = gy - i, cx = sx + Math.sin(i * 0.09 + 1) * 3;
        if (hw < 0.5) { V.px(ctx, cx, y, 1, 1, JADE[4]); continue; }
        V.px(ctx, cx - hw - 2, y, hw * 2 + 4, 1, JADE[2]); V.px(ctx, cx - hw - 1, y, hw * 2 + 2, 1, JADE[4]);
        V.px(ctx, cx - hw, y, hw * 2, 1, hw <= 3 ? '#ffffff' : q > 0.75 ? '#2a78d8' : q > 0.5 ? '#3a9af0' : q > 0.25 ? '#6ac4ff' : '#b0ecff');
      }
      if (open > 7) {   // (a sun up there, and clouds going by)
        V.disc(ctx, sx + 2, gy - 96 * s, Math.min(6, open * 0.4), '#fff4b0');
        for (let i = 0; i < 4; i++) V.cloud(ctx, sx + Math.sin(i * 2 + e.t * 3) * open * 0.3, gy - 24 - i * 24 * s, open * 0.9, 8, e.t, ['#8ac0e8', '#d8f0ff', '#ffffff'], i + 1);
      }
      if (e.burst) for (let i = 0; i < 7; i++) V.curl(ctx, sx + (i % 2 ? 1 : -1) * open, gy - 12 - i * 18, 52 + (i * 13) % 30, 7 + (i % 3) * 2, i % 2 ? 1 : -1, u / 0.6, JADE[3 + (i % 3)], i % 3 ? 1 : -1);
      V.light(sx, gy - 60, 62 + open, JGLOW, e.burst ? 0.4 * Math.max(0, 1 - u / 0.5) : 0.3);
    },
  };

  const BOMB = {
    name: 'Pressure Bomb', dmg: 30, cd: 7, mp: 6, kind: 'custom', life: 1.6,
    desc: 'Squeeze all the air in the room into a marble. Everybody gets dragged in. Nobody can breathe. Then let go of it.',
    spawn(e, g, A) {
      H.at(e, A, 46, -6);
      const ax = A.aim(e, 130); if (ax !== null) e.x = ax;
      e.y = Math.min(e.y, H.floor(A, e.x) - 22);
      A.sfx('hover'); A.fx.haze(e.x, e.y, 70, 70, 0.75, 1.4);
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.t < 0.75) {
        for (const o of H.nearby(A, e.x, e.y, 105 * s)) carry(A, o.t, e.x, e.y, 2 + e.t * 7, dt);
        if (Math.random() < dt * 70) { const a = A.rnd(0, V.TAU), r = A.rnd(40, 80) * s; A.fx.emit('streak', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, { vx: -Math.cos(a) * r * 3.4, vy: -Math.sin(a) * r * 3.4, R: JSPARK, size: 9, life: 0.28 }); }
      } else if (!e.boom) {
        e.boom = true; e.gy = H.floor(A, e.x);
        A.hitR(e, e.x, e.y, 58 * s, { kb: 2.8, onHit: (t) => H.launch(t, 290) });
        A.shake(10, 0.45); A.fx.flash('#ffffff', 0.5, 0.2); A.fx.ripple(e.x, e.y, 170, 0.6, 2.4); if (A.g.impact) A.g.impact(0.05);
        A.sfx('boom'); A.sfx('shockwave'); A.sfx('whoosh');
        jgusts(A, e.x, e.y, 34, { speed: [180, 460], size: [10, 20], life: [0.2, 0.5] });
        A.fx.burst('puff', e.x, e.y, 26, { speed: [40, 190], R: ['#ffffff', '#c8ecec', '#7ab0b4'], size: [3, 7], grow: 8, life: [0.4, 0.9], a: 0.8 });
        dust(A, e.x, e.gy, 20, { speed: [70, 240], spread: 3.1 }); plumes(A, e, e.x, e.y, 8, 200);
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e);
      if (!e.boom) {
        const k = Math.min(1, e.t / 0.75), r = (30 * (1 - k * k) + 3) * s + Math.sin(e.t * 60) * k * 1.5;
        ctx.globalAlpha = 0.25 + k * 0.3; V.disc(ctx, x, y, r, JADE[1]);
        for (let i = 0; i < 3; i++) { const q = (e.t * 2.6 + i / 3) % 1, rr = 54 * s * (1 - q) + r * q; ctx.globalAlpha = q * 0.9; V.ring(ctx, x, y, rr, JADE[3 + (i % 2)], 1); }
        ctx.globalAlpha = 1;
        V.spiral(ctx, x, y, r + 8, -e.t * 16, JADE, 3, 1);
        V.ring(ctx, x, y, r, JADE[5], 1); V.ring(ctx, x, y, r - 1, JADE[3], 1);
        V.crescent(ctx, x, y, r * 0.75, -2.3, 2, ['#b0ffe8', '#ffffff'], 0.7);   // the shine on the glass
        V.disc(ctx, x, y, 1 + k * 3, '#ffffff'); V.light(x, y, 22 + k * 24, JGLOW, 0.3 + k * 0.5);
        return;
      }
      const q = (e.t - 0.75) / 0.85, k = Math.min(1, q * 1.5), ease = 1 - Math.pow(1 - k, 3);
      if (q < 0.12) V.disc(ctx, x, y, 40 * s * (1 - q * 3), '#ffffff');
      ctx.globalAlpha = U.clamp(1 - q * 1.15, 0, 1);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 17; i++) {   // a dome of cloud, thrown outward: dark at the back, lit in front
        const v = V.hash(i, row + 2), a = Math.PI + ((i + (row % 2) * 0.5) / 16.5) * Math.PI, r = (12 + ease * (54 - row * 9 + v * 9)) * s;
        V.blob(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 + 9, (6 + v * 7) * Math.max(0.15, 1 - q * 0.75) * s, SKYC, 1 + row);
      }
      for (const [R0, sq, c] of [[86, 0.2, JADE[5]], [70, 0.2, JADE[3]], [60, 1, JADE[4]]]) V.ring(ctx, x, y + (sq < 1 ? 6 : 0), (10 + ease * R0) * s, c, 2, sq);   // the vapour rings
      ctx.globalAlpha = 1;
      V.light(x, y, 90 * s, JGLOW, 0.7 * Math.max(0, 1 - q * 1.6));
    },
  };

  /** One blade of the fan: it waits its turn, then picks somebody. */
  const PLUMEBLADE = {
    life: 2.2,
    spawn(e) { e.tr = []; e.ang = e.a0; },
    update(e, dt, g, A) {
      const p = A.p;
      if (e.t < e.go) {   // still part of the fan
        const q = Math.min(1, e.t / 0.22), a = U.lerp(-Math.PI / 2, e.a0, 1 - Math.pow(1 - q, 3)), r = (8 + 6 * q) * H.sc(e);
        e.ang = a; e.x = p.cx - e.dir * 3 + Math.cos(a) * r; e.y = p.y + 8 + Math.sin(a) * r; return;
      }
      if (!e.fly) {
        e.fly = true; e.v = 170; A.sfx('swing', { minGap: 0.04 });
        const n = H.nearby(A, p.cx, p.y + 8, 230);
        e.tg = n.length ? n[e.i % n.length].t : null;
        e.want = (e.dir > 0 ? 0 : Math.PI) + (e.i - 4) * 0.06;
      }
      if (e.tg && e.tg.dead) e.tg = null;
      if (e.tg) { const c = A.center(e.tg); e.want = Math.atan2(c.y - e.y, c.x - e.x); }
      let da = (e.want - e.ang) % V.TAU; if (da > Math.PI) da -= V.TAU; if (da < -Math.PI) da += V.TAU;
      e.ang += U.clamp(da, -11 * dt, 11 * dt); e.v = Math.min(430, e.v + 700 * dt);
      e.x += Math.cos(e.ang) * e.v * dt; e.y += Math.sin(e.ang) * e.v * dt;
      e.tr.unshift(e.x, e.y); if (e.tr.length > 12) e.tr.length = 12;
      let hit = false;
      A.hitR(e, e.x, e.y, 7, { kb: 0.4, dir: Math.cos(e.ang) > 0 ? 1 : -1, onHit: () => { hit = true; } });
      if (hit || A.solid(e.x, e.y)) { e.dead = true; jgusts(A, e.x, e.y, 5); plumes(A, e, e.x, e.y, 1, 70); }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, L = (e.fly ? 17 : 30 * Math.min(1, e.t / 0.18)) * H.sc(e);
      if (L < 2) return;
      if (e.fly) for (let i = e.tr.length - 2; i > 0; i -= 2) { ctx.globalAlpha = 0.5 * (1 - i / 12); V.px(ctx, e.tr[i] + ox - 1, e.tr[i + 1] + oy - 1, 3, 2, JADE[i > 6 ? 2 : 3]); }
      ctx.globalAlpha = 1;
      const c = Math.cos(e.ang), s = Math.sin(e.ang), bx = e.fly ? x - c * L : x, by = e.fly ? y - s * L : y;
      V.feather(ctx, bx, by, L, 3.6 * H.sc(e), e.ang, ['#0a5a4a', '#14a884', '#2affc8', '#e0fff6']);
      const q = e.fly ? 0.7 : 0.78, ex = bx + c * L * q, ey = by + s * L * q;   // the eye of the feather
      V.disc(ctx, ex, ey, 2.4, '#ffd34d'); V.disc(ctx, ex, ey, 1.4, '#0a3a5a'); V.px(ctx, ex, ey, 1, 1, '#ffffff');
      V.light(ex, ey, 11, JGLOW, 0.4);
    },
  };
  const PEACOCK = {
    name: 'Tempest Feathers', dmg: 7, cd: 5, mp: 5, kind: 'custom', life: 0.5,
    desc: 'A fan of nine great peacock feathers opens behind you. Pretty, isn\'t it? Every one of them is a knife, and every one of them has picked somebody.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0);
      const n = e.up ? 13 : 9;
      for (let i = 0; i < n; i++) A.spawn(e, PLUMEBLADE, { i, a0: -Math.PI / 2 + ((i / (n - 1)) * 2 - 1) * 1.6, go: 0.34 + Math.abs(i - (n - 1) / 2) * 0.055 });
      A.mech.beat = 0.5; A.sfx('cloth', { minGap: 0.1 }); A.sfx('whoosh');
    },
    draw(e, ctx, ox, oy, A) {
      const p = A.p, k = H.k(e), x = p.cx + ox, y = p.y + 8 + oy;
      ctx.globalAlpha = 1 - k; V.ring(ctx, x, y, 8 + k * 34, JADE[4], 1); ctx.globalAlpha = 1;
      V.light(x, y - 8, 44, JGLOW, 0.5 * (1 - k));
    },
  };

  /** What's left of the downburst: a roller of wind running along the floor. */
  const ROLLER = {
    life: 0.85,
    update(e, dt, g, A) {
      e.x += e.dir * 190 * dt * (1 - e.t * 0.6); e.gy = A.ground(e.x, e.gy - 12);
      const s = H.sc(e);
      for (const t of A.targets()) { const c = A.center(t); if (Math.abs(c.x - e.x) < 18 * s && c.y > e.gy - 40 && c.y < e.gy + 4) H.shove(A, t, e.dir * 120 * dt, 0); }
      A.tick(e, { x: e.x - 14 * s, y: e.gy - 30 * s, w: 28 * s, h: 30 * s }, 0.25, { mult: 0.25, kb: 0.4, dir: e.dir });
      if (Math.random() < dt * 30) dust(A, e.x, e.gy, 1, { speed: [20, 80] });
      if (A.solid(e.x + e.dir * 10, e.gy - 8)) e.dead = true;
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.x + ox, r = 15 * H.sc(e) * (0.7 + e.t * 0.5), y = e.gy + oy - r, f = A.fade(e, 0.05, 0.35);
      ctx.globalAlpha = f * 0.5; V.disc(ctx, x, y, r, SKYC[1]); ctx.globalAlpha = f;
      for (let i = 0; i < 4; i++) V.crescent(ctx, x, y, r - i * 3, e.dir * e.t * 15 + i * 1.6, 4 - i * 0.6, i % 2 ? JADE : SKYC, 1.3);
      for (let i = 0; i < 3; i++) V.px(ctx, x - e.dir * (r + 4 + i * 7), y - 4 + i * 5, 7, 1, JADE[4]);
      ctx.globalAlpha = 1; V.light(x, y, r * 1.6, JGLOW, 0.25 * f);
    },
  };
  const FALLSKY = {
    name: 'Downburst', dmg: 26, cd: 7, mp: 6, kind: 'custom', life: 1.2,
    desc: 'The clouds open like an eye, and the sky falls out. A column of air flattens whoever is under it, then goes rolling off along the floor both ways.',
    spawn(e, g, A) {
      H.at(e, A, 0);
      const ax = A.aim(e, 150);
      e.tx = ax !== null ? ax : e.x + e.dir * 64; e.gy = H.floor(A, e.tx); e.top = Math.max(H.sky(A, e.tx, e.gy - 8), e.gy - 150);
      A.sfx('rumble', { dur: 0.6 }); A.sfx('whoosh');
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.t > 0.3 && !e.down) {
        e.down = true; e.x = e.tx;
        A.hit(e, { x: e.tx - 24 * s, y: e.top, w: 48 * s, h: e.gy - e.top + 2 }, { kb: 0.1, mult: 1.2, onHit: (t) => { if (!t.immovable) t.vy = 480; } });
        A.shake(9, 0.4); A.fx.flash('#e0fff6', 0.35, 0.16); A.fx.ripple(e.tx, e.gy - 8, 120, 0.5, 2); A.sfx('boom'); A.sfx('crash');
        for (const d of [-1, 1]) { A.spawn(e, ROLLER, { x: e.tx + d * 18, gy: e.gy, dir: d }); jgusts(A, e.tx + d * 14, e.gy - 5, 12, { angle: d > 0 ? -0.15 : Math.PI + 0.15, spread: 0.5, speed: [140, 340] }); }
        dust(A, e.tx, e.gy, 22, { speed: [60, 210], spread: 3.1 }); A.fx.decal('crack', e.tx, e.gy, { w: 44, life: 3, col: '#06342a' });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), x = e.tx + ox, gy = e.gy + oy, top = e.top + oy, g0 = U.clamp(e.t / 0.25, 0, 1), f = U.clamp((e.life - e.t) / 0.4, 0, 1), w = 22 * s;
      // the eye in the clouds: the far half of the ring first...
      const eye = (front) => { ctx.globalAlpha = g0 * f; for (let i = 0; i < 12; i++) { const a = (i / 12) * V.TAU + e.t * 1.6, z = Math.sin(a); if ((z >= 0) === front) V.blob(ctx, x + Math.cos(a) * 40 * s * g0, top + 8 + z * 7, (front ? 10 : 9) * s, SKYC, 3, 0.2, e.t * 3 + i); } ctx.globalAlpha = 1; };
      eye(false);
      ctx.globalAlpha = f; V.ellipse(ctx, x, top + 8, w * g0, 5 * g0, '#ffffff'); ctx.globalAlpha = 1;
      if (e.t > 0.2) {   // ...then the column that falls out of it
        const q = U.clamp((e.t - 0.2) / 0.1, 0, 1), yb = U.lerp(top + 8, gy, q * q), cf = e.down ? U.clamp(1 - (e.t - 0.5) / 0.3, 0, 1) : 1, ww = w * (e.down ? 0.6 + 0.4 * cf : 0.8);
        if (cf > 0) {
          for (let y = Math.round(top + 8); y < yb; y++) {
            const hw = ww * (0.88 + V.hash(Math.floor((y - e.t * 900) / 7), 3) * 0.16);
            ctx.globalAlpha = 0.45 * cf; V.px(ctx, x - hw, y, hw * 2, 1, JADE[2]);
            ctx.globalAlpha = 0.75 * cf; V.px(ctx, x - hw * 0.66, y, hw * 1.32, 1, JADE[4]);
            ctx.globalAlpha = cf; V.px(ctx, x - hw * 0.3, y, hw * 0.6, 1, '#ffffff');
          }
          for (let i = 0; i < 16; i++) { const yy = top + 8 + ((e.t * 900 + i * 47) % Math.max(1, yb - top - 8)); V.px(ctx, x + (V.hash(i, 5) - 0.5) * ww * 2, yy - 10, 1, 14, i % 2 ? '#ffffff' : JADE[1]); }
          V.ellipse(ctx, x, yb - 1, ww * 1.3, 4, '#ffffff');
        }
      }
      eye(true);
      if (e.down) { const k = (e.t - 0.3) / 0.6; if (k < 1) { ctx.globalAlpha = 1 - k; V.ring(ctx, x, gy - 2, 14 + k * 74 * s, '#ffffff', 2, 0.2); V.ring(ctx, x, gy - 2, 8 + k * 54 * s, JADE[3], 2, 0.2); ctx.globalAlpha = 1; } }
      V.light(x, gy - 30, 70 * s, JGLOW, (e.down ? 0.6 : 0.3) * f);
    },
  };

  const PRISON = {
    name: 'Air Prison', dmg: 8, cd: 9, mp: 7, kind: 'custom', life: 2.4, POP: 2.05,
    desc: 'A bubble of hard air closes round the nearest enemy and floats them up off the floor, while six blades orbit straight through it. Their friends get dragged in too. Then: pop.',
    spawn(e, g, A) {
      H.at(e, A, 50, -10);
      const t = A.near(A.p.cx, A.p.y, 170);
      e.tg = t; if (t) { const c = A.center(t); e.x = c.x; e.y = c.y; H.inflict(e, t, 'stagger'); }
      e.fy = H.floor(A, e.x) - 46; A.sfx('whoosh'); A.sfx('orbHum');
    },
    update(e, dt, g, A) {
      const s = H.sc(e), held = e.tg && !e.tg.dead;
      if (e.t < PRISON.POP) {
        if (held && e.tg.immovable) { const c = A.center(e.tg); e.x = c.x; e.y = c.y; } else e.y = U.approach(e.y, e.fy, 5, dt);
        if (held) carry(A, e.tg, e.x, e.y, 14, dt);
        for (const o of H.nearby(A, e.x, e.y, 90 * s)) if (o.t !== e.tg) carry(A, o.t, e.x + (o.c.x > e.x ? 12 : -12), e.y, 2.4, dt);
        A.tickR(e, e.x, e.y, 27 * s, 0.22, { kb: 0, mult: 0.8 });
        e.ct = (e.ct || 0) - dt; if (e.ct <= 0) { e.ct = 0.22; A.sfx('swing', { minGap: 0.05 }); jgusts(A, e.x, e.y, 2); }
      } else if (!e.pop) {
        e.pop = true; e.hit.clear(); A.hitR(e, e.x, e.y, 46 * s, { mult: 2.6, kb: 2, onHit: (t) => H.launch(t, 240) });
        A.shake(6, 0.3); A.fx.flash('#b0ffe8', 0.25, 0.15); A.fx.ripple(e.x, e.y, 110, 0.45, 1.8); A.sfx('boom'); A.sfx('crash', { minGap: 0.1 });
        A.fx.burst('shard', e.x, e.y, 18, { speed: [90, 240], R: JSPARK, size: [3, 6], life: [0.3, 0.7] });
        jgusts(A, e.x, e.y, 18, { speed: [140, 320] }); plumes(A, e, e.x, e.y, 9, 160);
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e);
      if (e.pop) {
        const k = Math.min(1, (e.t - PRISON.POP) / 0.35);
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, r = (22 + k * 44) * s; V.crescent(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.6, a, 6 * (1 - k), JADE, 1); }
        ctx.globalAlpha = 1 - k; V.ring(ctx, x, y, (24 + k * 34) * s, '#ffffff', 2); ctx.globalAlpha = 1; V.light(x, y, 60 * s, JGLOW, 0.6 * (1 - k)); return;
      }
      const g0 = Math.min(1, e.t / 0.2), tight = e.t > 1.8 ? 1 - ((e.t - 1.8) / 0.25) * 0.4 : 1, R = 25 * s * g0 * tight + Math.sin(e.t * 12) * 0.6;
      const blade = (i, front) => {   // six blades on three tilted orbits, passing behind it and in front
        const a = e.t * 7 + i * 2.09 + (i > 2 ? Math.PI : 0), tilt = (i % 3) * 1.047 - 0.5, z = Math.sin(a);
        if ((z > 0) !== front) return;
        const u = Math.cos(a) * R * 1.25, v = z * R * 0.4, bx = x + u * Math.cos(tilt) - v * Math.sin(tilt), by = y + u * Math.sin(tilt) + v * Math.cos(tilt);
        V.crescent(ctx, bx, by, front ? 12 * s : 9 * s, tilt + (Math.cos(a) > 0 ? 0 : Math.PI), front ? 4.5 : 3, front ? JADE : JADE.slice(0, 4), 1);
      };
      for (let i = 0; i < 6; i++) blade(i, false);
      ctx.globalAlpha = 0.22; V.disc(ctx, x, y, R, JADE[2]); ctx.globalAlpha = 1;
      for (let b = 0; b < 3; b++) { const a0 = e.t * 8 + b * 2.1; for (let q = 0; q < 2.4; q += 0.1) { const z = Math.sin(a0 + q); V.px(ctx, x + Math.cos(a0 + q) * R * 0.94, y + (b - 1) * R * 0.45 + z * R * 0.2, 1, 1, z > 0 ? JADE[5] : JADE[2]); } }
      V.ring(ctx, x, y, R, JADE[4], 1); V.ring(ctx, x, y, R - 1, JADE[3], 1);
      V.crescent(ctx, x, y, R * 0.78, -2.35, 3, ['#b0ffe8', '#ffffff'], 0.6); V.px(ctx, x + R * 0.45, y + R * 0.5, 2, 2, '#ffffff');
      for (let i = 0; i < 6; i++) blade(i, true);
      V.light(x, y, R * 1.8, JGLOW, 0.4);
    },
  };

  // --------------------------------------------------------- Celestial Cyclone
  /** Behind it all: a night-green sky, and the clouds turning round the top of the cyclone like a galaxy. */
  const C_SKY = {
    life: 6, layer: 'back',
    draw(e, ctx, ox, oy) {
      const t = e.t, f = U.clamp(Math.min(t / 0.5, (e.life - t) / 0.6), 0, 1), W0 = ctx.canvas.width, H0 = ctx.canvas.height, x = e.cx + ox;
      ctx.globalAlpha = 0.78 * f; V.px(ctx, 0, 0, W0, H0, '#04161a'); V.px(ctx, 0, 0, W0, H0 * 0.35, '#06242a');
      for (let i = 0; i < 40; i++) { ctx.globalAlpha = (0.15 + (i % 3) * 0.08) * f; V.px(ctx, ((i * 83 + t * (180 + (i * 31) % 200)) % (W0 + 80)) - 60, (i * 47) % H0, 24 + (i * 13) % 40, 1, JADE[2 + (i % 2)]); }
      const puff = (r, i) => {   // a galaxy of cloud overhead
        const n = 8 + r * 4, v = V.hash(i, r), a = t * (2.2 / r + 0.25) + ((i + v * 0.6) / n) * V.TAU, z = Math.sin(a), R = (r * 46 + v * 16) * Math.min(1, t / 0.7);
        return [x + Math.cos(a) * R, 36 + z * R * 0.13, 7 + v * 7 + (z > 0 ? 3 : 0), z];
      };
      const ringOf = (r, near) => { for (let i = 0; i < 8 + r * 4; i++) { const [cx, cy, rad, z] = puff(r, i); if ((z > 0) === near) V.blob(ctx, cx, cy, rad, C_CLOUD, near ? (z > 0.6 ? 3 : 2) : 1); } };
      ctx.globalAlpha = f;
      for (let r = 5; r >= 1; r--) ringOf(r, false);
      V.ellipse(ctx, x, 36, 34, 7, JADE[2]); V.ellipse(ctx, x, 36, 24, 5, JADE[3]); V.ellipse(ctx, x, 36, 13, 3, '#ffffff');   // the light at the top of it
      for (let r = 1; r <= 5; r++) ringOf(r, true);
      ctx.globalAlpha = 1;
    },
  };
  const C_CLOUD = ['#04201e', '#0c3a38', '#1c5c56', '#3a8a80', '#8ad4c4'];
  const JUNK = ['#8a5a32', '#c89058', '#5a5068', '#8a8098', '#4a8a3a'];
  const CYCLONE = {
    life: 5.9, END: 3.5, BEAT: 4.5,
    /** How far out the wind is at height q (0 the floor .. 1 the top). */
    rad: (q, g0) => (10 + Math.pow(q, 1.3) * 88) * g0,
    spawn(e, g, A) {
      const p = A.p, t = A.near(p.cx, p.y, 240);
      e.cx = t ? A.center(t).x : p.cx + e.dir * 90; e.fy = A.ground(e.cx, p.y + 2); e.ph = {}; e.cuts = []; e.nt = 0.8;
      e.junk = []; for (let i = 0; i < 26; i++) e.junk.push({ q: A.rnd(0.05, 1), a: A.rnd(0, 6.28), w: 3 + (i % 4) * 2, h: 2 + (i % 3), c: JUNK[i % 5], v: A.rnd(0.08, 0.2) });
      A.spawn(e, C_SKY, { cx: e.cx, life: CYCLONE.life }); A.sfx('rumble', { dur: 4 }); A.sfx('whoosh');
    },
    update(e, dt, g, A) {
      const t = e.t, g0 = U.clamp(t / 0.6, 0, 1), C = CYCLONE;
      for (const j of e.junk) { j.q = (j.q + j.v * dt) % 1; j.a += dt * (7 - j.q * 3); }
      if (t < C.BEAT) {
        A.shake(t < C.END ? 2.2 : 1.2, 0.05);
        for (const o of A.targets()) {   // everybody goes up and round
          const c = A.center(o); if (o.immovable || Math.abs(c.x - e.cx) > 260) continue;
          const a = (e.ph[o.uid] = (e.ph[o.uid] === undefined ? (c.x < e.cx ? Math.PI : 0) : e.ph[o.uid]) + dt * 5.2), hh = 46 + (o.uid % 4) * 20;
          carry(A, o, e.cx + Math.cos(a) * (20 + hh * 0.3), e.fy - hh, 3 + g0 * 5, dt);
        }
        if (t < C.END) A.tick(e, { x: e.cx - 120, y: e.fy - 230, w: 240, h: 236 }, 0.2, { mult: 0.36, kb: 0 });
        if (Math.random() < dt * 50) dust(A, e.cx + A.rnd(-30, 30), e.fy, 1, { speed: [50, 190] });
        if (Math.random() < dt * 30) { const d = Math.random() < 0.5 ? -1 : 1; A.fx.emit('streak', e.cx + d * A.rnd(120, 230), e.fy - A.rnd(4, 150), { vx: -d * 420, vy: 0, R: JSPARK, size: 16, life: 0.35 }); }
      }
      e.nt -= dt;
      if (t < C.END && e.nt <= 0) {   // blades the size of houses, round and round
        e.nt = 0.21; e.cuts.push({ t, y: e.fy - A.rnd(18, 140), d: e.cuts.length % 2 ? 1 : -1, r: A.rnd(58, 96) }); if (e.cuts.length > 6) e.cuts.splice(0, 2);
        for (const o of H.nearby(A, e.cx, e.fy - 60, 170)) A.damage(e, o.t, 0.36, 0);
        A.sfx('swing', { minGap: 0.05 });
      }
      if (t > C.END && !e.hush) { e.hush = true; A.sfx('orbHum'); A.sfx('whoosh'); }   // the wings open
      if (t > C.BEAT && !e.fin) {   // and they beat. Once.
        e.fin = true; e.x = e.cx;
        for (const o of H.nearby(A, e.cx, e.fy - 60, 320)) { A.damage(e, o.t, 5, 3); H.launch(o.t, 360); }
        A.fx.flash('#ffffff', 0.85, 0.4); A.fx.focus(e.cx, e.fy - 70, 0.5, JADE[4]); A.fx.ripple(e.cx, e.fy - 60, 260, 0.8, 2.8); A.shake(14, 0.8); if (A.g.impact) A.g.impact(0.1);
        A.sfx('boom'); A.sfx('crash'); A.sfx('shockwave'); A.sfx('whoosh');
        for (const d of [-1, 1]) jgusts(A, e.cx + d * 10, e.fy - 50, 40, { angle: d > 0 ? 0 : Math.PI, spread: 1.4, speed: [200, 560], size: [12, 26], life: [0.3, 0.7], jitter: 40 });
        dust(A, e.cx, e.fy, 34, { speed: [100, 320], spread: 3.1 }); plumes(A, e, e.cx, e.fy - 80, 34, 340);
        for (const j of e.junk) A.fx.emit('debris', e.cx + Math.cos(j.a) * C.rad(j.q, 1), e.fy - j.q * 190, { vx: Math.cos(j.a) * 260, vy: A.rnd(-160, 40), col: j.c, size: 3, life: 1.2 });
      }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, C = CYCLONE, x = e.cx + ox, gy = e.fy + oy, g0 = U.clamp(t / 0.6, 0, 1), ease = g0 * g0 * (3 - 2 * g0), tall = Math.round((gy + 2) * ease);
      const f = t < C.BEAT ? 1 : Math.max(0, 1 - (t - C.BEAT) / 0.18);
      if (t > C.END - 0.1) {   // the colossal wings behind the storm: they unfold, rear back, and beat
        const o = U.clamp((t - C.END + 0.1) / 0.6, 0, 1), up = U.clamp((t - C.END - 0.45) / 0.45, 0, 1), dn = U.clamp((t - C.BEAT + 0.06) / 0.14, 0, 1), wf = U.clamp(1 - (t - C.BEAT - 0.5) / 0.6, 0, 1);
        const ang = 0.35 - o * 0.35 - up * 0.45 + dn * 1.25;
        ctx.globalAlpha = wf * Math.min(1, o * 2) * 0.95;
        for (const d of [-1, 1]) V.put(ctx, wing(0.15 + o * 0.85, false, true), x + d * 8, gy - 56, { ax: WX / WW, ay: WY / WH, ang: d * ang, flip: d < 0 });
        ctx.globalAlpha = 1; V.light(x, gy - 70, 150, JGLOW, 0.45 * wf * o);
      }
      if (f > 0) {
        const piece = (j) => { const px = x + Math.cos(j.a) * C.rad(j.q, g0) * 1.05 - j.w / 2, py = gy - j.q * 190 * g0 + Math.sin(j.a) * 5; V.px(ctx, px, py, j.w, j.h, j.c); V.px(ctx, px, py, j.w, 1, '#d4fff2'); };
        ctx.globalAlpha = f * (t > C.END ? 0.55 : 1);
        for (const j of e.junk) if (Math.sin(j.a) < 0) piece(j);
        if (tall > 4) V.funnel(ctx, x, gy, tall, 9 * ease, 96 * ease, t, JADE, { a: 0.42, bands: 6, sway: 12, speed: 8 });
        for (const j of e.junk) if (Math.sin(j.a) >= 0) piece(j);
        for (const c of e.cuts) {
          const k = (t - c.t) / 0.42; if (k >= 1) continue;
          const a = c.d * (-1.9 + k * 3.8) + (c.d > 0 ? 0 : Math.PI);
          ctx.globalAlpha = f * (1 - k * k); V.crescent(ctx, x + Math.cos(a) * c.r * 0.35, c.y + oy + Math.sin(a) * 8, c.r, a, 10, JADE, 0.75);
        }
        ctx.globalAlpha = 1;
        V.light(x, gy - 70, 130, JGLOW, 0.35 * f);
      }
      if (e.fin) {
        const k = (t - C.BEAT) / 0.8;
        if (k < 1) {
          ctx.globalAlpha = 1 - k; V.ring(ctx, x, gy - 4, 20 + k * 230, '#ffffff', 3, 0.16); V.ring(ctx, x, gy - 4, 10 + k * 180, JADE[3], 2, 0.16); V.ring(ctx, x, gy - 60, 16 + k * 170, JADE[4], 2); ctx.globalAlpha = 1;
          for (let i = 0; i < 10; i++) V.curl(ctx, x + (i % 2 ? 1 : -1) * 24, gy - 8 - i * 14, 120 + (i * 23) % 60, 10 + (i % 3) * 4, i % 2 ? 1 : -1, k, JADE[3 + (i % 3)], i % 3 ? 1 : -1);
        }
      }
    },
  };

  // ---------------------------------------------------------------- the awakened kit
  AW.wind = {
    color: '#2affc8', up: '#ffffff', status: 'launch', fx: 'gusts', crisp: true, ramp: JADE,
    block: ['Gale Shroud', 'swirl'],
    icons: ['splitter', 'pressure', 'feathers', 'downburst', 'airPrison'],
    look: {
      fx(ctx, F) {   // a thin halo of wind, and your eyes lit
        const q = F.at('headTop'), t = F.t;
        for (let i = 0; i < 18; i++) { const a = t * 5 + i * 0.22, z = Math.sin(a); V.px(ctx, q.x + Math.cos(a) * 6, q.y - 3 + z * 1.6, 1, 1, i > 13 ? '#ffffff' : z > 0 ? JADE[3] : JADE[2]); }
        const ey = F.at('eye'); V.px(ctx, ey.x, ey.y, 1, 1, JADE[4]); V.light(ey.x, ey.y, 6, JGLOW, 0.5);
      },
    },
    idle: {
      pose: OLD.idle ? OLD.idle.pose : (t) => W.IDLE.crossed(t, { lean: 0 }),
      fx(ctx, F) {   // hovering on a little whirl of air
        for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const a = F.t * (6 - r * 2) + i * 0.24 + r * 2, R = 10 - r * 3.5; V.px(ctx, F.x + Math.cos(a) * R, F.ground - 1 - r * 2 + Math.sin(a) * 1.6, 2, 1, i > 8 ? '#ffffff' : JADE[3 - r]); }
      },
    },
    run: {
      pose: OLD.run ? OLD.run.pose : (ph) => W.RUN.airplane(ph),
      back(ctx, F) { for (let k = 0; k < 3; k++) { const y = F.y - 6 - k * 7, q = (F.t * 2.2 + k * 0.33) % 1; V.curl(ctx, F.x - F.d * 6, y, 16 + k * 3, 4, -F.d, q, JADE[3 + (k % 2)], k % 2 ? 1 : -1); } },
      step(A, p, dt) { if (W.every(p, 'jgust', 0.07, dt)) jgusts(A, p.cx - p.facing * 6, p.y + A.rnd(2, p.h), 1, { speed: [40, 110], angle: p.facing > 0 ? Math.PI : 0, spread: 0.2 }); },
    },
    dash: {
      name: 'Zephyr Slip', style: 'blink', dmg: 12, life: 1.1,
      update(e, dt, g, A) {
        if (H.dashing(e, A)) {
          if (!e.go) { e.go = true; plumes(A, e, A.p.cx, A.p.y + 10, 9, 110); }
          H.dashBody(e, A, { kb: 0.5 });
          const q = H.end(e); if (Math.random() < 0.6) A.spawn(e, DOWN, { x: q.x, y: q.y + A.rnd(-8, 8), vx: A.p.facing * 60, vy: A.rnd(-40, 10), dmg: 0 });
          return;
        }
        if (!e.done) { e.done = true; const q = H.end(e); plumes(A, e, q.x, q.y, 6, 90); jgusts(A, q.x, q.y, 8); A.sfx('cloth', { minGap: 0.05 }); }
        if (H.since(e) > 0.1 && !e.sliced && e.pts.length > 1) { e.sliced = true; e.hit.clear(); const sp = H.span(e); A.hit(e, { x: sp.x0 - 6, y: e.pts[0].y - 14, w: sp.x1 - sp.x0 + 12, h: 28 }, { mult: 0.7, kb: 0.2 }); A.sfx('swing'); }
      },
      draw(e, ctx, ox, oy) {   // a ribbon of feathers where you went, then the path gets cut to pieces
        if (!e.pts || e.pts.length < 2) return;
        const a = e.pts[0], b = H.end(e), L = b.x - a.x, d = L < 0 ? -1 : 1, s = H.since(e), f = Math.max(0, 1 - s / 0.8);
        if (Math.abs(L) < 4) return;
        for (let i = 0; i * 9 < Math.abs(L); i++) { const q = (i * 9) / Math.abs(L), w = Math.sin(q * 9 + e.t * 10) * 5; ctx.globalAlpha = f * 0.85; V.feather(ctx, a.x + L * q + ox, a.y + w + oy, 9, 1.6, (d > 0 ? 0 : Math.PI) + Math.cos(q * 9 + e.t * 10) * 0.6, PLUME); }
        ctx.globalAlpha = 1;
        if (s > 0.1 && s < 0.5) { const k = (s - 0.1) / 0.4; for (let i = 0; i < 4; i++) { const x = a.x + L * (i + 0.5) / 4 + ox, y = a.y + oy, an = (i % 2 ? 1 : -1) * 0.9, c = Math.cos(an) * 18, q = Math.sin(an) * 18; V.stroke(ctx, x - c, y - q, x + c, y + q, 2.6, JADE, Math.min(1, 0.15 + k * 0.85 + i * 0.03)); } }
        V.light((a.x + b.x) / 2 + ox, a.y + oy, Math.abs(L) * 0.5 + 12, JGLOW, 0.35 * f);
      },
    },
    guard: {
      name: 'Gale Shroud', sound: 'whoosh',
      draw(ctx, G) {   // wings shut tight, in front of you and behind
        const { x, bot, h, t, d, up, cx } = G, y = bot - h * 0.66, br = Math.sin(t * 6) * 0.05, s = up ? 0.95 : 0.8;
        putWing(ctx, cx + d * 1, y - 3, d, 0.42, 0.42 - br, s, true);
        putWing(ctx, cx - d * 5, y, d, 0.42, 0.5 + br, s);
        V.slash(ctx, cx - d * 4, y + 6, 24 * s, d > 0 ? -1.1 : Math.PI + 1.1, d > 0 ? 1.1 : Math.PI - 1.1, 2, JADE, 0.35 + 0.1 * Math.sin(t * 8));
        for (let i = 0; i < 20; i++) { const a = t * 10 + i * 0.31, yy = bot - 2 - (i / 20) * h; if (Math.sin(a) > 0) V.px(ctx, x + Math.cos(a) * 12, yy, 3, 1, i % 3 ? JADE[3] : '#ffffff'); }
        V.light(x, bot - h / 2, 24, JGLOW, 0.4);
      },
      hit(g, x, y, d) {
        V.burst(g, 'streak', x, y, 20, { speed: [140, 320], angle: d > 0 ? 0 : Math.PI, spread: 1.8, R: JSPARK, size: [9, 16], life: [0.15, 0.4] });
        V.burst(g, 'leaf', x, y, 8, { speed: [50, 150], col: ['#d4fff2', '#8ae0cc', '#ffffff'], size: 2, life: [0.6, 1.2] });
      },
    },
    m1: WB_M1,
    s: [SPLITTER, BOMB, PEACOCK, FALLSKY, PRISON],
    ult: {
      name: 'Celestial Cyclone', dmg: 20,
      desc: 'A cyclone stands up from the battlefield to the heavens with half the scenery inside it, and blades the size of houses go round and round. Then a pair of colossal wings opens behind the storm... and beats, once.',
      charge: {
        pose: OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', lift: 12,
        draw(ctx, x, y, k, t) {
          const o = Math.min(1, k * 1.5), fl = Math.sin(t * 5) * 0.12;
          for (const d of [-1, 1]) putWing(ctx, x + d * 2, y - 2, d, o, -0.1 + fl, 0.8 + k * 0.35);   // your wings, opening as far as they go
          for (let b = 0; b < 2; b++) for (let i = 0; i < 40 * k; i++) { const a = i * 0.3 - t * 11 + b * Math.PI, z = Math.sin(a), r = 12 + i * 0.35; V.px(ctx, x + Math.cos(a) * r, y + 18 - i * 0.9, z > 0 ? 3 : 1, 1, z > 0 ? JADE[5] : JADE[2]); }
          V.ring(ctx, x, y + 18, 14 + ((t * 50) % 30), JADE[4], 1, 0.25);
          V.light(x, y, 46 + k * 20, JGLOW, 0.35 + k * 0.25);
        },
      },
      run(A, e0) {
        W.hold(A, OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', 14, 4.7);
        for (let i = 0; i <= 6; i++) wing(i / 6, false, true);   // (paint the colossal wings now, while the screen is still white)
        A.spawn(e0, CYCLONE, {});
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      jgusts(A, x, y, sp ? 2 : 4 + Math.min(6, Math.round(dmg / 6)));
      if (!sp) A.spawn(e, J_HIT, { x, y, r: 7 + Math.min(9, dmg / 5), a: Math.random() * V.TAU, dmg: 0 });
    },
    /** Every third awakened punch: a couple of feathers shaken loose. */
    finish(A, e, x, y) { plumes(A, e, x, y, 2, 80); },
    passive: {
      // SECOND WIND: everything you cut gets cut again, 0.4 s later
      init(m) { m.seen = new Map(); m.open = 0.35; m.beat = 0; m.n = 0; },
      onHit(m, A, tg, dmg, e, sp) {
        if (sp || e.echo || dmg < 2) return;
        const now = A.g.t || 0, last = m.seen.get(tg.uid);
        if (last !== undefined && now >= last && now - last < (e.isUlt ? 0.4 : 0.16)) return;   // (a storm of tiny hits echoes a few times a second, not every time)
        m.seen.set(tg.uid, now); m.n = 0.5;
        const c = A.center(tg);
        A.spawn(e, ECHO, { tg, x: c.x, y: c.y, dmg: Math.max(1, dmg * 0.4), echo: true });
      },
      update(m, A, dt) {
        const p = A.p, want = m.beat > 0 ? 1 : !p.onGround ? 0.95 : Math.abs(p.vx) > 40 ? 0.7 : 0.42;
        m.beat = Math.max(0, (m.beat || 0) - dt); m.n = Math.max(0, (m.n || 0) - dt); m.open = U.approach(m.open === undefined ? 0.35 : m.open, want, 9, dt);
      },
      back(ctx, F) {   // your wings
        if (F.p && F.p.blocking) return;   // (they're busy: Gale Shroud)
        const m = F.m, p = F.p, air = p && !p.onGround, o = m.open === undefined ? 0.4 : m.open, fl = Math.sin(F.t * (air ? 13 : 3)) * (air ? 0.3 : 0.06) - (m.beat > 0 ? 0.35 : 0);
        const x = F.x - F.d * 2, y = F.y - 14;
        putWing(ctx, x + F.d * 3, y - 1, -F.d, o * 0.9, fl - 0.12, 0.62, true);
        putWing(ctx, x, y, -F.d, o, fl + 0.14, 0.72);
        V.light(x - F.d * 12, y - 4, 22, JGLOW, 0.22 + (m.n > 0 ? 0.2 : 0));
      },
    },
  };
})(window.ERX = window.ERX || {});
