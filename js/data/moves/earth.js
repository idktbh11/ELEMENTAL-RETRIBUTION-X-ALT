/*
 * EARTH: the whole moveset (format: js/data/kits/_kit.js), drawn with the VFX toolkit (js/render/vfx.js).
 * Everything here is SOLID: pictures of real rock (V.crag), with weight, shadows and bounce.
 *
 * The mechanic: RUBBLE. Every hit knocks a stone loose, and it joins the ring of stones circling you (five at most).
 * Use any skill and the whole ring goes with it, each stone straight at somebody.
 *
 *   M1    Stone Fist      a jab, a hook, then a fist the size of you comes out of the ground
 *   M1+   Rock Hammer     a boulder on a stick, brought down with both hands
 *   S1    Dragon's Spine  something huge turns over under the floor: its back breaks the surface, plate by plate
 *   S2    Uproot          rip out a piece of lawn (grass, roots, apple tree) and throw it. It bounces
 *   S3    Groundswell     one stomp, and the floor plays itself like a piano, out and back
 *   S4    Domino Henge    five standing stones rise in a row. You push the first one
 *   S5    Slab Surfer     ride a piece of the floor through everybody, hop off, and let them have it
 *   ULT   World Breaker   a titan's arm comes up out of the ground and the fist comes down: once, twice, then both
 *   DASH+ Boulder Form    turn into a boulder and roll
 *   BLOCK Stone Wall      three boulders, one on top of the other (they crack as your guard goes)
 */
(function (ERX) {
  'use strict';

  const K = ERX.Kits, H = ERX.KitHelp, V = ERX.VFX, U = ERX.U;

  // ------------------------------------------------------------------ colours
  // ART-BEGIN
  const EARTH = ['#1e120a', '#4a2e18', '#7a5230', '#b8864a', '#dcb47a', '#f6e2b4'];   // clay and sandstone
  const ROCK = ['#15120f', '#3a3329', '#62574a', '#8e7f69', '#bba98a', '#e6d9ba'];    // grey boulders
  const MOSS = ['#3a5a1e', '#6a9a32', '#a8d04a'];
  const DUSTC = ['#6a5238', '#a08560', '#d8c4a0'];
  const BARK = ['#2a160a', '#5a3418', '#8a5a2e'];

  // --------------------------------------------------------------- the pieces
  /** A rounded block (fingers, bricks...) as an outline for V.crag. */
  const BLOCK = [0.1, 0.03, 0.88, 0, 1, 0.2, 0.97, 0.84, 0.86, 1, 0.12, 0.97, 0, 0.8, 0.03, 0.16];
  /** A clenched fist of stone, pointing right: 27 x 23, times K. The wrist is at its left edge. */
  function fist(K, R, tag, veins) {
    return V.pic('efist' + tag + K, 27 * K, 23 * K, (c) => {
      const put = (key, x, y, w, h, seed, n, P) => c.drawImage(V.crag('ef' + tag + K + key, w * K, h * K, { R, seed, P: P || BLOCK, n: Math.round(n * (K > 1 ? K * 1.4 : 1)), veins: veins || null, vn: 1 }), Math.round(x * K), Math.round(y * K));
      put('arm', 0, 5, 11, 13, 3, 4, [0, 0.12, 1, 0, 1, 1, 0, 0.88]);
      put('palm', 5, 1, 14, 21, 5, 7);
      for (let i = 0; i < 4; i++) put('f' + i, 15.5 - (i === 3 ? 1.5 : i === 0 ? 0.8 : 0), 0.4 + i * 5.3, 11, 6.4, 10 + i, 3);
      put('thumb', 9, 12.6, 12, 6.8, 21, 3, [0, 0.35, 0.3, 0.04, 0.9, 0, 1, 0.4, 0.92, 0.86, 0.4, 1, 0.06, 0.9]);
    });
  }
  /** One plate of the Dragon's Spine (they get bigger): a fin of rock leaning right. */
  const PLATES = 9;
  const plate = (i) => V.crag('eplate' + i, 17 + i * 2.6, 15 + i * 5.2, { R: i % 2 ? EARTH : ROCK, seed: 30 + i, strata: 5, n: 5 + i, P: [0, 1, 0.04, 0.62, 0.2, 0.34, 0.5, 0.1, 0.96, 0, 0.8, 0.26, 0.86, 0.36, 0.78, 0.5, 0.94, 0.72, 1, 1] });
  /** Small loose stones (4 shapes, 3 sizes). */
  const stone = (i, big) => V.crag('estone' + (i % 4) + '_' + (big || 0), [7, 11, 16][big || 0], [6, 9, 13][big || 0], { R: i % 2 ? EARTH : ROCK, seed: 50 + (i % 4), n: 3 + (big || 0) * 2 });
  /** A boulder with the lawn still on it, roots and all, and a small tree that did not ask for this. */
  function uprooted() {
    return V.pic('euproot', 46, 62, (c) => {
      c.drawImage(V.crag('euprock', 42, 30, { R: EARTH, seed: 71, strata: 6, n: 12, P: [0.02, 0.2, 0.2, 0.02, 0.8, 0, 0.99, 0.18, 0.94, 0.52, 0.74, 0.86, 0.5, 1, 0.24, 0.84, 0.06, 0.5] }), 2, 26);
      for (let x = 4; x < 43; x++) { const h = 2 + Math.round(V.hash(x, 3) * 3), y = 27 + Math.round(Math.abs(x - 23) * 0.14); V.px(c, x, y, 1, h, MOSS[1]); V.px(c, x, y - 1, 1, 1, MOSS[2]); if (V.hash(x, 9) > 0.7) V.px(c, x, y - 3, 1, 2, MOSS[2]); if (V.hash(x, 5) > 0.75) V.px(c, x, y + h, 1, 2, MOSS[0]); }
      for (const [x, l] of [[12, 5], [19, 8], [26, 6], [32, 7]]) for (let j = 0; j < l; j++) V.px(c, x + Math.sin(j * 0.9 + x) * 1.5, 49 + j - Math.abs(x - 23) * 0.35, 1, 1, BARK[j % 2]);
      V.px(c, 21, 14, 4, 14, BARK[1]); V.px(c, 21, 14, 1, 14, BARK[2]); V.px(c, 24, 14, 1, 14, BARK[0]); V.line(c, 24, 20, 29, 16, BARK[1], 1);
      for (const [x, y, r] of [[16, 13, 6], [30, 12, 6.5], [23, 8, 7.5], [22, 15, 6]]) { V.disc(c, x + 0.6, y + 0.8, r, '#1e3a12'); V.disc(c, x, y, r - 0.8, MOSS[0]); V.disc(c, x - 1.4, y - 1.6, r * 0.62, MOSS[1]); V.disc(c, x - 2.2, y - 2.8, r * 0.28, MOSS[2]); }
      for (const [x, y] of [[18, 9], [28, 8], [23, 14]]) V.px(c, x, y, 2, 2, '#e04a3a');   // (apples)
    });
  }
  /** The standing stones: 5 of them, each bigger, with an old carving on the front. */
  const HENGE = [[15, 38], [16, 45], [17, 52], [18, 59], [21, 68]];
  function menhir(i) {
    const [w, h] = HENGE[i];
    return V.pic('emenhir' + i, w, h, (c) => {
      c.drawImage(V.crag('emen' + i, w, h, { R: ROCK, seed: 80 + i, n: 9 + i * 2, moss: MOSS, P: [0.12, 0.05, 0.45, 0, 0.86, 0.06, 0.95, 0.4, 1, 1, 0, 1, 0.04, 0.45] }), 0, 0);
      const cx = w / 2, cy = h * 0.42, r = 3.4 + i * 0.35;   // a spiral, cut into the stone
      for (let q = 0; q < 1; q += 0.03) { const a = q * 9 + i; V.px(c, cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q * 1.1, 1, 1, '#241e18'); }
      V.px(c, cx - 3, cy + r + 4, 6, 1, '#241e18'); V.px(c, cx - 2, cy + r + 6, 4, 1, '#241e18');
    });
  }
  /** The slab you ride: flat, pointed at the front, grass still on it. */
  const board = () => V.crag('eboard', 44, 12, { R: EARTH, seed: 91, strata: 4, n: 10, moss: MOSS, P: [0, 0.25, 0.1, 0.06, 0.8, 0.02, 1, 0.12, 0.93, 0.5, 0.74, 0.94, 0.3, 1, 0.06, 0.72] });
  /** A maul: a boulder on a stick. The hand end of the handle is at the bottom middle. */
  function maul() {
    return V.pic('emaul', 36, 48, (c) => {
      for (let y = 14; y < 48; y++) { V.px(c, 16, y, 4, 1, BARK[0]); V.px(c, 17, y, 2, 1, BARK[1]); V.px(c, 17, y, 1, 1, BARK[2]); if (y > 34 && y % 3 === 0) V.px(c, 16, y, 4, 1, '#d8c4a0'); }
      c.drawImage(V.crag('emaulhead', 36, 21, { R: ROCK, seed: 95, n: 9, P: [0.02, 0.2, 0.12, 0.02, 0.9, 0, 1, 0.22, 0.97, 0.82, 0.86, 1, 0.1, 0.98, 0, 0.78] }), 0, 0);
      for (const x of [9, 25]) { V.px(c, x, 1, 3, 19, '#5a3418'); V.px(c, x, 1, 1, 19, '#8a5a2e'); V.px(c, x, 9, 3, 2, '#dcb47a'); }   // straps
      V.px(c, 14, 20, 8, 2, '#5a3418');
    });
  }
  /** A block of floor for the Groundswell: grass, soil, stone. */
  const sod = (i) => V.crag('esod' + (i % 3), 16, 30, { R: EARTH, seed: 100 + (i % 3), strata: 5, n: 7, moss: MOSS, P: [0, 0.02, 1, 0, 1, 0.8, 0.8, 0.92, 0.55, 0.88, 0.3, 1, 0, 0.86] });
  /** A round boulder (Boulder Form). */
  const ball = (big) => V.crag('eball' + (big || 0), big ? 34 : 26, big ? 34 : 26, { R: ROCK, seed: 111, n: 9, P: (() => { const P = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * V.TAU; P.push(0.5 + Math.cos(a) * (0.47 + 0.03 * (i % 2)), 0.5 + Math.sin(a) * (0.47 + 0.03 * (i % 2))); } return P; })() });
  /** The wall you block with: three boulders, one on top of the other. */
  function cairn(up) {
    return V.pic('ecairn' + (up ? 1 : 0), 18, up ? 40 : 34, (c, w, h) => {
      const o = up ? 6 : 0;
      c.drawImage(V.crag('ecairn3' + o, 18, 14 + o / 2, { R: ROCK, seed: 121, n: 6, P: BLOCK }), 0, h - 14 - o / 2);
      c.drawImage(V.crag('ecairn2' + o, 16, 13 + o / 2, { R: EARTH, seed: 122, n: 5, P: BLOCK }), 1, h - 25 - o);
      c.drawImage(V.crag('ecairn1' + o, 14, 11, { R: ROCK, seed: 123, n: 4, P: BLOCK, moss: MOSS }), 2, 0);
      for (const [x, y] of [[3, h - 14], [12, h - 25 - o / 2], [5, h - 13]]) V.px(c, x, y, 3, 1, MOSS[1]);
    });
  }
  /** One joint of the titan's arm. */
  const joint = (i) => V.crag('ejoint' + (i % 3), 52, 38, { R: EARTH, seed: 131 + (i % 3), strata: 7, n: 16, P: [0.04, 0.2, 0.2, 0.02, 0.5, 0.06, 0.82, 0, 0.98, 0.24, 1, 0.7, 0.86, 0.96, 0.5, 0.9, 0.16, 1, 0, 0.72] });
  // ART-END

  // ------------------------------------------------------------ shared effects
  const grit = (A, x, gy, n, o) => A.fx.burst('puff', x, gy - 2, n, Object.assign({ speed: [20, 90], angle: -Math.PI / 2, spread: 2.8, R: DUSTC, size: [1, 3], grow: 4, life: [0.3, 0.65], a: 0.6 }, o));
  const bits = (A, x, y, n, o) => A.fx.burst('debris', x, y, n, Object.assign({ speed: [60, 190], angle: -Math.PI / 2, spread: 2.6, col: ['#7a5230', '#b8864a', '#62574a', '#bba98a'], size: [1, 3], grav: 520, bounce: 0.4, life: [0.5, 1] }, o));
  /** The top `k` (0..1) of a picture, standing on the ground at (x, gy): things coming up out of the floor. */
  function rise(ctx, cv, x, gy, k, flip, sc) {
    const h = Math.round(cv.height * V.clamp(k, 0, 1)), s = sc || 1, w = cv.width;
    if (h < 1) return;
    const sm = ctx.imageSmoothingEnabled;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(gy)); ctx.scale(flip ? -s : s, s);
    ctx.drawImage(cv, 0, 0, w, h, -Math.round(w / 2), -h, w, h);
    ctx.restore(); ctx.imageSmoothingEnabled = sm;
  }
  /** A stone knocked loose: it flies, bounces, rolls to a stop and fades. */
  const CHUNK = {
    noGlow: true, life: 1.3,
    spawn(e, g, A) { e.rot = A.rnd(0, 6); e.vr = A.rnd(-10, 10); },
    update(e, dt, g, A) {
      if (e.rest) return;
      e.vy += 640 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt;
      const r = [3, 4.5, 6][e.size];
      if (e.vy > 0) { const gy = A.ground(e.x, e.y - 12); if (e.y + r > gy) { e.y = gy - r; e.vy *= -0.38; e.vx *= 0.6; e.vr *= 0.5; if (Math.abs(e.vy) < 30) { e.rest = true; } } }
    },
    draw(e, ctx, ox, oy) { ctx.globalAlpha = Math.min(1, (e.life - e.t) / 0.35); V.put(ctx, (e.pics || stone)(e.i, e.size), e.x + ox, e.y + oy, { ang: e.rot }); ctx.globalAlpha = 1; },
  };
  const chunks = (A, e, x, y, n, sp, o) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + A.rnd(-1.1, 1.1), v = (sp || 150) * A.rnd(0.5, 1.15); A.spawn(e, CHUNK, Object.assign({ x: x + A.rnd(-4, 4), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, i: (Math.random() * 4) | 0, size: Math.random() < 0.5 ? 0 : 1, life: A.rnd(0.8, 1.4), dmg: 0 }, o)); } };
  /** Where stone hits: a blunt star of cracked rock. */
  const POW = {
    life: 0.17, noGlow: true,
    spawn(e) { e.a = Math.random() * 6; },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, r = e.r * (0.6 + k * 0.7);
      for (let i = 0; i < 6; i++) { const a = e.a + i * 1.047, w = 0.28 * (1 - k * 0.6), c = Math.cos(a), s = Math.sin(a), L = r * (i % 2 ? 1 : 0.7); V.poly(ctx, [x + Math.cos(a - w) * r * 0.35, y + Math.sin(a - w) * r * 0.35, x + c * L, y + s * L, x + Math.cos(a + w) * r * 0.35, y + Math.sin(a + w) * r * 0.35], i % 2 ? EARTH[5] : EARTH[4]); }
      if (k < 0.4) V.disc(ctx, x, y, r * 0.35, '#ffffff');
    },
  };
  /** A hole where something used to be (a mark on the ground). */
  const PIT = (ctx, d, x, y, f) => { ctx.globalAlpha = f; V.ellipse(ctx, x, y, d.w * 0.56, 3, EARTH[2]); V.ellipse(ctx, x, y, d.w * 0.46, 2.2, '#0c0704'); for (let i = 0; i < 6; i++) V.px(ctx, x + (V.hash(d.seed, i) - 0.5) * d.w * 1.2, y - 2 - V.hash(d.seed + 1, i) * 2, 2, 2, EARTH[2 + (i % 2)]); ctx.globalAlpha = 1; };

  // ---------------------------------------------------------------- the moves
  const M1 = {
    name: 'Stone Fist', dmg: 11, cd: 0.42, kind: 'custom', life: 0.3,
    desc: 'Your fists, but made of rock, and the size of your torso. Every third punch comes out of the GROUND.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_fistStep', 0.9);
      H.at(e, A, 6, 1);
      if (e.step === 2) { e.life = 0.66; A.p.ab.cd.m1 = 0.56; e.px = e.x + e.dir * 25 * H.sc(e); e.gy = H.floor(A, e.px); A.sfx('rockWhoosh', { minGap: 0.05 }); } else A.sfx('swing');
    },
    update(e, dt, g, A) {
      const s = H.sc(e), d = e.dir;
      if (e.step < 2) {
        H.at(e, A, 6, 1);
        if (!e.did && e.t > 0.05) { e.did = true; if (A.hit(e, { x: d > 0 ? e.x - 6 : e.x - 46 * s, y: e.y - 14 * s, w: 52 * s, h: 28 * s }, { kb: 1, dir: d })) { A.sfx('thud', { minGap: 0.05 }); A.shake(1.8, 0.1); } grit(A, e.x + d * 30 * s, e.y + 10, 3); }
      } else if (!e.did && e.t > 0.07) {
        e.did = true;
        A.hit(e, { x: e.px - 19 * s, y: e.gy - 66 * s, w: 38 * s, h: 68 * s }, { mult: 1.5, kb: 0.4, dir: d, onHit: (t) => H.launch(t, 300) });
        A.shake(4.5, 0.2); A.sfx('landSlam', { minGap: 0.1 }); A.sfx('rockClack'); chunks(A, e, e.px, e.gy - 4, 5, 190); grit(A, e.px, e.gy, 10); bits(A, e.px, e.gy - 3, 8); A.fx.decal('crack', e.px, e.gy, { w: 34, life: 3, col: '#140c08' });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy, k = H.k(e);
      if (e.step < 2) {
        const out = k < 0.3 ? Math.pow(k / 0.3, 0.6) : 1 - Math.pow((k - 0.3) / 0.7, 2), cv = e.step ? fist(1, ROCK, 'r') : fist(1, EARTH, '');
        if (e.step === 0) {
          for (let i = 0; i < 4; i++) V.px(ctx, d > 0 ? x - 4 : x - 22 * out, y - 7 + i * 5, 26 * out, 1, EARTH[3 + (i % 2)]);
          V.put(ctx, cv, x + d * (out * 20 - 4) * s, y, { ax: 0.05, flip: d < 0, sc: s });
        } else {   // the other one, coming down from above
          const a = -1.5 + Math.min(1, k * 2.6) * 1.75, r = 17 * s;
          V.slash(ctx, x, y - 2, 34 * s, d > 0 ? -1.7 : Math.PI + 1.7, d > 0 ? 0.35 : Math.PI - 0.35, 6, EARTH, Math.min(1, k * 1.3));
          ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; V.put(ctx, cv, x + d * Math.cos(a) * r * 0.5, y - 2 + Math.sin(a) * r * 0.5, { ax: 0.05, ang: d * a, flip: d < 0, sc: s }); ctx.globalAlpha = 1;
        }
        return;
      }
      if (e.t < 0.07) { for (let i = 0; i < 6; i++) V.px(ctx, e.px + ox + (V.hash(i, 3) - 0.5) * 30, e.gy + oy - 2 - V.hash(i, 5) * 7 * (e.t / 0.07), 2, 2, EARTH[2 + (i % 3)]); return; }
      const t = e.t - 0.07, up = t < 0.08 ? Math.pow(t / 0.08, 0.5) * 1.12 : t < 0.13 ? 1.12 - ((t - 0.08) / 0.05) * 0.12 : t < 0.36 ? 1 : 1 - Math.pow((t - 0.36) / 0.23, 2), X = e.px + ox, gy = e.gy + oy, hh = 26 * s * up;
      rise(ctx, V.crag('eforearm', 22, 34, { R: EARTH, seed: 141, strata: 5, n: 9, P: [0.08, 0, 0.92, 0, 1, 1, 0, 1] }), X, gy + 1, (hh / s) / 34 + 0.06, d < 0, s);
      ctx.save(); ctx.beginPath(); ctx.rect(X - 60, gy - 200, 120, 201); ctx.clip();
      V.put(ctx, fist(1.5, EARTH, ''), X, gy - hh + 3, { ax: 0.08, ang: -Math.PI / 2, sc: s, flip: false });
      ctx.restore();
      V.light(X, gy - hh - 20, 26, '#f6e2b4', 0.3 * Math.max(0, 1 - t / 0.2));
    },
  };

  /** One plate of rock bursting out of the floor (Dragon's Spine, and the Rock Hammer's little ones). */
  const PLATE = {
    life: 1.3,
    update(e, dt, g, A) {
      const t = e.t - e.delay, cv = plate(e.i), s = H.sc(e), w = cv.width * s, h = cv.height * s;
      if (t >= 0 && !e.go) {
        e.go = true; e.x = e.bx; e.y = e.gy - h / 2;
        if (e.mult > 0) A.hit(e, { x: e.bx - w / 2 - 3, y: e.gy - h, w: w + 6, h }, { mult: e.mult, kb: 0.5, dir: e.dir, onHit: (o) => H.launch(o, e.pop || 190) });
        grit(A, e.bx, e.gy, 4 + (e.i >> 1)); bits(A, e.bx, e.gy - 3, 3 + (e.i >> 1)); A.shake(1.4 + e.i * 0.35, 0.1); A.sfx('rockClack', { minGap: 0.03 });
        if (e.last) { A.shake(7, 0.3); A.sfx('crash'); A.sfx('landSlam'); chunks(A, e, e.bx, e.gy - h * 0.5, 6, 210); A.fx.ripple(e.bx, e.gy - 20, 70, 0.35, 1.2); }
      }
      if (t > e.hold && !e.fall) { e.fall = true; grit(A, e.bx, e.gy, 4); if (e.i % 2) chunks(A, e, e.bx, e.gy - h * 0.4, 1, 80); }
      if (t > e.hold + 0.25) e.dead = true;
    },
    draw(e, ctx, ox, oy) {
      const t = e.t - e.delay, x = e.bx + ox, gy = e.gy + oy, s = H.sc(e);
      if (t < 0) { if (t > -0.12) for (let i = 0; i < 3; i++) V.px(ctx, x + (V.hash(e.i, i) - 0.5) * 14, gy - 2 - V.hash(i, Math.floor(e.t * 40)) * 4, 2, 1, EARTH[3]); return; }
      const k = t < 0.06 ? Math.pow(t / 0.06, 0.6) : t < e.hold ? 1 : 1 - (t - e.hold) / 0.25, over = t < 0.06 ? 0 : Math.max(0, 1 - (t - 0.06) / 0.07) * 4;
      rise(ctx, plate(e.i), x, gy - over + 1, k, e.dir < 0, s);
      if (over) rise(ctx, plate(e.i), x, gy + 1, 0.1, e.dir < 0, s);
    },
  };

  const HAMMER = {
    name: 'Rock Hammer', dmg: 24, cd: 0.66, kind: 'custom', life: 0.64,
    desc: 'You pull a maul out of nowhere, a boulder on a stick, and bring it down with both hands. The floor regrets it.',
    spawn(e, g, A) { H.at(e, A, 2, 0); A.sfx('rockWhoosh'); },
    update(e, dt, g, A) {
      const s = H.sc(e), d = e.dir;
      H.at(e, A, 2, 0);
      if (e.t > 0.2 && !e.did) {
        e.did = true; e.hx = e.x + d * 38 * s; e.gy = H.floor(A, e.hx);
        A.hit(e, { x: d > 0 ? e.x - 4 : e.x - 66 * s, y: e.gy - 48 * s, w: 70 * s, h: 50 * s }, { kb: 0.8, dir: d, onHit: (t) => H.launch(t, 250) });
        A.shake(8, 0.3); A.sfx('landSlam'); A.sfx('crash', { minGap: 0.08 }); A.fx.ripple(e.hx, e.gy - 6, 80, 0.35, 1.5);
        chunks(A, e, e.hx, e.gy - 4, 8, 210); grit(A, e.hx, e.gy, 16, { speed: [40, 160] }); bits(A, e.hx, e.gy - 3, 10); A.fx.decal('crack', e.hx, e.gy, { w: 60, life: 3.5, col: '#140c08' });
        for (const [k, i] of [[1, 1], [2, 2], [3, 1]]) A.spawn(e, PLATE, { bx: e.hx + d * (16 + k * 14), gy: H.floor(A, e.hx + d * (16 + k * 14)), i, delay: k * 0.05, hold: 0.3, mult: 0.3 });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy + 2, t = e.t, q = U.clamp((t - 0.12) / 0.08, 0, 1), a = -1.0 - Math.sin(Math.min(1, t / 0.12) * Math.PI * 0.5) * 0.2 + q * q * 2.42 - (t > 0.2 ? Math.sin(Math.min(1, (t - 0.2) / 0.1) * Math.PI) * 0.07 : 0), f = t > 0.46 ? Math.max(0, 1 - (t - 0.46) / 0.18) : 1;
      if (t > 0.12 && t < 0.4) V.slash(ctx, x, y, 48 * s, d > 0 ? -2.75 : Math.PI + 2.75, d > 0 ? -0.3 : Math.PI + 0.3, 11, EARTH, U.clamp((t - 0.12) / 0.26, 0, 1));
      ctx.globalAlpha = f; V.put(ctx, maul(), x, y, { ax: 0.5, ay: 0.98, ang: d * a, flip: d < 0, sc: s }); ctx.globalAlpha = 1;
      if (e.did) { const k = (t - 0.2) / 0.3; if (k < 1) { ctx.globalAlpha = 1 - k; V.ring(ctx, e.hx + ox, e.gy + oy - 1, 10 + k * 46 * s, EARTH[5], 2, 0.24); ctx.globalAlpha = 1; V.light(e.hx + ox, e.gy + oy - 8, 40, '#f6e2b4', 0.5 * (1 - k)); } }
    },
  };

  const SPINE = {
    name: 'Dragon\'s Spine', dmg: 22, cd: 5.5, mp: 5, kind: 'custom', life: 0.3,
    desc: 'Something very big turns over under the floor. Its back breaks the surface, one plate at a time, each taller than the last.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0);
      const n = PLATES, s = H.sc(e); let x = A.p.cx + e.dir * 18;
      A.sfx('rumble', { dur: 0.7 });
      for (let i = 0; i < n; i++) { x += e.dir * (8 + i * 1.35) * s; if (A.solid(x, A.p.y + 8)) break; A.spawn(e, PLATE, { bx: x, gy: H.floor(A, x), i, delay: 0.04 + i * 0.05, hold: 0.62 - i * 0.02, mult: i === n - 1 ? 1.1 : 0.45, pop: i === n - 1 ? 310 : 170, last: i === n - 1 }); x += e.dir * (6 + i * 1.2) * s; }
    },
    draw(e, ctx, ox, oy) { const k = H.k(e); ctx.globalAlpha = 1 - k; V.ring(ctx, e.x + ox, e.y + oy + 12, 6 + k * 20, EARTH[4], 1, 0.3); ctx.globalAlpha = 1; },
  };

  const UPROOT = {
    name: 'Uproot', dmg: 24, cd: 6, mp: 6, kind: 'custom', life: 4,
    desc: 'Rip a piece out of the park (grass, roots, apple tree and all) and throw it at somebody. It bounces. The tree did nothing wrong.',
    spawn(e, g, A) { H.at(e, A, 24, 0); e.gy = H.floor(A, e.x); e.x0 = e.x; e.rot = 0; e.n = 0; A.sfx('rumble', { dur: 0.5 }); A.sfx('rockWarn', { minGap: 0.2 }); },
    update(e, dt, g, A) {
      const p = A.p, s = H.sc(e), d = e.dir, r = 15 * s;
      if (e.t < 0.5) {   // out of the ground, up over your head
        const q = U.clamp((e.t - 0.08) / 0.3, 0, 1), ez = 1 - Math.pow(1 - q, 3);
        e.x = U.lerp(e.x0, p.cx + d * 6, ez); e.y = U.lerp(e.gy + 22, p.y - 22 * s, ez); e.rot = Math.sin(e.t * 46) * 0.06 * (1 - q);
        if (e.t > 0.08 && !e.tear) { e.tear = true; A.shake(5, 0.25); A.sfx('crash', { minGap: 0.1 }); grit(A, e.x0, e.gy, 14); bits(A, e.x0, e.gy - 2, 12); A.fx.decal(PIT, e.x0, e.gy, { w: 36 * s, life: 4 }); }
        if (Math.random() < dt * 40) bits(A, e.x + A.rnd(-12, 12), e.y + 14, 1, { speed: [5, 20], angle: Math.PI / 2 });
        return;
      }
      if (!e.thrown) { e.thrown = true; e.vx = d * 235; e.vy = -170; A.sfx('rockWhoosh'); A.sfx('swing'); const ax = A.aim(e, 220); if (ax !== null) e.vx = U.clamp((ax - e.x) / 0.62, -300, 300); }
      e.vy += 720 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += (e.vx / 22) * dt;
      A.hitR(e, e.x, e.y, 19 * s, { kb: 1.3, mult: e.n ? 0.6 : 1, dir: d, onHit: (t) => H.launch(t, 170) });
      const gy = A.ground(e.x, e.y - 12), wall = A.solid(e.x + Math.sign(e.vx) * (r + 2), e.y - 4);
      if (e.vy > 0 && e.y + r > gy) {
        e.y = gy - r; e.n++; e.vy = -Math.max(120, Math.abs(e.vy) * 0.5); e.vx *= 0.82; e.hit.clear();
        A.hitR(e, e.x, gy - 8, 34 * s, { mult: 0.5, kb: 0.6, dir: d, onHit: (t) => H.launch(t, 210) });
        A.shake(6, 0.22); A.sfx('landSlam', { minGap: 0.06 }); grit(A, e.x, gy, 12, { speed: [40, 140] }); chunks(A, e, e.x, gy - 6, 2, 150); A.fx.burst('leaf', e.x, e.y - 16, 5, { speed: [30, 110], col: MOSS, size: 2, life: [0.6, 1.2] }); A.fx.decal('crack', e.x, gy, { w: 34, life: 3, col: '#140c08' });
      }
      if (wall || e.n >= 3) {   // it has had enough
        e.dead = true; e.hit.clear();
        A.hitR(e, e.x, e.y, 44 * s, { mult: 0.7, kb: 1.4, onHit: (t) => H.launch(t, 240) });
        A.shake(8, 0.3); A.sfx('crash'); A.sfx('boom'); A.fx.ripple(e.x, e.y, 80, 0.35, 1.4);
        chunks(A, e, e.x, e.y, 12, 240); bits(A, e.x, e.y, 18, { speed: [80, 260] }); grit(A, e.x, e.y + 10, 16, { speed: [40, 170], spread: 6.28 });
        A.fx.burst('leaf', e.x, e.y - 10, 22, { speed: [40, 190], col: MOSS, size: 2, life: [0.8, 1.6] }); A.fx.burst('debris', e.x, e.y - 14, 5, { speed: [80, 200], angle: -1.57, spread: 2, col: '#e04a3a', size: 3, grav: 520, bounce: 0.5, life: 1.4 });
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), gy = e.gy + oy;
      if (e.t < 0.08) { for (let i = 0; i < 8; i++) V.px(ctx, e.x0 + ox + (V.hash(i, 1) - 0.5) * 40, gy - 2 - V.hash(i, Math.floor(e.t * 60)) * 6, 2, 2, EARTH[2 + (i % 3)]); return; }
      const clip = e.t < 0.5; ctx.save();
      if (clip) { ctx.beginPath(); ctx.rect(e.x + ox - 80, gy - 300, 160, 300); ctx.clip(); }
      V.put(ctx, uprooted(), e.x + ox, e.y + oy, { ay: 0.66, ang: e.rot, sc: s, flip: e.dir < 0 });
      ctx.restore();
    },
  };

  const SWELL = {
    name: 'Groundswell', dmg: 18, cd: 7, mp: 6, kind: 'custom', life: 1.45,
    desc: 'One stomp, and the floor plays itself like a piano. Every key that comes up has somebody standing on it.',
    spawn(e, g, A) { H.at(e, A, 0, 0); e.N = 10; e.fx = A.p.cx; e.gy0 = H.floor(A, e.x); e.keys = []; for (let i = 1; i <= e.N; i++) for (const d of [-1, 1]) e.keys.push({ i, d, x: e.x + d * (4 + i * 16), t: 0.06 + i * 0.05 }); for (const k of e.keys) k.gy = A.ground(k.x, A.p.y + 2); A.sfx('rockWarn', { minGap: 0.2 }); },
    update(e, dt, g, A) {
      const s = H.sc(e);
      if (!e.st && e.t > 0.05) { e.st = true; A.shake(7, 0.6); A.sfx('landSlam'); A.sfx('rumble', { dur: 0.9 }); A.fx.ripple(e.fx, e.gy0 - 2, 110, 0.5, 1.4); grit(A, e.fx, e.gy0, 14, { speed: [50, 170], spread: 3.1 }); A.fx.decal('crack', e.fx, e.gy0, { w: 60, life: 3, col: '#140c08' }); }
      for (const k of e.keys) {
        if (k.on || e.t < k.t) continue;
        k.on = true; A.hit(e, { x: k.x - 9, y: k.gy - 34 * s, w: 18, h: 38 * s }, { kb: 0.3, dir: k.d, onHit: (t) => H.launch(t, 240) });
        grit(A, k.x, k.gy, 2); bits(A, k.x, k.gy - 4, 2); if (k.d > 0) A.sfx('rockClack', { minGap: 0.04 });
      }
      if (e.t > 0.72 && !e.two) { e.two = true; e.hit.clear(); for (const k of e.keys) { k.on = false; k.t = 0.74 + (e.N - k.i) * 0.03; k.back = true; } }   // and back again
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e);
      for (const k of e.keys) {
        const q = (e.t - k.t) / (k.back ? 0.32 : 0.42);
        if (q <= 0 || q >= 1) continue;
        const h = ((k.back ? 12 : 22) - k.i * 0.7) * s * Math.sin(q * Math.PI), gy = k.gy + oy;
        rise(ctx, sod(k.i), k.x + ox, gy + 1, (h + 2) / 30);
      }
      if (e.t < 0.3) { const k = e.t / 0.3; ctx.globalAlpha = 1 - k; V.ring(ctx, e.fx + ox, e.gy0 + oy - 1, 6 + k * 40, EARTH[5], 2, 0.25); ctx.globalAlpha = 1; }
    },
  };

  const DOMINO = {
    name: 'Domino Henge', dmg: 22, cd: 8, mp: 7, kind: 'custom', life: 2.2, GO: 0.48, GAP: 0.12,
    desc: 'Five ancient standing stones rise out of the ground in a row. Sacred. Silent. Thousands of years old. You push the first one.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0); e.st = []; let x = A.p.cx + e.dir * 22;
      for (let i = 0; i < 5; i++) { const [w, h] = HENGE[i]; x += e.dir * (i ? 14 + i * 2.5 : 4) * H.sc(e); e.st.push({ i, x, w, h, gy: H.floor(A, x) }); x += e.dir * (w * 0.5) * H.sc(e); }
      A.sfx('rumble', { dur: 0.5 });
    },
    ang(e, i) { const q = e.t - (DOMINO.GO + i * DOMINO.GAP); return q <= 0 ? 0 : Math.min(i === 4 ? 1.56 : 1.0 + i * 0.02, 13 * q * q); },
    update(e, dt, g, A) {
      const s = H.sc(e), d = e.dir;
      for (const o of e.st) {
        if (!o.up && e.t > 0.02 + o.i * 0.05) { o.up = true; grit(A, o.x, o.gy, 5); bits(A, o.x, o.gy - 3, 4); A.sfx('rockClack', { minGap: 0.03 }); A.shake(2, 0.1); A.hit(e, { x: o.x - o.w / 2, y: o.gy - o.h * s, w: o.w, h: o.h * s }, { mult: 0.4, kb: 0.4, dir: d }); }
        const at = DOMINO.GO + o.i * DOMINO.GAP + (o.i === 4 ? 0.34 : 0.25);
        if (!o.hit && e.t > at) {
          o.hit = true; e.hit.clear(); const L = o.h * s * (o.i === 4 ? 1 : 0.8), last = o.i === 4;
          A.hit(e, { x: d > 0 ? o.x : o.x - L, y: o.gy - o.h * s * (last ? 0.6 : 0.95), w: L, h: o.h * s }, { mult: last ? 1.3 : 0.55, kb: last ? 1.2 : 0.4, dir: d, onHit: (t) => { if (last) H.launch(t, 260); } });
          A.sfx(last ? 'crash' : 'thud', { minGap: 0.04 }); A.shake(last ? 9 : 3, last ? 0.4 : 0.12); bits(A, o.x + d * L * 0.7, o.gy - 14, 4);
          if (last) { A.sfx('landSlam'); A.sfx('boom'); A.fx.ripple(o.x + d * L * 0.5, o.gy - 4, 100, 0.45, 1.6); for (let q = 0.1; q <= 1; q += 0.15) grit(A, o.x + d * L * q, o.gy, 4, { speed: [30, 130] }); chunks(A, e, o.x + d * L * 0.7, o.gy - 6, 7, 200); A.fx.decal('crack', o.x + d * L * 0.5, o.gy, { w: L, life: 3.5, col: '#140c08' }); }
        }
      }
      if (!e.kick && e.t > DOMINO.GO - 0.03) { e.kick = true; A.sfx('punchHit', { minGap: 0.1 }); A.spawn(e, POW, { x: e.st[0].x - d * 9, y: e.st[0].gy - 20, r: 12, dmg: 0 }); }
      if (e.t > 1.75 && !e.gone) { e.gone = true; for (const o of e.st) { grit(A, o.x + d * o.h * 0.4, o.gy, 5); chunks(A, e, o.x + d * o.h * 0.4, o.gy - 10, 2, 90); } }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, f = e.t > 1.75 ? Math.max(0, 1 - (e.t - 1.75) / 0.4) : 1;
      for (let n = 4; n >= 0; n--) {
        const o = e.st[n], k = (e.t - 0.02 - o.i * 0.05) / 0.1, a = DOMINO.ang(e, n), x = o.x + ox, gy = o.gy + oy;
        if (k <= 0) continue;
        if (k < 1) { rise(ctx, menhir(n), x, gy + 1, Math.pow(k, 0.6), d < 0, s); continue; }
        ctx.globalAlpha = f;
        V.put(ctx, menhir(n), x + d * (o.w / 2) * s, gy + 1, { ax: 1, ay: 1, ang: d * a, flip: d < 0, sc: s });
        ctx.globalAlpha = 1;
      }
    },
  };

  const SURF = {
    name: 'Slab Surfer', dmg: 20, cd: 7, mp: 6, kind: 'custom', life: 2.4, DUR: 0.8,
    desc: 'Stamp a piece of lawn out of the ground and ride it straight through everyone. Then hop off and let THEM have it.',
    spawn(e, g, A) { const p = A.p; e.dir = p.facing; e.on = true; e.x = p.cx; e.y = p.feet; e.rot = 0; p.vy = 0; A.sfx('landSlam'); A.sfx('rockWhoosh'); A.sfx('rumble', { dur: 0.8 }); A.shake(4, 0.2); A.fx.decal(PIT, p.cx, p.feet, { w: 40, life: 3 }); grit(A, p.cx, p.feet, 12); },
    update(e, dt, g, A) {
      const p = A.p, s = H.sc(e), d = e.dir;
      if (e.on) {
        p.vx = d * 290; p.lungeT = 0.1; p.invulnT = Math.max(p.invulnT || 0, 0.15); p.facing = d;
        e.x = p.cx; e.y = p.feet;
        A.hit(e, { x: p.cx - 24 * s, y: p.y - 4, w: 48 * s, h: p.h + 8 }, { kb: 0.5, dir: d, onHit: (t) => { H.launch(t, 290); A.sfx('thud', { minGap: 0.04 }); chunks(A, e, p.cx + d * 22, p.feet - 8, 2, 160); } });
        if (Math.random() < dt * 70) grit(A, p.cx - d * 20, p.feet, 1, { angle: d > 0 ? Math.PI + 0.7 : -0.7, spread: 0.6, speed: [60, 170] });
        if (Math.random() < dt * 60) bits(A, p.cx - d * 18, p.feet - 2, 1, { angle: d > 0 ? Math.PI + 0.8 : -0.8, spread: 0.7, speed: [70, 190] });
        A.shake(1.4, 0.05);
        if (e.t > SURF.DUR || A.solid(p.cx + d * 22, p.feet - 10)) {
          e.on = false; e.off = e.t; p.lungeT = 0; p.vx = d * 60; p.vy = -230; e.vx = d * 380; e.vy = -50; e.hit.clear(); A.sfx('swing'); A.sfx('rockWhoosh');
        }
        return;
      }
      e.vy += 260 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += d * 13 * dt;
      let got = false; A.hitR(e, e.x, e.y - 4, 18 * s, { mult: 0.9, kb: 1.5, dir: d, onHit: () => { got = true; } });
      if (got || e.t - e.off > 0.6 || A.solid(e.x + d * 12, e.y - 8) || e.y - 2 > A.ground(e.x, e.y - 20)) {
        e.dead = true; A.hitR(e, e.x, e.y, 36 * s, { mult: 0.6, kb: 1, onHit: (t) => H.launch(t, 220) });
        A.shake(6, 0.25); A.sfx('crash'); chunks(A, e, e.x, e.y - 4, 9, 220); bits(A, e.x, e.y - 4, 14); grit(A, e.x, e.y, 10, { spread: 6.28, speed: [40, 150] }); A.fx.burst('leaf', e.x, e.y - 6, 10, { speed: [40, 160], col: MOSS, size: 2, life: [0.6, 1.3] });
      }
    },
    draw(e, ctx, ox, oy, A) {
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy;
      if (!e.on) { V.put(ctx, board(), x, y - 4, { ang: e.rot, flip: d < 0, sc: s }); return; }
      for (let j = 4; j >= 1; j--) { const bx = e.x - d * (14 + j * 13), gy = A.ground(bx, e.y - 12) + oy, h = (13 - j * 2.6) * Math.min(1, e.t / 0.15) * (0.8 + 0.2 * Math.sin(e.t * 40 + j)); rise(ctx, sod(j), bx + ox, gy + 1, h / 30); }   // the ground it's ploughing up behind it
      V.put(ctx, board(), x + d * 3, y - 1, { ay: 0.25, ang: -d * (0.14 + 0.04 * Math.sin(e.t * 30)), flip: d < 0, sc: s });
      for (let i = 0; i < 4; i++) V.px(ctx, d > 0 ? x - 44 - i * 9 : x + 24 + i * 9, y - 8 - i * 6, 20, 1, EARTH[4]);
    },
  };

  // ------------------------------------------------------------- World Breaker
  /** Behind it all: a sky full of dust, a dim sun, and mountains that start to shake. */
  const WB_SKY = {
    life: 6, layer: 'back',
    draw(e, ctx, ox, oy) {
      const t = e.t, f = U.clamp(Math.min(t / 0.5, (e.life - t) / 0.6), 0, 1), W0 = ctx.canvas.width, H0 = ctx.canvas.height, gy = e.fy + oy;
      ctx.globalAlpha = 0.86 * f; V.px(ctx, 0, 0, W0, H0, '#2a1a10');
      for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.34 * f; V.px(ctx, 0, gy - 30 - i * 26, W0, 26, ['#8a5a30', '#6e4526', '#54341e', '#402818', '#341f14'][i]); }
      ctx.globalAlpha = f; V.disc(ctx, W0 * 0.76, 66, 19, '#8a5a30'); V.disc(ctx, W0 * 0.76, 66, 16, '#d8a050'); V.disc(ctx, W0 * 0.76 - 2, 64, 12, '#f0c878');
      for (let m = 0; m < 2; m++) {
        const jig = t > 1.6 ? Math.round(Math.sin(t * 50 + m * 2) * (t > 3.9 ? 2 : 1)) : 0;
        ctx.fillStyle = ['#4a2e1a', '#2e1c10'][m];
        for (let x = 0; x < W0; x++) { const q = x + m * 170 + (e.cx * 0.1), h = 26 + m * -6 + Math.abs(((q * 0.9) % 92) - 46) * (0.9 - m * 0.25) + Math.abs(((q * 2.3) % 31) - 15) * 0.5; ctx.fillRect(x, Math.round(gy - h + jig), 1, Math.round(h)); }
      }
      for (let i = 0; i < 40; i++) { ctx.globalAlpha = (0.25 + (i % 3) * 0.12) * f; V.px(ctx, (i * 71 + Math.sin(t + i) * 10) % W0, ((i * 53 + t * (30 + (i % 5) * 22)) % H0), 1 + (i % 2), 1 + (i % 2), EARTH[3 + (i % 2)]); }
      ctx.globalAlpha = 1;
    },
  };
  /** A fissure running away from (x, y): black, with light coming up out of it. */
  function fissure(ctx, x, y, x1, y1, seed, k, w, hot) {
    const P = V.boltPath(x, y, x1, y1, seed, 0.3, 4), n = Math.floor((P.length / 2) * k);
    for (let pass = 0; pass < 2; pass++) for (let i = 2; i < n * 2; i += 2) { const q = i / P.length, ww = Math.max(1, w * (1 - q * 0.8)); V.line(ctx, P[i - 2], P[i - 1], P[i], P[i + 1], pass ? hot || '#0c0704' : '#0c0704', pass ? Math.max(1, ww - 2) : ww); }
  }
  /** The titan's arm: out of the ground at bx, bent at the elbow, with the fist at (fx, fy) pointing along ang. */
  function titanArm(ctx, bx, gy, fx, fy, ang, side, t) {
    // (a curve that comes straight up out of the floor and runs into the wrist the way the fist is pointing)
    const n = 9, X = [bx, bx + side * 16, fx - Math.cos(ang) * 52, fx], Y = [gy + 22, gy - 92, fy - Math.sin(ang) * 52, fy];
    const bez = (P, q) => { const a = 1 - q; return a * a * a * P[0] + 3 * a * a * q * P[1] + 3 * a * q * q * P[2] + q * q * q * P[3]; }, der = (P, q) => { const a = 1 - q; return a * a * (P[1] - P[0]) + 2 * a * q * (P[2] - P[1]) + q * q * (P[3] - P[2]); };
    ctx.save(); ctx.beginPath(); ctx.rect(0, -50, ctx.canvas.width, gy + 51); ctx.clip();
    for (let i = 0; i < n; i++) {
      const q = i / (n - 0.7);
      V.put(ctx, joint(i), bez(X, q), bez(Y, q), { ang: Math.atan2(der(Y, q), der(X, q)) + Math.PI / 2, sc: 1.12 - q * 0.3, flip: i % 2 === 1 });
    }
    V.put(ctx, fist(4, EARTH, ''), fx, fy, { ax: 0.12, ang, flip: false });
    ctx.restore();
  }
  const BREAKER = {
    life: 5.9, HITS: [1.72, 2.86, 4.02],
    spawn(e, g, A) {
      const p = A.p, t = A.near(p.cx, p.y, 220), d = e.dir;
      e.cx = t ? A.center(t).x : p.cx + d * 92; e.fy = A.ground(e.cx, p.y + 2); e.n = 0; e.seed = (Math.random() * 1e4) | 0;
      e.bx = [e.cx + d * 118, e.cx - d * 118];
      A.spawn(e, WB_SKY, { cx: e.cx, fy: e.fy, life: BREAKER.life }); A.sfx('rumble', { dur: 4.2 });
    },
    /** Where arm i's fist is at time t, and which way it points: [x, y, angle]. */
    fist(e, i, t) {
      const gy = e.fy, d = e.dir * (i ? -1 : 1), H = BREAKER.HITS, hang = [e.cx + d * 12, gy - 150, Math.PI / 2], low = [e.cx + (i ? -e.dir * 20 : 0), gy - 84, Math.PI / 2], born = i ? 2.95 : 0.35;
      const mix = (a, b, q) => [U.lerp(a[0], b[0], q), U.lerp(a[1], b[1], q), U.lerp(a[2], b[2], q)], smooth = (q) => { q = U.clamp(q, 0, 1); return q * q * (3 - 2 * q); };
      if (t < born) return null;
      const deep = [e.bx[i], gy + 70, -Math.PI / 2], tall = [e.bx[i] - d * 8, gy - 128, -Math.PI / 2];
      if (d < 0) { deep[2] = -Math.PI / 2; tall[2] = -Math.PI / 2; hang[2] = low[2] = -Math.PI * 1.5; }   // (the left arm turns over the other way)
      if (t < born + 0.45) return mix(deep, tall, 1 - Math.pow(1 - (t - born) / 0.45, 3));
      const down = (at) => Math.pow(U.clamp((t - at + 0.13) / 0.13, 0, 1), 3);
      if (i) return t < H[2] - 0.13 ? mix(tall, hang, smooth((t - born - 0.45) / 0.4)) : mix(hang, low, down(H[2]));
      if (t < H[0] - 0.13) return mix(tall, hang, smooth((t - born - 0.45) / 0.5));
      if (t < H[0] + 0.34) return mix(hang, low, down(H[0]));
      if (t < H[1] - 0.13) return mix(low, hang, smooth((t - H[0] - 0.34) / 0.42));
      if (t < H[1] + 0.34) return mix(hang, low, down(H[1]));
      if (t < H[2] - 0.13) return mix(low, [hang[0], hang[1] - 8, hang[2]], smooth((t - H[1] - 0.34) / 0.4));
      return mix([hang[0], hang[1] - 8, hang[2]], [low[0] + e.dir * 20, low[1], low[2]], down(H[2]));
    },
    update(e, dt, g, A) {
      const t = e.t, B = BREAKER;
      for (const i of [0, 1]) if (!e['up' + i] && t > (i ? 2.95 : 0.35)) {   // an arm breaks the surface
        e['up' + i] = true; A.shake(8, 0.4); A.sfx('crash'); A.sfx('landSlam'); chunks(A, e, e.bx[i], e.fy - 6, 10, 290); grit(A, e.bx[i], e.fy, 20, { speed: [60, 210] }); bits(A, e.bx[i], e.fy - 4, 14, { speed: [100, 300] }); A.fx.decal(PIT, e.bx[i], e.fy, { w: 64, life: 6 });
      }
      if (t < B.HITS[2]) {
        A.shake(1.2, 0.05);
        for (const o of H.nearby(A, e.cx, e.fy - 20, 230)) {   // the ground tips everybody toward the middle
          if (Math.abs(o.c.x - e.cx) > 10) H.shove(A, o.t, U.clamp(e.cx - o.c.x, -95 * dt, 95 * dt), 0);
          if (!o.t.immovable && o.t.onGround !== false) o.t.vx = 0;
        }
        if (Math.random() < dt * 30) grit(A, e.cx + A.rnd(-210, 210), e.fy, 1);
        if (Math.random() < dt * 14) { const f = B.fist(e, 0, t); if (f) bits(A, f[0] + A.rnd(-30, 30), f[1] + 20, 1, { speed: [5, 30], angle: 1.57 }); }
      }
      if (e.n < 3 && t > B.HITS[e.n]) {
        const last = e.n === 2; e.n++; e.x = e.cx;
        for (const o of H.nearby(A, e.cx, e.fy - 30, last ? 330 : 120)) { A.damage(e, o.t, last ? 5.6 : 2.3, last ? 2.2 : 0.4); H.launch(o.t, last ? 350 : 210); }
        A.shake(last ? 15 : 10, last ? 0.9 : 0.45); A.fx.flash('#f6e2b4', last ? 0.7 : 0.35, last ? 0.35 : 0.18); A.fx.ripple(e.cx, e.fy - 8, last ? 270 : 150, last ? 0.8 : 0.5, last ? 2.6 : 1.8); if (A.g.impact) A.g.impact(last ? 0.1 : 0.05);
        A.sfx('boom'); A.sfx('landSlam'); A.sfx('crash'); if (last) { A.sfx('shockwave'); A.fx.focus(e.cx, e.fy - 30, 0.5, EARTH[5]); }
        chunks(A, e, e.cx, e.fy - 8, last ? 22 : 10, last ? 380 : 280); bits(A, e.cx, e.fy - 5, last ? 40 : 20, { speed: [100, last ? 420 : 300], spread: 3 });
        for (const d of [-1, 1]) grit(A, e.cx + d * 40, e.fy, last ? 22 : 12, { angle: d > 0 ? -0.3 : Math.PI + 0.3, spread: 0.8, speed: [80, last ? 360 : 240], size: [2, 5], grow: 8, life: [0.5, 1.1] });
        A.fx.decal('crack', e.cx, e.fy, { w: last ? 320 : 130, life: 5, col: '#0c0704' });
      }
      if (t > 4.7 && !e.gone) {   // and the arms fall to bits
        e.gone = true; A.sfx('crash', { minGap: 0.1 }); A.sfx('rumble', { dur: 0.8 });
        for (const i of [0, 1]) { const f = B.fist(e, i, t); for (let k = 0; k < 11; k++) A.spawn(e, CHUNK, { x: U.lerp(e.bx[i], f[0], k / 10) + A.rnd(-14, 14), y: U.lerp(e.fy - 20, f[1], Math.sin((k / 10) * 1.57)) + A.rnd(-12, 12), vx: A.rnd(-70, 70), vy: A.rnd(-90, 30), i: k % 4, size: 2 - (k % 3 === 0 ? 1 : 0), life: 1.1, dmg: 0 }); grit(A, f[0], e.fy - 30, 16, { speed: [30, 120], spread: 6.28, size: [3, 6], grow: 9 }); }
      }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, B = BREAKER, x = e.cx + ox, gy = e.fy + oy;
      // the cracks, spreading further with every blow
      const reach = [0, 90, 150, 300][e.n], since = e.n ? t - B.HITS[e.n - 1] : 0, k = U.clamp(since / 0.14, 0, 1), f = U.clamp((e.life - t) / 0.7, 0, 1);
      if (e.n) {
        ctx.globalAlpha = f;
        for (let i = 0; i < 4 + e.n * 2; i++) { const d = i % 2 ? 1 : -1, L = reach * (0.45 + 0.55 * V.hash(e.seed, i)); fissure(ctx, x + d * 6, gy + 1, x + d * L, gy + 6 + V.hash(e.seed + 1, i) * 58, e.seed + i, k, 2 + e.n, e.n > 2 ? EARTH[4] : null); }
        ctx.globalAlpha = 1;
        if (e.n > 2) V.light(x, gy + 10, 130, '#f6e2b4', 0.45 * Math.max(0, 1 - since / 0.9) * f);
      }
      // the shadow of what's coming
      if (t > 0.9 && e.n < 3) { const nxt = B.HITS[e.n] - t, q = U.clamp(1 - nxt / 0.7, 0, 1); ctx.globalAlpha = 0.5 * q; V.ellipse(ctx, x, gy, 20 + q * 42, 3 + q * 2, '#000000'); ctx.globalAlpha = 1; }
      // the floor itself comes up
      if (e.n > 2) for (let i = -14; i <= 14; i++) { const q = since - Math.abs(i) * 0.02; if (q <= 0) continue; const h = (9 + 26 * (1 - Math.abs(i) / 15)) * (q < 0.1 ? Math.pow(q / 0.1, 0.5) : q < 0.55 ? 1 : Math.max(0, 1 - (q - 0.55) / 0.4)) * (0.7 + 0.5 * V.hash(e.seed, i + 40)); rise(ctx, sod(i + 30), x + i * 16, gy + 1, h / 30); }
      if (t < 4.7) for (const i of [1, 0]) { const P = B.fist(e, i, t); if (!P) continue; const j = t < B.HITS[0] - 0.13 && t > 1.2 ? Math.sin(t * 60) * 1.2 : 0; titanArm(ctx, e.bx[i] + ox, gy, P[0] + ox + j, P[1] + oy, P[2], e.dir * (i ? -1 : 1), t); }
      for (const h of B.HITS) { const q = (t - h) / 0.5; if (q > 0 && q < 1) { ctx.globalAlpha = 1 - q; V.ring(ctx, x, gy - 2, 30 + q * 170, EARTH[5], 3, 0.16); V.ring(ctx, x, gy - 2, 20 + q * 120, EARTH[3], 2, 0.16); ctx.globalAlpha = 1; } }
    },
  };

  // ------------------------------------------------------------------- Rubble
  /** One of your orbiting stones, thrown. */
  const ROCKSHOT = {
    life: 1.2,
    spawn(e, g, A) { e.tr = []; e.rot = 0; e.v = 120; },
    update(e, dt, g, A) {
      if (e.t < e.delay) return;
      if (e.tg && e.tg.dead) e.tg = null;
      const c = e.tg ? A.center(e.tg) : { x: e.x + e.dir * 60, y: e.y }, a = Math.atan2(c.y - e.y, c.x - e.x);
      e.v = Math.min(440, e.v + 1300 * dt); e.x += Math.cos(a) * e.v * dt; e.y += Math.sin(a) * e.v * dt; e.rot += 16 * dt;
      e.tr.unshift(e.x, e.y); if (e.tr.length > 10) e.tr.length = 10;
      let got = false; A.hitR(e, e.x, e.y, 8, { kb: 0.5, dir: Math.cos(a) > 0 ? 1 : -1, onHit: () => { got = true; } });
      if (got || A.solid(e.x, e.y)) { e.dead = true; bits(A, e.x, e.y, 6, { spread: 6.28 }); grit(A, e.x, e.y, 3, { spread: 6.28 }); A.sfx('thud', { minGap: 0.05 }); }
    },
    draw(e, ctx, ox, oy) {
      for (let i = e.tr.length - 2; i > 0; i -= 2) { ctx.globalAlpha = 0.4 * (1 - i / 10); V.disc(ctx, e.tr[i] + ox, e.tr[i + 1] + oy, 3 - i * 0.2, DUSTC[1]); }
      ctx.globalAlpha = 1; V.put(ctx, stone(e.i, 1), e.x + ox, e.y + oy, { ang: e.rot });
    },
  };
  /** Where stone i of your rubble is: [x, y, depth]. */
  const orbit = (m, i, x, feet) => { const a = (m.spin || 0) + (i / 5) * V.TAU; return [x + Math.cos(a) * 18, feet - 13 + Math.sin(a) * 5 + Math.sin((m.spin || 0) * 2 + i) * 1.5, Math.sin(a)]; };
  function drawRubble(ctx, F, front) {
    const m = F.m;
    if (!m.st) return;
    m.st.forEach((s, i) => {
      const [ox, oy, z] = orbit(m, i, F.x, F.y), q = Math.min(1, s.t / 0.3), e = 1 - Math.pow(1 - q, 3);
      if (z > 0 !== front) return;
      const x = U.lerp(s.x + F.ox, ox, e), y = U.lerp(s.y + F.oy, oy, e) - Math.sin(q * Math.PI) * 12;
      V.put(ctx, stone(s.i, z > 0 ? 1 : 0), x, y, { ang: (m.spin || 0) * 1.5 + i });
    });
  }

  // ---------------------------------------------------------------- the kit
  K.earth = {
    status: 'stagger', fx: 'pebbles', ramp: EARTH, crisp: true,
    block: ['Stone Wall', 'wall'], dash: ['Rockslide', 'ghost'],
    m1: M1, m1Up: HAMMER,
    s: [SPINE, UPROOT, SWELL, DOMINO, SURF],
    icons: ['spine', 'uproot', 'swell', 'henge', 'slabsurf'],
    glyphs: {
      spine: '........#/.......##/.......#o/....#.##o/...##.#oo/...#o##oo/.#.#oo#oo/##o#oo#oo/xxxxxxxxx',
      uproot: '...GGG.../..GGrGG../...GnG.../....n..../GGGGGGGGG/#oooooo##/.#ooo##../..#o##.../...#.....',
      swell: '....G..../..G.#.G../..#.o.#../G.o.#.o.G/#.#.o.#.#/o.o.#.o.o/#.#.o.#.#/xxxxxxxxx/.........',
      henge: '......##./.....#o#./##...#o#./#o..#o#../#o..#o#../#o.#o#.../#o.#o#.../#o#o#..../xxxxxxxxx',
      slabsurf: '....oo.../....oo.../..o.##.o./...####../....##.../...#..#../.GGGGGGGG/x.#####o./xx..xx...',
    },
    ult: {
      name: 'World Breaker', dmg: 25,
      desc: 'A titan made of bedrock has been asleep down there. Now its arm comes up out of the ground, taller than the trees, and the fist on the end of it comes DOWN. Twice. Then it uses both.',
      charge: {
        pose: 'raise', lift: 0,
        draw(ctx, x, y, k, t, A) {
          const f = A.p.facing, hx = x + f * 4, hy = y - 24, n = 14;
          for (let i = 0; i < n; i++) {   // stones wind up round you and pack together over your hand
            const q = U.clamp(k * 1.5 - i / n * 0.5, 0, 1), a = t * 5 + i * 2.4, r = 44 * (1 - q), x0 = x + Math.cos(a) * r, y0 = y + 16 - (i % 4) * 6;
            if (q < 1) V.put(ctx, stone(i, i % 3 === 0 ? 1 : 0), U.lerp(x0, hx, q * q), U.lerp(y0, hy, q * q) + Math.sin(a) * 6 * (1 - q), { ang: a * 2 });
          }
          if (k > 0.3) { const q = U.clamp((k - 0.3) / 0.5, 0, 1); ctx.globalAlpha = Math.min(1, q * 1.6); V.put(ctx, fist(2, EARTH, ''), hx, hy + 8, { ax: 0.1, ang: -Math.PI / 2, sc: 0.35 + q * 0.65 }); ctx.globalAlpha = 1; V.light(hx, hy - 16, 34, '#f6e2b4', 0.35 * q); }
          ctx.globalAlpha = 0.7; V.ring(ctx, x, y + 18, 12 + ((t * 46) % 30), EARTH[4], 1, 0.25); ctx.globalAlpha = 1;
          for (let i = 0; i < 10; i++) { const q = (t * 0.9 + i * 0.1) % 1; V.px(ctx, x + (V.hash(i, 2) - 0.5) * 70, y + 17 - q * 40 * k, 2, 2, EARTH[2 + (i % 3)]); }
        },
      },
      run(A, e0) { fist(4, EARTH, ''); A.spawn(e0, BREAKER, {}); },
    },
    dashUp: {
      name: 'Boulder Form', dmg: 18, life: 1.1,
      desc: 'Tuck in, turn to stone, and ROLL. Anyone in the way gets a lesson about momentum. You burst out of it at the far end.',
      update(e, dt, g, A) {
        const p = A.p;
        if (H.dashing(e, A)) {
          p.vanishT = 0.05;
          if (!e.go) { e.go = true; e.roll = 0; A.sfx('rockWhoosh'); A.sfx('rumble', { dur: 0.3 }); grit(A, p.cx, p.feet, 8); }
          e.roll += p.facing * 24 * dt;
          H.dashBody(e, A, { kb: 1.2, onHit: (t) => { H.launch(t, 270); A.sfx('thud', { minGap: 0.04 }); } });
          if (Math.random() < 0.8) grit(A, p.cx - p.facing * 10, p.feet, 1); if (Math.random() < 0.5) bits(A, p.cx - p.facing * 8, p.feet - 2, 1);
          return;
        }
        if (!e.done) {
          e.done = true; const q = H.end(e); e.hit.clear();
          A.hitR(e, q.x, q.y, 34, { mult: 0.7, kb: 1, onHit: (t) => H.launch(t, 230) });
          A.shake(5, 0.2); A.sfx('crash', { minGap: 0.08 }); chunks(A, e, q.x, q.y, 9, 210); bits(A, q.x, q.y, 12, { spread: 6.28 }); grit(A, q.x, q.f, 10);
        }
      },
      draw(e, ctx, ox, oy) {
        if (!e.pts) return;
        const q = H.end(e), x = q.x + ox, f = q.f + oy, d = e.dir;
        if (!e.over) {
          for (let i = 1; i < 4; i++) { const b = e.pts[Math.max(0, e.pts.length - 1 - i * 2)]; ctx.globalAlpha = 0.28 - i * 0.07; V.put(ctx, ball(), b.x + ox, b.f + oy - 12, { ang: e.roll - i * 0.8 }); }
          ctx.globalAlpha = 1; V.put(ctx, ball(), x, f - 12, { ang: e.roll });
          return;
        }
        const k = H.since(e) / 0.3;
        if (k < 1) { ctx.globalAlpha = 1 - k; V.ring(ctx, x, f - 12, 14 + k * 24, EARTH[5], 2); ctx.globalAlpha = 1; }
        // the groove it left
        const a = e.pts[0], s = H.since(e), fd = Math.max(0, 1 - s / 0.7);
        ctx.globalAlpha = 0.6 * fd; V.px(ctx, Math.min(a.x, q.x) + ox, a.f + oy - 1, Math.abs(q.x - a.x), 1, '#140c08'); ctx.globalAlpha = 1;
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      bits(A, x, y, sp ? 2 : 4 + Math.min(8, Math.round(dmg / 4)), { spread: 6.28 });
      if (!sp) { grit(A, x, y, 2, { spread: 6.28 }); A.spawn(e, POW, { x, y, r: 8 + Math.min(12, dmg / 3), dmg: 0 }); }
    },
    passive: {
      // RUBBLE: every hit knocks a stone loose and it joins the ring round you (5 at most). Use a skill: they all go.
      init(m) { m.st = []; m.spin = 0; m.cd = {}; m.last = -9; },
      onHit(m, A, tg, dmg, e, sp) {
        if (sp || e.rub || e.isUlt || m.st.length >= 5) return;
        const now = A.g.t || 0;
        if (now >= m.last && now - m.last < 0.12) return;
        m.last = now; const c = A.center(tg); m.st.push({ x: c.x, y: c.y, t: 0, i: (Math.random() * 4) | 0 });
      },
      update(m, A, dt) {
        const p = A.p, cd = p.ab.cd;
        m.spin += dt * 2.8; for (const s of m.st) s.t += dt;
        let cast = false;
        for (const k of ['s1', 's2', 's3', 's4', 's5']) { if ((cd[k] || 0) > (m.cd[k] || 0) + 0.3) cast = true; m.cd[k] = cd[k] || 0; }
        if (!cast || !m.st.length) return;
        const g = A.g, el = g.element && g.element(); if (!el) return;
        const near = H.nearby(A, p.cx, p.y + 10, 240);
        const base = { pal: ERX.Abilities.palette(el, K.earth, false), dmg: 8 * (1 + 0.06 * ((p.level || 1) - 1)), status: 'stagger', potency: 0, up: false, isUlt: false, isAwk: false, el: el.id, crisp: true, rub: true, dir: p.facing, x: p.cx, y: p.y + 10 };
        m.st.forEach((s, i) => { const [x, y] = orbit(m, i, p.cx, p.feet); A.spawn(base, ROCKSHOT, { x, y, i: s.i, delay: 0.06 + i * 0.06, tg: near.length ? near[i % near.length].t : null, rub: true }); });
        m.st.length = 0; A.sfx('rockWhoosh', { minGap: 0.1 });
      },
      back(ctx, F) { drawRubble(ctx, F, false); },
      draw(ctx, F) { drawRubble(ctx, F, true); },
      hud(ctx, x, y, m, el, t, T) {
        const n = m.st ? m.st.length : 0;
        for (let i = 0; i < 5; i++) { T.rect(ctx, x + i * 6, y - 1, 5, 5, T.ink); T.rect(ctx, x + i * 6 + 1, y, 3, 3, i < n ? '#b8864a' : '#2a1c10'); if (i < n) T.rect(ctx, x + i * 6 + 1, y, 2, 1, '#f6e2b4'); }
        if (n) ERX.Font.draw(ctx, n === 5 ? 'RUBBLE!' : 'RUBBLE', x + 33, y - 2, { color: n === 5 && Math.floor(t * 8) % 2 ? '#f6e2b4' : '#dcb47a', outline: T.ink });
      },
    },
  };

  // ---------------------------------------------------------------- the block
  if (ERX.Guards) ERX.Guards.earth = {
    sound: 'thud',
    draw(ctx, G) {
      const { x, bot, t, d, up, k } = G, cv = cairn(up), w = cv.width, h = cv.height, j = k < 0.33 ? Math.round(Math.sin(t * 50)) : 0, X = Math.round(x - w / 2) + j, Y = bot - h + 1;
      ctx.drawImage(cv, X, Y);
      const n = k < 0.33 ? 3 : k < 0.66 ? 2 : k < 0.95 ? 1 : 0;   // it cracks as your guard goes
      for (let i = 0; i < n; i++) { let cx = X + 4 + i * 5, cy = Y + 4 + i * 7; for (let s = 0; s < 6; s++) { const nx = cx + (V.hash(i, s) - 0.5) * 6, ny = cy + 3; V.line(ctx, cx, cy, nx, ny, '#0c0704', 1); cx = nx; cy = ny; } }
      for (let i = 0; i < 4; i++) V.px(ctx, X - 2 + i * 6 + (i > 1 ? 2 : 0), bot - 1 - (i % 2), 3, 2, ROCK[2 + (i % 2)]);   // rubble at its foot
      V.light(x + d * 6, bot - h * 0.6, 14, '#f6e2b4', 0.12);
    },
    hit(g, x, y, d) {
      V.burst(g, 'debris', x, y, 16, { speed: [80, 230], angle: d > 0 ? 0 : Math.PI, spread: 2.4, col: ['#8e7f69', '#bba98a', '#b8864a', '#62574a'], size: [1, 3], grav: 520, bounce: 0.4, life: [0.5, 1] });
      V.burst(g, 'puff', x, y, 7, { speed: [20, 90], angle: d > 0 ? 0 : Math.PI, spread: 2.4, R: DUSTC, size: [1, 3], grow: 5, life: [0.3, 0.6], a: 0.6 });
    },
  };

  // ==================================================================
  // AWAKENED: the Amber Titan
  // ==================================================================
  /*
   * Black basalt with old sunlight in its veins, and everything that was ever buried is on your side now.
   * Passive: THE DIG. Every hit digs a little deeper under your feet. When you get to the bottom, what's down there
   * comes up under somebody and BITES.
   *
   *   M1    Tectonic Fist      a fist of basalt, a fist of amber, then both into the floor: crystals answer
   *   S1    Golem Arm          an arm comes up behind them and the fingers close. Then it puts them down. Hard
   *   S2    Mountain Pillar    you want a mountain there, so there's a mountain there. Then the avalanche
   *   S3    Boulder Roll       the big round stone from the temple. It has a face. It isn't pleased
   *   S4    Fault Jaws         two walls of old ground come up either side of them, and clap. Twice
   *   S5    Stone Stampede     a herd of stone triceratops, with somewhere to be
   *   ULT   Continental Ruin   cut the land out, lift it, turn it over, and put it back upside down
   *   DASH  Landslide Rush     into the ground and along, with a heap of rocks for a hat
   *   BLOCK Bedrock Bastion    a piece of a fortress, window and all
   */
  const AW = ERX.Awakened, W = ERX.AwkHelp, OLD = AW.earth || {};
  const BASALT = ['#0a080e', '#1c1822', '#322c3a', '#4e4452', '#746672', '#a89a9c'];     // black rock
  const AMBER = ['#3a1a04', '#8a4a0a', '#d07a14', '#ffb030', '#ffe08a', '#fffbe0'];      // sunlight, forty million years old
  const VEIN = ['#8a4a0a', '#ffb030', '#ffe08a'];
  const BONE = ['#2e2418', '#6e5c3e', '#ab9668', '#dccb9c', '#f6ecca', '#fffdf0'];
  const AGLOW = '#ffb030';
  /** Pointed crystal outline for V.crag (tip up). */
  const CRYST = [0.5, 0, 0.8, 0.22, 0.96, 1, 0.06, 1, 0.2, 0.3];

  /** A piece of amber (8 shapes), tip up. A mosquito is in one of them. */
  const gem = (i, w, h) => V.pic('eagem' + i + '_' + w + 'x' + h, w, h, (c) => {
    c.drawImage(V.crag('eagemc' + i + '_' + w + 'x' + h, w, h, { R: AMBER, seed: 200 + i, n: 4 + ((w * h) / 90 | 0), P: CRYST }), 0, 0);
    if (i === 3 && w > 10) { const x = Math.round(w * 0.5), y = Math.round(h * 0.6); V.px(c, x, y, 1, 4, '#3a1a04'); V.px(c, x - 1, y - 1, 3, 2, '#3a1a04'); V.line(c, x - 4, y - 2, x - 1, y, '#8a4a0a', 1); V.line(c, x + 4, y - 2, x + 1, y, '#8a4a0a', 1); V.px(c, x + 2, y - 3, 1, 2, '#3a1a04'); }
  });
  /** Loose black stones with a bit of amber in them. */
  const astone = (i, big) => V.crag('eastone' + (i % 4) + '_' + (big || 0), [7, 12, 18][big || 0], [6, 10, 15][big || 0], { R: BASALT, seed: 210 + (i % 4), n: 3 + (big || 0) * 2, veins: i % 2 ? VEIN : null, vn: 1 });

  /** The T-rex's skull (top half), facing right. Its jaw hinge is at (REX.hx, REX.hy). */
  const REX = { w: 78, h: 46, hx: 15, hy: 36 };
  function rexTop() {
    return V.pic('earextop', REX.w, REX.h, (c, w, h) => {
      c.drawImage(V.crag('earexA', w, 38, { R: BONE, seed: 221, n: 15, P: [0.02, 0.4, 0.07, 0.16, 0.2, 0.02, 0.36, 0.04, 0.46, 0.17, 0.62, 0.2, 0.8, 0.24, 0.93, 0.36, 1, 0.56, 0.98, 0.82, 0.9, 0.9, 0.7, 0.88, 0.45, 0.92, 0.36, 0.86, 0.3, 1, 0.16, 1, 0.1, 0.78, 0.03, 0.66] }), 0, 0);
      const tooth = (x, y, l, b) => { for (let j = 0; j < l; j++) { const q = 1 - j / l, ww = Math.max(1, Math.round(b * q)), X = Math.round(x - j * 0.34); if (j > 2) V.px(c, X - 1, y + j, ww + 2, 1, BONE[0]); V.px(c, X, y + j, ww, 1, j < 3 ? BONE[3] : j < l * 0.5 ? BONE[4] : BONE[5]); V.px(c, X + ww - 1, y + j, 1, 1, BONE[2]); } };
      for (const [x, l] of [[70, 10], [63, 13], [56, 14], [49, 13], [42, 11], [36, 9]]) tooth(x, 31, l, 5);
      const hole = (x, y, rx, ry) => { V.ellipse(c, x, y, rx + 1, ry + 1, BONE[1]); V.ellipse(c, x, y, rx, ry, '#120c08'); V.px(c, x - rx * 0.5, y + ry, rx, 1, BONE[4]); };
      hole(26, 14, 6, 6); hole(45, 18, 6, 4.5); hole(58, 18, 3, 2.5); hole(70, 17, 3, 2); hole(12, 22, 3.5, 6);
      V.line(c, 18, 5, 33, 6, BONE[5], 2); V.line(c, 34, 8, 40, 11, BONE[5], 1);                 // the brow
      V.line(c, 36, 28, 72, 27, BONE[1], 1);
      for (let i = 0; i < 5; i++) V.line(c, 30 + i * 9, 24 + (i % 2) * 3, 34 + i * 9, 26 + (i % 2) * 3, BONE[2], 1);   // old cracks
    });
  }
  /** ...and its lower jaw (hinge at the left end, 5 px down). */
  function rexJaw() {
    return V.pic('earexjaw', 66, 22, (c, w, h) => {
      c.drawImage(V.crag('earexB', w, 16, { R: BONE, seed: 231, n: 9, P: [0, 0.2, 0.08, 0, 0.2, 0.06, 0.32, 0.28, 0.9, 0.22, 1, 0.4, 0.95, 0.8, 0.8, 0.96, 0.45, 1, 0.16, 0.76, 0.03, 0.5] }), 0, 5);
      for (const [x, l] of [[58, 10], [51, 11], [44, 11], [37, 10], [30, 9], [24, 7]]) for (let j = 0; j < l; j++) { const ww = Math.max(1, Math.round(5 * (1 - j / l))), X = Math.round(x - j * 0.25); if (j > 2) V.px(c, X - 1, 11 - j, ww + 2, 1, BONE[0]); V.px(c, X, 11 - j, ww, 1, j < 3 ? BONE[3] : j < l * 0.5 ? BONE[4] : BONE[5]); V.px(c, X + ww - 1, 11 - j, 1, 1, BONE[2]); }
      V.ellipse(c, 17, 13, 4, 2, '#120c08'); V.line(c, 28, 16, 58, 16, BONE[2], 1);
    });
  }

  /** A mountain, the small kind: snow on top, pines round its feet, and a goat who lives there. */
  function peak() {
    return V.pic('eapeak', 108, 96, (c, w, h) => {
      c.drawImage(V.crag('eapeakA', w, h, { R: BASALT, seed: 241, n: 34, snow: ['#7a90b8', '#c8dcf0', '#ffffff'], line: 0.46, veins: VEIN, vn: 5, P: [0, 1, 0.06, 0.82, 0.16, 0.7, 0.22, 0.56, 0.32, 0.44, 0.38, 0.26, 0.47, 0.12, 0.52, 0, 0.58, 0.1, 0.64, 0.28, 0.73, 0.36, 0.78, 0.54, 0.9, 0.68, 0.95, 0.84, 1, 1] }), 0, 0);
      const pine = (x, y, s) => { V.px(c, x, y - 2, 1, 3, BARK[1]); for (let r = 0; r < 3; r++) for (let j = 0; j < 3 + s; j++) { const ww = (j + 1) * 0.8 + r * 0.7; V.px(c, x - ww, y - 4 - (2 - r) * (2 + s) + j - 1, ww * 2 + 1, 1, j < 1 ? '#5a9a5a' : j === 2 + s ? '#12301e' : '#245a34'); } };
      for (const [x, y, s] of [[14, 84, 1], [21, 78, 1], [30, 88, 2], [42, 92, 1], [86, 86, 2], [94, 92, 1], [77, 76, 1], [66, 92, 2], [54, 94, 1]]) pine(x, y, s);
      V.px(c, 73, 35, 5, 3, '#f0ece0'); V.px(c, 78, 33, 2, 3, '#f0ece0'); V.px(c, 73, 38, 1, 2, '#b8b0a0'); V.px(c, 77, 38, 1, 2, '#b8b0a0'); V.px(c, 79, 31, 1, 2, '#8a7a5a'); V.px(c, 79, 34, 1, 1, '#1a1420');   // the goat
    });
  }

  /** The great rolling stone, with a face cut into it (it isn't pleased). */
  const IDOL = 58;
  function idol() {
    return V.pic('eaidol', IDOL, IDOL, (c, w) => {
      const P = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * V.TAU; P.push(0.5 + Math.cos(a) * (0.485 + 0.012 * (i % 2)), 0.5 + Math.sin(a) * (0.485 + 0.012 * (i % 2))); }
      c.drawImage(V.crag('eaidolA', w, w, { R: BASALT, seed: 251, n: 24, P, veins: VEIN, vn: 3 }), 0, 0);
      V.ring(c, w / 2, w / 2, w * 0.4, BASALT[1], 2);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * V.TAU; V.px(c, w / 2 + Math.cos(a) * w * 0.445 - 1, w / 2 + Math.sin(a) * w * 0.445 - 1, 3, 3, i % 3 ? BASALT[1] : AMBER[3]); }
      for (const s of [-1, 1]) { V.poly(c, [29 + s * 4, 21, 29 + s * 15, 16, 29 + s * 15, 25, 29 + s * 5, 27], '#0a080e'); V.poly(c, [29 + s * 6, 23, 29 + s * 13, 19, 29 + s * 13, 23, 29 + s * 7, 26], AMBER[3]); V.px(c, 29 + s * 9 - 1, 21, 3, 3, AMBER[5]); }
      V.poly(c, [26, 28, 32, 28, 34, 35, 24, 35], BASALT[4]); V.px(c, 25, 35, 3, 1, '#0a080e'); V.px(c, 30, 35, 3, 1, '#0a080e');
      V.poly(c, [17, 39, 41, 39, 38, 47, 20, 47], '#0a080e'); for (let i = 0; i < 5; i++) { V.px(c, 18 + i * 5, 39, 4, 3, BONE[4]); V.px(c, 20 + i * 4, 44, 3, 3, BONE[3]); }
    });
  }

  /** One of the two cliffs of the Fault Jaws: layer on layer of old ground, fossils in it, and a ragged biting edge on the right. */
  const CLIFF = [58, 92];
  function cliff() {
    return V.pic('eacliff', CLIFF[0], CLIFF[1], (c, w, h) => {
      const P = [0.1, 0.03, 0.6, 0]; for (let i = 0; i < 6; i++) { P.push(0.99, 0.04 + i * 0.165, 0.68 + 0.05 * (i % 2), 0.12 + i * 0.165); } P.push(0.96, 1, 0, 1);
      const mask = V.crag('eacliffA', w, h, { R: BASALT, seed: 261, n: 20, P });
      c.drawImage(mask, 0, 0); c.save(); c.globalCompositeOperation = 'source-atop';
      const BAND = ['#3a2a20', '#6a4a2a', '#2a2430', '#8a6a3a', '#3e3442', '#5a3c26', '#241e2a', '#7a5a34', '#322a38'];
      for (let y = 0; y < h; y++) { const b = Math.floor((y + Math.sin(y * 0.4) * 1) / 10.5) % BAND.length; c.globalAlpha = 0.62; for (let x = 0; x < w; x += 1) { const wob = Math.sin(x * 0.17 + b) * 2, bb = Math.floor((y + wob) / 10.5) % BAND.length; V.px(c, x, y, 1, 1, BAND[bb]); } }
      c.globalAlpha = 1;
      for (let x = 0; x < w; x++) { V.px(c, x, 38 + Math.sin(x * 0.17 + 3) * 2, 1, 2, AMBER[3]); V.px(c, x, 73 + Math.sin(x * 0.2 + 1) * 2, 1, 1, AMBER[2]); }   // seams of amber
      for (let q = 0; q < 1; q += 0.02) { const a = q * 13; V.px(c, 22 + Math.cos(a) * 7 * q, 57 + Math.sin(a) * 7 * q, 2, 1, BONE[4]); }                       // an ammonite
      V.line(c, 10, 22, 26, 24, BONE[4], 1); for (let i = 0; i < 5; i++) V.line(c, 12 + i * 3, 22, 11 + i * 3, 27, BONE[3], 1); V.disc(c, 29, 24, 2.5, BONE[4]); V.px(c, 30, 23, 1, 1, '#120c08');   // a fish
      V.line(c, 12, 82, 20, 85, BONE[3], 1); V.disc(c, 11, 82, 1.5, BONE[4]); V.disc(c, 21, 85, 1.5, BONE[4]);                                                    // a bone
      c.restore();
      for (let x = 5; x < 36; x++) V.px(c, x, 2 + Math.abs(x - 20) * 0.03, 1, 2, x % 3 ? BASALT[4] : BASALT[5]);
    });
  }

  /** A stone triceratops at full gallop (4 frames), facing right. */
  function trike(fr) {
    return V.pic('eatrike' + fr, 62, 42, (c) => {
      const L = [[[8, 0], [-3, 2], [4, 0], [-8, 1]], [[3, 1], [2, 0], [-2, 0], [-3, 1]], [[-7, 1], [5, 0], [-6, 2], [4, 0]], [[-2, 0], [3, 2], [3, 1], [-2, 0]]][fr], bob = fr % 2;
      const leg = (x, o, dark) => c.drawImage(V.crag('ealeg' + (dark ? 1 : 0), 11, 19, { R: dark ? BASALT.slice(0, 5) : BASALT, seed: 271, n: 3, P: [0.1, 0, 0.9, 0, 0.8, 0.7, 1, 1, 0, 1, 0.2, 0.7] }), Math.round(x - 1 + o[0] * 0.8), 23 - o[1]);
      leg(15, L[1], true); leg(34, L[3], true);
      c.drawImage(V.crag('eatail', 18, 9, { R: BASALT, seed: 272, n: 3, P: [0, 0.3, 1, 0, 1, 1, 0.5, 0.8] }), 0, 15 + bob);
      c.drawImage(V.crag('eabody', 38, 24, { R: BASALT, seed: 273, n: 13, veins: VEIN, vn: 3, P: [0.02, 0.5, 0.12, 0.16, 0.4, 0, 0.75, 0.08, 0.98, 0.36, 1, 0.7, 0.8, 1, 0.3, 1, 0.08, 0.82] }), 8, 7 + bob);
      leg(12, L[0]); leg(33, L[2]);
      c.drawImage(V.crag('eafrill', 18, 25, { R: BASALT, seed: 274, n: 6, veins: VEIN, vn: 1, P: [0.5, 0, 0.9, 0.1, 1, 0.5, 0.95, 0.9, 0.55, 1, 0.1, 0.78, 0, 0.45, 0.12, 0.16] }), 34, 3 + bob);
      for (const [x, y] of [[36, 7], [34, 13], [35, 20], [38, 25]]) V.px(c, x, y + bob, 2, 2, AMBER[3]);
      c.drawImage(V.crag('eahead', 20, 15, { R: BASALT, seed: 275, n: 6, P: [0, 0.1, 0.5, 0, 0.8, 0.3, 1, 0.6, 0.94, 0.86, 0.7, 1, 0.2, 0.95, 0, 0.7] }), 41, 13 + bob);
      for (const [x, y, dx, dy] of [[46, 13, 13, -9], [49, 15, 12, -5], [56, 17, 3, -6]]) { V.line(c, x, y + bob, x + dx, y + dy + bob, AMBER[1], 3); V.line(c, x, y + bob, x + dx, y + dy + bob, AMBER[3], 2); V.line(c, x, y - 1 + bob, x + dx, y + dy + bob, AMBER[5], 1); }
      V.px(c, 50, 18 + bob, 3, 2, '#0a080e'); V.px(c, 51, 18 + bob, 2, 1, AMBER[5]);
    });
  }

  /** The continent: forests, a mountain range with snow on it, a waterfall, a village, and everything that was under it. */
  const LAND = [300, 150];
  function continent() {
    return V.pic('eacontinent', LAND[0], LAND[1], (c, w, h) => {
      // the far range, then the near one
      const mt = (key, x, y, mw, mh, seed, dark) => c.drawImage(V.crag('eamt' + key, mw, mh, { R: dark ? ['#0a080e', '#1c1a2a', '#2c2a3e', '#403e54', '#5a586c'] : BASALT, seed, n: 18, snow: ['#7a90b8', '#c8dcf0', '#ffffff'], line: 0.42, P: [0, 1, 0.12, 0.72, 0.26, 0.5, 0.36, 0.24, 0.5, 0, 0.62, 0.2, 0.74, 0.46, 0.9, 0.74, 1, 1] }), x, y);
      mt('a', 60, 22, 90, 58, 281, true); mt('b', 170, 26, 84, 54, 282, true); mt('c', 106, 4, 92, 74, 283); mt('d', 190, 34, 62, 44, 284); mt('e', 40, 40, 58, 38, 285);
      // what was under it: rock, roots, amber
      c.drawImage(V.crag('eaunder', w, 78, { R: BASALT, seed: 291, n: 60, veins: VEIN, vn: 16, strata: 9, P: [0, 0.04, 1, 0, 0.97, 0.2, 0.86, 0.3, 0.8, 0.52, 0.7, 0.56, 0.62, 0.84, 0.54, 0.8, 0.47, 1, 0.4, 0.78, 0.3, 0.72, 0.24, 0.46, 0.12, 0.4, 0.04, 0.18] }), 0, 71);
      for (const [x, y, s] of [[56, 108, 0], [104, 124, 1], [150, 138, 1], [196, 116, 0], [236, 100, 0]]) { c.save(); c.translate(x, y); c.scale(1, -1); c.drawImage(gem(s, 9 + s * 4, 18 + s * 8), -5, -14); c.restore(); }
      // the land itself
      for (let x = 1; x < w - 1; x++) { const y = 70 + Math.sin(x * 0.05) * 1.6, d = 4 + V.hash(x >> 1, 3) * 5; V.px(c, x, y, 1, d, MOSS[0]); V.px(c, x, y, 1, 3, MOSS[1]); V.px(c, x, y - 1, 1, 1, MOSS[2]); if (V.hash(x, 8) > 0.8) V.px(c, x, y + d, 1, 3, MOSS[0]); }
      const tree = (x, y, r) => { V.px(c, x, y - 3, 2, 5, BARK[1]); V.disc(c, x + 1, y - 4 - r, r + 0.5, '#1e3a12'); V.disc(c, x + 0.4, y - 5 - r, r, MOSS[0]); V.disc(c, x - 0.6, y - 6 - r, r * 0.6, MOSS[1]); V.px(c, x - 1, y - 7 - r, 2, 1, MOSS[2]); };
      for (const [x, r] of [[8, 3], [16, 4], [25, 3], [36, 5], [47, 4], [98, 4], [108, 3], [196, 3], [206, 4], [252, 4], [262, 5], [274, 4], [284, 3], [292, 3]]) tree(x, 70, r);
      for (const [x, cw, col] of [[134, 9, '#c8483a'], [146, 11, '#3a6ac8'], [160, 8, '#c8983a'], [171, 9, '#c8483a']]) { V.px(c, x, 63, cw, 8, '#e8dcc0'); V.px(c, x, 63, 1, 8, '#b8a888'); for (let j = 0; j < 5; j++) V.px(c, x - 1 + j, 62 - j, cw + 2 - j * 2, 1, col); V.px(c, x + 2, 66, 2, 2, '#ffe08a'); V.px(c, x + cw - 4, 67, 2, 4, '#5a3418'); }   // a village (they moved out last week)
      for (let y = 0; y < 60; y++) { const ww = 5 + Math.sin(y * 0.4) * 1; V.px(c, 222 - ww / 2, 72 + y, ww, 1, y % 5 < 2 ? '#c8ecff' : '#6ab8f0'); V.px(c, 222 - ww / 2 + 1, 72 + y, 1, 1, '#ffffff'); }   // a waterfall, going nowhere
      V.px(c, 212, 70, 24, 2, '#6ab8f0'); V.px(c, 215, 70, 8, 1, '#ffffff');
    });
  }

  /** The bastion you block with: a piece of fortress, with an amber window. */
  function bastion(up) {
    return V.pic('eabastion' + (up ? 1 : 0), 26, up ? 46 : 40, (c, w, h) => {
      for (let i = 0; i < 3; i++) c.drawImage(V.crag('eacren' + i, 8, 9, { R: BASALT, seed: 301 + i, n: 2, P: BLOCK }), i * 9, 0);
      for (let r = 0, y = 7; y < h - 2; r++, y += 8) for (let i = -1; i < 3; i++) { const x = i * 11 + (r % 2) * 5; c.drawImage(V.crag('eabrick' + ((i + r * 3 + 9) % 5), 12, 9, { R: BASALT, seed: 311 + ((i + r * 3 + 9) % 5), n: 3, P: BLOCK }), x, y); }
      V.poly(c, [8, 30, 8, 18, 13, 12, 18, 18, 18, 30], '#0a080e'); V.poly(c, [9, 29, 9, 19, 13, 14, 17, 19, 17, 29], AMBER[2]); V.poly(c, [10, 28, 10, 20, 13, 16, 14, 20, 14, 28], AMBER[3]); V.px(c, 11, 19, 1, 8, AMBER[5]);
      V.px(c, 13, 22, 2, 3, '#3a1a04'); V.line(c, 11, 21, 13, 22, '#3a1a04', 1); V.line(c, 16, 21, 14, 22, '#3a1a04', 1);   // the mosquito
    });
  }

  // ------------------------------------------------------ more of the pieces
  /** Your fists now: black rock with light in the cracks, and solid amber. */
  const bfist = (K) => fist(K, BASALT, 'b', VEIN), afist = (K) => fist(K, AMBER, 'a');
  /** The golem's hand comes in parts, so that it can close round somebody: the palm, the fingers (tip at the left end) and the arm. */
  const gpalm = () => V.pic('eagpalm', 48, 52, (c) => {
    c.drawImage(V.crag('eagpalmA', 48, 52, { R: BASALT, seed: 321, n: 16, veins: VEIN, vn: 4, P: [0.08, 0.1, 0.3, 0.02, 0.72, 0, 0.94, 0.1, 1, 0.4, 0.94, 0.72, 0.76, 1, 0.26, 1, 0.04, 0.74, 0, 0.4] }), 0, 0);
    V.ellipse(c, 24, 20, 10, 9, BASALT[0]); V.disc(c, 24, 20, 7, AMBER[2]); V.disc(c, 23, 19, 5, AMBER[3]); V.disc(c, 22, 18, 2.4, AMBER[5]);   // its heart is in its hand
  });
  const gfinger = (i) => V.pic('eagfin' + i, 44, 12, (c) => {
    [[0, 1, 15, 10], [12, 1, 17, 11], [26, 0, 18, 12]].forEach(([x, y, w, h], j) => c.drawImage(V.crag('eagf' + i + j, w, h, { R: BASALT, seed: 340 + i * 3 + j, n: 3, P: j ? BLOCK : [0.3, 0.06, 0.9, 0, 1, 0.2, 0.98, 0.86, 0.86, 1, 0.3, 0.96, 0.04, 0.7, 0.02, 0.34] }), x, y));
    for (const x of [13, 27]) { V.px(c, x, 3, 1, 6, AMBER[3]); V.px(c, x, 4, 1, 2, AMBER[5]); }
  });
  const gjoint = (i) => V.crag('eagj' + (i % 3), 40, 30, { R: BASALT, seed: 331 + (i % 3), n: 11, veins: VEIN, vn: 2, P: [0.04, 0.2, 0.2, 0.02, 0.5, 0.06, 0.82, 0, 0.98, 0.24, 1, 0.7, 0.86, 0.96, 0.5, 0.9, 0.16, 1, 0, 0.72] });
  /** One bone of the neck. */
  const vert = (i) => V.crag('eavert' + (i % 3), 20, 11, { R: BONE, seed: 351 + (i % 3), n: 4, P: [0, 0.35, 0.2, 0.2, 0.3, 0, 0.7, 0, 0.8, 0.2, 1, 0.35, 0.82, 0.7, 0.7, 1, 0.3, 1, 0.18, 0.7] });
  /** The skull while it's still buried: light through the soil. */
  const buried = () => V.pic('eaburied', 82, 52, (c) => {
    c.drawImage(rexJaw(), 12, 27); c.drawImage(rexTop(), 1, 0);
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.62; V.px(c, 0, 0, 82, 52, AMBER[3]); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  });

  // ---------------------------------------------------------- shared effects
  const ASPARK = ['#8a4a0a', '#d07a14', '#ffb030', '#ffe08a', '#fffbe0'];
  const SOOT = ['#1c1822', '#4e4452', '#a89a9c'];
  const SNOW = ['#5a6a94', '#8aa4cc', '#c8dcf0', '#ffffff'];
  const agrit = (A, x, gy, n, o) => grit(A, x, gy, n, Object.assign({ R: SOOT }, o));
  const abits = (A, x, y, n, o) => bits(A, x, y, n, Object.assign({ col: ['#322c3a', '#4e4452', '#746672', '#ffb030'] }, o));
  const glints = (A, x, y, n, o) => A.fx.burst('shard', x, y, n, Object.assign({ speed: [60, 220], R: ASPARK, size: [2, 5], life: [0.25, 0.6], grav: 320, glow: 0.4 }, o));
  const achunks = (A, e, x, y, n, sp, o) => chunks(A, e, x, y, n, sp, Object.assign({ pics: astone }, o));
  const big = (e) => (e.up ? 1.4 : 1);
  const ease = (a, b, t) => { const q = U.clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  /** Hold somebody: their middle goes to (x, y) and stays there. */
  function grip(A, t, x, y, rate, dt) {
    if (!t || t.immovable || t.tutorial || t.dead) return;
    const c = A.center(t), q = Math.min(1, dt * rate);
    H.shove(A, t, (x - c.x) * q, (y - c.y) * q); t.vx = 0; t.vy = -15; t.onGround = false;
  }
  /** Where basalt and amber hit: crystal splinters round a white heart. */
  const A_POW = {
    life: 0.2, noGlow: true,
    spawn(e) { e.a = Math.random() * 6; },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy;
      for (let i = 0; i < 7; i++) { const a = e.a + i * 0.9, L = e.r * (i % 2 ? 1.15 : 0.75) * (0.5 + k * 0.6), r0 = e.r * k * 0.7; V.shard(ctx, x + Math.cos(a) * r0, y + Math.sin(a) * r0, L, 2.6 * (1 - k * 0.7), a, AMBER); }
      if (k < 0.45) V.disc(ctx, x, y, e.r * 0.32 * (1 - k), '#ffffff');
      V.light(x, y, e.r * 2.4, AGLOW, 0.5 * (1 - k));
    },
  };
  /** A cluster of amber standing on (x, gy): a big crystal and two small ones leaning off it. k: how far out of the floor it is. */
  function cluster(ctx, x, gy, i, w, h, k, d) {
    if (k <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 120, gy - 300, 240, 301); ctx.clip();
    const o = (1 - k) * h, w2 = Math.max(5, Math.round(w * 0.6)), h2 = Math.max(9, Math.round(h * 0.52));
    V.put(ctx, gem((i + 1) % 8, w2, h2), x - d * w * 0.42, gy + 3 + o * 0.6, { ay: 1, ang: -d * 0.5 });
    V.put(ctx, gem((i + 2) % 8, w2, h2), x + d * w * 0.42, gy + 3 + o * 0.6, { ay: 1, ang: d * 0.58, flip: true });
    V.put(ctx, gem(i % 8, w, h), x, gy + 3 + o, { ay: 1, ang: d * 0.1 });
    ctx.restore();
    V.light(x, gy - h * 0.45 * k, h * 0.75, AGLOW, (h > 90 ? 0.12 : 0.36) * Math.min(1, k));
  }
  /** One cluster bursting out of the floor, standing a moment, and shattering. */
  const SPIRE = {
    life: 1.6,
    update(e, dt, g, A) {
      const t = e.t - e.delay;
      if (t >= 0 && !e.go) {
        e.go = true; e.x = e.bx; e.y = e.gy - e.h / 2;
        if (e.mult > 0) A.hit(e, { x: e.bx - e.w / 2 - 5, y: e.gy - e.h, w: e.w + 10, h: e.h }, { mult: e.mult, kb: 0.4, dir: e.dir, onHit: (o) => H.launch(o, e.pop || 200) });
        agrit(A, e.bx, e.gy, 4); glints(A, e.bx, e.gy - 6, 4, { angle: -1.57, spread: 1.6 }); A.sfx('crystal', { minGap: 0.04 }); A.sfx('rockClack', { minGap: 0.04 }); A.shake(1.6, 0.1);
      }
      if (t > e.hold) { e.dead = true; glints(A, e.bx, e.gy - e.h * 0.5, 5 + Math.round(e.h / 9), { speed: [40, 190] }); A.sfx('shardTink', { minGap: 0.05 }); }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t - e.delay, x = e.bx + ox, gy = e.gy + oy;
      if (t < 0) { if (t > -0.14) { V.px(ctx, x - 5, gy - 1, 10, 1, AMBER[4]); V.light(x, gy - 2, 12, AGLOW, 0.6); } return; }
      cluster(ctx, x, gy, e.i, e.w, e.h, t < 0.07 ? Math.pow(t / 0.07, 0.6) * 1.08 : t < 0.14 ? 1.08 - ((t - 0.07) / 0.07) * 0.08 : 1, e.dir);
    },
  };

  // ---------------------------------------------------------------- M1
  const TFIST = {
    name: 'Tectonic Fist', dmg: 13, cd: 0.42, kind: 'custom', life: 0.3,
    desc: 'A fist of black basalt. Then one of solid amber. Then both of them at once, straight into the floor... and the floor answers, in crystals.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_tectStep', 0.95);
      H.at(e, A, 3, 0);
      if (e.step === 2) { e.life = 0.66; A.p.ab.cd.m1 = 0.62; A.sfx('rockWhoosh', { minGap: 0.05 }); } else A.sfx('swing');
    },
    update(e, dt, g, A) {
      const s = H.sc(e), d = e.dir;
      if (e.step < 2) {
        H.at(e, A, 3, 0);
        if (!e.did && e.t > 0.05) {
          e.did = true;
          if (A.hit(e, { x: d > 0 ? e.x - 6 : e.x - 54 * s, y: e.y - 20 * s, w: 54 * s + 6, h: 36 * s }, { kb: 1.1, dir: d, onHit: (t) => { if (e.step) H.launch(t, 170); } })) { A.sfx('thud', { minGap: 0.05 }); A.shake(2.4, 0.12); }
          const x = e.x + d * 42 * s;
          if (e.step) glints(A, x, e.y - 8, 6, { angle: d > 0 ? -0.7 : Math.PI + 0.7, spread: 1.4 }); else abits(A, x, e.y, 6, { angle: d > 0 ? 0 : Math.PI, spread: 1.4 });
        }
        return;
      }
      if (e.did) return;
      H.at(e, A, 3, 0);
      if (e.t > 0.17) {   // both, into the floor
        e.did = true; e.hx = e.x + d * 30 * s; e.gy = H.floor(A, e.hx);
        A.hit(e, { x: d > 0 ? e.x - 8 : e.x - 60 * s, y: e.gy - 52 * s, w: 60 * s + 8, h: 54 * s }, { mult: 1.4, kb: 0.8, dir: d, onHit: (t) => H.launch(t, 250) });
        A.shake(7, 0.28); A.sfx('landSlam'); A.sfx('crash', { minGap: 0.08 }); A.fx.ripple(e.hx, e.gy - 6, 80, 0.35, 1.4);
        achunks(A, e, e.hx, e.gy - 4, 6, 200); agrit(A, e.hx, e.gy, 14, { speed: [40, 160] }); abits(A, e.hx, e.gy - 3, 8); A.fx.decal('crack', e.hx, e.gy, { w: 56 * s, life: 3.5, col: '#0a080e', glow: AGLOW });
        for (let i = 0; i < 4; i++) {
          const x = e.hx + d * (26 + i * 21) * s; if (A.solid(x, A.p.y + 8)) break;
          A.spawn(e, SPIRE, { bx: x, gy: H.floor(A, x), i, w: Math.round((9 + i * 3.4) * s), h: Math.round((20 + i * 9) * s), delay: 0.05 + i * 0.055, hold: 0.55 - i * 0.05, mult: i === 3 ? 0.8 : 0.45, pop: 190 + i * 30 });
        }
      }
    },
    draw(e, ctx, ox, oy) {
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy, k = H.k(e), sc = s * 0.8;
      if (e.step === 0) {   // straight out, with the light leaking out of it
        const out = k < 0.28 ? Math.pow(k / 0.28, 0.5) : 1 - Math.pow((k - 0.28) / 0.72, 2);
        for (let i = 0; i < 5; i++) { const L = (34 - Math.abs(i - 2) * 8) * out * s; V.px(ctx, d > 0 ? x - 6 : x - L + 6, y - 11 * s + i * 5.5 * s, L, 1, i % 2 ? AMBER[3] : AMBER[4]); }
        V.put(ctx, bfist(1.5), x + d * (out * 24 - 14) * s, y, { ax: 0.04, flip: d < 0, sc });
        V.light(x + d * (out * 24 + 8) * s, y, 24 * s, AGLOW, 0.34);
        if (k > 0.14 && k < 0.6) { const q = (k - 0.14) / 0.46; ctx.globalAlpha = 1 - q; V.ring(ctx, x + d * 44 * s, y, (5 + q * 17) * s, AMBER[4], 2); ctx.globalAlpha = 1; }
        return;
      }
      if (e.step === 1) {   // the amber one, coming up from the floor
        const q = Math.min(1, k * 2.6), a = 1.35 - q * 1.85, r = 13 * s;
        V.slash(ctx, x, y + 2, 42 * s, d > 0 ? 1.5 : Math.PI - 1.5, d > 0 ? -0.6 : Math.PI + 0.6, 9 * s, AMBER, Math.min(1, k * 1.25));
        ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; V.put(ctx, afist(1.5), x + d * Math.cos(a) * r * 0.5, y + 2 + Math.sin(a) * r * 0.5, { ax: 0.04, ang: d * a, flip: d < 0, sc }); ctx.globalAlpha = 1;
        V.light(x + d * Math.cos(a) * 34 * s, y + Math.sin(a) * 34 * s, 34 * s, AGLOW, 0.55 * (1 - k * 0.6));
        return;
      }
      // both: up over your head, and down
      const up = Math.min(1, e.t / 0.11), dn = U.clamp((e.t - 0.11) / 0.06, 0, 1), f = e.t > 0.42 ? Math.max(0, 1 - (e.t - 0.42) / 0.2) : 1, L = 40 * sc, gy = (e.did ? e.gy : e.y + 12) + oy;
      for (const i of [0, 1]) {
        const fx = x + d * U.lerp(2 + i * 8, (16 + i * 25) * s, dn * dn), fy = dn > 0 ? U.lerp(y - 34 * s, gy - L + 5, dn * dn) : y - 10 - up * 26 * s;
        const a = dn > 0 ? U.lerp(-0.9, Math.PI / 2, dn) : -0.4 - up * 0.5;
        ctx.globalAlpha = f; V.put(ctx, i ? afist(1.5) : bfist(1.5), fx, fy + (1 - f) * 12, { ax: 0.04, ang: d * a, flip: d < 0, sc }); ctx.globalAlpha = 1;
        V.light(fx, fy + 12, 24 * s, AGLOW, (i ? 0.45 : 0.25) * f);
      }
      if (e.did) {
        const q = (e.t - 0.17) / 0.3, hx = e.hx + ox;
        if (q < 1) { ctx.globalAlpha = 1 - q; V.ring(ctx, hx, gy - 1, (10 + q * 50) * s, AMBER[5], 2, 0.22); V.ring(ctx, hx, gy - 1, (6 + q * 34) * s, AMBER[3], 2, 0.22); ctx.globalAlpha = 1; V.light(hx, gy - 10, 60 * s, AGLOW, 0.7 * (1 - q)); }
      }
    },
  };

  // ------------------------------------------------------------- Golem Arm
  const bez = (P, q) => { const a = 1 - q; return a * a * a * P[0] + 3 * a * a * q * P[1] + 3 * a * q * q * P[2] + q * q * q * P[3]; };
  const bezD = (P, q) => { const a = 1 - q; return a * a * (P[1] - P[0]) + 2 * a * q * (P[2] - P[1]) + q * q * (P[3] - P[2]); };
  const GOLEM = {
    name: 'Golem Arm', dmg: 22, cd: 7, mp: 6, kind: 'custom', life: 2.1, SLAM: 1.32,
    desc: 'An arm the size of a tree comes up out of the floor behind them. The fingers close. It lifts them up, has a good look, squeezes... and puts them down again. Hard.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0); e.s = big(e);
      const t = A.near(e.x + e.dir * 60, e.y, 130); e.tg = t;
      e.tx = t ? A.center(t).x : e.x + e.dir * 62; e.gy = t ? A.ground(e.tx, A.center(t).y) : H.floor(A, e.tx); if (t && e.gy - A.center(t).y > 90) e.gy = H.floor(A, e.tx);
      e.sd = A.solid(e.tx + e.dir * 62 * e.s, e.gy - 12) ? -1 : 1;   // (no room to slam that way? the other way, then)
      if (t) H.inflict(e, t, 'stagger');
      A.spawn(e, GOLEM_BACK, { host: e }); A.sfx('rumble', { dur: 0.6 }); A.sfx('rockWarn', { minGap: 0.2 }); A.fx.decal('crack', e.tx, e.gy, { w: 60 * e.s, life: 4, col: '#0a080e', glow: AGLOW });
    },
    /** Where the hand is: [x, y (from the spot on the floor where it came up), how shut (0..1), how it leans]. */
    at(e, t) {
      const S = GOLEM.SLAM, up = 1 - Math.pow(1 - U.clamp((t - 0.08) / 0.16, 0, 1), 3), shut = ease(0.27, 0.38, t);
      let x = 0, y = U.lerp(48, -30, up) - ease(0.4, 0.68, t) * 60, a = 0;
      if (t > 0.7 && t < 1.06) { x += Math.sin(t * 90) * 1.4; y += Math.cos(t * 77); }
      const back = ease(1.04, 1.19, t); x -= back * 18; y -= back * 8; a -= back * 0.4;
      if (t > 1.19) { const q = Math.min(1, (t - 1.19) / (S - 1.19)), dn = q * q; x = U.lerp(-18, 62, dn); y = U.lerp(-98, -17, dn) - Math.sin(q * Math.PI) * 20; a = U.lerp(-0.4, 1.95, dn); }
      return [x * e.s * e.sd, y * e.s, shut, a * e.sd];
    },
    /** The curve of the arm, from the floor to the wrist: [[x x x x], [y y y y]]. */
    arm(e, t) { const [hx, hy, , a] = GOLEM.at(e, t), s = e.s, c = Math.cos(a), n = -Math.sin(a); return [[-5 * s, -5 * s, hx + n * 70 * s, hx + n * 22 * s], [26 * s, Math.min(0, hy * 0.5) - 12 * s, hy + c * 62 * s, hy + c * 22 * s]]; },
    update(e, dt, g, A) {
      const t = e.t, s = e.s, d = e.dir, [hx, hy, , a] = GOLEM.at(e, t), tg = e.tg && !e.tg.dead ? e.tg : null;
      if (t > 0.08 && !e.go) {
        e.go = true; A.shake(6, 0.3); A.sfx('crash'); A.sfx('landSlam', { minGap: 0.1 });
        achunks(A, e, e.tx, e.gy - 4, 7, 220); agrit(A, e.tx, e.gy, 14, { speed: [40, 170] }); abits(A, e.tx, e.gy - 3, 8);
        A.hitR(e, e.tx, e.gy - 14, 26 * s, { mult: 0.4, kb: 0 }); e.hit.clear();
      }
      if (tg && t > 0.12 && t < GOLEM.SLAM) { const c = Math.cos(a), n = Math.sin(a); grip(A, tg, e.tx + d * (hx + (-2 * c + 17 * n) * s), Math.min(e.gy - 8, e.gy + hy + (-2 * n - 17 * c) * s), 34, dt); }   // in the fist
      for (const [i, at] of [[1, 0.74], [2, 0.86], [3, 0.98]]) if (t > at && (e.sq || 0) < i) {   // squeeze. Squeeze. Squeeze
        e.sq = i; A.shake(3, 0.12); A.sfx('rockClack', { minGap: 0.03 });
        if (tg) { const c = A.center(tg); e.x = e.tx; A.damage(e, tg, 0.32, 0); A.sfx('boneCollapse', { minGap: 0.05 }); glints(A, c.x, c.y, 7); }
      }
      if (t > GOLEM.SLAM && !e.slam) {
        e.slam = true; const ix = e.tx + d * hx, gy = A.ground(ix, e.gy - 20); e.ix = ix; e.x = ix; e.iy = gy;
        const stuck = tg && (tg.immovable || tg.tutorial) ? tg : null;   // (some things can't be picked up. They still get hit)
        A.hit(e, { x: ix - 46 * s, y: gy - 50 * s, w: 92 * s, h: 54 * s }, { mult: 1.5, kb: 0.9, onHit: (o) => { if (o === stuck) e.got = true; H.launch(o, 280); } });
        if (stuck && !e.got) A.damage(e, stuck, 1.5, 0);
        A.shake(11, 0.45); if (A.g.impact) A.g.impact(0.05); A.sfx('landSlam'); A.sfx('crash'); A.sfx('boom'); A.fx.ripple(ix, gy - 8, 130, 0.5, 2); A.fx.flash('#ffe08a', 0.22, 0.14);
        achunks(A, e, ix, gy - 5, 10, 250); agrit(A, ix, gy, 22, { speed: [60, 220], spread: 3 }); abits(A, ix, gy - 4, 14, { speed: [90, 260] }); glints(A, ix, gy - 8, 14); A.fx.decal('crack', ix, gy, { w: 110 * s, life: 4.5, col: '#0a080e', glow: AGLOW });
      }
      if (t > 1.66 && !e.gone) {
        e.gone = true; A.sfx('crash', { minGap: 0.1 }); const P = GOLEM.arm(e, t);
        for (let i = 0; i < 9; i++) A.spawn(e, CHUNK, { x: e.tx + d * bez(P[0], i / 8) + A.rnd(-8, 8), y: Math.min(e.gy - 6, e.gy + bez(P[1], i / 8)) + A.rnd(-6, 0), vx: A.rnd(-60, 60), vy: A.rnd(-90, 10), i: i % 4, size: i % 3 ? 2 : 1, pics: astone, life: 1, dmg: 0 });
        agrit(A, e.tx, e.gy - 30 * s, 12, { spread: 6.28, speed: [20, 90] }); agrit(A, e.ix, e.iy - 10, 12, { spread: 6.28, speed: [20, 90] }); glints(A, e.ix, e.iy - 14, 10);
      }
    },
    /** Behind them: the arm, the palm, the open fingers. In front of them: the fingers, once they close. */
    paint(e, ctx, ox, oy, front) {
      const t = e.t; if (t < 0.08) return;
      const [hx, hy, shut, a] = GOLEM.at(e, t), s = e.s, d = e.dir, x0 = e.tx + ox, gy = e.gy + oy, sm = ctx.imageSmoothingEnabled;
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 300, gy - 420, 600, 421); ctx.clip(); ctx.imageSmoothingEnabled = false;
      if (!front) { const P = GOLEM.arm(e, t); for (let i = 0; i < 7; i++) { const q = i / 6.2; V.put(ctx, gjoint(i), x0 + d * bez(P[0], q), gy + bez(P[1], q), { ang: d * (Math.atan2(bezD(P[1], q), bezD(P[0], q)) + Math.PI / 2), sc: (1 - q * 0.26) * s, flip: (i % 2 === 1) !== (d < 0) }); } }
      ctx.translate(Math.round(x0 + d * hx), Math.round(gy + hy)); ctx.scale(d * s, s); ctx.rotate(a);
      if (!front) {
        if (shut < 0.95) {
          for (let i = 0; i < 4; i++) V.put(ctx, gfinger(i), 18, -14 + i * 9, { ax: 1, flip: true, ang: -1.15 + i * 0.36, sx: Math.max(0.1, 1 - shut), sy: 1 });
          V.put(ctx, gfinger(4), -17, -4, { ax: 1, ang: 0.85, sx: Math.max(0.1, 0.8 - shut * 0.8), sy: 1 });
        }
        V.put(ctx, gpalm(), 0, 2);
      } else if (shut > 0.05) {
        for (let i = 3; i >= 0; i--) { const L = Math.round((i === 3 ? 34 : 40) * shut); ctx.drawImage(gfinger(i), 0, 0, L, 12, 25 - L, -11 + i * 9, L, 12); }
        const L = Math.round(27 * shut); ctx.scale(-1, 1); ctx.drawImage(gfinger(4), 0, 0, L, 12, 25 - L, -17, L, 12);
      }
      ctx.restore(); ctx.imageSmoothingEnabled = sm;
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, x = e.tx + ox, gy = e.gy + oy;
      if (t < 0.12) { const q = t / 0.12; V.light(x, gy - 4, 40, AGLOW, q); for (let i = 0; i < 9; i++) V.px(ctx, x + (V.hash(i, 1) - 0.5) * 46, gy - 2 - V.hash(i, Math.floor(t * 60)) * 8 * q, 3, 2, BASALT[2 + (i % 3)]); }
      if (!e.gone) {
        GOLEM.paint(e, ctx, ox, oy, true);
        const [hx, hy, shut] = GOLEM.at(e, t), sq = t > 0.7 && t < 1.06;
        V.light(x + e.dir * hx, gy + hy, (30 + shut * 14) * e.s, AGLOW, sq ? 0.45 + 0.3 * Math.sin(t * 50) : 0.28);
      }
      if (e.slam) {
        const q = (t - GOLEM.SLAM) / 0.4, ix = e.ix + ox, iy = e.iy + oy;
        if (q < 1) { ctx.globalAlpha = 1 - q; V.ring(ctx, ix, iy - 1, (16 + q * 84) * e.s, AMBER[5], 3, 0.2); V.ring(ctx, ix, iy - 1, (10 + q * 58) * e.s, AMBER[3], 2, 0.2); ctx.globalAlpha = 1; V.light(ix, iy - 14, 90 * e.s, AGLOW, 0.8 * (1 - q)); }
      }
    },
  };
  const GOLEM_BACK = { life: 2.1, layer: 'back', draw(e, ctx, ox, oy) { if (!e.host.gone) GOLEM.paint(e.host, ctx, ox, oy, false); } };

  // -------------------------------------------------------- Mountain Pillar
  /** One side of the avalanche: snow going down the slope, and off along the floor. */
  const SNOWSLIDE = {
    life: 1.35,
    spawn(e) { e.L = 0; e.fy = e.gy; },
    /** The point L px along its path: down the slope, then the floor. */
    path(e, L, A) {
      const s = e.s, S = 92 * s;
      if (L < S) { const q = Math.max(0, L) / S; return [e.tx + e.dir * (4 + q * 52) * s, e.gy - 76 * s * Math.pow(1 - q, 1.15)]; }
      const x = e.tx + e.dir * (56 * s + L - S); return [x, A ? A.ground(x, e.gy - 14) : e.fy];
    },
    update(e, dt, g, A) {
      const s = e.s; if (e.stop) return;
      e.L += dt * Math.min(300, 90 + e.t * 420) * (e.t > 0.9 ? Math.max(0, 1 - (e.t - 0.9) / 0.4) : 1);
      const [x, y] = SNOWSLIDE.path(e, e.L, A); e.x = x; e.y = y - 8 * s; if (e.L > 92 * s) e.fy = y;
      A.tickR(e, x, y - 10 * s, 22 * s, 0.35, { mult: 0.34, kb: 0.7, dir: e.dir, onHit: (t) => H.launch(t, 130) });
      for (const t of A.targets()) { const c = A.center(t); if (Math.abs(c.x - x) < 24 * s && Math.abs(c.y - y + 10) < 34 * s) H.shove(A, t, e.dir * 110 * dt, 0); }
      if (Math.random() < dt * 46) A.fx.emit('puff', x + A.rnd(-8, 8), y - A.rnd(4, 18) * s, { vx: e.dir * A.rnd(10, 70), vy: A.rnd(-70, -10), R: SNOW.slice(1), size: A.rnd(2, 4), grow: 7, life: A.rnd(0.3, 0.6), a: 0.8 });
      if (Math.random() < dt * 30) A.fx.emit('flake', x + A.rnd(-10, 20) * e.dir, y - A.rnd(6, 26) * s, { vx: e.dir * A.rnd(20, 90), vy: A.rnd(-90, -20), col: '#ffffff', size: 1, grav: 160, life: 0.8 });
      if (A.solid(x + e.dir * 12, y - 12)) { e.stop = true; e.life = e.t + 0.3; }
    },
    draw(e, ctx, ox, oy, A) {
      const s = e.s; ctx.globalAlpha = A.fade(e, 0.04, 0.3);
      for (let j = 11; j >= 0; j--) {
        const L = e.L - j * 7 * s; if (L < 0) continue;
        const [x, y] = SNOWSLIDE.path(e, L, null), v = V.hash(j, 7), r = (j === 0 ? 8 : 12 - j * 0.6 + v * 3) * s * Math.min(1, e.t / 0.12);
        V.blob(ctx, x + ox, y + oy - r * 0.72 - Math.abs(Math.sin(e.t * 16 + j * 1.7)) * 4 * s, r, SNOW, j % 3 === 0 ? 3 : 2, 0.18, e.t * 9 + j);
        if (j % 4 === 1) V.put(ctx, astone(j, 1), x + ox + Math.sin(e.t * 13 + j) * 5, y + oy - r - 2 - Math.abs(Math.cos(e.t * 12 + j)) * 6, { ang: e.t * 9 + j });
      }
      ctx.globalAlpha = 1;
    },
  };
  /** A rock that came down with it: it bounces along, and it hurts. */
  const ROCKFALL = {
    life: 1.9,
    spawn(e, g, A) { e.rot = A.rnd(0, 6); },
    update(e, dt, g, A) {
      e.vy += 620 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += (e.vx / 8) * dt;
      const gy = A.ground(e.x, e.y - 12); if (e.vy > 0 && e.y + 7 > gy) { e.y = gy - 7; e.vy = -Math.abs(e.vy) * 0.55; e.n = (e.n || 0) + 1; agrit(A, e.x, gy, 2); A.sfx('rockClack', { minGap: 0.05 }); }
      let got = false; A.hitR(e, e.x, e.y, 10, { mult: 0.3, kb: 0.8, dir: Math.sign(e.vx), onHit: () => { got = true; } });
      if (got || A.solid(e.x, e.y) || e.n > 3) { e.dead = true; abits(A, e.x, e.y, 6, { spread: 6.28 }); agrit(A, e.x, e.y, 3, { spread: 6.28 }); }
    },
    draw(e, ctx, ox, oy) { V.put(ctx, astone(e.i, 2), e.x + ox, e.y + oy, { ang: e.rot }); },
  };
  const PEAK = {
    name: 'Mountain Pillar', dmg: 22, cd: 7.5, mp: 7, kind: 'custom', life: 2.4, UP: 0.17, SINK: 1.85,
    desc: 'You decide that there is a mountain there. So there is a mountain there: snow on top, pine trees, one goat. Anybody who was standing on that spot has a wonderful view. And then the avalanche starts.',
    spawn(e, g, A) {
      H.at(e, A, 0); const ax = A.aim(e, 160); e.s = big(e);
      e.tx = ax !== null ? ax : e.x + e.dir * 78; e.gy = H.floor(A, e.tx);
      A.spawn(e, PEAK_BACK, { host: e }); A.sfx('rockWarn', { minGap: 0.2 }); A.sfx('rumble', { dur: 1.4 }); A.fx.decal('crack', e.tx, e.gy, { w: 120 * e.s, life: 3.5, col: '#0a080e', glow: AGLOW });
    },
    update(e, dt, g, A) {
      const t = e.t, s = e.s;
      if (t > PEAK.UP && !e.go) {
        e.go = true; e.x = e.tx;
        A.hit(e, { x: e.tx - 50 * s, y: e.gy - 92 * s, w: 100 * s, h: 94 * s }, { mult: 1.3, kb: 0.5, onHit: (o) => H.launch(o, 430) });
        A.shake(10, 0.45); A.sfx('crash'); A.sfx('landSlam'); A.sfx('boom'); A.fx.ripple(e.tx, e.gy - 20, 130, 0.5, 1.8);
        for (const d of [-1, 1]) { achunks(A, e, e.tx + d * 40 * s, e.gy - 5, 5, 230); agrit(A, e.tx + d * 44 * s, e.gy, 12, { angle: -1.57 + d * 0.7, spread: 1.2, speed: [60, 220] }); abits(A, e.tx + d * 30 * s, e.gy - 4, 8, { speed: [90, 260] }); }
      }
      if (t > 0.68 && !e.snow) {
        e.snow = true; A.shake(5, 0.9); A.sfx('rumble', { dur: 1.2 }); A.sfx('whoosh');
        for (const d of [-1, 1]) {
          A.spawn(e, SNOWSLIDE, { dir: d, tx: e.tx, gy: e.gy, s });
          for (let i = 0; i < (e.up ? 4 : 3); i++) A.spawn(e, ROCKFALL, { x: e.tx + d * (12 + i * 11) * s, y: e.gy - (74 - i * 18) * s, vx: d * A.rnd(70, 150), vy: -A.rnd(60, 150), i: i + (d > 0 ? 2 : 0) });
        }
        A.fx.burst('puff', e.tx, e.gy - 84 * s, 12, { speed: [20, 110], R: SNOW.slice(1), size: [2, 5], grow: 8, life: [0.4, 0.8], a: 0.9 });
      }
      if (t > PEAK.SINK && !e.sink) { e.sink = true; A.sfx('rumble', { dur: 0.6 }); A.shake(3, 0.4); }
      if (e.sink && Math.random() < dt * 40) agrit(A, e.tx + A.rnd(-48, 48) * s, e.gy, 1);
    },
    draw(e, ctx, ox, oy) {
      const x = e.tx + ox, gy = e.gy + oy, s = e.s, u = e.t - PEAK.UP;
      if (u < 0) { const q = e.t / PEAK.UP; V.ellipse(ctx, x, gy, 46 * s * q, 3 + 4 * q, BASALT[2]); V.ellipse(ctx, x, gy + 1, 38 * s * q, 1 + 2 * q, AMBER[3]); V.light(x, gy - 4, 60 * s, AGLOW, q); return; }
      if (u < 0.4) { const k = u / 0.4; ctx.globalAlpha = 1 - k; V.ring(ctx, x, gy - 1, (34 + k * 70) * s, AMBER[5], 2, 0.18); V.ring(ctx, x, gy - 1, (24 + k * 50) * s, BASALT[4], 3, 0.18); ctx.globalAlpha = 1; }
    },
  };
  const PEAK_BACK = {
    life: 2.4, layer: 'back',
    draw(e, ctx, ox, oy) {
      const h = e.host, t = h.t, P = PEAK, x = h.tx + ox, gy = h.gy + oy, s = h.s, cv = peak();
      if (t < P.UP) return;
      const u = t - P.UP, k = u < 0.1 ? Math.pow(u / 0.1, 0.5) : t < P.SINK ? 1 : 1 - Math.pow((t - P.SINK) / 0.5, 2), over = u < 0.1 ? 0 : Math.max(0, 1 - (u - 0.1) / 0.12) * 7 * s, j = t > P.SINK || (u > 0.34 && u < 0.6) ? Math.round(Math.sin(t * 70)) : 0;
      if (over) rise(ctx, cv, x, gy + 1, 0.16, h.dir < 0, s * 1.06);
      rise(ctx, cv, x + j, gy + 1 - over, k, h.dir < 0, s);
      V.light(x, gy - 8, 70 * s, AGLOW, 0.5 * Math.max(0, 1 - u / 0.5));
    },
  };

  // ------------------------------------------------------------ Boulder Roll
  const ROLL = {
    name: 'Boulder Roll', dmg: 17, cd: 7, mp: 6, kind: 'custom', life: 3.2,
    desc: 'You know the one: big, round, lives in a temple. It has a face cut into it, and you have woken it up. Running away in a straight line is traditional.',
    spawn(e, g, A) {
      const p = A.p; e.dir = p.facing; e.s = e.up ? 1.35 : 1; e.r = 28 * e.s; e.rot = -0.5; e.tr = [];
      e.x = p.cx - e.dir * 34; if (A.solid(e.x, p.y)) e.x = p.cx;
      e.y = Math.max(H.sky(A, e.x, p.y - 4) + e.r, p.y - 120); e.vx = e.dir * 50; e.vy = 120;
      A.sfx('rockWarn', { minGap: 0.2 }); A.sfx('rockWhoosh');
    },
    burst(e, A) {
      e.dead = true; e.hit.clear(); A.hitR(e, e.x, e.y, e.r + 22, { mult: 0.8, kb: 1.4, onHit: (t) => H.launch(t, 260) });
      A.shake(9, 0.35); A.sfx('crash'); A.sfx('boom'); A.fx.ripple(e.x, e.y, 100, 0.4, 1.6);
      for (let i = 0; i < 14; i++) { const a = A.rnd(0, 6.28), v = A.rnd(80, 270); A.spawn(e, CHUNK, { x: e.x + Math.cos(a) * e.r * 0.6, y: e.y + Math.sin(a) * e.r * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, i: i % 4, size: i % 3 ? 2 : 1, pics: astone, life: A.rnd(0.9, 1.5), dmg: 0 }); }
      glints(A, e.x, e.y, 22, { speed: [90, 300] }); agrit(A, e.x, e.y, 18, { spread: 6.28, speed: [40, 180], size: [2, 5] });
    },
    update(e, dt, g, A) {
      const p = A.p, r = e.r;
      e.vy += 820 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += (e.vx / r) * dt;
      const gy = A.ground(e.x, e.y - 2), sg = Math.sign(e.vx) || e.dir;
      if (e.vy > 0 && e.y + r >= gy) {
        e.y = gy - r;
        if (!e.land) {   // down it comes
          e.land = true; e.vx = e.dir * 250; e.vy = -170;
          A.hitR(e, e.x, gy - 12, r + 18, { mult: 0.7, kb: 0.8, onHit: (t) => H.launch(t, 260) });
          A.shake(10, 0.4); A.sfx('landSlam'); A.sfx('crash'); A.fx.ripple(e.x, gy - 8, 110, 0.45, 1.8); agrit(A, e.x, gy, 22, { speed: [60, 220], spread: 3 }); achunks(A, e, e.x, gy - 5, 7, 210); A.fx.decal('crack', e.x, gy, { w: 90 * e.s, life: 4, col: '#0a080e', glow: AGLOW }); A.sfx('rumble', { dur: 1.8 });
        } else if (e.vy > 150) { e.vy *= -0.3; A.shake(4, 0.16); A.sfx('thud', { minGap: 0.06 }); agrit(A, e.x, gy, 8); A.fx.decal('crack', e.x, gy, { w: 40, life: 3, col: '#0a080e' }); } else e.vy = 0;
      }
      if (e.land) {
        A.tickR(e, e.x, e.y, r + 3, 0.55, { mult: 1, kb: 1.4, dir: sg, onHit: (t) => { H.launch(t, 270); A.sfx('thud', { minGap: 0.04 }); A.shake(3.5, 0.14); const c = A.center(t); achunks(A, e, c.x, c.y, 2, 150); } });
        if (Math.random() < dt * 60) agrit(A, e.x - sg * r * 0.6, gy, 1, { angle: sg > 0 ? Math.PI + 0.6 : -0.6, spread: 0.7, speed: [50, 170] });
        if (Math.random() < dt * 34) abits(A, e.x - sg * r * 0.5, gy - 2, 1, { angle: sg > 0 ? Math.PI + 0.8 : -0.8, spread: 0.7 });
        if (Math.random() < dt * 22) glints(A, e.x + A.rnd(-r, r) * 0.7, e.y + A.rnd(-r, r) * 0.7, 1, { speed: [10, 60] });
        A.shake(1.5, 0.05);
      }
      if (A.solid(e.x + sg * (r - 3), e.y - 6)) {   // a wall: off it, once
        e.bonk = (e.bonk || 0) + 1; if (e.bonk > 1) { ROLL.burst(e, A); return; }
        e.vx *= -0.85; e.x -= sg * 6; e.vy = -150; A.shake(8, 0.3); A.sfx('crash'); glints(A, e.x + sg * r, e.y, 12); achunks(A, e, e.x + sg * r, e.y, 5, 180);
      }
      e.tr.unshift(e.x, e.y, e.rot); if (e.tr.length > 24) e.tr.length = 24;
      if (e.t > 2.5 || Math.abs(e.x - p.cx) > 430) ROLL.burst(e, A);
    },
    draw(e, ctx, ox, oy, A) {
      const x = e.x + ox, y = e.y + oy, d = e.dir, r = e.r, gy = A.ground(e.x, e.y - 2) + oy, high = U.clamp((gy - y - r) / 90, 0, 1);
      ctx.globalAlpha = 0.45 * (1 - high * 0.6); V.ellipse(ctx, x, gy, r * (0.85 - high * 0.4), 3, '#000000');
      for (let i = e.tr.length - 3; i >= 9; i -= 9) { ctx.globalAlpha = 0.14; V.put(ctx, idol(), e.tr[i] + ox, e.tr[i + 1] + oy, { ang: e.tr[i + 2] || 1e-6, sc: e.s, flip: d < 0 }); }
      ctx.globalAlpha = 1; V.put(ctx, idol(), x, y, { ang: e.rot || 1e-6, sc: e.s, flip: d < 0 });
      for (const q of [-1, 1]) { const ex = q * 10 * d * e.s, ey = -7 * e.s, c = Math.cos(e.rot), s = Math.sin(e.rot); V.light(x + ex * c - ey * s, y + ex * s + ey * c, 13 * e.s, AGLOW, 0.75); }   // its eyes
      V.light(x, y, r * 1.5, AGLOW, 0.18);
      if (!e.land) for (let i = 0; i < 6; i++) V.px(ctx, x + (V.hash(i, 4) - 0.5) * r * 1.7, y - r - 10 - V.hash(i, 6) * 26, 1, 16, i % 2 ? AMBER[4] : BASALT[4]);
    },
  };

  // -------------------------------------------------------------- Fault Jaws
  const JAWS = {
    name: 'Fault Jaws', dmg: 27, cd: 8, mp: 7, kind: 'custom', life: 1.75, SNAP: 0.52, SNAP2: 0.98, END: 1.32,
    desc: 'Two walls of very old ground come up on either side of them: clay, coal, amber, a fish, more clay. A fault line, the geologists call it. It\'s about to be somebody\'s fault. They clap. Twice.',
    spawn(e, g, A) {
      H.at(e, A, 0); const ax = A.aim(e, 170); e.s = big(e);
      e.tx = ax !== null ? ax : e.x + e.dir * 80; e.gy = H.floor(A, e.tx);
      A.sfx('rumble', { dur: 1.2 }); A.sfx('floorCrack'); A.shake(3, 0.4); A.fx.decal('crack', e.tx, e.gy, { w: 190 * e.s, life: 4, col: '#0a080e', glow: AGLOW });
    },
    /** How far each wall is from the middle (px) at time t. */
    gap(t) {
      const J = JAWS, shut = (at, from) => from * (1 - Math.pow(U.clamp((t - at + 0.09) / 0.09, 0, 1), 3));
      if (t < J.SNAP) return shut(J.SNAP, 64 + ease(0.3, 0.42, t) * 8);
      if (t < J.SNAP + 0.2) return 0;
      if (t < J.SNAP2 - 0.09) return ease(J.SNAP + 0.2, J.SNAP2 - 0.14, t) * 44;
      return t < J.SNAP2 ? shut(J.SNAP2, 44) : 0;
    },
    update(e, dt, g, A) {
      const t = e.t, s = e.s, J = JAWS, gp = J.gap(t) * s;
      if (t > 0.1 && !e.go) { e.go = true; A.sfx('crash', { minGap: 0.1 }); A.sfx('rockClack'); for (const d of [-1, 1]) { const x = e.tx + d * 92 * s; agrit(A, x, e.gy, 12, { speed: [40, 170] }); abits(A, x, e.gy - 3, 7); achunks(A, e, x, e.gy - 4, 3, 190); } }
      if (t > 0.14 && t < J.END) for (const o of H.nearby(A, e.tx, e.gy - 30 * s, 125 * s)) {   // nobody gets out from between them
        const dx = o.c.x - e.tx, lim = Math.max(3, gp - 6);
        if (Math.abs(dx) > lim) H.shove(A, o.t, U.clamp(Math.sign(dx) * lim - dx, -900 * dt, 900 * dt), 0); else if (t < J.SNAP && Math.abs(dx) > 4) H.shove(A, o.t, U.clamp(-dx, -70 * dt, 70 * dt), 0);
        if (!o.t.immovable) o.t.vx = 0;
      }
      for (const [n, at] of [[1, J.SNAP], [2, J.SNAP2]]) if (t > at && (e.n || 0) < n) {   // CLAP
        e.n = n; e.x = e.tx; e.hit.clear();
        A.hit(e, { x: e.tx - 56 * s, y: e.gy - 92 * s, w: 112 * s, h: 94 * s }, { mult: n === 1 ? 1.3 : 1.1, kb: 0, onHit: (o) => { H.inflict(e, o, 'stagger'); } });
        A.shake(n === 1 ? 10 : 8, 0.35); A.sfx('landSlam'); A.sfx('crash'); A.sfx('boom', { minGap: 0.1 }); A.fx.ripple(e.tx, e.gy - 44 * s, 110, 0.4, 1.8); A.fx.flash('#ffe08a', 0.2, 0.12); if (n === 1 && A.g.impact) A.g.impact(0.05);
        for (let i = 0; i < 6; i++) { const y = e.gy - (6 + i * 15) * s; glints(A, e.tx, y, 3, { speed: [90, 260] }); agrit(A, e.tx, y, 2, { spread: 6.28, speed: [30, 120] }); abits(A, e.tx, y, 2, { spread: 6.28 }); }
      }
      if (t > J.END && !e.gone) {
        e.gone = true; A.sfx('crash', { minGap: 0.1 });
        for (let i = 0; i < 14; i++) A.spawn(e, CHUNK, { x: e.tx + A.rnd(-48, 48) * s, y: e.gy - A.rnd(6, 86) * s, vx: A.rnd(-110, 110), vy: A.rnd(-120, 10), i: i % 4, size: i % 3 ? 2 : 1, pics: astone, life: A.rnd(0.8, 1.3), dmg: 0 });
        agrit(A, e.tx, e.gy - 30 * s, 22, { spread: 6.28, speed: [30, 150], size: [2, 5] }); glints(A, e.tx, e.gy - 40 * s, 12);
        e.hit.clear(); A.hit(e, { x: e.tx - 60 * s, y: e.gy - 60 * s, w: 120 * s, h: 62 * s }, { mult: 0.3, kb: 0.6, onHit: (o) => H.launch(o, 230) });
      }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, s = e.s, J = JAWS, x = e.tx + ox, gy = e.gy + oy;
      if (t < 0.12) { const q = t / 0.12; V.px(ctx, x - 92 * s * q, gy - 1, 184 * s * q, 2, AMBER[4]); V.light(x, gy - 2, 80 * s * q, AGLOW, 0.8); }
      if (t < 0.1 || t > J.END + 0.02) return;
      const gp = J.gap(t) * s, up = t < 0.24 ? Math.pow((t - 0.1) / 0.14, 0.6) : 1, j = (t > 0.28 && t < J.SNAP - 0.09) || t > J.END - 0.12 ? Math.sin(t * 80) * 1.2 : 0, w = CLIFF[0] * s, lap = 8 * s;
      for (const d of [-1, 1]) rise(ctx, cliff(), x + d * (gp + w / 2 - lap) + j * d, gy + 1 + (d > 0 ? 7 * s : 0), up, d > 0, s);   // (the right one sits half a tooth lower, so they fit together)
      const n = e.n ? t - (e.n === 1 ? J.SNAP : J.SNAP2) : 9;
      if (n < 0.22) {   // light squeezed out of the crack
        const q = 1 - n / 0.22;
        for (let i = 0; i < 12; i++) { const yy = gy - (4 + i * 7.6) * s, L = (10 + V.hash(i, e.n) * 34) * s * (1 - q * 0.4); V.px(ctx, x - L, yy, L * 2, 1 + Math.round(q * 2), i % 3 ? AMBER[4] : '#ffffff'); }
        V.light(x, gy - 46 * s, 90 * s, AGLOW, 0.8 * q);
      } else if (gp > 4) V.light(x, gy - 4, gp * 1.3, AGLOW, 0.35);
    },
  };

  // ---------------------------------------------------------- Stone Stampede
  /** One of the herd. It comes up out of the floor already running. */
  const TRIKE = {
    life: 2.6,
    spawn(e, g, A) { e.v = 60; e.fv = 0; e.ph = A.rnd(0, 4); e.gy = A.ground(e.x, e.y - 8); },
    fall(e, A) {
      const s = e.s; e.dead = true; A.shake(3, 0.15); A.sfx('crash', { minGap: 0.08 });
      achunks(A, e, e.x, e.gy - 18 * s, 6, 190); abits(A, e.x, e.gy - 18 * s, 8, { spread: 6.28 }); agrit(A, e.x, e.gy - 10, 8, { spread: 6.28, speed: [30, 130] }); glints(A, e.x, e.gy - 20 * s, 6);
    },
    update(e, dt, g, A) {
      const t = e.t - e.delay, s = e.s, d = e.dir; if (t < 0) return;
      if (!e.go) { e.go = true; agrit(A, e.x, e.gy, 10, { speed: [40, 160] }); achunks(A, e, e.x, e.gy - 4, 2, 170); A.sfx('rockClack', { minGap: 0.05 }); }
      e.v = Math.min(e.top, e.v + 900 * dt); e.x += d * e.v * dt; e.ph += (dt * e.v) / 24;
      const gy = A.ground(e.x, e.gy - 20);
      if (gy > e.gy + 2) { e.fv += 900 * dt; e.gy = Math.min(gy, e.gy + e.fv * dt); } else { e.fv = 0; e.gy = U.lerp(e.gy, gy, Math.min(1, dt * 18)); }   // (over the edge, or up a step)
      e.y = e.gy - 20 * s;
      A.hit(e, { x: e.x - 30 * s, y: e.gy - 40 * s, w: 60 * s, h: 40 * s }, { kb: 1.2, dir: d, onHit: (o) => { H.launch(o, 250); H.shove(A, o, d * 6, -4); A.sfx('thud', { minGap: 0.04 }); A.shake(2.4, 0.12); } });
      if (Math.random() < dt * 34) agrit(A, e.x - d * 22 * s, e.gy, 1, { angle: d > 0 ? Math.PI + 0.6 : -0.6, spread: 0.8, speed: [30, 120], size: [2, 4], grow: 7 });
      if (Math.floor(e.ph / 2) !== e.fp) { e.fp = Math.floor(e.ph / 2); A.shake(1.6, 0.06); A.sfx('thud', { minGap: 0.09 }); }
      if (A.solid(e.x + d * 28 * s, e.gy - 24 * s) || t > 1.55) TRIKE.fall(e, A);
    },
    draw(e, ctx, ox, oy) {
      const t = e.t - e.delay, s = e.s, d = e.dir, x = e.x + ox, gy = e.gy + oy + e.lane;
      if (t < 0) { if (t > -0.12) { for (let i = 0; i < 5; i++) V.px(ctx, x + (V.hash(i, e.n) - 0.5) * 40, gy - 2 - V.hash(i, Math.floor(e.t * 50)) * 7, 3, 2, BASALT[2 + (i % 3)]); V.light(x, gy - 3, 26, AGLOW, 0.5); } return; }
      const fr = Math.floor(e.ph) % 4, up = Math.min(1, t / 0.16), hop = Math.abs(Math.sin(e.ph * 0.785)) * 3 * s;
      ctx.globalAlpha = 0.4; V.ellipse(ctx, x, gy, 26 * s, 3, '#000000'); ctx.globalAlpha = 1;
      if (up < 1) rise(ctx, trike(fr), x, gy + 1, Math.pow(up, 0.6), d < 0, s); else V.put(ctx, trike(fr), x, gy + 1 - hop, { ay: 1, ang: d * (0.04 * Math.sin(e.ph * 1.57) + 0.03), flip: d < 0, sc: s });
      V.light(x + d * 21 * s, gy - 24 * s - hop, 9 * s, AGLOW, 0.7); V.light(x + d * 27 * s, gy - 34 * s - hop, 12 * s, AGLOW, 0.35);
    },
  };
  const HERD = {
    name: 'Stone Stampede', dmg: 15, cd: 8, mp: 7, kind: 'custom', life: 0.6,
    desc: 'Put your hand on the floor and you can feel them coming. Five stone triceratops, late for something since the Cretaceous, go straight through whatever is in front of you.',
    spawn(e, g, A) {
      const p = A.p, n = e.up ? 7 : 5; e.dir = p.facing; e.x = p.cx; e.y = p.feet; e.s = e.up ? 1.2 : 1;
      for (let i = 0; i < n; i++) {
        let x = p.cx - e.dir * (26 + ((i * 37) % 46)); if (A.solid(x, p.y + 8)) x = p.cx;
        A.spawn(e, TRIKE, { n: i, x, y: p.feet, delay: i * 0.14, s: e.s * (0.88 + ((i * 7) % 5) * 0.06), lane: [0, 3, -1, 4, 1, 5, 2][i], top: 300 + ((i * 53) % 60) });
      }
      A.sfx('rumble', { dur: 1.9 }); A.sfx('rockWarn', { minGap: 0.2 }); A.shake(3, 1.2);
    },
    draw(e, ctx, ox, oy) {
      const k = H.k(e), x = e.x + ox, y = e.y + oy;
      ctx.globalAlpha = 1 - k; for (let i = 0; i < 2; i++) V.ring(ctx, x, y - 1, 8 + ((k + i * 0.4) % 1) * 46, AMBER[3 + i], 1, 0.2); ctx.globalAlpha = 1;
      V.light(x, y - 2, 36, AGLOW, 0.5 * (1 - k));
    },
  };

  // ------------------------------------------------------------------ The Dig
  const JAW = { w: 66, h: 22, hx: 4, hy: 9 };
  /** The skull, its jaws `open` (0 shut .. 1 wide), its hinge at (x, y), looking along ang (flip: mirrored). */
  function drawRex(ctx, x, y, ang, open, sc, flip) {
    const sm = ctx.imageSmoothingEnabled, top = ang - open * 0.42, jaw = ang + open * 0.55;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(y)); ctx.scale(flip ? -sc : sc, sc);
    V.put(ctx, rexJaw(), 0, 0, { ax: JAW.hx / JAW.w, ay: JAW.hy / JAW.h, ang: jaw || 1e-6 });
    V.put(ctx, rexTop(), 0, 0, { ax: REX.hx / REX.w, ay: REX.hy / REX.h, ang: top || 1e-6 });
    ctx.rotate(top); V.disc(ctx, 26 - REX.hx, 14 - REX.hy, 2.6, AMBER[3]); V.disc(ctx, 26.5 - REX.hx, 13.5 - REX.hy, 1.2, AMBER[5]);   // somebody's home
    ctx.restore(); ctx.imageSmoothingEnabled = sm;
    const ex = 26 - REX.hx, ey = 14 - REX.hy, c = Math.cos(top), s = Math.sin(top); V.light(x + (flip ? -1 : 1) * (ex * c - ey * s) * sc, y + (ex * s + ey * c) * sc, 16 * sc, AGLOW, 0.8);
  }
  const REXBITE = {
    life: 1.6, UP: 0.2, BITE: 0.46, DOWN: 1.12, SC: 1.2,
    spawn(e, g, A) { e.gy = A.ground(e.x, e.y); if (e.gy - e.y > 70) e.gy = H.floor(A, e.x); A.sfx('rumble', { dur: 0.6 }); A.sfx('skullRattle', { minGap: 0.2 }); },
    /** [how high its hinge is above the floor, how open, how it leans] */
    at(t) {
      const R = REXBITE, up = 1 - Math.pow(1 - U.clamp((t - R.UP) / 0.16, 0, 1), 3), dn = U.clamp((t - R.DOWN) / 0.4, 0, 1);
      return [U.lerp(-96, 12, up) - dn * dn * 120 + (t > R.BITE ? 8 : 0), t < R.BITE - 0.06 ? Math.min(1, up * 1.1) : t < R.DOWN - 0.12 ? Math.max(0, 1 - (t - R.BITE + 0.06) / 0.06) : ease(R.DOWN - 0.12, R.DOWN, t) * 0.7, t > R.BITE + 0.08 && t < R.DOWN ? Math.sin((t - R.BITE) * 30) * 0.2 : 0];
    },
    update(e, dt, g, A) {
      const t = e.t, R = REXBITE, tg = e.tg && !e.tg.dead ? e.tg : null, [h, , lean] = R.at(t);
      if (t < R.UP) { if (tg) e.x = A.center(tg).x; if (Math.random() < dt * 60) { agrit(A, e.x + A.rnd(-22, 22), e.gy, 1); abits(A, e.x + A.rnd(-20, 20), e.gy - 2, 1, { speed: [40, 140] }); } return; }
      if (!e.go) { e.go = true; A.shake(7, 0.3); A.sfx('crash'); achunks(A, e, e.x, e.gy - 4, 8, 240); agrit(A, e.x, e.gy, 16, { speed: [50, 190] }); abits(A, e.x, e.gy - 3, 10); A.fx.decal(PIT, e.x, e.gy, { w: 46, life: 4 }); }
      if (tg && t < R.DOWN) grip(A, tg, e.x + Math.sin(lean) * 44, e.gy - h - 42, 24, dt);
      if (t > R.BITE && !e.bit) {   // CRUNCH
        e.bit = true; e.y = e.gy - 44; A.hitR(e, e.x, e.gy - 44, 34, { mult: 1, kb: 0.2 });
        if (tg && !e.hit.has(tg.uid)) { e.hit.add(tg.uid); A.damage(e, tg, 1, 0.2); }
        A.shake(11, 0.4); if (A.g.impact) A.g.impact(0.06); A.sfx('vampireBite'); A.sfx('boneCollapse'); A.sfx('boom', { minGap: 0.1 }); A.fx.flash('#ffe08a', 0.3, 0.14); A.fx.ripple(e.x, e.gy - 46, 90, 0.4, 1.8);
        glints(A, e.x, e.gy - 46, 18, { speed: [90, 280] }); A.fx.burst('debris', e.x, e.gy - 46, 8, { speed: [70, 200], col: [BONE[3], BONE[4]], size: [1, 2], grav: 420, life: [0.5, 1] });
      }
      if (e.bit && tg && t < R.DOWN) { e.ct = (e.ct || 0.16) - dt; if (e.ct <= 0) { e.ct = 0.17; A.damage(e, tg, 0.14, 0); A.sfx('boneStep', { minGap: 0.05 }); const c = A.center(tg); abits(A, c.x, c.y, 3, { spread: 6.28 }); } }   // and shake them about
      if (t > R.DOWN && !e.off) { e.off = true; if (tg) { H.launch(tg, 260); if (!tg.immovable) tg.vx = e.dir * 120; } A.sfx('rumble', { dur: 0.4 }); agrit(A, e.x, e.gy, 10); }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, R = REXBITE, x = e.x + ox, gy = e.gy + oy;
      if (t < R.UP) {
        const q = t / R.UP; V.light(x, gy - 4, 46, AGLOW, 0.3 + q * 0.6); for (const d of [-1, 1]) fissure(ctx, x, gy, x + d * 34 * q, gy + 1, 61 + d, 1, 3, AMBER[3]);
        for (let i = 0; i < 8; i++) V.px(ctx, x + (V.hash(i, 2) - 0.5) * 46, gy - 2 - V.hash(i, Math.floor(t * 60)) * 9 * q, 3, 2, BASALT[2 + (i % 3)]);
        return;
      }
      const [h, open, lean] = R.at(t), hy = gy - h, flip = e.dir < 0;
      ctx.save(); ctx.beginPath(); ctx.rect(x - 160, gy - 260, 320, 261); ctx.clip();
      for (let i = 0; i < 9; i++) { const y = hy + 10 + i * 9; if (y > gy + 12) break; V.put(ctx, vert(i), x - Math.sin(lean) * i * 4, y, { ang: lean * 0.5 || 1e-6, sc: R.SC * (1 - i * 0.03) }); }
      drawRex(ctx, x, hy, -Math.PI / 2 + lean * (flip ? -1 : 1), open, R.SC, flip);
      ctx.restore();
      if (e.bit && t < R.BITE + 0.2) { const k = (t - R.BITE) / 0.2; ctx.globalAlpha = 1 - k; V.ring(ctx, x, gy - 46, 20 + k * 44, AMBER[5], 2); ctx.globalAlpha = 1; V.light(x, gy - 46, 80, AGLOW, 0.8 * (1 - k)); }
    },
  };

  // --------------------------------------------------------- Continental Ruin
  /** The land again, small (it turns over your hands while you charge). */
  const mini = () => V.pic('eamini', 110, 55, (c) => { c.imageSmoothingEnabled = true; c.drawImage(continent(), 0, 0, 110, 55); });
  /** The three pieces it breaks into, with ragged edges. */
  const SLICE = 100;
  const slice = (i) => V.pic('easlice' + i, SLICE + 16, LAND[1], (c) => {
    const L = continent(), jag = (k, y) => (k === 0 ? -8 : k === 3 ? LAND[0] + 8 : k * SLICE + Math.round((V.hash(y >> 2, k) - 0.5) * 12 + Math.sin(y * 0.2 + k) * 3));
    for (let y = 0; y < LAND[1]; y++) { const a = Math.max(0, jag(i, y)), b = Math.min(LAND[0], jag(i + 1, y)); if (b > a) c.drawImage(L, a, y, b - a, 1, a - i * SLICE + 8, y, b - a, 1); }
  });
  /** Other pieces of the world, coming loose in the distance. */
  const isle = (i) => V.crag('eaisle' + i, 34 + (i * 17) % 40, 22 + (i * 11) % 20, { R: ['#120a12', '#2a141c', '#4a2420', '#74381e'], seed: 381 + i, n: 9, P: [0, 0.14, 0.2, 0, 0.62, 0.08, 1, 0.02, 0.9, 0.36, 0.68, 0.6, 0.52, 1, 0.36, 0.66, 0.12, 0.44] });

  const DUSK = ['#160c1c', '#26121f', '#431a20', '#6e2c18', '#9c4614', '#c86a1a'], DUSKH = 240;
  /** The evening, w px wide: its foot is the horizon. */
  const dusk = (w) => V.pic('eadusk' + w, w, DUSKH, (c) => {
    const n = DUSK.length;
    for (let i = 0; i < n; i++) { const y0 = i * 40; V.px(c, 0, y0, w, 40, DUSK[i]); if (i) for (let j = 0; j < 3; j++) { c.fillStyle = DUSK[i]; for (let x = (j * 2) % 4; x < w; x += 4) c.fillRect(x, y0 - 2 - j * 2, 2, 1); } }
  });
  /** The ground cut open, so you can see what's in it: old layers, shells, bones, amber. */
  const cut = (w) => V.pic('eacut' + w, w, 130, (c, W0, H0) => {
    V.px(c, 0, 0, W0, H0, '#140a12');
    for (let i = 0; i < 7; i++) { c.fillStyle = ['#241318', '#34201c', '#1e1018', '#40281c', '#281620', '#180c14', '#2c1a1c'][i]; for (let x = 0; x < W0; x += 2) { const y = 6 + i * 17 + Math.sin(x * 0.021 + i * 1.3) * 4 + Math.sin(x * 0.07 + i) * 1.6; c.fillRect(x, Math.round(y), 2, 9 - (i % 3) * 2); } }
    for (let i = 0; i < 14; i++) {
      const x = (i * 97 + 30) % W0, y = 14 + (i * 41) % 100;
      if (i % 3 === 0) for (let q = 0; q < 1; q += 0.04) V.px(c, x + Math.cos(q * 13) * 6 * q, y + Math.sin(q * 13) * 6 * q, 1, 1, '#8a7a5a');
      else if (i % 3 === 1) { V.line(c, x, y, x + 13, y + 3, '#8a7a5a', 2); V.disc(c, x, y, 2, '#a89470'); V.disc(c, x + 13, y + 3, 2, '#a89470'); } else V.put(c, gem(i % 8, 7, 13), x, y, { ang: i });
    }
    V.px(c, 0, 0, W0, 1, '#c86a1a'); V.px(c, 0, 1, W0, 1, '#4a2420');
  });

  /** Behind it all: an amber evening, a huge striped sun, and the ground cut open. */
  const R_SKY = {
    life: 6.4, layer: 'back',
    draw(e, ctx, ox, oy) {
      const t = e.t, f = U.clamp(Math.min(t / 0.45, (e.life - t) / 0.6), 0, 1), W0 = ctx.canvas.width, H0 = ctx.canvas.height, gy = Math.round(e.fy + oy), x = e.cx + ox, R = RUIN;
      ctx.globalAlpha = 0.97 * f; if (gy > DUSKH) V.px(ctx, 0, 0, W0, gy - DUSKH, DUSK[0]); ctx.drawImage(dusk(W0), 0, gy - DUSKH);
      // the sun, as old as everything else here: bands of it are missing
      const sr = 80, sy = gy - 50 + (1 - Math.min(1, t / 0.9)) * 40, broke = t > R.HIT + 0.12, SUN = broke ? ['#f08a3a', '#d8582a', '#b03a22', '#862a1e'] : ['#fff0b8', '#ffd870', '#ffb23c', '#f08a24'];
      for (let yy = -sr; yy <= sr; yy++) {
        const y = Math.round(sy + yy); if (y >= gy) break;
        if (yy > -26 && (yy + 26) % 12 < 2 + (yy + 26) * 0.05) continue;
        const w = Math.sqrt(sr * sr - yy * yy); V.px(ctx, x - w, y, w * 2, 1, SUN[yy < -46 ? 0 : yy < -14 ? 1 : yy < 16 ? 2 : 3]);
      }
      ctx.globalAlpha = f;
      if (t > R.HIT) { const k = U.clamp((t - R.HIT) / 0.2, 0, 1); V.bolt(ctx, V.boltPath(x - 14, sy - sr - 2, x + 12, gy, 77, 0.3, 4).slice(0, 4 + 2 * Math.floor(k * 15)), ['#26121f', '#26121f', '#431a20'], 3, 0); }   // (that broke the sun)
      // loose land, rising... and falling again when the big piece does
      for (let i = 0; i < 9; i++) {
        const d = i % 2 ? 1 : -1, ix = x + d * (58 + ((i * 61) % 190)), v = 26 + (i * 19) % 34, up = Math.min(t - 0.4 - i * 0.05, R.FALL - 0.4) * v * 1.1, dn = Math.max(0, t - R.FALL); if (up <= 0) continue;
        const iy = gy + 22 - up + dn * dn * 330; if (iy < gy + 24) V.put(ctx, isle(i), ix, iy + Math.sin(t * 1.3 + i) * 2, { flip: d < 0 });
      }
      // a row of hills, and the ground under your feet cut open
      ctx.fillStyle = '#26101a'; for (let xx = 0; xx < W0; xx++) { const q = xx + e.cx * 0.1, h = 9 + Math.abs(((q * 0.7) % 70) - 35) * 0.42 + Math.abs(((q * 2.1) % 26) - 13) * 0.4; ctx.fillRect(xx, Math.round(gy - h), 1, Math.round(h) + 1); }
      if (H0 - gy > 130) V.px(ctx, 0, gy + 130, W0, H0 - gy - 130, '#140a12'); ctx.drawImage(cut(W0), 0, gy);
      ctx.globalAlpha = 0.55 * f; V.put(ctx, buried(), x - 130, gy + 52, {}); ctx.globalAlpha = f;   // (yes, it's down there. It's always down there)
      for (let i = 0; i < 34; i++) { const q = (t * (0.2 + (i % 4) * 0.08) + i * 0.137) % 1; ctx.globalAlpha = f * (1 - q) * 0.8; V.px(ctx, (i * 71 + Math.sin(t * 1.4 + i) * 12) % W0, gy - q * 190, 1 + (i % 2), 1 + (i % 2), AMBER[3 + (i % 2)]); }
      ctx.globalAlpha = 1; V.light(x, sy, 120, '#ff9a30', (broke ? 0.12 : 0.32) * f);
    },
  };
  /** The land itself, behind everybody (they're standing on it). */
  const R_LAND = {
    life: 6.4, layer: 'back',
    draw(e, ctx, ox, oy) {
      const t = e.t, R = RUIN, x = e.cx + ox, gy = Math.round(e.fy + oy), [h] = R.at(t);
      if (t < R.GROW || t > R.FLIP + 0.16) return;
      const j = t < R.UP ? Math.sin(t * 70) * 1 : t < R.TOP ? Math.sin(t * 54) * 0.8 : 0;
      ctx.save(); ctx.beginPath(); ctx.rect(0, -60, ctx.canvas.width, gy + 61); ctx.clip();
      if (h > 4) {   // light coming up out of the hole
        const a = Math.min(1, h / 60) * (t < R.FLIP ? 1 : 0.5);
        for (let i = -9; i <= 9; i++) { const w = 5 + V.hash(i + 20, 1) * 9, top = gy - h + 30; ctx.globalAlpha = a * (0.1 + 0.1 * V.hash(i + 20, Math.floor(t * 12))); V.px(ctx, x + i * 15 - w / 2, top, w, gy - top, AMBER[4]); }
        ctx.globalAlpha = 1;
      }
      const [, ang] = R.at(t); V.put(ctx, continent(), x + j, gy - h, { ay: 70 / LAND[1], ang: ang * e.d || 1e-6 });
      ctx.restore();
      if (h > 4) { V.light(x, gy - 2, 130, AGLOW, 0.5); for (const i of [-1, 1]) V.light(x + i * 90, gy - 2, 80, AGLOW, 0.4); }
    },
  };
  const RUIN = {
    life: 6.4, GROW: 0.3, UP: 0.95, TOP: 2.2, FLIP: 2.65, FALL: 3.42, HIT: 3.7, H: 112, PILLAR: [0.3, 0.5, 0.72],
    /** Where the land is at time t: [its grass, above the floor (px), how far it has turned over]. */
    at(t) {
      const R = RUIN;
      if (t < R.UP) return [U.lerp(-74, 0, ease(R.GROW, R.UP, t)), 0];
      if (t < R.FLIP) return [R.H * ease(R.UP, R.TOP, t) + (t > R.TOP ? Math.sin((t - R.TOP) * 7) * 1.5 : 0), 0];
      if (t < R.FALL) { const q = ease(R.FLIP, R.FALL, t); return [R.H + Math.sin(q * Math.PI) * 26, q * Math.PI]; }
      const q = U.clamp((t - R.FALL) / (R.HIT - R.FALL), 0, 1); return [U.lerp(R.H, 2, q * q * q), Math.PI];
    },
    spawn(e, g, A) {
      const p = A.p, t = A.near(p.cx, p.y, 240), d = t ? (A.center(t).x >= p.cx ? 1 : -1) : p.facing; e.d = d; e.dir = d;
      let off = 168; while (off > 70 && A.solid(p.cx + d * (off + 30), p.feet - 26)) off -= 14;
      e.cx = p.cx + d * off; e.fy = A.ground(p.cx, p.y + 4); e.n = 0; e.pil = 0;
      A.spawn(e, R_SKY, { cx: e.cx, fy: e.fy }); A.spawn(e, R_LAND, { cx: e.cx, fy: e.fy, d });
      A.sfx('rumble', { dur: 4 }); A.sfx('floorCrack');
    },
    update(e, dt, g, A) {
      const t = e.t, R = RUIN, p = A.p, [h] = R.at(t), x = e.cx, fy = e.fy;
      if (g.camera && !g.camera.focus && t < 5.6) g.camera.look = U.approach(g.camera.look, e.d * 104, 3.2, dt);   // look along at it (the camera drifts back by itself)
      if (t < R.UP) {   // everybody on board
        for (const o of A.targets()) { const c = A.center(o), dx = x - c.x; if (Math.abs(dx) < 330 && Math.abs(dx) > 92) H.shove(A, o, Math.sign(dx) * Math.min(Math.abs(dx) - 92, 340 * dt), 0); if (!o.immovable) o.vx = 0; }
        A.shake(1.6, 0.05); if (Math.random() < dt * 50) agrit(A, x + A.rnd(-150, 150), fy, 1);
      }
      if (t > R.UP && !e.cut) {   // and it comes loose
        e.cut = true; e.x = x; A.shake(9, 0.5); A.sfx('crash'); A.sfx('landSlam'); A.sfx('gateBoom'); A.fx.flash('#ffe08a', 0.4, 0.2);
        for (const o of H.nearby(A, x, fy - 20, 200)) A.damage(e, o.t, 1.1, 0);
        for (const d of [-1, 1]) { achunks(A, e, x + d * 146, fy - 4, 8, 260); agrit(A, x + d * 146, fy, 20, { speed: [60, 220] }); glints(A, x + d * 146, fy - 6, 10); }
      }
      if (t > R.UP && t < R.FLIP + 0.12) {   // going up
        for (const o of A.targets()) {
          if (o.immovable || o.tutorial) continue; const c = A.center(o); if (Math.abs(c.x - x) > 146 || c.y < fy - h - 90) continue;
          const b = o.box, dy = fy - h - (b.y + b.h); H.shove(A, o, 0, U.clamp(dy, -400 * dt, 400 * dt)); o.vx = 0; o.vy = 0; o.onGround = true;
        }
        if (t < R.TOP) { A.shake(2.2, 0.05); if (Math.random() < dt * 70) abits(A, x + A.rnd(-130, 130), fy - h + A.rnd(20, 60), 1, { speed: [5, 30], angle: 1.57, size: [1, 3] }); if (Math.random() < dt * 30) agrit(A, x + A.rnd(-150, 150), fy, 1); }
        if (Math.random() < dt * 60) A.fx.emit('drop', x + 72 + A.rnd(-2, 2), fy - h + 60, { vx: A.rnd(-8, 8), vy: 60, col: '#c8ecff', size: 1, grav: 300, life: 0.6 });
        e.tk = (e.tk || 0.3) - dt; if (e.tk <= 0 && t < R.TOP) { e.tk = 0.34; for (const o of H.nearby(A, x, fy - h - 10, 190)) A.damage(e, o.t, 0.3, 0); A.sfx('rockClack', { minGap: 0.05 }); }
      }
      if (t > R.TOP && !e.hush) { e.hush = true; A.sfx('wind'); A.sfx('hover'); }   // quite a view
      if (t > R.FLIP && !e.turn) { e.turn = true; A.sfx('gateBoom'); A.sfx('whoosh'); A.sfx('rockWarn'); A.shake(4, 0.4); }
      if (t > R.FALL && !e.drop) { e.drop = true; A.sfx('rockWhoosh'); A.sfx('whoosh'); }
      if (t > R.HIT && !e.hitIt) {
        e.hitIt = true; e.x = x;
        for (const o of H.nearby(A, x, fy - 30, 340)) { A.damage(e, o.t, 5.2, 1.6); H.launch(o.t, 240); }
        A.shake(17, 1); A.fx.flash('#ffe8b0', 0.85, 0.4); if (A.g.impact) A.g.impact(0.1); A.fx.ripple(x, fy - 10, 300, 0.9, 3); A.fx.focus(x, fy - 40, 0.5, AMBER[4]);
        A.sfx('boom'); A.sfx('crash'); A.sfx('landSlam'); A.sfx('shockwave'); A.sfx('floorCrack');
        for (let i = -3; i <= 3; i++) { achunks(A, e, x + i * 46, fy - 10, 4, 360); agrit(A, x + i * 46, fy, 10, { speed: [90, 320], size: [2, 6], grow: 9, life: [0.5, 1.1] }); abits(A, x + i * 46, fy - 6, 8, { speed: [120, 380] }); }
        for (const d of [-1, 1]) agrit(A, x + d * 150, fy, 24, { angle: d > 0 ? -0.25 : Math.PI + 0.25, spread: 0.7, speed: [120, 380], size: [3, 6], grow: 9, life: [0.5, 1.1] });
        A.fx.burst('leaf', x, fy - 20, 30, { speed: [60, 260], col: MOSS, size: 2, life: [0.9, 1.8], jitter: 120 }); A.fx.decal('crack', x, fy, { w: 340, life: 5, col: '#0a080e', glow: AGLOW });
      }
      while (e.pil < 3 && t > R.HIT + R.PILLAR[e.pil]) {   // and the light gets out
        const i = e.pil++, px = x + [-62, 58, 0][i]; e.x = px;
        for (const o of H.nearby(A, px, fy - 40, i === 2 ? 210 : 110)) { A.damage(e, o.t, i === 2 ? 1.6 : 0.9, 0.4); H.launch(o.t, 340); }
        A.shake(i === 2 ? 12 : 8, 0.4); A.sfx('crystal'); A.sfx('lightShatter', { minGap: 0.05 }); A.sfx('boom', { minGap: 0.05 }); glints(A, px, fy - 50, 24, { speed: [120, 380] }); achunks(A, e, px, fy - 40, 5, 300); A.fx.ripple(px, fy - 40, 120, 0.4, 1.6);
      }
      if (t > 5.35 && !e.gone) {
        e.gone = true; A.sfx('crash', { minGap: 0.1 }); A.sfx('shardBurst'); A.shake(6, 0.5);
        for (let i = 0; i < 20; i++) A.spawn(e, CHUNK, { x: x + A.rnd(-130, 130), y: fy - A.rnd(6, 70), vx: A.rnd(-90, 90), vy: A.rnd(-140, 0), i: i % 4, size: i % 3 ? 2 : 1, pics: astone, life: A.rnd(0.8, 1), dmg: 0 });
        for (const q of [-62, 0, 58]) glints(A, x + q, fy - 60, 16, { speed: [60, 260], jitter: 20 }); agrit(A, x, fy - 20, 30, { spread: 6.28, speed: [40, 200], size: [3, 6], grow: 9, jitter: 110 });
      }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, R = RUIN, x = e.cx + ox, gy = Math.round(e.fy + oy), [h, ang] = R.at(t);
      if (t < R.UP + 0.2) {   // the line round it
        const q = U.clamp(t / 0.35, 0, 1), f = U.clamp((R.UP + 0.2 - t) / 0.2, 0, 1), L = 150 * (1 - (1 - q) * (1 - q));
        ctx.globalAlpha = f; V.px(ctx, x - L, gy - 1, L * 2, 2, AMBER[5]); V.px(ctx, x - L, gy + 1, L * 2, 1, AMBER[3]); for (const d of [-1, 1]) { V.px(ctx, x + d * L - 2, gy - 14 - Math.sin(t * 40) * 4, 4, 15, AMBER[4]); V.light(x + d * L, gy - 4, 30, AGLOW, 0.9 * f); } ctx.globalAlpha = 1;
      }
      if (t > R.FLIP + 0.16 && t < R.HIT) {   // over it goes, and down (in front of them now)
        const q = U.clamp((t - R.FALL) / (R.HIT - R.FALL), 0, 1); ctx.globalAlpha = 0.5 * U.clamp((t - R.FLIP) / 0.5, 0, 1); V.ellipse(ctx, x, gy, 90 + q * 60, 3 + q * 2, '#000000'); ctx.globalAlpha = 1;
        ctx.save(); ctx.beginPath(); ctx.rect(0, -300, ctx.canvas.width, gy + 301); ctx.clip();
        if (q > 0.1) for (let i = 1; i < 4; i++) { ctx.globalAlpha = 0.16; V.put(ctx, continent(), x, gy - h - i * 16 * q, { ay: 70 / LAND[1], ang: ang * e.d }); }
        ctx.globalAlpha = 1; V.put(ctx, continent(), x, gy - h, { ay: 70 / LAND[1], ang: ang * e.d || 1e-6 }); ctx.restore();
        if (q > 0) for (let i = 0; i < 14; i++) V.px(ctx, x + (V.hash(i, 3) - 0.5) * 290, gy - h - 80 - V.hash(i, 5) * 40, 2, 26 + V.hash(i, 6) * 30, i % 3 ? '#4e4452' : AMBER[4]);
        V.light(x, gy - h - 30, 120, AGLOW, 0.3);
      }
      if (t > R.HIT) {   // what's left of it: upside down, in three pieces, with crystals coming through
        const u = t - R.HIT, b = Math.min(1, u / 0.12), k = 1 - Math.pow(1 - b, 2), f = U.clamp((5.5 - t) / 0.25, 0, 1), pop = Math.max(0, Math.sin(Math.min(1, u / 0.3) * Math.PI)) * 9;
        ctx.save(); ctx.beginPath(); ctx.rect(0, -300, ctx.canvas.width, gy + 301); ctx.clip();
        for (const [i, d] of [[0, 1], [2, -1], [1, 0]]) { const P = R.PILLAR[d === 0 ? 2 : d < 0 ? 0 : 1], lift = u > P ? Math.max(0, 1 - (u - P) / 0.3) * 8 : 0; ctx.globalAlpha = f; V.put(ctx, slice(i), x + d * e.d * e.d * (SLICE + k * 9), gy + 2 + (d ? 4 : 0) - pop - lift, { ay: 70 / LAND[1], ang: Math.PI + d * k * 0.1 }); }
        ctx.globalAlpha = 1; ctx.restore();
        for (let i = 0; i < 3; i++) {   // amber, forty storeys of it
          const q = u - R.PILLAR[i]; if (q <= 0 || f <= 0) continue;
          const px = x + [-62, 58, 0][i], g0 = q < 0.09 ? Math.pow(q / 0.09, 0.6) * 1.06 : q < 0.16 ? 1.06 - ((q - 0.09) / 0.07) * 0.06 : 1, w = i === 2 ? 34 : 25, hh = i === 2 ? 150 : 112, sh = Math.max(0, 1 - q / 0.45);
          if (sh > 0) { const ww = (i === 2 ? 26 : 17) * sh; ctx.globalAlpha = 0.35 * sh; V.px(ctx, px - ww * 1.6, 0, ww * 3.2, gy, AMBER[3]); ctx.globalAlpha = 0.75 * sh; V.px(ctx, px - ww, 0, ww * 2, gy, AMBER[4]); ctx.globalAlpha = sh; V.px(ctx, px - ww * 0.45, 0, ww * 0.9, gy, '#ffffff'); ctx.globalAlpha = 1; }
          ctx.globalAlpha = f; cluster(ctx, px, gy, i, w, hh, g0, i % 2 ? -1 : 1); ctx.globalAlpha = 1; V.light(px, gy - hh * 0.5, hh * 0.9, AGLOW, 0.04 + 0.5 * sh);
        }
        if (u < 0.8) { const q = u / 0.8; ctx.globalAlpha = 1 - q; V.ring(ctx, x, gy - 2, 60 + q * 240, AMBER[5], 4, 0.14); V.ring(ctx, x, gy - 2, 40 + q * 180, AMBER[3], 3, 0.14); ctx.globalAlpha = 1; }
      }
    },
  };

  // ------------------------------------------------------------ odds and ends
  /** A basalt column that comes up to meet your foot. */
  const COLUMN = {
    life: 0.8, noGlow: true,
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, h = k < 0.12 ? Math.pow(k / 0.12, 0.5) : k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
      rise(ctx, V.crag('eacol' + e.i, 10, 13, { R: BASALT, seed: 361 + e.i, n: 3, veins: VEIN, vn: 1, P: [0.16, 0.12, 0.5, 0, 0.86, 0.12, 1, 1, 0, 1] }), e.x + ox, e.y + oy + 1, h * (0.45 + e.i * 0.12));
    },
  };
  const DIG = 8;   // how many hits it takes to get down there
  const hump = () => V.crag('eahump', 46, 18, { R: BASALT, seed: 371, n: 9, veins: VEIN, vn: 2, P: [0, 1, 0.1, 0.6, 0.26, 0.3, 0.44, 0.06, 0.64, 0, 0.84, 0.3, 0.95, 0.66, 1, 1] });

  // ---------------------------------------------------------------- the awakened kit
  AW.earth = {
    color: '#e0a040', up: '#ffe8a0', status: 'shatter', fx: 'pebbles', crisp: true, ramp: AMBER,
    block: ['Bedrock Bastion', 'wall'],
    icons: ['golem', 'mountain', 'boulderRoll', 'faultJaws', 'stampede'],
    glyphs: { stampede: '.......oo/.##...oo./####.oo.o/#######oo/###k####./#########/.#######x/..#####x./..#...#..' },
    look: {
      back(ctx, F) {   // amber, growing out of your back
        const c = F.at('chest'), d = F.d;
        V.put(ctx, gem(2, 5, 10), c.x - d * 2, c.y + 5, { ay: 1, ang: -d * 1.45 }); V.put(ctx, gem(1, 6, 13), c.x - d * 2, c.y + 2, { ay: 1, ang: -d * 1.0 }); V.put(ctx, gem(0, 7, 15), c.x - d * 2, c.y - 1, { ay: 1, ang: -d * 0.58 });
        V.light(c.x - d * 10, c.y - 3, 11, AGLOW, 0.3 + 0.08 * Math.sin(F.t * 3));
      },
      fx(ctx, F) {   // light in the cracks of you
        const ey = F.at('eye'), ch = F.at('cheek'), hf = F.at('handF'), hb = F.at('handB'), d = F.d;
        V.px(ctx, ey.x, ey.y, 1, 1, AMBER[3]); V.light(ey.x + d, ey.y, 3, AGLOW, 0.35);
        V.px(ctx, ch.x, ch.y, 1, 1, AMBER[3]); V.px(ctx, ch.x - d, ch.y + 1, 1, 1, AMBER[2]);
        for (const q of [hf, hb]) { V.px(ctx, q.x - 1, q.y - 1, 3, 3, BASALT[2]); V.px(ctx, q.x - 1, q.y - 1, 2, 1, BASALT[4]); V.px(ctx, q.x, q.y, 1, 1, AMBER[4]); V.light(q.x, q.y, 4, AGLOW, 0.2); }   // stone fists
      },
    },
    idle: {
      pose: OLD.idle ? OLD.idle.pose : (t) => W.IDLE.crossed(t, { lean: 0 }),
      fx(ctx, F) {   // the stones round your feet can't keep still
        for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, x = F.x + d * (12 + (i >> 1) * 8), q = Math.sin(F.t * 1.5 + i * 1.7), y = F.ground - 6 - (i >> 1) * 2 - q * 2.5; V.ellipse(ctx, x, F.ground, 3 - q * 0.6, 1, BASALT[0]); V.put(ctx, astone(i, 0), x, y, { ang: Math.sin(F.t * 0.8 + i) * 0.4 || 1e-6 }); V.light(x, F.ground - 2, 7, AGLOW, 0.22 + 0.1 * q); }
      },
    },
    run: {
      pose: OLD.run ? OLD.run.pose : (ph) => W.RUN.sprint(ph),
      step(A, p) { if (W.footfall(p) && p.onGround) { W.emit(A, COLUMN, { x: p.cx - p.facing * 2, y: p.feet, i: (Math.random() * 3) | 0 }); agrit(A, p.cx - p.facing * 4, p.feet, 2, { speed: [15, 60] }); } },
    },
    dash: {
      name: 'Landslide Rush', dmg: 14, life: 1.3,
      update(e, dt, g, A) {
        const p = A.p;
        if (H.dashing(e, A)) {
          p.vanishT = 0.05; const q = H.end(e);
          if (!e.go) { e.go = true; e.n = 0; e.lx = q.x; A.sfx('rumble', { dur: 0.3 }); A.sfx('rockWhoosh'); agrit(A, p.cx, p.feet, 10); achunks(A, e, p.cx, p.feet - 4, 3, 150); }
          H.dashBody(e, A, { kb: 0.9, onHit: (t) => { H.launch(t, 260); A.sfx('thud', { minGap: 0.04 }); } });
          if (Math.abs(q.x - e.lx) > 22) { e.lx = q.x; const i = e.n++ % 3, x = q.x - p.facing * 14; A.spawn(e, SPIRE, { bx: x, gy: A.ground(x, q.f - 8), i, w: 9 + i * 2, h: 19 + i * 8, delay: 0.1, hold: 0.45, mult: 0.4, pop: 170 }); }
          if (Math.random() < 0.8) agrit(A, p.cx - p.facing * 12, p.feet, 1); if (Math.random() < 0.6) abits(A, p.cx - p.facing * 8, p.feet - 3, 1);
          return;
        }
        if (!e.done) {
          e.done = true; const q = H.end(e); e.hit.clear(); A.hitR(e, q.x, q.y + 4, 34, { mult: 0.9, kb: 1, onHit: (t) => H.launch(t, 240) });
          A.shake(5, 0.2); A.sfx('crash', { minGap: 0.08 }); achunks(A, e, q.x, q.y + 4, 8, 210); agrit(A, q.x, q.f, 10); glints(A, q.x, q.y, 9);
        }
      },
      draw(e, ctx, ox, oy) {   // a heap of rocks in a hurry, and the furrow behind it
        if (!e.pts) return;
        const a = e.pts[0], q = H.end(e), x = q.x + ox, f = q.f + oy, d = e.dir, fd = Math.max(0, 1 - H.since(e) / 0.8), L = Math.abs(q.x - a.x);
        ctx.globalAlpha = fd; V.px(ctx, Math.min(a.x, q.x) + ox, a.f + oy - 1, L, 2, BASALT[0]); for (let i = 0; i < L; i += 5) V.px(ctx, Math.min(a.x, q.x) + ox + i, a.f + oy - 1 + (V.hash(i, 3) > 0.5 ? 1 : 0), 3, 1, AMBER[3 + (i % 2)]); ctx.globalAlpha = 1;
        V.light((a.x + q.x) / 2 + ox, a.f + oy - 2, L * 0.5 + 10, AGLOW, 0.4 * fd);
        if (e.over) return;
        rise(ctx, hump(), x, f + 1, 1, d < 0);
        for (let i = 0; i < 7; i++) { const an = e.t * 14 * d + i * 0.9, up = Math.abs(Math.sin(an)); V.put(ctx, astone(i, 1 + (i % 2)), x + Math.cos(an) * 17, f - 8 - up * 13, { ang: an }); }
        for (let i = 0; i < 3; i++) V.put(ctx, gem(i, 6, 12), x - d * (4 + i * 7), f - 12 + i * 3, { ay: 1, ang: -d * (0.5 + i * 0.3) });
        V.light(x - d * 12, f - 4, 24, AGLOW, 0.3);
      },
    },
    guard: {
      name: 'Bedrock Bastion', sound: 'thud',
      draw(ctx, G) {
        const { x, bot, t, d, up, k } = G, cv = bastion(up), w = cv.width, h = cv.height, j = k < 0.33 ? Math.round(Math.sin(t * 50)) : 0, X = Math.round(x - w / 2) + j, Y = bot - h + 1;
        for (const q of [-1, 1]) V.put(ctx, gem(q > 0 ? 0 : 2, 7, 15), x + q * (w / 2 - 1), bot + 1, { ay: 1, ang: q * 0.5 });
        ctx.drawImage(cv, X, Y);
        const n = k < 0.33 ? 4 : k < 0.66 ? 2 : k < 0.95 ? 1 : 0;   // it cracks as your guard goes, and the light gets out
        for (let i = 0; i < n; i++) { let cx = X + 4 + ((i * 7) % 19), cy = Y + 9 + ((i * 9) % 14); for (let s = 0; s < 7; s++) { const nx = cx + (V.hash(i, s) - 0.5) * 7, ny = cy + 3; V.line(ctx, cx, cy, nx, ny, AMBER[s % 2 ? 4 : 3], 1); cx = nx; cy = ny; } V.light(cx, cy - 8, 10, AGLOW, 0.4); }
        V.light(x, Y + 22, 17, AGLOW, 0.45 + 0.12 * Math.sin(t * 5)); V.light(x + d * 12, Y + 22, 14, AGLOW, 0.2);
      },
      hit(g, x, y, d) {
        V.burst(g, 'debris', x, y, 14, { speed: [80, 230], angle: d > 0 ? 0 : Math.PI, spread: 2.4, col: ['#322c3a', '#4e4452', '#746672'], size: [1, 3], grav: 520, bounce: 0.4, life: [0.5, 1] });
        V.burst(g, 'shard', x, y, 10, { speed: [90, 260], angle: d > 0 ? 0 : Math.PI, spread: 2.2, R: ASPARK, size: [2, 5], life: [0.25, 0.6], grav: 320 });
      },
    },
    m1: TFIST,
    s: [GOLEM, PEAK, ROLL, JAWS, HERD],
    ult: {
      name: 'Continental Ruin', dmg: 26,
      desc: 'Draw a line round a piece of the country: mountains, forest, waterfall, a village (they moved out last week). Lift it into the sky with everybody still on it. Turn it over. Put it back.',
      charge: {
        pose: OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', lift: 0,
        draw(ctx, x, y, k, t) {
          const q = U.clamp(k * 1.25, 0, 1), hy = y - 26 - q * 3 + Math.sin(t * 2.4), M = mini();
          for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, r = (20 + i * 12) * q; fissure(ctx, x, y + 18, x + d * r, y + 18 + (i % 3) * 4, 40 + i, 1, 3, AMBER[3 + (i % 2)]); }   // light in the floor
          V.light(x, y + 17, 40 + q * 40, AGLOW, 0.5 * q);
          const ring = (front) => { for (let i = 0; i < 12; i++) { const a = t * 2.6 + i * 0.524, z = Math.sin(a), r = 18 + q * 22; if (z > 0 !== front) continue; const px = x + Math.cos(a) * r, py = hy + 2 + z * 5; if (i % 3) V.put(ctx, astone(i, 0), px, py, { ang: a * 2 }); else V.put(ctx, gem(i % 8, 5, 9), px, py, { ang: a * 2 }); } };
          ring(false);
          V.put(ctx, M, x, hy, { ay: 0.47, sc: 0.12 + q * 0.5, ang: Math.sin(t * 1.7) * 0.07 || 1e-6 });   // a continent (small, for now)
          ring(true);
          for (let i = 0; i < 12; i++) { const s = (t * 0.9 + i * 0.083) % 1; V.px(ctx, x + (V.hash(i, 2) - 0.5) * 90 * (1 - s * 0.6), y + 17 - s * (52 + q * 10), 2, 2, i % 3 ? BASALT[4] : AMBER[4]); }   // the floor, going up to join it
          V.light(x, hy, 16 + q * 32, AGLOW, 0.14 + 0.14 * q);
        },
      },
      run(A, e0) {
        W.hold(A, OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', 0, 3.9);
        continent(); for (let i = 0; i < 3; i++) slice(i); buried(); dusk(A.g.view.width); cut(A.g.view.width);   // (paint the big pictures now, while the screen is still white)
        A.spawn(e0, RUIN, {});
      },
    },
    hitFx(A, x, y, dmg, e, sp) {
      abits(A, x, y, sp ? 2 : 3 + Math.min(7, Math.round(dmg / 6)), { spread: 6.28 }); glints(A, x, y, sp ? 1 : 3 + Math.min(6, Math.round(dmg / 9)));
      if (!sp) A.spawn(e, A_POW, { x, y, r: 9 + Math.min(12, dmg / 4), dmg: 0 });
    },
    /** Every third awakened punch: a little dust off the ceiling. */
    finish(A, e, x, y) { glints(A, x, y, 5, { speed: [40, 130] }); },
    passive: {
      // THE DIG: every hit digs a little deeper under you. At the bottom there's a skull, and it's hungry
      init(m) { m.dug = 0; m.last = -9; m.pop = 0; m.wait = 0; m.show = 0; },
      onHit(m, A, tg, dmg, e, sp) {
        if (sp || e.fossil || e.isUlt || m.wait > 0 || dmg < 2) return;
        const now = A.g.t || 0, p = A.p; if (now >= m.last && now - m.last < 0.1) return;
        m.last = now; m.dug++; m.pop = 1;
        if (m.dug < DIG) { if (p.onGround) abits(A, p.cx + A.rnd(-8, 8), p.feet - 2, 2, { speed: [40, 120] }); return; }
        m.dug = 0; m.wait = 1.7; const c = A.center(tg);
        A.spawn(e, REXBITE, { tg, x: c.x, y: c.y, dir: c.x >= p.cx ? 1 : -1, dmg: 34 * (1 + 0.06 * ((p.level || 1) - 1)), up: false, fossil: true });
      },
      update(m, A, dt) { m.pop = Math.max(0, m.pop - dt * 5); m.wait = Math.max(0, m.wait - dt); m.show = U.approach(m.show, m.dug > 0 ? 1 : 0, m.dug > 0 ? 6 : 9, dt); },
      back(ctx, F) {   // there it is, under your feet, coming clear
        const m = F.m, p = F.p; if (!p || m.show < 0.03) return;
        const q = Math.min(1, m.dug / DIG), d = F.d, gy = F.A.ground(p.cx, p.feet - 4) + F.oy, x = F.x + (q > 0.7 ? Math.sin(F.t * 50) * (q - 0.7) * 4 : 0), y = gy + 32 + (1 - m.show) * 22 - m.pop * 2;
        ctx.globalAlpha = m.show * (0.1 + 0.5 * q + m.pop * 0.22); V.put(ctx, buried(), x, y, { flip: d < 0 }); ctx.globalAlpha = 1;
        V.light(x - d * 14, y - 12, 10 + q * 8, AGLOW, m.show * (0.15 + q * 0.6)); V.light(x, y, 44, AGLOW, m.show * 0.2 * q);
      },
      hud(ctx, x, y, m, el, t, T) {
        const n = m.dug || 0;
        for (let i = 0; i < DIG; i++) { T.rect(ctx, x + i * 5, y - 1, 4, 5, T.ink); T.rect(ctx, x + i * 5 + 1, y, 2, 3, i < n ? ['#8a4a0a', '#a85a0c', '#c87010', '#e08a18', '#ffb030', '#ffc858', '#ffe08a', '#fffbe0'][i] : '#2a1c10'); }
        if (m.wait > 0.2) ERX.Font.draw(ctx, 'CHOMP!', x + 43, y - 2, { color: Math.floor(t * 10) % 2 ? '#fffbe0' : '#ffb030', outline: T.ink });
        else if (n) ERX.Font.draw(ctx, n >= DIG - 2 ? 'IT\'S AWAKE' : 'THE DIG', x + 43, y - 2, { color: n >= DIG - 2 && Math.floor(t * 8) % 2 ? '#fffbe0' : '#e0a040', outline: T.ink });
      },
    },
  };
})(window.ERX = window.ERX || {});
