/*
 * FIRE: the whole moveset (format: js/data/kits/_kit.js), drawn with the VFX toolkit (js/render/vfx.js).
 *
 * The mechanic: HEAT. Every fire hit stokes it (the gauge after ELEMENT on the HUD). The hotter you are,
 * the harder you burn (up to +25% damage), and embers start rising off you. At full heat you OVERHEAT:
 * your next skill goes off as its BLAZE version and spends the heat. Stop fighting and you cool down.
 *
 *   M1    Flame Slash        slash, backslash, then a palm of fire that bursts
 *   M1+   Dragon Claws       rakes of three burning lines; every third swing is a great X
 *   S1    Fireball           a roaring fireball: an explosion, a scorch mark, burning ground   (BLAZE: three)
 *   S2    Fissure Eruption   a glowing crack races along the ground, geysers of flame burst out of it (BLAZE: twice as many, taller)
 *   S3    Ring of Fire       walls of fire roll out both ways from you and leave the ground burning   (BLAZE: bigger, longer)
 *   S4    Dragon's Breath    a roaring torrent of fire, white-hot at your mouth, smoke at the far end (BLAZE: white-hot all the way)
 *   S5    Phoenix Dive       rise on wings of fire, dive into the ground: an explosion and burning feathers (BLAZE: a ring of fire too)
 *   ULT   Inferno Supernova  a tiny star swells above you drinking in the flames, collapses... and goes supernova
 *   DASH+ Afterburner        a jet of flame behind you, a burning trail, a burst where you stop
 *   BLOCK Flame Ward         a wall of roaring fire
 */
(function (ERX) {
  'use strict';

  const K = ERX.Kits, H = ERX.KitHelp, V = ERX.VFX;
  const Phys = () => ERX.GameEngine.Physics;

  // ------------------------------------------------------------------ colours
  const FIRE = ['#2a1218', '#7a1e12', '#d2361a', '#ff7f24', '#ffc23e', '#fff2b0'];   // char -> white-hot
  const HOT = ['#5a1a10', '#d2361a', '#ff8a2a', '#ffd04a', '#fff2b0', '#ffffff'];    // a notch hotter (blazing, the supernova)
  const EMBER = ['#7a1e12', '#d2361a', '#ff7f24', '#ffc23e', '#fff2b0'];            // particles cool down this
  const SMOKE = ['#141016', '#2a2226', '#3e3434', '#5a4a44'];
  const GLOW = '#ff6a1a', GLOW_HOT = '#fff2b0';
  const flip = (a, d) => (d > 0 ? a : Math.PI - a);   // mirror a screen angle when facing left

  // ------------------------------------------------------------------ HEAT
  /** Overheated? Then spend it: the skill goes off as its BLAZE version. */
  function blaze(A) {
    const m = A.mech;
    if (!m.over) return false;
    m.over = false; m.heat = 0; m.idle = 0;
    A.fx.flash(GLOW, 0.22, 0.25);
    return true;
  }

  // ------------------------------------------------------------ shared effects
  /** A burst of light where a hit lands. */
  const HIT = {
    life: 0.16,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, r = e.r;
      if (k < 0.4) V.disc(ctx, x, y, r * 0.5 * (1 - k), FIRE[5]);
      ctx.globalAlpha = 1 - k;
      V.ring(ctx, x, y, r * (0.5 + k), FIRE[4], 1);
      ctx.globalAlpha = 1;
      V.light(x, y, r * 2, GLOW, 0.45 * (1 - k));
    },
  };
  /** An explosion that hurts what it catches: e.size (radius), e.mult, e.kb, e.white (hotter), e.debris, e.hurt (false: just for show). */
  const BOOM = {
    life: 0.7,
    spawn(e, g, A) {
      const s = e.size;
      e.seed = 1 + ((Math.random() * 997) | 0);
      if (e.hurt !== false) A.hitR(e, e.x, e.y, s * 0.9, { kb: e.kb === undefined ? 1.2 : e.kb, mult: e.mult || 1 });
      if (ERX.ElementSfx) ERX.ElementSfx.boom('fire', s, !!e.isAwk, !!e.isUlt);
      A.sfx(s > 60 ? 'azureNovaBoom' : 'boom', { minGap: 0.05 });
      A.shake(Math.min(8, 1 + s / 12), 0.15 + s / 260);
      A.fx.ripple(e.x, e.y, s * 1.5, 0.4, Math.min(1.6, s / 30));
      A.fx.burst('spark', e.x, e.y, Math.round(8 + s / 2.5), { speed: [70, 130 + s * 3], R: EMBER, glow: 3, life: [0.25, 0.6] });
      A.fx.burst('ember', e.x, e.y, Math.round(6 + s / 3), { speed: [20, 50 + s], R: EMBER, glow: 2, life: [0.6, 1.5], size: 2 });
      A.fx.burst('smoke', e.x, e.y - s * 0.3, Math.round(3 + s / 8), { speed: [10, 25 + s * 0.4], R: SMOKE, size: [2, 4], grow: 4 + s * 0.3, life: [0.9, 1.6], a: 0.5 });
      const gy = A.ground(e.x, e.y - 4);
      if (gy - e.y < s) {
        A.fx.decal('scorch', e.x, gy, { w: s * 1.3, life: 7 });
        if (e.debris !== false) A.fx.burst('debris', e.x, gy - 2, Math.round(3 + s / 8), { speed: [70, 170], angle: -Math.PI / 2, spread: 2.4, col: ['#3a2a28', '#5a4038', '#2a1e1e'], hi: '#7a5a48', size: [1, 3] });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, s = e.size;
      V.explosion(ctx, x, y, s, k, e.white ? HOT : FIRE, e.seed);
      V.light(x, y, s * (1.8 - k), GLOW, 0.6 * (1 - k));
      if (k < 0.25) V.light(x, y, s, GLOW_HOT, 0.7 * (1 - k * 4));
      A.fx.lamp(e.x, e.y, s * 3 * (1 - k), '#ff8a3a', 1 - k);
    },
  };
  /** Burning ground: e.w wide, e.mult per tick, e.tall (taller flames). Lands on the ground under (x, y). */
  const BURN = {
    life: 2.4,
    spawn(e, g, A) {
      e.gy = A.ground(e.x, e.y - 8);
      e.w = e.w || 24;
      e.seed = 1 + ((Math.random() * 997) | 0);
      A.fx.decal('scorch', e.x, e.gy, { w: e.w * 1.1, life: e.life + 3 });
    },
    update(e, dt, g, A) {
      A.tick(e, { x: e.x - e.w / 2, y: e.gy - 16, w: e.w, h: 16 }, 0.4, { mult: e.mult || 0.22, kb: 0 });
      if (Math.random() < dt * e.w * 0.3) A.fx.emit('ember', e.x + A.rnd(-e.w / 2, e.w / 2), e.gy - 3, { vx: A.rnd(-8, 8), vy: A.rnd(-45, -15), R: EMBER, glow: 2 });
      if (Math.random() < dt * e.w * 0.05) A.fx.emit('smoke', e.x + A.rnd(-e.w / 2, e.w / 2), e.gy - 12, { vy: -16, R: SMOKE, size: 2, grow: 6, a: 0.3, life: 1.2 });
    },
    draw(e, ctx, ox, oy, A) {
      const f = A.fade(e, 0.15, 0.8), x = e.x + ox, gy = e.gy + oy;
      const h = (7 + e.w * 0.14) * f * (e.tall || 1);
      V.blaze(ctx, x, gy, e.w, h, e.t + e.seed * 0.01, FIRE, e.seed);
      V.light(x, gy - h * 0.4, e.w * 0.75, GLOW, 0.32 * f);
      A.fx.lamp(e.x, e.gy - 6, e.w * 2, '#ff7a2a', f);
    },
  };
  /** Embers fly off whatever's burning. */
  function sparksAt(A, x, y, n, dir) {
    A.fx.burst('spark', x, y, n, { speed: [50, 150], angle: dir === undefined ? undefined : dir > 0 ? 0 : Math.PI, spread: 2, R: EMBER, glow: 2, life: [0.15, 0.4] });
  }

  // ---------------------------------------------------------------- the moves
  const M1 = {
    name: 'Flame Slash', dmg: 8, cd: 0.3, kind: 'custom', life: 0.4,
    desc: 'Slash, backslash, then a palm of fire that bursts in their face. Every hit stokes your Heat.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_fireStep');
      e.seed = Math.random() * 50;
      H.at(e, A, 4, -1);
      if (e.step === 2) { e.life = 0.32; A.p.ab.cd.m1 = 0.48; A.p.vx += e.dir * 50; A.sfx('ignite', { minGap: 0.05 }); }
      else A.sfx('swing');
    },
    update(e, dt, g, A) {
      H.at(e, A, 4, -1);
      const s = H.sc(e), k = H.k(e);
      if (e.step < 2) {
        const sw = Math.min(1, e.t / 0.22);   // the swing itself takes 0.22 s; its flames hang in the air a moment longer
        if (sw < 0.8) H.melee(e, A, 30 * s, 30 * s, { kb: 0.45 });
        if (sw < 1 && Math.random() < dt * 90) {
          const [a0, a1] = e.step === 0 ? [-1.3, 1.1] : [1.15, -1.25], a = flip(a0 + (a1 - a0) * Math.min(1, sw * 2.8), e.dir);
          A.fx.emit('ember', e.x + Math.cos(a) * 17 * s, e.y + Math.sin(a) * 17 * s, { vx: e.dir * A.rnd(30, 90), vy: A.rnd(-70, -10), R: EMBER, glow: 2, life: 0.5 });
        }
      } else {
        if (k > 0.12 && !e.popped) { e.popped = true; A.spawn(e, BOOM, { x: e.x + e.dir * 24 * s, y: e.y, size: 13 * s, mult: 1.6, kb: 1.4, debris: false }); }
        if (!e.popped) H.melee(e, A, 30 * s, 18 * s, { kb: 1, mult: 1.2 });
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e), k = H.k(e), d = e.dir;
      if (e.step < 2) {
        const sw = Math.min(1, e.t / 0.22), [a0, a1] = e.step === 0 ? [-1.3, 1.1] : [1.15, -1.25];
        const A0 = flip(a0, d), A1 = flip(a1, d), r = 17 * s;
        // a softer, wider sweep of fire behind the blade, then the blade itself
        V.slash(ctx, x - d, y, r - 3 * s, A0, A1, 5 * s, EMBER, Math.min(1, sw * 0.9));
        V.slash(ctx, x, y, r, A0, A1, 7 * s, FIRE, sw);
        // licks of flame streaming off the outside edge as it sweeps
        const head = Math.min(1, sw * 2.8), tail = V.clamp((sw - 0.28) / 0.72, 0, 1);
        if (sw < 1) for (let i = 0; i < 7; i++) {
          const u = 0.06 + i * 0.145;
          if (u > head || u < tail) continue;
          const a = A0 + (A1 - A0) * u, up = -Math.PI / 2, la = a + (up - a) * 0.35;   // outward, leaning upward
          V.tongue(ctx, x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), (5 + (i % 3) * 2) * s, 4 * s, la, e.t * 1.3 + i, FIRE, e.seed + i * 2);
        }
        // flames left hanging along the arc: they lick upward and gutter out
        const fade = 1 - Math.max(0, (e.t - 0.12) / (e.life - 0.12));
        for (let i = 0; i < 6; i++) {
          const u = 0.08 + i * 0.17;
          if (u > head || fade <= 0) continue;
          const a = A0 + (A1 - A0) * u;
          V.flame(ctx, x + Math.cos(a) * (r - 2 * s), y + Math.sin(a) * (r - 2 * s) + 2, 4 * s * (0.5 + fade * 0.5), (5 + (i % 2) * 4) * s * fade, e.t * 1.5, FIRE, e.seed + i);
        }
        V.light(x + d * 9 * s, y, 22 * s, GLOW, 0.5 * fade);
      } else {
        // the palm: a jet of fire out of your hand
        const L = 28 * s * Math.min(1, k * 5);
        V.tongue(ctx, x, y, L, 12 * s * (1 - k * 0.45), d > 0 ? 0 : Math.PI, e.t, FIRE, e.seed);
        V.light(x + d * L * 0.5, y, 20 * s, GLOW, 0.5 * (1 - k));
      }
    },
  };

  const M1UP = {
    name: 'Dragon Claws', dmg: 11, cd: 0.32, kind: 'custom', life: 0.5,
    desc: 'Rake with claws of fire: three burning lines that keep scorching whatever they cross. Every third swing is a great burning X.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_clawStep');
      H.at(e, A, 2, -1);
      e.ox = e.x; e.oy = e.y;
      e.seed = Math.random() * 50;
      if (e.step === 2) { e.life = 0.6; A.p.ab.cd.m1 = 0.52; A.sfx('azureClaw', { minGap: 0.05 }); } else A.sfx('swing');
      A.p.vx += e.dir * 30;
    },
    update(e, dt, g, A) {
      const s = H.sc(e), k = H.k(e), reach = (e.step === 2 ? 40 : 34) * s;
      const box = { x: e.dir > 0 ? e.ox : e.ox - reach, y: e.oy - 18 * s, w: reach, h: 34 * s };
      if (k < 0.35) A.hit(e, box, { kb: e.step === 2 ? 1.3 : 0.6, mult: e.step === 2 ? 1.5 : 1 });
      else A.tick(e, box, 0.15, { kb: 0, mult: 0.22 });   // the lines keep burning for a moment
      if (e.step === 2 && !e.popped && k > 0.2) { e.popped = true; sparksAt(A, e.ox + e.dir * reach * 0.55, e.oy, 14); A.shake(2.5, 0.12); A.fx.ripple(e.ox + e.dir * reach * 0.55, e.oy, 30, 0.3, 0.8); }
      if (Math.random() < dt * 40) A.fx.emit('ember', e.ox + e.dir * A.rnd(4, reach), e.oy + A.rnd(-14, 14), { vy: A.rnd(-50, -15), vx: A.rnd(-10, 10), R: EMBER, glow: 2, life: 0.6 });
    },
    draw(e, ctx, ox, oy) {
      const x = e.ox + ox, y = e.oy + oy, s = H.sc(e), k = H.k(e), d = e.dir;
      const burn = k > 0.35 ? 1 - (k - 0.35) / 0.65 : 1;
      if (e.step < 2) {
        const up = e.step === 0;
        for (let i = 0; i < 3; i++) {
          const x0 = x + d * (8 + i * 6) * s, x1 = x + d * (20 + i * 6) * s;
          const y0 = y + (up ? -14 : 12) * s, y1 = y + (up ? 12 : -14) * s;
          V.stroke(ctx, x0, y0, x1, y1, 2.2 * s, FIRE, Math.min(0.99, k * 1.1));
          if (k > 0.2) V.flame(ctx, (x0 + x1) / 2, Math.max(y0, y1) - 6 * s, 3 * s, 6 * s * burn, e.t * 1.4, FIRE, e.seed + i);
        }
      } else {
        // the X
        const r = 18 * s, cx = x + d * 22 * s;
        V.stroke(ctx, cx - d * r, y - r, cx + d * r, y + r, 3.6 * s, HOT, Math.min(0.99, k * 1.2));
        V.stroke(ctx, cx - d * r, y + r, cx + d * r, y - r, 3.6 * s, HOT, Math.min(0.99, Math.max(0, k * 1.2 - 0.08)));
        if (k > 0.15) V.blaze(ctx, cx, y + r * 0.6, r * 1.2, 12 * s * burn, e.t * 1.3, FIRE, e.seed, 3);
      }
      V.light(x + d * 20 * s, y, 26 * s, GLOW, 0.45 * burn);
    },
  };

  const FIREBALL = {
    name: 'Fireball', dmg: 18, cd: 4, mp: 5, kind: 'custom', life: 1.5,
    desc: 'Hurl a roaring fireball. It bursts in a rolling explosion and leaves the ground burning. OVERHEATED: three at once.',
    spawn(e, g, A) {
      H.at(e, A, 10, -2);
      if (!e.child && blaze(A)) { e.blz = true; for (const a of [-0.22, 0.22]) A.spawn(e, FIREBALL, { child: true, blz: true, ang: a, x: e.x, y: e.y }); }
      const a = e.ang || 0, sp = 230;
      e.vx = Math.cos(a) * sp * e.dir; e.vy = Math.sin(a) * sp;
      e.big = e.blz ? 1.2 : 1;
      if (!e.child) { A.sfx('azureFireball', { minGap: 0.05 }); sparksAt(A, e.x, e.y, 8, e.dir); }
    },
    update(e, dt, g, A) {
      const s = H.sc(e) * e.big, r = 6 * s, spd = e.up ? 1.2 : 1;
      e.x += e.vx * dt * spd; e.y += e.vy * dt * spd;
      if (Math.random() < dt * 55) A.fx.emit('ember', e.x - e.vx * 0.03, e.y + A.rnd(-r, r) * 0.6, { vx: -e.vx * 0.12 + A.rnd(-12, 12), vy: A.rnd(-35, 0), R: EMBER, glow: 2, life: 0.6 });
      if (Math.random() < dt * 16) A.fx.emit('smoke', e.x - e.vx * 0.05, e.y - 2, { vx: -e.vx * 0.06, vy: -12, R: SMOKE, size: 2, grow: 6, a: 0.4, life: 0.9 });
      const hit = A.hit(e, { x: e.x - r, y: e.y - r, w: r * 2, h: r * 2 }, { kb: 0.4, mult: 0.5 });
      if (hit || A.solid(e.x + Math.sign(e.vx) * r, e.y) || A.solid(e.x, e.y + r) || e.t > 1.3) {
        A.spawn(e, BOOM, { x: e.x, y: e.y, size: 24 * s, mult: 1.2 });
        const gy = A.ground(e.x, e.y - 4);
        if (gy - e.y < 44) A.spawn(e, BURN, { x: e.x, y: gy, w: 26 * s, life: 2.4 });
        e.dead = true;
      }
    },
    draw(e, ctx, ox, oy, A) {
      const s = H.sc(e) * e.big, x = e.x + ox, y = e.y + oy, r = 6 * s;
      V.fireball(ctx, x, y, r, e.t, e.blz ? HOT : FIRE, Math.atan2(e.vy, e.vx));
      V.light(x, y, r * 3.4, GLOW, 0.55);
      V.light(x, y, r * 1.4, GLOW_HOT, 0.35);
      A.fx.lamp(e.x, e.y, 70, '#ff8a3a', 1);
    },
  };

  const FISSURE = {
    name: 'Fissure Eruption', dmg: 15, cd: 5, mp: 6, kind: 'custom', life: 3,
    desc: 'Punch the ground: a glowing crack races ahead of you, then geysers of flame blast up out of it, launching everything above. OVERHEATED: twice the geysers, and taller.',
    spawn(e, g, A) {
      const p = A.p;
      e.dir = p.facing; e.blz = blaze(A);
      e.x0 = p.cx + e.dir * 6; e.gy = H.floor(A, e.x0); e.head = 0;
      e.max = (e.blz ? 170 : 130) * (e.up ? 1.2 : 1);
      e.vents = []; e.next = 16; e.gap = e.blz ? 14 : 24;
      e.seed = 1 + ((Math.random() * 997) | 0);
      A.sfx('floorCrack'); A.shake(2.2, 0.15);
      A.fx.burst('debris', e.x0, e.gy - 2, 6, { speed: [50, 120], angle: -Math.PI / 2, spread: 1.8, col: ['#3a2a28', '#5a4038'], hi: '#7a5a48', size: [1, 2] });
      A.fx.burst('puff', e.x0, e.gy - 2, 5, { speed: [20, 50], angle: -Math.PI / 2, spread: 2.6, col: '#5a4a44', size: 2, grow: 4 });
    },
    update(e, dt, g, A) {
      if (!e.stopped) {
        const nh = e.head + 320 * dt, nx = e.x0 + e.dir * nh, ngy = A.ground(nx, e.gy - 10);
        if (A.solid(nx, e.gy - 6) || Math.abs(ngy - e.gy) > 10 || nh > e.max) e.stopped = true;
        else e.head = nh;
        while (e.next <= e.head) { const vx = e.x0 + e.dir * e.next; e.vents.push({ x: vx, gy: A.ground(vx, e.gy - 10), t0: e.t + 0.14, seed: e.seed + e.next }); e.next += e.gap; }
        if (Math.random() < dt * 40) A.fx.emit('ember', e.x0 + e.dir * e.head, e.gy - 2, { vx: A.rnd(-20, 20), vy: A.rnd(-60, -20), R: EMBER, glow: 2, life: 0.4 });
      }
      const s = H.sc(e), h = (e.blz ? 80 : 56) * s;
      for (const v of e.vents) {
        const lt = e.t - v.t0;
        if (lt > 0 && !v.boom) {
          v.boom = true;
          A.sfx('ignite', { minGap: 0.04 }); A.shake(1.6, 0.1);
          A.fx.burst('debris', v.x, v.gy - 2, 4, { speed: [80, 180], angle: -Math.PI / 2, spread: 1, col: ['#3a2a28', '#5a4038'], hi: '#7a5a48', size: [1, 3] });
          A.fx.burst('spark', v.x, v.gy - 4, 8, { speed: [100, 220], angle: -Math.PI / 2, spread: 0.9, R: EMBER, glow: 2, life: [0.3, 0.6] });
          A.fx.decal('scorch', v.x, v.gy, { w: 14, life: 5 });
        }
        if (lt > 0 && lt < 0.45) A.hit(e, { x: v.x - 9, y: v.gy - h, w: 18, h }, { kb: 0.5, onHit: (t) => H.launch(t, 210) });
        if (lt > 0.05 && lt < 0.6 && Math.random() < dt * 14) A.fx.emit('smoke', v.x + A.rnd(-4, 4), v.gy - h * 0.8, { vy: -20, R: SMOKE, size: 3, grow: 7, a: 0.35, life: 1.1 });
      }
      if (e.stopped && (!e.vents.length || e.t > e.vents[e.vents.length - 1].t0 + 0.8)) e.dead = true;
    },
    draw(e, ctx, ox, oy, A) {
      const s = H.sc(e), h = (e.blz ? 80 : 56) * s, gy0 = e.gy + oy;
      const cool = e.stopped && e.vents.length ? Math.max(0, 1 - (e.t - e.vents[e.vents.length - 1].t0) / 0.8) : 1;
      if (cool > 0) {
        V.crack(ctx, e.x0 + ox, gy0, e.head, e.dir, e.seed, '#1a0a08', cool > 0.3 ? FIRE[3] : FIRE[2]);
        for (let i = 0; i < e.head; i += 16) V.light(e.x0 + ox + e.dir * i, gy0 - 1, 9, GLOW, 0.3 * cool);
      }
      for (const v of e.vents) {
        const lt = e.t - v.t0, x = v.x + ox, gy = v.gy + oy;
        if (lt < 0) { V.flame(ctx, x, gy, 5, 3 + (lt + 0.14) * 30, e.t * 2, FIRE, v.seed); continue; }   // bulging, about to blow
        const k = Math.min(1, lt / 0.75);
        if (k >= 1) continue;
        const rise = Math.min(1, k / 0.12), fade = k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1, hh = h * rise * (0.75 + 0.25 * fade);
        V.flame(ctx, x, gy, 15 * s * (0.55 + 0.45 * fade), hh * fade, e.t * 1.3, e.blz ? HOT : FIRE, v.seed);
        V.flame(ctx, x + 3 * s, gy, 8 * s, hh * 0.65 * fade, e.t * 1.7 + 2, FIRE, v.seed + 3);
        V.flame(ctx, x - 4 * s, gy, 6 * s, hh * 0.45 * fade, e.t * 1.5 + 4, FIRE, v.seed + 5);
        V.light(x, gy - hh * 0.5, 24 * s, GLOW, 0.55 * fade);
        A.fx.lamp(v.x, v.gy - hh * 0.5, 60, '#ff8a3a', fade);
      }
    },
  };

  const RING = {
    name: 'Ring of Fire', dmg: 12, cd: 7, mp: 6, kind: 'custom', life: 1.15,
    desc: 'Fire bursts out of you in a ring: walls of flame roll out both ways, hurling enemies back and setting the ground alight. OVERHEATED: bigger, taller, and it burns longer.',
    spawn(e, g, A) {
      const p = A.p;
      e.blz = e.blz || blaze(A);
      e.cx = p.cx; e.cy = p.y + 10; e.gy = H.floor(A, p.cx);
      e.R = (e.blz ? 124 : 86) * (e.up ? 1.2 : 1);
      e.walls = [{ d: 1, x: e.cx }, { d: -1, x: e.cx }];
      e.cells = {};
      if (!e.quiet) { A.sfx('azureBurst', { minGap: 0.05 }); A.fx.flash(GLOW, 0.15, 0.2); }
      A.fx.ripple(e.cx, e.cy, 70, 0.4, 1.1);
      A.shake(3, 0.2);
      A.fx.burst('spark', e.cx, e.cy, 20, { speed: [80, 200], R: EMBER, glow: 2, life: [0.2, 0.5] });
    },
    update(e, dt, g, A) {
      const k = Math.min(1, e.t / 0.6), dist = e.R * (1 - Math.pow(1 - k, 2));
      for (const w of e.walls) {
        if (w.done) continue;
        const nx = e.cx + w.d * dist;
        if (A.solid(nx, e.gy - 8)) { w.done = true; continue; }
        w.x = nx;
        const cell = Math.round((w.x - e.cx) / 22);
        if (cell !== 0 && !e.cells[cell]) { e.cells[cell] = true; A.spawn(e, BURN, { x: w.x, y: e.gy, w: 20, life: e.blz ? 3.4 : 2.2, mult: 0.2 }); }
        A.hit(e, { x: w.x - 9, y: e.gy - 32, w: 18, h: 32 }, { dir: w.d, kb: 1.7 });
        if (Math.random() < dt * 30) A.fx.emit('ember', w.x, e.gy - A.rnd(4, 26), { vx: w.d * A.rnd(20, 60), vy: A.rnd(-60, -20), R: EMBER, glow: 2, life: 0.6 });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const f = e.t < 0.8 ? 1 : Math.max(0, 1 - (e.t - 0.8) / 0.35), s = H.sc(e);
      if (e.t < 0.3) {   // the burst around you
        const q = e.t / 0.3;
        ctx.globalAlpha = 1 - q;
        V.ring(ctx, e.cx + ox, e.cy + oy, 8 + q * 46, FIRE[4], 2);
        V.ring(ctx, e.cx + ox, e.cy + oy, 5 + q * 34, FIRE[3], 1);
        ctx.globalAlpha = 1;
        V.light(e.cx + ox, e.cy + oy, 40 * (1 - q * 0.5), GLOW, 0.6 * (1 - q));
      }
      for (const w of e.walls) {
        const x = w.x + ox, gy = e.gy + oy, h = (e.blz ? 40 : 30) * f * s;
        if (h < 1) continue;
        V.blaze(ctx, x, gy, 18 * s, h, e.t * 1.25, e.blz ? HOT : FIRE, w.d > 0 ? 3 : 7, 3);
        V.light(x, gy - h * 0.5, 26 * s, GLOW, 0.5 * f);
        A.fx.lamp(w.x, e.gy - h * 0.5, 60, '#ff8a3a', f);
      }
    },
  };

  const BREATH = {
    name: "Dragon's Breath", dmg: 3, cd: 8, mp: 7, kind: 'custom', life: 1.35,
    desc: 'Breathe a roaring torrent of fire: white-hot at your mouth, rolling black smoke at the far end. OVERHEATED: longer, wider and white-hot all the way.',
    spawn(e, g, A) {
      e.blz = blaze(A);
      e.puffs = []; e.acc = 0;
      e.L = (e.blz ? 112 : 82) * (e.up ? 1.15 : 1);
      A.sfx('azureBreath', { minGap: 0.1 });
      H.at(e, A, 7, -3);
      A.fx.haze(e.x + (e.dir > 0 ? 0 : -e.L), e.y - 24, e.L, 40, e.life, 1);
    },
    update(e, dt, g, A) {
      H.at(e, A, 7, -3);
      const live = e.t < e.life - 0.3, L = e.L;
      e.acc += dt * (live ? 75 : 0);
      while (e.acc >= 1) { e.acc -= 1; e.puffs.push({ d: 0, o: A.rnd(-1, 1), v: A.rnd(210, 270), r0: A.rnd(1.5, 3), seed: Math.random() * 9 }); }
      for (const q of e.puffs) q.d += q.v * dt;
      e.puffs = e.puffs.filter((q) => q.d < L * 1.12);
      if (live) A.tick(e, { x: e.dir > 0 ? e.x : e.x - L, y: e.y - L * 0.24, w: L, h: L * 0.48 }, 0.12, { kb: 0.3 });
      if (Math.random() < dt * 26) A.fx.emit('smoke', e.x + e.dir * L * A.rnd(0.85, 1.1), e.y + A.rnd(-8, 4), { vx: e.dir * 25, vy: -22, R: SMOKE, size: 3, grow: 9, a: 0.4, life: 1.2 });
      if (Math.random() < dt * 45) A.fx.emit('ember', e.x + e.dir * A.rnd(10, L), e.y + A.rnd(-10, 10), { vx: e.dir * A.rnd(40, 100), vy: A.rnd(-50, -10), R: EMBER, glow: 2, life: 0.6 });
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.x + ox, y = e.y + oy, d = e.dir, L = e.L, R = e.blz ? HOT : FIRE;
      const live = e.t < e.life - 0.3 ? 1 : Math.max(0, (e.life - e.t) / 0.3);
      // tongues of flame streaming forward under it, so it reads as a torrent rather than a cloud
      const grow = Math.min(1, e.t / 0.3) * live;
      if (grow > 0) for (let i = 0; i < 3; i++) V.tongue(ctx, x + d * 2, y + (i - 1) * 3, L * (0.3 + 0.1 * i) * grow, 8 + i * 2, d > 0 ? (i - 1) * 0.12 : Math.PI - (i - 1) * 0.12, e.t * 1.2 + i, EMBER, 11 + i);
      for (const q of e.puffs) {   // the oldest (furthest out, coolest) first
        const u = q.d / L, spread = q.o * u * L * 0.22, r = q.r0 + u * (e.blz ? 8 : 6.5);
        const heat = e.blz ? 1 - u * 0.4 : 1 - u * 0.75;
        const px = x + d * q.d, py = y + spread + Math.sin(e.t * 20 + q.seed) * u * 2 - u * u * 6;
        if (u > 0.82) ctx.globalAlpha = Math.max(0, 1 - (u - 0.82) / 0.3);   // the far end thins out into the smoke
        V.blob(ctx, px, py, r, R, V.clamp(Math.round(heat * 5), 2, 5), 0.14, e.t * 3 + q.seed);
        ctx.globalAlpha = 1;
      }
      V.light(x + d * L * 0.45, y, L * 0.6, GLOW, 0.45 * live);
      V.light(x + d * 6, y, 11, GLOW_HOT, 0.55 * live);
      A.fx.lamp(e.x + d * L * 0.5, e.y, L, '#ff8a3a', live);
    },
  };

  const PHOENIX = {
    name: 'Phoenix Dive', dmg: 22, cd: 9, mp: 8, kind: 'custom', life: 1.5,
    desc: 'Rise on wings of fire, then dive into the ground like a falling star: a huge explosion and a storm of burning feathers. OVERHEATED: the landing throws out a ring of fire too.',
    spawn(e, g, A) {
      const p = A.p;
      e.dir = p.facing; e.blz = blaze(A);
      e.phase = 'rise'; e.vy = -290;
      p.vx = e.dir * 70; p.lungeT = 0.1;   // topped up every frame: if the move is cut short, you're free again at once
      e.trail = [];
      A.sfx('azureLeap', { minGap: 0.1 }); A.sfx('ignite');
      A.fx.burst('spark', p.cx, p.feet, 14, { speed: [60, 160], angle: -Math.PI / 2, spread: 2.4, R: EMBER, glow: 2 });
    },
    update(e, dt, g, A) {
      const p = A.p;
      if (e.phase === 'land') return;
      p.lungeT = 0.1;
      if (e.phase === 'rise') {
        e.vy += 700 * dt;
        p.vx = e.dir * 70;
        if (e.vy > -30 || e.t > 0.42) { e.phase = 'dive'; e.vy = 360; A.sfx('whoosh'); A.fx.focus(p.cx, p.y + 10, 0.25, FIRE[4]); }
      } else { p.vx = e.dir * 250; e.vy = Math.min(520, e.vy + 900 * dt); }
      const ny = p.y + e.vy * dt;
      if (!Phys().overlapsSolid(g.level, p.x, ny, p.w, p.h)) p.y = ny;
      else if (e.phase === 'dive' || e.vy > 0) { phoenixLand(e, A); return; }
      else e.vy = 0;
      e.x = p.cx; e.y = p.y + 10;
      if (e.phase === 'dive') A.hit(e, { x: p.x - 5, y: p.y, w: p.w + 10, h: p.h + 4 }, { dir: e.dir, mult: 0.5, kb: 0.6 });
      e.trail.unshift(p.cx, p.y + 11); if (e.trail.length > 16) e.trail.length = 16;
      if (Math.random() < dt * 50) A.fx.emit('ember', p.cx - e.dir * 4, p.y + A.rnd(6, 18), { vx: -e.dir * A.rnd(20, 60), vy: A.rnd(-30, 20), R: EMBER, glow: 2, life: 0.6 });
      if (e.t > 1.3) phoenixLand(e, A);
    },
    draw(e, ctx, ox, oy, A) {
      if (e.phase === 'land') return;
      const p = A.p, x = p.cx + ox, y = p.y + 11 + oy, d = e.dir, s = H.sc(e), flap = Math.sin(e.t * (e.phase === 'rise' ? 26 : 10));
      // the tail streaming behind
      if (e.trail.length > 4) V.trail(ctx, e.trail.map((v, i) => v + (i % 2 ? oy : ox)), 6 * s, 1, FIRE);
      // wings: two fans of flame feathers from your shoulders. Rising, they beat out to both sides in a V;
      // diving, they sweep back along the line you're falling.
      const rising = e.phase === 'rise', behind = Math.atan2(-e.vy, -d * 250);   // pointing back up your path
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const a = rising ? -Math.PI / 2 + sd * (0.4 + i * 0.33 + flap * 0.3) : behind + sd * (0.22 + i * 0.16);
          V.tongue(ctx, x - d, y - 5, (22 - i * 3) * s, (6 - i * 0.7) * s, a, e.t + i * 0.7 + sd, FIRE, i * 3 + (sd > 0 ? 1 : 5));
        }
      }
      V.tongue(ctx, x, y + 3, 18 * s, 8 * s, rising ? Math.PI / 2 + d * 0.4 : behind, e.t, FIRE, 9);   // the tail
      V.light(x, y, 30 * s, GLOW, 0.55);
      A.fx.lamp(p.cx, p.y + 10, 80, '#ff8a3a', 1);
    },
  };
  /** Phoenix Dive hits the ground. (A plain function: the game wraps each move in its own object, so `this` isn't the move.) */
  function phoenixLand(e, A) {
    const p = A.p, s = H.sc(e);
    e.phase = 'land'; p.lungeT = 0; p.vx *= 0.2;
    e.life = e.t + 0.01;
    A.spawn(e, BOOM, { x: p.cx, y: p.feet - 8, size: 40 * s, mult: 1.4, white: e.blz });
    A.spawn(e, BURN, { x: p.cx, y: p.feet, w: 40 * s, life: 2.6 });
    A.fx.flash(GLOW, 0.25, 0.3);
    A.fx.burst('leaf', p.cx, p.feet - 10, 26, { speed: [60, 170], angle: -Math.PI / 2, spread: 3, R: EMBER, life: [1, 1.8], grav: 60 });   // burning feathers
    if (e.blz) A.spawn(e, RING, { blz: true, quiet: true, x: p.cx, y: p.feet });
  }

  // ------------------------------------------------------------- the ultimate
  const SUPERNOVA = {
    life: 3.2,
    spawn(e, g, A) {
      const p = A.p;
      e.x = p.cx + p.facing * 4; e.y = p.y - 40;
      e.seed = 1 + ((Math.random() * 997) | 0);
      A.sfx('azureNovaCharge');
    },
    update(e, dt, g, A) {
      const t = e.t;
      // 0 - 0.75: it swells, drinking in flames from all round
      if (t < 0.75 && Math.random() < dt * 60) {
        const a = Math.random() * V.TAU, d = A.rnd(60, 130);
        A.fx.emit('ember', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, { vx: -Math.cos(a) * d * 2.2, vy: -Math.sin(a) * d * 2.2, grav: 0, drag: 0, R: EMBER, glow: 2, life: 0.45, lifeJit: 0 });
      }
      // 1.0: SUPERNOVA
      if (t >= 1.0 && !e.boom) {
        e.boom = true;
        A.hitR(e, e.x, e.y, 240, { mult: 2.2, kb: 2 });
        A.spawn(e, BOOM, { x: e.x, y: e.y, size: 120, hurt: false, white: true });
        A.fx.flash('#fff2b0', 0.9, 0.5);
        A.fx.focus(e.x, e.y, 0.45, '#fff2b0');
        A.fx.ripple(e.x, e.y, 260, 0.7, 2);
        A.shake(9, 0.8);
        if (A.g.impact) A.g.impact(0.08);
        // the ground burns all round
        for (let dx = -220; dx <= 220; dx += 26) {
          const x = e.x + dx, gy = A.ground(x, e.y);
          if (gy - e.y < 200 && !A.solid(x, gy - 8)) A.spawn(e, BURN, { x, y: gy, w: 26, life: 3.4, mult: 0.3, tall: 1.4 });
        }
      }
      // afterwards: embers rain down, smoke rolls up
      if (t > 1.1 && t < 2.8) {
        if (Math.random() < dt * 40) A.fx.emit('ember', e.x + A.rnd(-240, 240), A.top() + A.rnd(0, 40), { vx: A.rnd(-15, 15), vy: A.rnd(30, 70), grav: 20, drag: 0.2, R: EMBER, glow: 2, life: 1.8 });
        if (Math.random() < dt * 10) A.fx.emit('smoke', e.x + A.rnd(-200, 200), e.y + A.rnd(0, 80), { vy: -30, R: SMOKE, size: 4, grow: 14, a: 0.35, life: 1.8 });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const t = e.t, x = e.x + ox, y = e.y + oy;
      if (t < 1.0) {
        // the world dims as the star drinks the light in
        const dim = Math.min(1, t / 0.6);
        ctx.globalAlpha = 0.35 * dim; ctx.fillStyle = '#1a0402'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalAlpha = 1;
        const swell = t < 0.75 ? 10 + (t / 0.75) * 22 : 32 * (1 - (t - 0.75) / 0.25) + 3, R = t < 0.75 ? FIRE : HOT;
        // a corona of flames turning round it
        for (let i = 0; i < 12; i++) { const a = t * 2.2 + i * (V.TAU / 12); V.tongue(ctx, x + Math.cos(a) * swell * 0.8, y + Math.sin(a) * swell * 0.8, swell * 0.7, swell * 0.35, a, t + i, R, i); }
        for (let s2 = 1; s2 < 6; s2++) V.wobble(ctx, x, y, swell * (1 - (s2 - 1) * 0.17), R[s2], 0.08, t * 2 + s2);
        V.light(x, y, swell * 3.2, GLOW, 0.7);
        V.light(x, y, swell * 1.3, GLOW_HOT, 0.6);
        A.fx.lamp(e.x, e.y, swell * 6, '#ff8a3a', 1);
        return;
      }
      // the shell of fire blasting outward
      const k = Math.min(1, (t - 1.0) / 0.9);
      if (k < 1) {
        const rr = 20 + (1 - Math.pow(1 - k, 2)) * 230;
        for (let i = 0; i < 28; i++) { const a = e.seed + i * (V.TAU / 28); V.tongue(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 34 * (1 - k), 14 * (1 - k * 0.6), a, t * 2 + i, HOT, i); }
        V.light(x, y, rr, GLOW, 0.5 * (1 - k));
      }
      V.light(x, y, 90, GLOW, 0.4 * Math.max(0, 1 - (t - 1.0) / 2));
    },
  };

  // ---------------------------------------------------------------- the kit
  K.fire = {
    status: 'burn', fx: 'embers', ramp: FIRE, crisp: true,
    block: ['Flame Ward', 'shield'], dash: ['Flame Dash', 'trail'],
    m1: M1, m1Up: M1UP,
    s: [FIREBALL, FISSURE, RING, BREATH, PHOENIX],
    icons: ['fireball', 'fissure', 'flameRing', 'cone', 'bird'],
    glyphs: {
      fissure: '..o...o../.o#..o#../.##..##.o/.##o.##.#/.###.###./.###.###./.##x.x##./xxxxxxxxx/..x.x.x..',
      flameRing: 'o.......o/#o.....o#/##..w..##/##.www.##/##..w..##/##.w.w.##/#o.w.w.o#/#########/xxxxxxxxx',
    },
    ult: {
      name: 'Inferno Supernova', dmg: 34,
      desc: 'A tiny star of hellfire swells above you, drinking in every flame around... collapses... and goes SUPERNOVA, burning the whole screen and setting the ground alight.',
      charge: {
        pose: 'raise', lift: 26,
        draw(ctx, x, y, k, t, A) {
          const f = A.p.facing, bx = x + f * 2, by = y - 26 - k * 6, r = 2 + k * 11;
          for (let i = 0; i < 9; i++) {   // flames spiralling in to feed it
            const a = t * 3 + i * 0.7, d = 32 * (1 - ((t * 1.3 + i * 0.11) % 1));
            V.tongue(ctx, bx + Math.cos(a) * d, by + Math.sin(a) * d, 5 + k * 3, 3, a + Math.PI, t, FIRE, i);
          }
          for (let s2 = 1; s2 < 6; s2++) V.wobble(ctx, bx, by, r * (1 - (s2 - 1) * 0.17), FIRE[s2], 0.1, t * 2 + s2);
          V.light(bx, by, r * 3 + 6, GLOW, 0.6);
          V.light(bx, by, r * 1.3 + 2, GLOW_HOT, 0.5);
        },
      },
      run(A, e0) { A.spawn(e0, SUPERNOVA, {}); },
    },
    dashUp: {
      name: 'Afterburner', dmg: 14, life: 0.9,
      desc: 'Dash on a jet of flame, leaving a trail of fire that burns whatever you pass, and a burst of flame where you stop.',
      update(e, dt, g, A) {
        if (H.dashing(e, A)) {
          const q = H.end(e), p = A.p;
          H.dashBody(e, A, { kb: 0.8 });
          A.fx.emit('ember', q.x - p.facing * 6, q.y + A.rnd(-4, 7), { vx: -p.facing * A.rnd(60, 150), vy: A.rnd(-30, 10), R: EMBER, glow: 2, life: 0.4 });
          if (Math.random() < 0.3) A.fx.emit('smoke', q.x - p.facing * 10, q.y, { vx: -p.facing * 30, vy: -10, R: SMOKE, size: 2, grow: 5, a: 0.35, life: 0.7 });
          return;
        }
        if (!e.burst) {
          e.burst = true;
          const q = H.end(e);
          A.spawn(e, BOOM, { x: q.x + A.p.facing * 8, y: q.y, size: 15 * H.sc(e), mult: 0.9, debris: false });
          H.along(e, 18, (x, y, f) => A.spawn(e, BURN, { x, y: f, w: 16, life: 1.4, mult: 0.18 }));
        }
      },
      draw(e, ctx, ox, oy) {
        if (!e.pts || e.over) return;
        const p = e.game.player, x = p.cx + ox, y = p.y + 12 + oy;
        V.tongue(ctx, x - p.facing * 3, y, 24 * H.sc(e), 10, p.facing > 0 ? Math.PI : 0, e.t, FIRE, 5);
        V.light(x - p.facing * 8, y, 20, GLOW, 0.55);
      },
    },
    /** Fire's own impact: sparks, a few embers, a pop of light. */
    hitFx(A, x, y, dmg, e, splash) {
      A.fx.burst('spark', x, y, splash ? 3 : 4 + Math.min(8, Math.round(dmg / 4)), { speed: [60, 170], R: EMBER, glow: 2, life: [0.15, 0.35] });
      if (!splash) A.fx.burst('ember', x, y, 2, { speed: [10, 40], R: EMBER, glow: 2, size: 2 });
      A.spawn(e, HIT, { x, y, r: 4 + Math.min(10, dmg / 5), dmg: 0 });
    },
    passive: {
      init(m) { m.heat = 0; m.over = false; m.idle = 0; m.overT = 0; },
      update(m, A, dt) {
        m.idle += dt;
        if (m.over) { m.overT += dt; if (m.overT > 12) { m.over = false; m.heat = 60; } }   // it cools off if you sit on it
        else if (m.idle > 1.8) m.heat = Math.max(0, m.heat - 14 * dt);
        if (m.heat > 35 || m.over) {
          const p = A.p;
          if (p && Math.random() < dt * (m.over ? 24 : m.heat / 9)) A.fx.emit('ember', p.cx + A.rnd(-5, 5), p.y + A.rnd(4, 20), { vx: A.rnd(-6, 6), vy: A.rnd(-40, -18), R: EMBER, glow: m.over ? 2 : 0, life: 0.7 });
        }
      },
      onHit(m, A, tg, dmg, e, splash) {
        if (splash || e.isUlt) return;
        m.idle = 0;
        if (m.over) return;
        m.heat = Math.min(100, m.heat + dmg * 0.75);
        if (m.heat >= 100) {
          m.over = true; m.overT = 0;
          const p = A.p;
          A.sfx('ignite');
          p.game.floatText(p.cx, p.y - 14, 'OVERHEAT!', '#ffc23e');
          A.fx.burst('ember', p.cx, p.y + 10, 18, { speed: [30, 90], R: EMBER, glow: 2, size: 2, life: [0.6, 1.2] });
          A.fx.flash(GLOW, 0.14, 0.25);
        }
      },
      power(m) { return 1 + Math.min(100, m.heat) / 400; },
      draw(ctx, F) {
        const m = F.m;
        if (m.over) {
          V.flame(ctx, F.x + F.d * 5, F.y - 9, 4, 7, F.t, FIRE, 1);
          V.flame(ctx, F.x - F.d * 3, F.y - 9, 3, 5, F.t + 2, FIRE, 2);
          V.light(F.x, F.y - 12, 22, GLOW, 0.3 + 0.1 * Math.sin(F.t * 8));
        } else if (m.heat > 60) V.light(F.x, F.y - 12, 14, GLOW, (m.heat - 60) / 180);
      },
      hud(ctx, x, y, m, el, t, T) {
        const w = 26;
        T.rect(ctx, x - 1, y - 1, w + 2, 5, T.ink);
        const fw = Math.round(w * Math.min(1, m.heat / 100));
        for (let i = 0; i < fw; i++) T.rect(ctx, x + i, y, 1, 3, FIRE[1 + Math.min(4, Math.floor((i / w) * 5))]);
        if (m.over) {
          if (Math.floor(t * 6) % 2) T.rect(ctx, x, y, w, 3, FIRE[5]);
          ERX.Font.draw(ctx, 'OVERHEAT', x + w + 4, y - 2, { color: '#ffc23e', outline: T.ink });
        }
      },
    },
  };

  // ---------------------------------------------------------------- the block
  if (ERX.Guards) ERX.Guards.fire = {
    sound: 'crackle',
    draw(ctx, G) {
      const { x, bot, h, t, d, up } = G, hh = h + (up ? 6 : 0);
      // a wall of roaring fire: three tongues, the middle one tallest
      V.flame(ctx, x - d * 3, bot, 9, hh * 0.8, t * 1.2, FIRE, 1);
      V.flame(ctx, x + d * 1, bot, 12, hh * 1.05, t * 1.4 + 2, FIRE, 2);
      V.flame(ctx, x + d * 4, bot, 8, hh * 0.65, t * 1.1 + 4, FIRE, 3);
      V.light(x, bot - hh * 0.5, 24, GLOW, 0.5);
      const p = G.A.p;
      if (Math.random() < 0.25) G.A.fx.emit('ember', p.cx + d * 11 + G.A.rnd(-4, 4), p.y + G.A.rnd(0, 20), { vx: d * G.A.rnd(0, 20), vy: G.A.rnd(-50, -20), R: EMBER, glow: 2, life: 0.6 });
    },
    hit(g, x, y, d) {
      V.burst(g, 'spark', x, y, 16, { speed: [70, 180], angle: d > 0 ? 0 : Math.PI, spread: 2.2, R: EMBER, glow: 2, life: [0.2, 0.45] });
      V.burst(g, 'ember', x, y, 6, { speed: [20, 60], R: EMBER, glow: 2, size: 2 });
      V.burst(g, 'smoke', x, y, 2, { speed: [10, 20], R: SMOKE, size: 2, grow: 5, a: 0.4 });
    },
  };

  // ==========================================================================================
  // AWAKENED: AZURE FIRE (format: js/data/awakened/_awk.js; this replaces the kit in awk-1.js)
  // ==========================================================================================
  /*
   * Awakened, your fire burns AZURE: the fire of stars. Everything is bigger, hotter, celestial.
   *
   * The mechanic: WILDFIRE. Anything that dies burning blue bursts into azure flame, and the fire leaps
   * to everything standing near it (which can burst in turn: a whole pack can go up in one chain).
   *
   *   M1    Azure Claw           rake, rake, then claw up through them: a pillar of blue fire (every third: a starburst)
   *   S1    Starfire Lance       a lance of azure fire pins itself into the first enemy, burns brighter... and detonates
   *   S2    Crown of Suns        three small blue suns circle you, searing what they touch, then hurl themselves at your enemies
   *   S3    Azure Meteor Shower  blue meteors rain down over a wide area, each one cratering; the last is HUGE
   *   S4    Solar Flare          a loop of star-plasma arcs out of your palm and slams down ahead, burning everything under it
   *   S5    Azure Wyrm           a serpent dragon of blue fire bursts from your hands and hunts through your enemies
   *   ULT   Starfall Inferno     a blue sun swells in the sky... you hurl it down, it craters, and then the stars fall
   *   DASH  Azure Flash Step     flash forward through blue fire: afterimages, and a trail that burns
   *   BLOCK Azure Inferno Wall   a wall of towering blue flame
   */
  const AW = ERX.Awakened, W = ERX.AwkHelp, U = ERX.U, OLD = AW.fire || {};
  const AZ = ['#060a2a', '#0b2a8a', '#1a5aff', '#3ab0ff', '#9ae0ff', '#f0fbff'];      // azure flame, deep -> white
  const AZ_HOT = ['#0b2a8a', '#1a5aff', '#3ab0ff', '#9ae0ff', '#f0fbff', '#ffffff'];
  const AZ_EMBER = ['#0b2a8a', '#1a5aff', '#3ab0ff', '#9ae0ff', '#f0fbff'];
  const AZ_SMOKE = ['#080a1a', '#121834', '#1e2850', '#2e3c6a'];
  const AZ_GLOW = '#3a9cff', AZ_WHITE = '#e8f8ff';

  /** A scorch mark whose embers glow blue (a decal). */
  function azScorch(ctx, d, x, y, f) {
    const w = d.w;
    ctx.globalAlpha = 0.75 * f; V.ellipse(ctx, x, y - 1, w * 0.55, 2.2, '#0a0c18');
    ctx.globalAlpha = 0.5 * f; V.ellipse(ctx, x, y - 1, w * 0.75, 1.4, '#141a30');
    ctx.globalAlpha = 1;
    const hot = V.clamp(1 - d.t / (d.life * 0.6), 0, 1);
    if (hot > 0) for (let i = 0; i < Math.round(w / 3); i++) {
      if (V.hash(d.seed, i) > hot + 0.25) continue;
      const ex = x + (V.hash(d.seed + 1, i) - 0.5) * w;
      V.px(ctx, ex, y - 1 - (V.hash(d.seed + 2, i) > 0.6 ? 1 : 0), 1, 1, Math.sin(d.t * 6 + i * 1.7) > 0 ? AZ[3] : AZ[4]);
      V.light(ex, y - 1, 3, AZ_GLOW, 0.25 * hot);
    }
  }
  /** A twinkle of starlight where a hit lands. */
  const AZ_HIT = {
    life: 0.18,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, r = e.r;
      if (k < 0.45) V.star(ctx, x, y, r * (1 - k), AZ_WHITE, '#ffffff');
      ctx.globalAlpha = 1 - k; V.ring(ctx, x, y, r * (0.5 + k), AZ[4], 1); ctx.globalAlpha = 1;
      V.light(x, y, r * 2.2, AZ_GLOW, 0.5 * (1 - k));
    },
  };
  /** An azure explosion: e.size, e.mult, e.kb, e.hurt (false: just for show), e.stars (false: no starlight). */
  const AZBOOM = {
    life: 0.7,
    spawn(e, g, A) {
      const s = e.size;
      e.seed = 1 + ((Math.random() * 997) | 0);
      if (e.hurt !== false) A.hitR(e, e.x, e.y, s * 0.9, { kb: e.kb === undefined ? 1.2 : e.kb, mult: e.mult || 1 });
      if (ERX.ElementSfx) ERX.ElementSfx.boom('fire', s, true, !!e.isUlt);
      A.sfx(s > 50 ? 'azureNovaBoom' : 'azureBurst', { minGap: 0.05 });
      A.shake(Math.min(9, 1.2 + s / 11), 0.15 + s / 240);
      A.fx.ripple(e.x, e.y, s * 1.6, 0.42, Math.min(1.8, s / 26));
      A.fx.burst('spark', e.x, e.y, Math.round(10 + s / 2.2), { speed: [80, 150 + s * 3], R: AZ_EMBER, glow: 3, life: [0.25, 0.6] });
      A.fx.burst('ember', e.x, e.y, Math.round(6 + s / 3), { speed: [20, 60 + s], R: AZ_EMBER, glow: 2, life: [0.6, 1.5], size: 2 });
      if (e.stars !== false) A.fx.burst('glint', e.x, e.y, Math.round(3 + s / 10), { speed: [30, 60 + s * 1.5], col: AZ_WHITE, life: [0.3, 0.6] });
      A.fx.burst('smoke', e.x, e.y - s * 0.3, Math.round(2 + s / 10), { speed: [10, 25 + s * 0.4], R: AZ_SMOKE, size: [2, 4], grow: 4 + s * 0.3, life: [0.8, 1.4], a: 0.45 });
      const gy = A.ground(e.x, e.y - 4);
      if (gy - e.y < s) A.fx.decal(azScorch, e.x, gy, { w: s * 1.3, life: 7 });
    },
    draw(e, ctx, ox, oy, A) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, s = e.size;
      V.explosion(ctx, x, y, s, k, AZ_HOT, e.seed);
      if (k < 0.3 && e.stars !== false) V.star(ctx, x, y, s * 0.9 * (1 - k / 0.3), AZ_WHITE, '#ffffff');
      V.light(x, y, s * (1.9 - k), AZ_GLOW, 0.65 * (1 - k));
      if (k < 0.25) V.light(x, y, s, AZ_WHITE, 0.7 * (1 - k * 4));
      A.fx.lamp(e.x, e.y, s * 3 * (1 - k), AZ_GLOW, 1 - k);
    },
  };
  /** Blue fire on the ground: e.w wide, e.mult per tick. */
  const AZBURN = {
    life: 2.2,
    spawn(e, g, A) {
      e.gy = A.ground(e.x, e.y - 8); e.w = e.w || 22; e.seed = 1 + ((Math.random() * 997) | 0);
      A.fx.decal(azScorch, e.x, e.gy, { w: e.w * 1.1, life: e.life + 3 });
    },
    update(e, dt, g, A) {
      A.tick(e, { x: e.x - e.w / 2, y: e.gy - 18, w: e.w, h: 18 }, 0.4, { mult: e.mult || 0.22, kb: 0 });
      if (Math.random() < dt * e.w * 0.3) A.fx.emit('ember', e.x + A.rnd(-e.w / 2, e.w / 2), e.gy - 3, { vx: A.rnd(-8, 8), vy: A.rnd(-50, -18), R: AZ_EMBER, glow: 2 });
    },
    draw(e, ctx, ox, oy, A) {
      const f = A.fade(e, 0.15, 0.8), x = e.x + ox, gy = e.gy + oy, h = (8 + e.w * 0.16) * f;
      V.blaze(ctx, x, gy, e.w, h, e.t + e.seed * 0.01, AZ, e.seed);
      V.light(x, gy - h * 0.4, e.w * 0.8, AZ_GLOW, 0.35 * f);
      A.fx.lamp(e.x, e.gy - 6, e.w * 2, AZ_GLOW, f);
    },
  };
  /** A column of blue fire bursting out of the ground: e.h tall, e.mult (leave it out: just for show). */
  const AZ_PILLAR = {
    life: 0.6,
    spawn(e, g, A) {
      e.gy = A.ground(e.x, e.y - 10); e.seed = 1 + ((Math.random() * 997) | 0);
      if (e.mult) A.hit(e, { x: e.x - 9, y: e.gy - e.h, w: 18, h: e.h }, { mult: e.mult, kb: 0, onHit(t) { H.launch(t, 210); } });
      A.fx.burst('spark', e.x, e.gy - 4, 8, { speed: [60, 170], angle: -Math.PI / 2, spread: 1.2, R: AZ_EMBER, glow: 2, life: [0.2, 0.5] });
      A.fx.decal(azScorch, e.x, e.gy, { w: 18, life: 5 });
    },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, gy = e.gy + oy, grow = Math.min(1, e.t / 0.08), f = 1 - V.clamp((k - 0.4) / 0.6, 0, 1);
      const h = e.h * grow * (0.5 + 0.5 * f);
      V.flame(ctx, x - 4, gy, 8 * f + 2, h * 0.7, e.t * 1.3, AZ, e.seed + 1);
      V.flame(ctx, x + 4, gy, 8 * f + 2, h * 0.75, e.t * 1.3 + 2, AZ, e.seed + 2);
      V.flame(ctx, x, gy, 12 * f + 2, h, e.t * 1.5, AZ, e.seed);
      V.light(x, gy - h * 0.5, 26, AZ_GLOW, 0.65 * f);
    },
  };
  /** Blue fire bursts out of something that died burning (the Wildfire mechanic): it catches everything near it. */
  function wildfire(A, x, y, dmg) {
    const p = A.p, g = A.g, el = g.element();
    if (!el) return;
    const base = { pal: ERX.Abilities.palette(el, AW.fire, false), dmg, status: 'scorch', potency: 0, up: false, isUlt: false, isAwk: true, el: el.id, crisp: true, dir: p.facing, x, y };
    A.spawn(base, AZBOOM, { x, y, size: 22, mult: 1, kb: 0.8 });
    if ((g.t || 0) - (g._wildT || -9) > 0.6) { g._wildT = g.t || 0; g.floatText(x, y - 16, 'WILDFIRE!', AZ[4]); }
  }

  // ------------------------------------------------------------- awakened moves
  const AZ_M1 = {
    name: 'Azure Claw', dmg: 9, cd: 0.32, kind: 'custom', life: 0.34,
    desc: 'Rake, rake, then claw up through them: a pillar of blue fire throws them into the air. Every third swing ends in a starburst.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_azStep', 1.2);   // (the same window as the awakened finisher, so the two line up)
      H.at(e, A, 4, -1);
      if (e.step === 2) { e.life = 0.4; A.p.ab.cd.m1 = 0.45; A.sfx('azureClaw', { minGap: 0.05 }); }
      else A.sfx('swing');
    },
    update(e, dt, g, A) {
      H.at(e, A, 4, -1);
      const s = H.sc(e);
      if (e.step < 2) { if (e.t < 0.16) H.melee(e, A, 34 * s, 32 * s, { kb: 0.5 }); }
      else if (e.t > 0.07 && !e.erupt) { e.erupt = true; A.spawn(e, AZ_PILLAR, { x: e.x + e.dir * 22 * s, y: e.y, h: 52 * s, mult: 1.8, life: 0.55 }); }
      if (e.t < 0.2 && Math.random() < dt * 50) A.fx.emit('ember', e.x + e.dir * A.rnd(4, 26) * s, e.y + A.rnd(-12, 12) * s, { vx: e.dir * A.rnd(20, 80), vy: A.rnd(-60, -10), R: AZ_EMBER, glow: 2, life: 0.45 });
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = H.sc(e), d = e.dir;
      if (e.step < 2) {
        const up = e.step === 1 ? -1 : 1;   // the first rakes down and forward, the second up and forward
        for (let i = 0; i < 3; i++) {   // three separate claw marks, a beat apart
          const k = V.clamp((e.t - i * 0.03) / 0.3, 0, 1);
          if (k <= 0) continue;
          const off = (i - 1) * 8 * s, x0 = x - d * 6 * s, y0 = y - up * 15 * s + off, x1 = x + d * 28 * s, y1 = y + up * 11 * s + off;
          V.stroke(ctx, x0, y0, x1, y1, 2.8 * s, AZ, k);
          V.stroke(ctx, x0, y0, x1, y1, 1.4 * s, AZ_HOT, k);
        }
      } else {
        // the claws tear upward (the pillar does the rest)
        for (let i = 0; i < 3; i++) {
          const k = V.clamp((e.t - i * 0.02) / 0.24, 0, 1);
          if (k > 0) V.stroke(ctx, x + d * (4 + i * 6) * s, y + 14 * s, x + d * (12 + i * 6) * s, y - 22 * s, 2.6 * s, AZ_HOT, k);
        }
      }
      V.light(x + d * 12 * s, y - 2, 26 * s, AZ_GLOW, 0.55 * (1 - H.k(e)));
    },
  };

  const LANCE = {
    name: 'Starfire Lance', dmg: 30, cd: 5, mp: 6, kind: 'custom', life: 2.2,
    desc: 'Hurl a lance of azure fire. It pins itself into the first enemy it meets, burns brighter and brighter... and detonates.',
    spawn(e, g, A) { H.at(e, A, 8, -3); e.vx = e.dir * 400; e.seed = Math.random() * 50; e.tr = []; A.sfx('azureFireball'); },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (!e.stuck) {
        e.x += e.vx * dt;
        e.tr.unshift(e.x, e.y); if (e.tr.length > 16) e.tr.length = 16;
        if (Math.random() < dt * 60) A.fx.emit('ember', e.x - e.dir * 12 * s, e.y + A.rnd(-2, 2), { vx: -e.dir * A.rnd(20, 60), vy: A.rnd(-30, 0), R: AZ_EMBER, glow: 2, life: 0.4 });
        const t = A.targets().find((t) => Phys().rectsOverlap(t.box, { x: e.x - 4, y: e.y - 4, w: 8, h: 8 }));
        if (t) {
          const c = A.center(t);
          e.stuck = t; e.st = e.t; e.off = e.x - c.x; e.offy = e.y - c.y;
          A.damage(e, t, 0.35, 0.2); A.sfx('ignite');
          A.fx.burst('spark', e.x, e.y, 10, { speed: [50, 140], angle: e.dir > 0 ? Math.PI : 0, spread: 1.6, R: AZ_EMBER, glow: 2, life: [0.15, 0.4] });
        } else if (A.solid(e.x + e.dir * 4, e.y) || e.t > 0.9) { e.stuck = true; e.st = e.t; }
        return;
      }
      if (e.stuck !== true) { if (e.stuck.dead) e.stuck = true; else { const c = A.center(e.stuck); e.x = c.x + e.off; e.y = c.y + e.offy; } }
      const q = (e.t - e.st) / 0.7;
      if (Math.random() < dt * (20 + q * 70)) A.fx.emit('ember', e.x + A.rnd(-4, 4), e.y + A.rnd(-4, 4), { vx: A.rnd(-20, 20), vy: A.rnd(-60, -20), R: AZ_EMBER, glow: 2, life: 0.5 });
      if (q >= 1 && !e.boom) { e.boom = true; A.spawn(e, AZBOOM, { x: e.x, y: e.y, size: 32 * s, mult: 1, kb: 1.5 }); e.dead = true; }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), x = e.x + ox, y = e.y + oy, d = e.dir, L = 22 * s;
      if (!e.stuck && e.tr.length > 4) { const pts = []; for (let i = 0; i < e.tr.length; i += 2) pts.push(e.tr[i] + ox, e.tr[i + 1] + oy); V.trail(ctx, pts, 4 * s, 1, AZ); }
      const q = e.stuck ? V.clamp((e.t - e.st) / 0.7, 0, 1) : 0;
      // the shaft, licking with blue fire (more and more once it's in)
      for (let i = 0; i < 3; i++) V.tongue(ctx, x - d * (6 + i * 7) * s, y, (6 + q * 7) * s, 3 * s, -Math.PI / 2 - d * 0.6, e.t * 1.5 + i, AZ, e.seed + i);
      V.line(ctx, x - d * L, y, x, y, AZ[3], Math.max(2, Math.round(2 * s)));
      V.line(ctx, x - d * L, y, x, y, AZ_WHITE, 1);
      V.shard(ctx, x, y, 8 * s, 2.4 * s, d > 0 ? 0 : Math.PI, AZ_HOT);
      // pinned: it burns brighter, blinking faster and faster, then...
      if (e.stuck) V.star(ctx, x + d * 2, y, (3 + q * 7) * s * (Math.sin(e.t * (12 + q * 40)) > 0 ? 1 : 0.55), AZ_WHITE, '#ffffff');
      V.light(x, y, (14 + q * 26) * s, AZ_GLOW, 0.5 + q * 0.3);
    },
  };

  /** One of the Crown's suns: it circles you (searing what it touches), then flies at an enemy and bursts. */
  const SUN_SHOT = {
    life: 3.2,
    spawn(e) { e.tr = []; },
    update(e, dt, g, A) {
      const p = A.p, s = H.sc(e);
      if (e.t < e.orbitT) {
        const a = e.a0 + e.t * 5.5, r = 24 * s * Math.min(1, e.t / 0.25);
        e.x = p.cx + Math.cos(a) * r; e.y = p.y + 10 + Math.sin(a) * r * 0.55;
        A.tickR(e, e.x, e.y, 6 * s, 0.25, { mult: 0.3, kb: 0.4 });
      } else {
        const t = e.target && !e.target.dead ? e.target : (e.target = A.near(e.x, e.y, 240));
        if (!e.go) { e.go = true; e.vx = e.dir * 260; e.vy = -60; A.sfx('whoosh', { minGap: 0.05 }); }
        if (t) {   // steer for it
          const c = A.center(t), want = Math.atan2(c.y - e.y, c.x - e.x), sp = 340;
          const cur = Math.atan2(e.vy, e.vx), da = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI, a = cur + V.clamp(da, -9 * dt, 9 * dt);
          e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
        }
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (A.hitR(e, e.x, e.y, 7 * s, { kb: 1 }) || A.solid(e.x, e.y) || e.t > e.orbitT + 1) {
          A.spawn(e, AZBOOM, { x: e.x, y: e.y, size: 16 * s, mult: 0.9, stars: false });
          e.dead = true;
        }
      }
      e.tr.unshift(e.x, e.y); if (e.tr.length > 20) e.tr.length = 20;
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), x = e.x + ox, y = e.y + oy, r = 4.5 * s;
      if (e.tr.length > 4) { const pts = []; for (let i = 0; i < e.tr.length; i += 2) pts.push(e.tr[i] + ox, e.tr[i + 1] + oy); V.trail(ctx, pts, r * 1.4, 1, AZ); }
      for (let i = 0; i < 6; i++) { const a = e.t * 2 + i * 1.047; V.tongue(ctx, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.9 + Math.sin(e.t * 13 + i) * 1.2, 3, a, e.t, AZ, i); }
      V.orb(ctx, x, y, r, AZ_HOT);
      V.light(x, y, r * 4, AZ_GLOW, 0.55);
    },
  };
  const CROWN = {
    name: 'Crown of Suns', dmg: 16, cd: 7, mp: 6, kind: 'custom', life: 0.4,
    desc: 'Three small blue suns circle you, searing anything they touch... then hurl themselves at your enemies and burst.',
    spawn(e, g, A) {
      const n = e.up ? 4 : 3, ts = H.nearby(A, A.p.cx, A.p.y, 240).map((o) => o.t);
      for (let i = 0; i < n; i++) A.spawn(e, SUN_SHOT, { a0: i * ((Math.PI * 2) / n), orbitT: 1.5 + i * 0.14, target: ts.length ? ts[i % ts.length] : null });
      A.sfx('azureNovaCharge');
      A.fx.burst('glint', A.p.cx, A.p.y + 10, 6, { speed: [20, 60], col: AZ_WHITE, life: [0.3, 0.5] });
    },
    draw(e, ctx, ox, oy, A) {   // a flash of light as they ignite
      const k = e.t / e.life, p = A.p;
      ctx.globalAlpha = 1 - k; V.ring(ctx, p.cx + ox, p.y + 10 + oy, 6 + k * 22, AZ[4], 1, 0.55); ctx.globalAlpha = 1;
      V.light(p.cx + ox, p.y + 10 + oy, 30, AZ_GLOW, 0.5 * (1 - k));
    },
  };

  /** One meteor: streaks from (sx, sy) down to (tx, gy) in m.fall seconds, then craters. m.big: the huge one. m.mult0: its blast's damage. */
  const AZ_METEOR = {
    spawn(m) { m.tr = []; },
    update(m, dt, g, A) {
      const q = Math.min(1, m.t / m.fall), qq = q * q;   // (it speeds up as it falls)
      m.mx = U.lerp(m.sx, m.tx, qq); m.my = U.lerp(m.sy, m.gy - 3, qq);
      m.tr.unshift(m.mx, m.my); if (m.tr.length > 18) m.tr.length = 18;
      if (Math.random() < dt * 40) A.fx.emit('ember', m.mx, m.my, { vx: A.rnd(-20, 20), vy: A.rnd(-40, -10), R: AZ_EMBER, glow: 2, life: 0.4 });
      if (q < 1 || m.b) return;
      m.b = true; m.dead = true;
      const s = H.sc(m);
      A.spawn(m, AZBOOM, { x: m.tx, y: m.gy - 5, size: (m.big ? 36 : 14) * s, mult: m.mult0 || (m.big ? 2.2 : 1), kb: m.big ? 1.8 : 0.7, stars: !!m.big });
      if (m.big) {
        A.fx.flash(AZ_WHITE, 0.25, 0.3);
        A.fx.decal('crack', m.tx, m.gy, { w: 80, life: 6, glow: AZ[3] });
        for (const dx of [-30, 0, 30]) A.spawn(m, AZBURN, { x: m.tx + dx, y: m.gy - 4, w: 26, life: 2.2 });
        A.fx.burst('debris', m.tx, m.gy - 2, 12, { speed: [90, 210], angle: -Math.PI / 2, spread: 2.2, col: ['#2a2a3a', '#3a3a52', '#1a1a2a'], hi: '#5a5a7a', size: [1, 3] });
      }
    },
    draw(m, ctx, ox, oy) {
      if (m.mx === undefined || m.b) return;
      const x = m.mx + ox, y = m.my + oy, ang = Math.atan2(m.gy - m.sy, m.tx - m.sx), r = m.R, q = Math.min(1, m.t / m.fall);
      ctx.globalAlpha = 0.25 + 0.5 * q; V.ellipse(ctx, m.tx + ox, m.gy + oy - 1, r * (1 + q * 1.5), 1.2, AZ[2]); ctx.globalAlpha = 1;   // where it'll land
      if (m.tr.length > 4) { const pts = []; for (let i = 0; i < m.tr.length; i += 2) pts.push(m.tr[i] + ox, m.tr[i + 1] + oy); V.trail(ctx, pts, r * 1.6, 1, AZ); }
      V.fireball(ctx, x, y, r, m.t, AZ_HOT, ang);
      V.light(x, y, r * 5, AZ_GLOW, 0.5);
    },
  };
  const METEORS = {
    name: 'Azure Meteor Shower', dmg: 12, cd: 8, mp: 7, kind: 'custom', life: 1.7,
    desc: 'Blue meteors streak down out of the sky across a wide area, each one cratering the ground. The last one is HUGE.',
    spawn(e, g, A) { H.at(e, A, 0); const ax = A.aim(e, 180); e.cx2 = ax !== null ? ax : e.x + e.dir * 80; e.top = H.sky(A, e.cx2, A.p.y - 20); e.n = 0; A.sfx('orbDash'); },
    update(e, dt, g, A) {
      const total = e.up ? 11 : 8, want = Math.min(total, Math.floor(e.t / 0.12) + 1);
      while (e.n < want) {
        e.n++;
        const big = e.n === total, tx = big ? e.cx2 : e.cx2 + A.rnd(-60, 60), fall = big ? 0.5 : 0.34;
        A.spawn(e, AZ_METEOR, { sx: tx - e.dir * (big ? 90 : 55) + A.rnd(-10, 10), sy: e.top, tx, gy: A.ground(tx, A.p.y), R: (big ? 7 : 3.5) * H.sc(e), fall, big, life: fall + 0.05 });
      }
    },
    draw() {},
  };

  /** The loop of a solar flare: from (x0, y0) up and over, down onto (x1, y1); n + 1 points along it, as far as `to` (0 -> 1). */
  function flarePath(x0, y0, x1, y1, h, n, to) {
    const out = [], dx = x1 - x0, hy = Math.min(y0, y1) - h;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * to, a = 1 - u;
      out.push(a * a * a * x0 + 3 * a * a * u * (x0 + dx * 0.15) + 3 * a * u * u * (x1 - dx * 0.05) + u * u * u * x1,
        a * a * a * y0 + 3 * a * a * u * hy + 3 * a * u * u * hy + u * u * u * y1);
    }
    return out;
  }
  const FLARE = {
    name: 'Solar Flare', dmg: 9, cd: 7, mp: 6, kind: 'custom', life: 1.5,
    desc: 'A loop of star-plasma arcs out of your palm and slams down ahead of you. Everything under the arch burns, and the far end bursts.',
    spawn(e, g, A) {
      const s = H.sc(e);
      H.at(e, A, 6, -3);
      const ax = A.aim(e, 160 * s);
      e.x0 = e.x; e.y0 = e.y;
      e.x1 = ax !== null ? ax : e.x + e.dir * 110 * s;
      e.gy = A.ground(e.x1, A.p.y);
      e.h = 52 * s; e.seed = Math.random() * 50; e.grow = 0;
      A.sfx('azureBreath');
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      e.grow = Math.min(1, e.t / 0.28);
      if (e.grow >= 1 && !e.slam) {
        e.slam = true;
        A.spawn(e, AZBOOM, { x: e.x1, y: e.gy - 6, size: 24 * s, mult: 2.2, kb: 1.4 });
        A.spawn(e, AZBURN, { x: e.x1, y: e.gy - 4, w: 34 * s, life: 1.6 });
      }
      if (e.t < e.life - 0.3) {   // everything under the arch burns while it holds
        const pts = flarePath(e.x0, e.y0, e.x1, e.gy - 4, e.h, 12, e.grow);
        for (let i = 0; i < pts.length; i += 2) A.tickR(e, pts[i], pts[i + 1], 8 * s, 0.3, { mult: 0.6, kb: 0.2 });
        if (Math.random() < dt * 45) { const i = 2 * Math.floor((Math.random() * pts.length) / 2); A.fx.emit('ember', pts[i], pts[i + 1], { vx: A.rnd(-30, 30), vy: A.rnd(-50, -10), R: AZ_EMBER, glow: 2, life: 0.5 }); }
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), f = V.clamp((e.life - e.t) / 0.35, 0, 1), t = e.t, x0 = e.x0 + ox, y0 = e.y0 + oy, x1 = e.x1 + ox, y1 = e.gy + oy - 4;
      // faint field lines looping alongside it
      for (const [hh, ph] of [[0.62, 1.3], [1.3, 2.6]]) {
        const fl = flarePath(x0, y0, x1, y1, e.h * hh + Math.sin(t * 4 + ph) * 2, 18, e.grow);
        ctx.globalAlpha = 0.55 * f;
        for (let i = 0; i < fl.length - 2; i += 2) V.line(ctx, fl[i], fl[i + 1], fl[i + 2], fl[i + 3], AZ[4], 1);
        ctx.globalAlpha = 1;
      }
      // the loop itself: layers of plasma, white-hot down the middle
      const pts = flarePath(x0, y0, x1, y1, e.h, 26, e.grow), w0 = Math.max(2, Math.round(9 * s * (0.4 + 0.6 * f)));
      const lay = (w, col) => { for (let i = 0; i < pts.length - 2; i += 2) V.line(ctx, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], col, w); };
      ctx.globalAlpha = 0.45 * f; lay(w0 + 4, AZ[1]); ctx.globalAlpha = 1;
      lay(w0, AZ[2]); lay(Math.max(1, w0 - 3), AZ[3]); lay(Math.max(1, w0 - 6), AZ[4]); lay(1, AZ_WHITE);
      // flame licking off its outer edge
      const n = pts.length / 2;
      for (let i = 2; i < n - 1; i += 3) {
        const px = pts[i * 2], py = pts[i * 2 + 1], tx = pts[i * 2 + 2] - pts[i * 2 - 2], ty = pts[i * 2 + 3] - pts[i * 2 - 1];
        let nx = ty, ny = -tx; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
        if (ny > 0) { nx = -nx; ny = -ny; }   // (the side facing up and out)
        V.tongue(ctx, px + nx * w0 * 0.4, py + ny * w0 * 0.4, (5 + (i % 3) * 2) * s * f, 3 * s, Math.atan2(ny, nx), t * 1.4 + i, AZ, e.seed + i);
      }
      for (let i = 0; i < n; i += 6) V.light(pts[i * 2], pts[i * 2 + 1], 18 * s, AZ_GLOW, 0.4 * f);
      V.orb(ctx, x0, y0, 3 * s, AZ_HOT);   // the little sun in your palm it pours out of
    },
  };

  const WYRM = {
    name: 'Azure Wyrm', dmg: 13, cd: 8, mp: 7, kind: 'custom', life: 2.3,
    desc: 'A serpent dragon of blue fire bursts out of your hands and hunts through your enemies, burning everything it passes, then coils and explodes.',
    spawn(e, g, A) {
      H.at(e, A, 8, -4);
      e.hx = e.x; e.hy = e.y; e.ang = e.dir > 0 ? -0.3 : Math.PI + 0.3; e.body = []; e.seed = Math.random() * 50;
      A.sfx('azureRoar');
      A.fx.burst('ember', e.x, e.y, 12, { speed: [30, 90], R: AZ_EMBER, glow: 2, size: 2 });
    },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (e.t < e.life - 0.35) {
        // hunt: steer for the nearest enemy, weaving as it goes
        const t = A.near(e.hx, e.hy, 210), want = t ? Math.atan2(A.center(t).y - e.hy, A.center(t).x - e.hx) : e.dir > 0 ? 0 : Math.PI;
        const da = ((want - e.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        e.ang += V.clamp(da, -4.2 * dt, 4.2 * dt) + Math.sin(e.t * 9) * 2.4 * dt;
        e.hx += Math.cos(e.ang) * 175 * s * dt; e.hy += Math.sin(e.ang) * 175 * s * dt;
        const gy = A.ground(e.hx, e.hy - 20);
        if (e.hy > gy - 8) { e.hy = gy - 8; if (Math.sin(e.ang) > 0) e.ang = Math.atan2(-Math.sin(e.ang), Math.cos(e.ang)); }
        if (e.hy < A.top() + 12) { e.hy = A.top() + 12; if (Math.sin(e.ang) < 0) e.ang = Math.atan2(-Math.sin(e.ang), Math.cos(e.ang)); }
        A.tickR(e, e.hx, e.hy, 10 * s, 0.3, { kb: 0.6 });
        for (let i = 8; i < e.body.length; i += 8) A.tickR(e, e.body[i].x, e.body[i].y, 6 * s, 0.3, { mult: 0.4, kb: 0.2 });
        if (Math.random() < dt * 40) A.fx.emit('ember', e.hx, e.hy, { vx: A.rnd(-25, 25), vy: A.rnd(-40, -10), R: AZ_EMBER, glow: 2, life: 0.5 });
      } else if (!e.boom) { e.boom = true; A.spawn(e, AZBOOM, { x: e.hx, y: e.hy, size: 26 * s, mult: 1.6 }); }
      e.body.unshift({ x: e.hx, y: e.hy, a: e.ang });
      if (e.body.length > 34) e.body.pop();
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), B = e.body, n = B.length, f = e.boom ? Math.max(0, (e.life - e.t) / 0.35) : 1;
      if (!n || f <= 0) return;
      ctx.globalAlpha = f;
      // the body: one long tapering coil of blue fire...
      const pts = [];
      for (const b of B) pts.push(b.x + ox, b.y + oy);
      V.trail(ctx, pts, 12 * s, 2, AZ);
      V.trail(ctx, pts, 6 * s, 1, AZ_HOT.slice(1));
      // ...scaled, hotter toward the head, with a crest of flame down its back
      for (let i = n - 1; i >= 2; i -= 3) {
        const q = i / 34, b = B[i], r = Math.max(1, (4.6 - q * 3.6) * s);
        V.blob(ctx, b.x + ox, b.y + oy, r, AZ, 4 - q * 2.5, 0.08, e.t + i);
        if (i % 6 === 2) {
          let nx = Math.sin(b.a), ny = -Math.cos(b.a);
          if (ny > 0) { nx = -nx; ny = -ny; }
          V.tongue(ctx, b.x + ox + nx * r * 0.7, b.y + oy + ny * r * 0.7, (4 + (1 - q) * 5) * s, 3 * s, Math.atan2(ny - Math.sin(b.a) * 0.7, nx - Math.cos(b.a) * 0.7), e.t, AZ, i);
        }
      }
      // the head: a mane of flame, horns, snapping jaws, a white-hot eye
      const h = B[0], a = h.a, ca = Math.cos(a), sa = Math.sin(a), fl = ca < 0 ? -1 : 1, x = h.x + ox, y = h.y + oy, hs = s * 1.35;
      const P = (fx, fy) => [x + (ca * fx - sa * fy * fl) * hs, y + (sa * fx + ca * fy * fl) * hs];
      const jaw = 0.12 + 0.3 * Math.max(0, Math.sin(e.t * 11));
      for (let i = 0; i < 3; i++) { const [mx, my] = P(-3, -2 + i * 2); V.tongue(ctx, mx, my, (8 - i) * hs, 4 * hs, a + Math.PI - (0.5 - i * 0.35) * fl, e.t * 1.3 + i, AZ, e.seed + i); }
      const [hx, hy] = P(0, 0); V.blob(ctx, hx, hy, 5.5 * hs, AZ, 4, 0.06, e.t);
      const [ux, uy] = P(2, -1); V.shard(ctx, ux, uy, 10 * hs, 2.6 * hs, a - jaw * fl, AZ_HOT);
      const [lx, ly] = P(2, 2); V.shard(ctx, lx, ly, 8 * hs, 2 * hs, a + jaw * 1.4 * fl, AZ);
      for (const [x0, y0, x1, y1] of [[-2, -4, -9, -10], [0, -4, -5, -11]]) { const [p0x, p0y] = P(x0, y0), [p1x, p1y] = P(x1, y1); V.line(ctx, p0x, p0y, p1x, p1y, AZ_WHITE, 1); }
      const [ex, ey] = P(2, -2); V.px(ctx, ex, ey, 2, 1, '#ffffff');
      V.light(hx, hy, 34 * hs, AZ_GLOW, 0.6);
      ctx.globalAlpha = 1;
    },
  };

  /** A blue sun: a shaded ball of star-fire with its corona licking off it. */
  function blueSun(ctx, x, y, r, t) {
    V.light(x, y, r * 3.2, AZ_GLOW, 0.55);
    const n = Math.max(8, Math.round(r * 0.9));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.6;
      V.tongue(ctx, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * (0.35 + 0.25 * Math.abs(Math.sin(t * 5 + i * 1.9))), Math.max(3, r * 0.3), a, t, AZ, i);
    }
    V.orb(ctx, x, y, r, AZ_HOT);
    V.light(x, y, r * 1.4, AZ_WHITE, 0.45);
  }
  /** Starfall Inferno, after the cutscene: the sun swells over you, you hurl it, it craters, and then the stars fall. */
  const STARFALL = {
    life: 4.4,
    spawn(e, g, A) {
      const p = A.p, t = A.near(p.cx, p.y, 300);
      e.tx = t ? A.center(t).x : p.cx + e.dir * 110;
      e.gy = A.ground(e.tx, p.y + 2);
      e.sx = p.cx + e.dir * 6; e.sy = Math.max(A.top() + 44, p.y - 70);
      e.mx = e.sx; e.my = e.sy; e.r = 12; e.tr = [];
      A.sfx('azureNovaCharge');
    },
    update(e, dt, g, A) {
      const p = A.p, h = p.ultHold;
      if (e.t < 0.7) {   // it swells in the sky above you
        const q = e.t / 0.7;
        e.mx = e.sx; e.my = e.sy - q * 6; e.r = 12 + W.easeOut(q) * 26;
        if (Math.random() < dt * 30) A.fx.emit('ember', e.mx + A.rnd(-e.r, e.r), e.my + A.rnd(-e.r, e.r), { vx: A.rnd(-20, 20), vy: A.rnd(-40, -10), R: AZ_EMBER, glow: 2, life: 0.6 });
        A.shake(0.6 + q * 1.2, 0.05);
      } else if (e.t < 1.25) {   // ...hurled down onto them
        if (!e.thrown) { e.thrown = true; A.sfx('azureFireball'); A.sfx('whoosh'); }
        const q = W.easeIn((e.t - 0.7) / 0.55);
        e.mx = U.lerp(e.sx, e.tx, q); e.my = U.lerp(e.sy - 6, e.gy - 30, q); e.r = 38 + q * 6;
        e.tr.unshift(e.mx, e.my); if (e.tr.length > 24) e.tr.length = 24;
        A.shake(1.5 + q * 3, 0.05);
      } else if (!e.boom) {
        e.boom = true; e.bt = e.t; e.pillars = 0; e.rainT = 0.35;
        A.hitR(e, e.tx, e.gy - 24, 180, { mult: 2.6, kb: 2 });
        A.spawn(e, AZBOOM, { x: e.tx, y: e.gy - 24, size: 120, hurt: false });
        A.fx.flash('#ffffff', 0.85, 0.35); A.fx.flash(AZ_GLOW, 0.45, 1);
        A.fx.focus(e.tx, e.gy - 30, 0.6, AZ_WHITE);
        A.fx.ripple(e.tx, e.gy - 20, 320, 0.8, 3);
        A.shake(14, 0.9);
        if (A.g.impact) A.g.impact(0.08);
        A.fx.decal('crack', e.tx, e.gy, { w: 170, life: 9, glow: AZ[3] });
        A.fx.decal(azScorch, e.tx, e.gy, { w: 200, life: 9 });
        A.fx.burst('debris', e.tx, e.gy - 2, 26, { speed: [100, 260], angle: -Math.PI / 2, spread: 2.4, col: ['#2a2a3a', '#3a3a52', '#1a1a2a'], hi: '#5a5a7a', size: [1, 3] });
      }
      if (e.boom) {
        const since = e.t - e.bt;
        // pillars of fire racing out of the crater both ways...
        const want = Math.min(7, Math.floor(since / 0.07) + 1);
        while (e.pillars < want) { e.pillars++; for (const sd of [-1, 1]) A.spawn(e, AZ_PILLAR, { x: e.tx + sd * e.pillars * 30, y: e.gy - 4, h: 72 - e.pillars * 5, mult: 0.6, life: 0.7 }); }
        // ...then the stars fall: shards of the sun rain down all around
        e.rainT -= dt;
        if (since < 2.7 && e.rainT <= 0) {
          e.rainT = 0.07;
          const tx = e.tx + A.rnd(-240, 240);
          A.spawn(e, AZ_METEOR, { sx: tx - 40 + A.rnd(-20, 20), sy: A.top() - 10, tx, gy: A.ground(tx, e.gy - 40), R: 3, fall: 0.38, life: 0.43, mult0: 0.3 });
        }
      }
      if (h) h.lift = e.t < 1.3 ? 30 : Math.max(0, 30 - (e.t - 1.3) * 70);
      if (e.t > 1.8 && h) W.release(A);
    },
    draw(e, ctx, ox, oy) {
      if (!e.boom) {
        if (e.tr.length > 4) { const pts = []; for (let i = 0; i < e.tr.length; i += 2) pts.push(e.tr[i] + ox, e.tr[i + 1] + oy); V.trail(ctx, pts, e.r * 1.5, 4, AZ); }
        blueSun(ctx, e.mx + ox, e.my + oy, e.r, e.t);
        return;
      }
      const k = (e.t - e.bt) / (e.life - e.bt), x = e.tx + ox, y = e.gy + oy;
      if (k < 0.45) { ctx.globalAlpha = 1 - k / 0.45; V.beam(ctx, x, y - 240, x, y, 26 * (1 - k / 0.45) + 2, AZ_HOT, e.t); ctx.globalAlpha = 1; }   // a column of light where it struck
      for (let i = 0; i < 2; i++) {
        const kk = V.clamp((e.t - e.bt - i * 0.12) / 0.7, 0, 1);
        if (kk < 1) { ctx.globalAlpha = 1 - kk; V.ring(ctx, x, y - 10, 20 + kk * 260, i ? AZ[4] : AZ_WHITE, 3 - i, 0.3); ctx.globalAlpha = 1; }
      }
      V.light(x, y - 20, 160 * (1 - k), AZ_GLOW, 0.6 * (1 - k));
    },
  };

  const RAISE = W.J({ FA: [[10.8, 10], [11.4, 5.6]], BA: [[6, 13.4], [4.4, 15.4]], FL: [[10, 18.6], [10.6, 21.2]], BL: [[7, 19.2], [6, 21.8]] });
  const HURL = W.J({ lean: 2, FA: [[12, 13], [14.6, 15.4]], BA: [[6, 12.6], [3.8, 11]], FL: [[10.4, 18.8], [11, 21.6]], BL: [[6.6, 19.2], [5.4, 21.6]] });

  AW.fire = {
    color: '#3ab0ff', up: '#f0fbff', status: 'scorch', fx: 'embers', crisp: true, ramp: AZ,
    block: ['Azure Inferno Wall', 'shield'],
    icons: ['lanceA', 'sunCrown', 'meteorShower', 'solarLoop', 'dragon'],
    glyphs: {
      sunCrown: '...o#o.../...#w#.../...o#o.../.x.....x./o#o...o#o/#w#...#w#/o#o...o#o/.x.....x./..xx.xx..',
      solarLoop: '..o###o../.o#ooo#o./.#o...o#./o#.....#o/.#.....#./.#.....#./.#.....#./w#w...w#w/xxxxxxxxx',
    },
    // the look: your left eye burns with blue fire the whole time
    look: {
      fx(ctx, F) {
        const e = F.at('eye');
        V.flame(ctx, e.x - F.d * 0.5, e.y + 1, 4, 9 + Math.round(Math.sin(F.t * 9) * 2), F.t, AZ, 1);
        V.px(ctx, e.x, e.y, 1, 1, '#ffffff');
        V.light(e.x, e.y - 2, 12, AZ_GLOW, 0.55);
      },
    },
    idle: {
      pose: OLD.idle ? OLD.idle.pose : (t) => W.IDLE.menace(t, { lean: 1, fist: true }),
      fx(ctx, F) {   // hands smouldering blue, starlight drifting off you
        for (const hd of ['handF', 'handB']) { const q = F.at(hd); V.flame(ctx, q.x, q.y + 1, 3, 4 + Math.round(Math.abs(Math.sin(F.t * 7 + (hd === 'handF' ? 0 : 2))) * 3), F.t, AZ, hd === 'handF' ? 3 : 4); }
        for (let i = 0; i < 5; i++) { const k = (F.t * 0.5 + i / 5) % 1; ctx.globalAlpha = 1 - k; V.px(ctx, F.x + Math.sin(i * 2.3 + F.t * 2) * 8, F.y - 2 - k * 26, 1, 1, i % 2 ? AZ[4] : AZ_WHITE); ctx.globalAlpha = 1; }
      },
    },
    run: {
      pose: OLD.run ? OLD.run.pose : (ph) => W.RUN.ninja(ph),
      step(A, p) { if (W.footfall(p)) A.fx.burst('ember', p.cx - p.facing * 3, p.feet - 1, 3, { speed: [10, 40], angle: -Math.PI / 2, spread: 1.4, R: AZ_EMBER, glow: 2, life: [0.3, 0.6] }); },
      back(ctx, F) { V.tongue(ctx, F.x - F.d * 3, F.y - 11, 12, 5, F.d > 0 ? Math.PI + 0.25 : -0.25, F.t, AZ, 7); },
    },
    dash: {
      name: 'Azure Flash Step', dmg: 10, life: 1.4,
      update(e, dt, g, A) {
        if (H.dashing(e, A)) {
          H.dashBody(e, A, { kb: 0.8 });
          const q = H.end(e);
          A.fx.emit('ember', q.x - A.p.facing * 4, q.y + A.rnd(-6, 8), { vx: -A.p.facing * A.rnd(30, 100), vy: A.rnd(-40, 0), R: AZ_EMBER, glow: 2, life: 0.45 });
          return;
        }
        if (!e.done) {
          e.done = true;
          H.along(e, 16, (x, y, f) => A.spawn(e, AZBURN, { x, y: f, w: 15, life: 1.1, mult: 0.2 }));
          const q = H.end(e);
          A.fx.burst('glint', q.x, q.y, 5, { speed: [20, 70], col: AZ_WHITE, life: [0.2, 0.4] });
        }
      },
      draw(e, ctx, ox, oy, A) {   // afterimages of you, burning blue, left along the way
        if (!e.pts) return;
        for (let i = 0; i < e.pts.length; i += 3) {
          const q = e.pts[i], a = 1 - (e.t - q.t) / 0.45;
          if (a <= 0) continue;
          ctx.globalAlpha = a * 0.55;
          H.drawGhost(ctx, A, 'dash', q.x + ox, q.f + oy, A.p.facing, (i / 3) % 2 ? AZ[3] : AZ[2]);
        }
        ctx.globalAlpha = 1;
      },
    },
    guard: {
      name: 'Azure Inferno Wall', sound: 'crackle',
      draw(ctx, G) {
        const { x, bot, h, t, d, up } = G, hh = h + (up ? 8 : 2);
        V.flame(ctx, x - d * 4, bot, 9, hh * 0.85, t * 1.3, AZ, 11);
        V.flame(ctx, x + d * 1, bot, 13, hh * 1.15, t * 1.5 + 2, AZ, 12);
        V.flame(ctx, x + d * 5, bot, 8, hh * 0.7, t * 1.2 + 4, AZ, 13);
        V.light(x, bot - hh * 0.5, 28, AZ_GLOW, 0.55);
        const tw = (t * 1.7) % 1;
        V.star(ctx, x + d * 2 + Math.sin(t * 5) * 3, bot - hh * (0.3 + tw * 0.9), 2 * (1 - tw) + 0.5, AZ_WHITE, '#ffffff');
      },
      hit(g, x, y, d) {
        V.burst(g, 'spark', x, y, 18, { speed: [80, 190], angle: d > 0 ? 0 : Math.PI, spread: 2.2, R: AZ_EMBER, glow: 2, life: [0.2, 0.45] });
        V.burst(g, 'glint', x, y, 4, { speed: [30, 80], col: AZ_WHITE, life: [0.2, 0.4] });
        V.burst(g, 'ember', x, y, 6, { speed: [20, 60], R: AZ_EMBER, glow: 2, size: 2 });
      },
    },
    m1: AZ_M1,
    s: [LANCE, CROWN, METEORS, FLARE, WYRM],
    ult: {
      name: 'Starfall Inferno', dmg: 46,
      desc: 'A blue sun swells in the sky above you. You hurl it down: it craters, fire bursts out of the crater both ways... and then the stars fall.',
      charge: {
        pose: OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raise', lift: 30, keepLift: true,
        draw(ctx, x, y, k, t, A) {
          const f = A.p.facing, sx = x + f * 4, sy = y - 26 - k * 10, r = 3 + k * 15;
          for (let i = 0; i < 12; i++) {   // starlight streaming in to feed it
            const a = i * 0.52 + t * 2.4, d = 44 * (1 - ((t * 1.2 + i / 12) % 1));
            V.tongue(ctx, sx + Math.cos(a) * d, sy + Math.sin(a) * d, 4 + k * 3, 2, a + Math.PI, t, AZ, i);
          }
          V.spiral(ctx, sx, sy, r * 2.2, -t * 3, AZ_EMBER, 3, 1);
          blueSun(ctx, sx, sy, r, t);
        },
      },
      run(A, e0) {
        W.hold(A, (t) => (t < 0.7 ? RAISE : HURL), 30, 3);
        A.spawn(e0, STARFALL, {});
      },
    },
    /** Blue fire's own impact. */
    hitFx(A, x, y, dmg, e, splash) {
      A.fx.burst('spark', x, y, splash ? 3 : 5 + Math.min(8, Math.round(dmg / 4)), { speed: [60, 180], R: AZ_EMBER, glow: 2, life: [0.15, 0.35] });
      A.spawn(e, AZ_HIT, { x, y, r: 4 + Math.min(10, dmg / 5), dmg: 0 });
    },
    /** Every third awakened swing: a starburst. */
    finish(A, e, x, y) { A.spawn(e, AZBOOM, { x, y, size: 20 * (e.up ? 1.4 : 1), hurt: false }); },
    passive: {
      // WILDFIRE: whatever you hit is burning blue for a few seconds; if it dies like that, it bursts
      init(m) { m.burning = new Map(); },
      update(m, A, dt) {
        for (const [uid, b] of m.burning) {
          b.t += dt;
          if (b.tg.dead) { const c = A.center(b.tg); m.burning.delete(uid); wildfire(A, c.x, c.y, b.dmg); }
          else if (b.t > 3) m.burning.delete(uid);
        }
      },
      onHit(m, A, tg, dmg, e) { if (!tg.tutorial && tg.uid !== undefined) m.burning.set(tg.uid, { tg, t: 0, dmg: Math.max(8, Math.min(30, dmg)) }); },
    },
  };
})(window.ERX = window.ERX || {});
