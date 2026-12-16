/*
 * ICE: the whole moveset (format: js/data/kits/_kit.js), drawn with the VFX toolkit (js/render/vfx.js).
 * Everything here is CLEAR: cut ice you can see people through (V.ice), real six-armed snowflakes (V.flake), and quiet.
 * Things don't explode in this kit. They stop, and then they break.
 *
 * The mechanic: SHATTER. Chill somebody three times and they freeze solid in a block of ice. Hit the block: it breaks for
 * two and a half times the damage, and the pieces fly into everybody standing near. (If THEY were frozen, they break too.)
 *
 *   M1    Ice Spikes      a hand of icicles, another hand of icicles, then one the size of a tree trunk
 *   M1+   Ice Wheel       a saw blade shaped like a snowflake. It stops to finish what it's cutting
 *   S1    Ice Lotus       a flower comes up round them, shuts, and opens again without them
 *   S2    Blizzard        everybody inside it goes home as a snowman
 *   S3    Snow Globe      put them in a snow globe. Shake it. Drop it
 *   S4    Cold Snap       you snap your fingers and four enormous snowflakes open in the air. You snap them again
 *   S5    Guillotine      two posts, one blade, no appeal
 *   ULT   Absolute Zero   273 K... 150... 40... 3... 0. Then you breathe on it
 *   DASH+ Black Ice       nobody sees it until they're on their back
 *   BLOCK Ice Wall        clear blocks, stacked. There's a goldfish in one of them
 */
(function (ERX) {
  'use strict';

  const K = ERX.Kits, H = ERX.KitHelp, V = ERX.VFX, U = ERX.U;

  // ------------------------------------------------------------------ colours
  // ART-BEGIN
  const ICE = ['#0a1e3a', '#1e4a80', '#4a9ad0', '#8ad4f4', '#d0f4ff', '#ffffff'];      // clear ice
  const DEEP = ['#061226', '#0f2c54', '#1e5a94', '#3f97cf', '#8ad4f4', '#e8fbff'];     // old ice, from further down
  const SNOW = ['#7a98c4', '#b4cdea', '#e2effc', '#ffffff'];
  const PINE = ['#0e2a2e', '#1c4a44', '#2e6e5a'];

  // --------------------------------------------------------------- the pieces
  /** An icicle, pointing right (its thick end is at the left). size 0: one of the little ones you throw, 1: a bigger one. */
  const icicle = (i, size) => V.ice('cle' + (i % 3) + '_' + (size || 0), size ? 34 : 21, size ? 11 : 7, { R: ICE, seed: 20 + (i % 3), n: 4, ax: 0, a: 0.92, band: 0, P: [0, 0.3, 0.14, 0, 0.62, 0.2, 1, 0.5, 0.58, 0.82, 0.12, 1, 0, 0.72] });
  /** The big one: a trunk of ice with spikes growing off it, pointing right. */
  function lance() {
    return V.pic('icelance', 104, 34, (c) => {
      for (const [x, y, w, h, a, s] of [[14, 12, 26, 8, -0.62, 31], [16, 22, 24, 8, 0.6, 32], [38, 13, 24, 7, -0.5, 33], [42, 22, 22, 7, 0.5, 34], [60, 14, 17, 6, -0.42, 35]]) V.put(c, V.ice('lanceb' + s, w, h, { R: ICE, seed: s, n: 3, ax: 0, a: 0.9, band: 0, P: [0, 0.2, 0.4, 0, 1, 0.5, 0.4, 1, 0, 0.8] }), x, y, { ax: 0, ang: a });
      c.drawImage(V.ice('lanceA', 102, 18, { R: ICE, seed: 36, n: 12, ax: 0, a: 0.86, band: 23, P: [0, 0.22, 0.08, 0, 0.5, 0.1, 0.86, 0.3, 1, 0.52, 0.84, 0.72, 0.46, 0.94, 0.07, 1, 0, 0.74] }), 1, 8);
    });
  }
  /** The saw: a snowflake in a ring with teeth. */
  const SAW = 54;
  function saw() {
    return V.pic('icesaw', SAW, SAW, (c, w) => {
      const m = w / 2, r = m - 7;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * V.TAU, b = a + 0.5; V.poly(c, [m + Math.cos(a - 0.1) * (r - 1), m + Math.sin(a - 0.1) * (r - 1), m + Math.cos(b - 0.05) * (r + 6.4), m + Math.sin(b - 0.05) * (r + 6.4), m + Math.cos(b) * (r - 1), m + Math.sin(b) * (r - 1)], ICE[4]); V.line(c, m + Math.cos(a) * r, m + Math.sin(a) * r, m + Math.cos(b - 0.05) * (r + 6), m + Math.sin(b - 0.05) * (r + 6), '#ffffff', 1); }
      c.globalAlpha = 0.5; V.disc(c, m, m, r, ICE[1]); c.globalAlpha = 0.4; V.disc(c, m - 3, m - 3, r * 0.7, ICE[2]); c.globalAlpha = 1;
      V.ring(c, m, m, r + 1, ICE[2], 3); V.ring(c, m, m, r, '#ffffff', 1); V.ring(c, m, m, r - 3, ICE[3], 1);
      V.flake(c, m, m, r - 1, 0.26, 1, ICE, 5);
    });
  }
  /** A petal of the lotus, root at the bottom middle. */
  const petal = (i, w, h) => V.ice('petal' + (i % 3) + '_' + w + 'x' + h, w, h, { R: ICE, seed: 41 + (i % 3) * 3, n: 7, a: 0.66, band: 17, P: [0.5, 0, 0.66, 0.1, 0.94, 0.4, 0.9, 0.66, 0.62, 1, 0.38, 1, 0.1, 0.66, 0.06, 0.4, 0.34, 0.1] });

  /** Somebody who stayed out in the blizzard too long. */
  const MAN = [34, 46];
  function snowman() {
    return V.pic('icesnowman', MAN[0], MAN[1], (c) => {
      const ball = (x, y, r) => { V.disc(c, x, y, r, SNOW[0]); V.disc(c, x - 0.6, y - 0.8, r - 1, SNOW[1]); V.disc(c, x - 1.2, y - 1.4, r - 2, SNOW[2]); V.disc(c, x - r * 0.35, y - r * 0.4, r * 0.4, '#ffffff'); };
      V.line(c, 8, 25, 1, 18, '#5a3418', 1); V.line(c, 3, 20, 1, 22, '#5a3418', 1); V.line(c, 26, 25, 32, 19, '#5a3418', 1); V.line(c, 30, 21, 33, 23, '#5a3418', 1);   // arms
      ball(17, 35, 11); ball(17, 24, 8); ball(17, 14, 6);
      V.px(c, 12, 18, 11, 2, '#c8303a'); V.px(c, 12, 18, 11, 1, '#f05a5a'); V.px(c, 21, 19, 3, 7, '#c8303a'); V.px(c, 21, 25, 3, 1, '#f05a5a');                                    // a scarf
      for (const [x, y] of [[15, 12], [20, 12]]) V.px(c, x, y, 2, 2, '#14101c');
      V.px(c, 18, 14, 5, 2, '#ff8a2a'); V.px(c, 22, 14, 2, 1, '#ffb45a'); for (const y of [23, 27, 31]) V.px(c, 17, y, 2, 2, '#14101c');                                          // a carrot, and buttons
    });
  }
  const hat = () => V.pic('icehat', 17, 11, (c) => { V.px(c, 3, 0, 11, 9, '#6a648c'); V.px(c, 4, 1, 9, 8, '#1a1626'); V.px(c, 4, 1, 2, 8, '#3a3450'); V.px(c, 0, 8, 17, 3, '#6a648c'); V.px(c, 1, 9, 15, 1, '#1a1626'); V.px(c, 4, 6, 9, 2, '#e0404a'); });

  /** Inside the snow globe: a small village at night, and a penguin who lives there. */
  const GR = 48;
  function village() {
    return V.pic('icevillage', GR * 2, GR * 2, (c, w) => {
      const m = w / 2;
      c.save(); c.beginPath(); c.arc(m, m, GR - 1.5, 0, V.TAU); c.clip();
      for (let y = 0; y < w; y++) V.px(c, 0, y, w, 1, ['#0c1c44', '#12295a', '#1a3a74', '#25508e', '#3468a4'][Math.min(4, Math.floor((y / w) * 5.6))]);
      for (let i = 0; i < 26; i++) V.px(c, V.hash(i, 1) * w, V.hash(i, 2) * w * 0.5, 1, 1, i % 4 ? '#9ac8f0' : '#ffffff');
      V.disc(c, 67, 23, 7, '#f6f0d0'); V.disc(c, 64, 21, 6, '#12295a');                                                                  // the moon
      V.poly(c, [4, 72, 22, 42, 32, 56, 44, 38, 62, 64, 74, 50, 92, 74], '#4a7ab4'); V.poly(c, [22, 42, 27, 49, 23, 50, 18, 49], '#ffffff'); V.poly(c, [44, 38, 50, 47, 45, 49, 39, 46], '#ffffff'); V.poly(c, [74, 50, 79, 56, 74, 57, 70, 55], '#ffffff');
      for (let x = 0; x < w; x++) { const y = 70 + Math.sin(x * 0.07) * 3; V.px(c, x, y, 1, 40, SNOW[2]); V.px(c, x, y, 1, 2, '#ffffff'); V.px(c, x, y + 9 + Math.sin(x * 0.2) * 2, 1, 30, SNOW[1]); }
      const tree = (x, y, s) => { V.px(c, x - 1, y - 2, 2, 4, '#5a3418'); for (let t = 0; t < 3; t++) for (let j = 0; j < 4 + s; j++) { const ww = 1 + j * 0.9 + (2 - t) * 1.2, yy = y - 4 - t * (3 + s) + j - s; V.px(c, x - ww, yy, ww * 2, 1, j < 1 ? '#ffffff' : j > 2 + s ? PINE[0] : PINE[1]); if (j === 1) V.px(c, x - ww, yy, ww, 1, '#e2effc'); } };
      tree(17, 73, 1); tree(27, 70, 0); tree(82, 72, 1); tree(73, 71, 0);
      const house = (x, y, ww, col) => { V.px(c, x, y - 9, ww, 10, col); V.px(c, x, y - 9, 1, 10, '#3a2430'); for (let j = 0; j < 6; j++) V.px(c, x - 2 + j, y - 10 - j, ww + 4 - j * 2, 1, j > 3 ? '#e2effc' : '#ffffff'); V.px(c, x + 2, y - 6, 3, 3, '#ffd86a'); V.px(c, x + ww - 5, y - 6, 3, 7, '#5a3418'); V.px(c, x + ww - 4, y - 17, 3, 5, '#8a4a3a'); };
      house(35, 73, 14, '#a8584a'); house(53, 72, 12, '#7a6a9a');
      V.px(c, 60, 78, 5, 8, '#14182a'); V.px(c, 61, 80, 3, 5, '#ffffff'); V.px(c, 61, 76, 4, 3, '#14182a'); V.px(c, 62, 77, 1, 1, '#ffffff'); V.px(c, 65, 78, 2, 1, '#ffa83a'); V.px(c, 60, 79, 6, 1, '#e0403a'); V.px(c, 60, 86, 2, 1, '#ffa83a'); V.px(c, 63, 86, 2, 1, '#ffa83a');   // the penguin
      c.restore();
    });
  }
  /** The glass in front of it: a bright rim and the light lying on it. */
  function glass() {
    return V.pic('iceglass', GR * 2, GR * 2, (c, w) => {
      const m = w / 2;
      V.ring(c, m, m, GR - 1, '#d0f4ff', 2); V.ring(c, m, m, GR - 3, '#4a9ad0', 1);
      c.globalAlpha = 0.16; V.disc(c, m, m, GR - 3, '#d0f4ff'); c.globalAlpha = 0.9;
      for (let i = 0; i < 26; i++) { const a = 3.5 + (i / 26) * 1.1; V.disc(c, m + Math.cos(a) * (GR - 10), m + Math.sin(a) * (GR - 10), 2.2 - Math.abs(i - 13) * 0.1, '#ffffff'); }
      for (let i = 0; i < 9; i++) { const a = 4.82 + (i / 9) * 0.26; V.disc(c, m + Math.cos(a) * (GR - 10), m + Math.sin(a) * (GR - 10), 1.6, '#ffffff'); }
      c.globalAlpha = 0.5; for (let i = 0; i < 24; i++) { const a = 0.5 + (i / 24) * 0.9; V.px(c, m + Math.cos(a) * (GR - 7), m + Math.sin(a) * (GR - 7), 2, 1, '#d0f4ff'); } c.globalAlpha = 1;
    });
  }
  /** ...and what it stands on. */
  function plinth() {
    return V.pic('iceplinth', 88, 22, (c) => {
      V.poly(c, [10, 0, 78, 0, 80, 6, 86, 12, 88, 22, 0, 22, 2, 12, 8, 6], '#2a1410'); V.poly(c, [11, 1, 77, 1, 79, 7, 84, 12, 86, 20, 2, 20, 4, 12, 9, 7], '#6a3420');
      V.px(c, 11, 1, 66, 2, '#a8603a'); V.px(c, 8, 7, 72, 1, '#8a4a2c'); V.px(c, 4, 12, 80, 1, '#a8603a'); V.px(c, 2, 18, 84, 2, '#4a2216');
      V.px(c, 19, 9, 50, 9, '#5a3a10'); V.px(c, 20, 10, 48, 7, '#e8b84a'); V.px(c, 20, 10, 48, 1, '#fff0a8');
      ERX.Font.draw(c, 'SOUVENIR', 21, 10, { color: '#5a3a10' });
    });
  }

  /** The guillotine: a post, the beam across the top, and the blade. */
  const post = () => V.pic('icepost', 14, 112, (c) => { c.drawImage(V.ice('postA', 12, 112, { R: DEEP, seed: 51, n: 14, a: 0.88, band: 19, P: [0.1, 0.02, 0.5, 0, 0.9, 0.02, 0.86, 0.5, 1, 1, 0, 1, 0.14, 0.5] }), 1, 0); for (let y = 10; y < 100; y += 15) { V.px(c, 1, y, 12, 2, DEEP[1]); V.px(c, 1, y, 12, 1, DEEP[4]); } });
  function lintel() {
    return V.pic('icelintel', 76, 30, (c) => {
      for (const [x, h] of [[10, 13], [19, 9], [27, 15], [49, 12], [57, 16], [65, 10]]) { c.save(); c.translate(x, 11); c.rotate(Math.PI / 2); c.drawImage(V.ice('lic' + x, h, 5, { R: ICE, seed: x, n: 2, ax: 0, a: 0.9, band: 0, P: [0, 0, 1, 0.5, 0, 1] }), 0, -3); c.restore(); }
      c.drawImage(V.ice('lintA', 76, 14, { R: DEEP, seed: 52, n: 9, ax: 0, a: 0.92, band: 21, P: [0, 0.3, 0.06, 0, 0.94, 0, 1, 0.3, 0.97, 1, 0.03, 1] }), 0, 0);
      V.flake(c, 38, 7, 7, 0.52, 1, ICE, 9);
    });
  }
  const BLADE = [50, 40];
  const blade = () => V.pic('iceblade', BLADE[0], BLADE[1], (c, w, h) => {
    c.drawImage(V.ice('bladeA', w, h, { R: ICE, seed: 53, n: 9, ax: 0.35, a: 0.82, band: 15, P: [0, 0, 1, 0, 1, 0.5, 0, 1] }), 0, 0);
    V.px(c, 0, 0, w, 5, DEEP[2]); V.px(c, 0, 0, w, 1, '#ffffff'); V.px(c, 0, 5, w, 1, DEEP[1]); for (const x of [6, w / 2, w - 8]) V.px(c, x, 2, 2, 2, ICE[4]);
    for (let x = 0; x < w; x++) { const y = h - 1 - (x / w) * h * 0.5; V.px(c, x, y - 3, 1, 4, '#ffffff'); V.px(c, x, y - 5, 1, 2, ICE[4]); }
  });

  /** The wall you block with. There's a goldfish in it. */
  function wall(up) {
    return V.pic('icewall' + (up ? 1 : 0), 22, up ? 48 : 38, (c, w, h) => {
      const top = up ? 10 : 2, B = [0.04, 0.06, 0.96, 0, 1, 0.94, 0, 1];
      if (up) for (const [x, hh] of [[1, 10], [8, 14], [15, 9]]) c.drawImage(V.ice('wsp' + x, 6, hh, { R: ICE, seed: 60 + x, n: 2, a: 0.9, band: 0, P: [0.5, 0, 1, 1, 0, 1] }), x, top - hh + 4);
      for (let r = 0, y = top; y < h; r++, y += 12) for (let i = 0; i < 2; i++) { const s = r % 2 ? [0, 14, 8] : [0, 8, 14]; c.drawImage(V.ice('wbr' + (up ? 'u' : '') + r + i, i ? s[2] : s[1], 13, { R: ICE, seed: 63 + r * 3 + i, n: 3, a: 0.78, band: 13, P: B }), i ? s[1] : 0, y); }
      const fy = top + 17; V.px(c, 5, fy, 6, 4, '#ff8a2a'); V.px(c, 6, fy - 1, 4, 1, '#ff8a2a'); V.px(c, 6, fy + 4, 3, 1, '#e0641a'); V.px(c, 3, fy - 1, 2, 2, '#ffb45a'); V.px(c, 3, fy + 3, 2, 2, '#ffb45a'); V.px(c, 9, fy + 1, 1, 1, '#14101c'); V.px(c, 6, fy, 3, 1, '#ffd08a');
    });
  }
  /** A great crystal standing on its end (6 shapes), for when the whole place freezes. */
  const monolith = (i, w, h) => V.ice('mono' + (i % 6) + '_' + w + 'x' + h, w, h, { R: i % 2 ? DEEP : ICE, seed: 71 + (i % 6) * 2, n: 9, a: 0.72, band: 26, P: i % 3 ? [0.44, 0, 0.78, 0.14, 0.96, 1, 0.04, 1, 0.1, 0.24] : [0.6, 0, 0.94, 0.2, 1, 1, 0, 1, 0.2, 0.16] });
  /** A block of ice round somebody w x h. */
  const block = (w, h) => V.ice('blk' + w + 'x' + h, w, h, { R: ICE, seed: 81 + (w % 5), n: Math.max(5, Math.round((w * h) / 150)), a: 0.5, band: 15, P: [0.16, 0.05, 0.42, 0.02, 0.62, 0, 0.9, 0.07, 1, 0.3, 0.97, 0.94, 0.86, 1, 0.1, 1, 0, 0.9, 0.04, 0.22] });
  /** Words and numbers cut out of ice. */
  function carved(text, scale) {
    return V.pic('icetxt' + scale + text, text.length * 6 * scale + 6, 9 * scale + 6, (c, w, h) => {
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 3], [2, 3], [-2, 3]]) ERX.Font.draw(c, text, 3 + dx, 3 + dy, { scale, color: '#0a1e3a' });
      const t = ERX.makeCanvas(w, h), q = t.getContext('2d'); ERX.Font.draw(q, text, 3, 3, { scale, color: '#ffffff' });
      q.globalCompositeOperation = 'source-in'; q.drawImage(V.ice('txt' + w + 'x' + h, w, h, { R: ICE, seed: 91, n: Math.round(w / 5), a: 1, band: 19, P: [0, 0, 1, 0, 1, 1, 0, 1] }), 0, 0);
      c.drawImage(t, 0, 0);
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.5; V.px(c, 0, 3, w, scale, '#ffffff'); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    });
  }
  // ART-END

  // ------------------------------------------------------------ shared effects
  const COLD = '#8ad4f4';
  const splint = (A, x, y, n, o) => A.fx.burst('shard', x, y, n, Object.assign({ speed: [50, 210], R: ICE.slice(1), size: [2, 5], life: [0.25, 0.65], grav: 380 }, o));
  const flurry = (A, x, y, n, o) => A.fx.burst('flake', x, y, n, Object.assign({ speed: [10, 70], col: ['#ffffff', '#e2effc', '#b4cdea'], size: [1, 2], life: [0.6, 1.5] }, o));
  const mist = (A, x, gy, n, o) => A.fx.burst('puff', x, gy - 2, n, Object.assign({ speed: [15, 70], angle: -Math.PI / 2, spread: 2.9, R: SNOW, size: [1, 3], grow: 5, life: [0.35, 0.8], a: 0.5 }, o));
  const twinkle = (A, x, y, n, o) => A.fx.burst('glint', x, y, n, Object.assign({ speed: [5, 40], R: ICE.slice(3), size: [2, 4], life: [0.2, 0.5], glow: 8 }, o));
  const big = (e) => (e.up ? 1.4 : 1);
  const ease = (a, b, t) => { const q = U.clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  /** Hold somebody: their middle goes to (x, y) and stays there. */
  function grip(A, t, x, y, rate, dt) {
    if (!t || t.immovable || t.tutorial || t.dead) return;
    const c = A.center(t), q = Math.min(1, dt * rate);
    H.shove(A, t, (x - c.x) * q, (y - c.y) * q); t.vx = 0; t.vy = -15; t.onGround = false;
  }
  /** Freeze somebody solid, for at least s seconds. */
  function freeze(e, t, s) { H.inflict(e, t, 'freeze'); if (t.status && t.status.freeze) t.status.freeze.t = Math.max(t.status.freeze.t, s); }
  /** A picture coming up out of the floor at (x, gy): k 0..1 is how much of it is out. */
  function rise(ctx, cv, x, gy, k, flip, sc) {
    const h = Math.round(cv.height * V.clamp(k, 0, 1)), s = sc || 1, w = cv.width;
    if (h < 1) return;
    const sm = ctx.imageSmoothingEnabled;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(gy)); ctx.scale(flip ? -s : s, s);
    ctx.drawImage(cv, 0, 0, w, h, -Math.round(w / 2), -h, w, h);
    ctx.restore(); ctx.imageSmoothingEnabled = sm;
  }
  /** A lump of broken ice (4 shapes, 3 sizes). */
  const lump = (i, size) => V.ice('lump' + (i % 4) + '_' + size, [6, 10, 16][size], [5, 8, 12][size], { R: ICE, seed: 101 + (i % 4), n: 2 + size, a: 0.9, band: size ? 9 : 0, P: [[0.1, 0.3, 0.6, 0, 1, 0.4, 0.8, 1, 0.2, 0.9], [0, 0.6, 0.3, 0, 0.9, 0.1, 1, 0.8, 0.4, 1], [0, 0.2, 0.7, 0, 1, 0.7, 0.5, 1, 0.1, 0.8], [0.2, 0, 0.95, 0.3, 0.9, 1, 0.05, 0.85]][i % 4] });
  /** It falls, it hits the floor, and it SLIDES (there's nothing to stop it). Then it melts. */
  const CHIP = {
    noGlow: true, life: 1.5,
    spawn(e, g, A) { e.rot = A.rnd(0, 6); e.vr = A.rnd(-12, 12); },
    update(e, dt, g, A) {
      e.x += e.vx * dt;
      if (e.flat) {
        e.vx *= Math.exp(-0.9 * dt); if (A.solid(e.x + Math.sign(e.vx) * 4, e.y - 3)) e.vx *= -0.6;
        if (A.ground(e.x, e.y - 8) - e.y > 10) e.flat = false;   // (off the edge)
        return;
      }
      e.vy += 620 * dt; e.y += e.vy * dt; e.rot += e.vr * dt;
      const r = [2, 3.5, 5.5][e.size];
      if (e.vy > 0) { const gy = A.ground(e.x, e.y - 12); if (e.y + r > gy) { e.y = gy - r; if (e.vy > 170) { e.vy *= -0.3; e.vr *= 0.4; } else { e.flat = true; e.rot = Math.round(e.rot / Math.PI) * Math.PI; } } }
    },
    draw(e, ctx, ox, oy) { ctx.globalAlpha = Math.min(1, (e.life - e.t) / 0.4); V.put(ctx, lump(e.i, e.size), e.x + ox, e.y + oy, { ang: e.rot }); ctx.globalAlpha = 1; },
  };
  const chips = (A, e, x, y, n, sp, o) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + A.rnd(-1.25, 1.25), v = (sp || 150) * A.rnd(0.45, 1.15); A.spawn(e, CHIP, Object.assign({ x: x + A.rnd(-4, 4), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, i: (Math.random() * 4) | 0, size: Math.random() < 0.45 ? 0 : Math.random() < 0.75 ? 1 : 2, life: A.rnd(0.9, 1.6), dmg: 0 }, o)); } };
  /** Where ice hits: six splinters, opening like a snowflake. */
  const PRICK = {
    life: 0.2, noGlow: true,
    spawn(e) { e.a = Math.random() * 6; },
    draw(e, ctx, ox, oy) {
      const k = e.t / e.life, x = e.x + ox, y = e.y + oy, r = e.r * (0.5 + k * 0.75);
      for (let i = 0; i < 6; i++) { const a = e.a + i * 1.047; V.shard(ctx, x + Math.cos(a) * r * k * 0.8, y + Math.sin(a) * r * k * 0.8, r, 2.4 * (1 - k * 0.8), a, ICE); }
      if (k < 0.4) V.disc(ctx, x, y, e.r * 0.3, '#ffffff');
      V.light(x, y, e.r * 2, COLD, 0.35 * (1 - k));
    },
  };
  /** A ring of frost running out over the floor. */
  const hoop = (ctx, x, gy, r, k, col) => { if (k <= 0 || k >= 1) return; ctx.globalAlpha = 1 - k; V.ring(ctx, x, gy - 1, r * k, col || ICE[4], 2, 0.2); V.ring(ctx, x, gy - 1, r * k * 0.7, ICE[2], 1, 0.2); ctx.globalAlpha = 1; };

  // ---------------------------------------------------------------- the moves
  /** One thrown icicle. It sticks in whatever it hits, and then it bursts. */
  const DART = {
    life: 1.1,
    update(e, dt, g, A) {
      const p = A.p, s = H.sc(e);
      if (e.t < e.delay) { e.x = p.cx + e.hx; e.y = p.y + 10 + e.hy; return; }
      if (e.tg) {
        const c = A.center(e.tg); e.x = c.x + e.sx; e.y = c.y + e.sy;
        if (e.t > e.at + 0.26 || e.tg.dead) { e.dead = true; splint(A, e.x, e.y, 3, { speed: [30, 120] }); A.sfx('shardTink', { minGap: 0.04 }); }
        return;
      }
      if (!e.go) { e.go = true; const v = 430 * (e.up ? 1.15 : 1); e.vx = Math.cos(e.a) * v * e.dir; e.vy = Math.sin(e.a) * v; }
      e.x += e.vx * dt; e.y += e.vy * dt;
      let got = null; A.hitR(e, e.x, e.y, 6 * s, { kb: 0.25, dir: e.dir, onHit: (t) => { got = t; } });
      if (got) { const c = A.center(got); e.tg = got; e.at = e.t; e.sx = U.clamp(e.x - c.x, -8, 8); e.sy = U.clamp(e.y - c.y, -12, 12); } else if (A.solid(e.x, e.y) || e.t > e.delay + 0.4) { e.dead = true; splint(A, e.x, e.y, 4, { speed: [30, 130] }); }
    },
    draw(e, ctx, ox, oy) {
      const g = Math.min(1, e.t / Math.max(0.03, e.delay)), x = e.x + ox, y = e.y + oy, a = e.dir > 0 ? e.a : Math.PI - e.a;
      if (e.go && !e.tg) V.line(ctx, x - Math.cos(a) * 24, y - Math.sin(a) * 24, x - Math.cos(a) * 8, y - Math.sin(a) * 8, ICE[3], 1);
      V.put(ctx, icicle(e.i, e.up ? 1 : 0), x, y, { ang: a, sx: Math.max(0.1, g), sy: Math.max(0.1, g) });
      if (g < 1) V.light(x, y, 8, COLD, 0.5);
    },
  };
  const M1 = {
    name: 'Ice Spikes', dmg: 5, cd: 0.4, kind: 'custom', life: 0.2,
    desc: 'Three icicles, out of nowhere. Three more, from over your head. The third time it\'s only one. It\'s the size of a tree trunk.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_spikeStep', 0.95); H.at(e, A, 6, 0);
      if (e.step === 2) { e.life = 0.62; A.p.ab.cd.m1 = 0.58; A.sfx('ice', { minGap: 0.05 }); return; }
      const n = e.up ? 5 : 3, d = e.dir;
      for (let i = 0; i < n; i++) {
        const q = i - (n - 1) / 2;
        if (!e.step) A.spawn(e, DART, { hx: d * (13 - Math.abs(q) * 3), hy: -1 + q * 6, a: q * 0.14, i, delay: 0.035 + i * 0.03 });
        else A.spawn(e, DART, { hx: d * (q * 11 - 4), hy: -25 - (2 - Math.abs(q)) * 3, a: 0.46 - q * 0.1, i, delay: 0.045 + (n - 1 - i) * 0.035 });
      }
      A.sfx('shardTink', { minGap: 0.03 });
    },
    update(e, dt, g, A) {
      const s = H.sc(e), d = e.dir;
      H.at(e, A, 6, 0);
      if (e.step !== 2) return;
      if (!e.did && e.t > 0.07) {
        e.did = true; A.sfx('crystal'); A.sfx('swing', { minGap: 0.05 }); A.shake(3.5, 0.16);
        A.hit(e, { x: d > 0 ? e.x - 8 : e.x - 98 * s, y: e.y - 15 * s, w: 106 * s, h: 30 * s }, { mult: 2.7, kb: 1.3, dir: d });
        splint(A, e.x + d * 90 * s, e.y, 8, { angle: d > 0 ? 0 : Math.PI, spread: 1.2 }); mist(A, e.x + d * 10, e.y + 6, 5, { spread: 6.28 });
      }
      if (e.t > 0.42 && !e.brk) { e.brk = true; A.sfx('shardSplit', { minGap: 0.05 }); for (let i = 0; i < 7; i++) splint(A, e.x + d * (12 + i * 13) * s, e.y, 3, { speed: [20, 130] }); chips(A, e, e.x + d * 30 * s, e.y, 3, 110); chips(A, e, e.x + d * 66 * s, e.y, 3, 110); }
    },
    draw(e, ctx, ox, oy) {
      if (e.step !== 2) return;
      const s = H.sc(e), d = e.dir, x = e.x + ox, y = e.y + oy, t = e.t, k = t < 0.07 ? Math.floor((t / 0.07) * 3) / 3 * 0.5 : Math.min(1, 0.6 + Math.pow((t - 0.07) / 0.05, 0.5) * 0.4), w = 104 * s;
      if (e.brk) return;
      ctx.save(); ctx.beginPath(); ctx.rect(d > 0 ? x - 2 : x - 300, y - 40, 302, 80); ctx.clip();
      V.put(ctx, lance(), x + d * (k - 1) * w, y, { ax: 0, flip: d < 0, sc: s }); ctx.restore();
      V.light(x + d * w * k * 0.6, y, 40 * s, COLD, 0.4 * (1 - t / 0.5)); V.light(x + d * w * k, y, 14 * s, '#ffffff', 0.5 * Math.max(0, 1 - t / 0.25));
      if (t > 0.07 && t < 0.2) { const q = (t - 0.07) / 0.13; ctx.globalAlpha = 1 - q; V.ring(ctx, x + d * w, y, 5 + q * 15 * s, '#ffffff', 1); ctx.globalAlpha = 1; }
    },
  };

  /** Half a saw blade, on its way down. */
  const HALF = {
    life: 0.9, noGlow: true,
    update(e, dt) { e.vy += 620 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt; },
    draw(e, ctx, ox, oy) { const cv = saw(), h = SAW / 2, sm = ctx.imageSmoothingEnabled; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - e.t / e.life); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(e.x + ox), Math.round(e.y + oy)); ctx.rotate(e.rot); ctx.scale(e.sc, e.sc); ctx.drawImage(cv, 0, e.top ? 0 : h, SAW, h, -h, e.top ? -h : 0, SAW, h); ctx.restore(); ctx.imageSmoothingEnabled = sm; },
  };
  const WHEEL = {
    name: 'Ice Wheel', dmg: 10, cd: 0.56, kind: 'custom', life: 1.5,
    desc: 'A saw blade shaped like a snowflake, rolling along the floor. When it meets somebody it slows right down, to do the job properly.',
    spawn(e, g, A) { H.at(e, A, 16, 0); e.s = H.sc(e) * 0.72; e.r = 24 * e.s; e.gy = H.floor(A, e.x); e.y = e.gy - e.r; e.rot = 0; e.grind = 0; e.fl = 0; A.sfx('ice', { minGap: 0.05 }); A.sfx('swing', { minGap: 0.05 }); },
    update(e, dt, g, A) {
      const d = e.dir, r = e.r; e.grind -= dt;
      const v = e.grind > 0 ? 26 : 270; e.x += d * v * dt; e.rot += d * (e.grind > 0 ? 40 : v / r) * dt;
      const gy = A.ground(e.x, e.y - 6); e.gy = gy; if (gy - r - e.y > 10) e.y += 260 * dt; else e.y = U.approach(e.y, gy - r, 30, dt);
      if (A.tickR(e, e.x, e.y, r + 3, 0.085, { mult: 0.42, kb: 0, dir: d })) {
        if (!e.bit) { e.bit = true; e.grind = 0.42; }
        if (e.grind > 0) { A.shake(1.6, 0.06); A.sfx('shardTink', { minGap: 0.04 }); splint(A, e.x + d * r * 0.8, e.y + 2, 4, { angle: d > 0 ? -2.4 : -0.74, spread: 0.9, speed: [90, 260] }); }
      }
      if (Math.random() < dt * 60) flurry(A, e.x - d * r * 0.4, gy - 2, 1, { angle: d > 0 ? Math.PI + 0.8 : -0.8, spread: 0.8, speed: [60, 170], life: [0.3, 0.7] });
      e.fl += Math.abs(v) * dt; if (e.fl > 15) { e.fl = 0; A.fx.decal('frost', e.x, gy, { w: 17, life: 2 }); }
      if (A.solid(e.x + d * r, e.y) || e.t > 1.1) {   // clean in two
        e.dead = true; e.hit.clear(); A.hitR(e, e.x, e.y, 36 * e.s, { mult: 1.1, kb: 1, dir: d }); A.shake(4, 0.18); A.sfx('shatter'); splint(A, e.x, e.y, 16); chips(A, e, e.x, e.y, 5, 170);
        for (const top of [true, false]) A.spawn(e, HALF, { x: e.x, y: e.y, vx: d * (top ? 60 : -50), vy: top ? -150 : -70, vr: d * (top ? 5 : -4), rot: e.rot, top, sc: e.s, dmg: 0 });
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, d = e.dir, g = Math.min(1, e.t / 0.07);
      for (let i = 2; i >= 1; i--) if (e.grind <= 0) { ctx.globalAlpha = 0.22 / i; V.put(ctx, saw(), x - d * i * 9, y, { ang: e.rot - d * i * 0.4, sc: e.s }); }
      ctx.globalAlpha = 1; V.put(ctx, saw(), x + (e.grind > 0 ? Math.sin(e.t * 120) : 0), y, { ang: e.rot, sc: e.s * Math.max(0.1, g) });
      V.light(x, y, e.r * 1.5, COLD, 0.3); if (e.grind > 0) V.light(x + d * e.r, y, 20, '#ffffff', 0.5);
    },
  };

  /** The petals: [behind you?, shut angle, open angle, w, h]. */
  const PETALS = [[1, 0, 0.02, 26, 66], [1, -0.16, -0.52, 25, 64], [1, 0.16, 0.52, 25, 64], [1, -0.3, -0.98, 23, 56], [1, 0.3, 0.98, 23, 56], [0, -0.26, -1.34, 22, 48], [0, 0.26, 1.34, 22, 48], [0, -0.13, -0.72, 21, 38], [0, 0.13, 0.72, 21, 38], [0, 0, 0, 22, 30]];
  /** How far out of the floor the flower is, and how far open: [grown, open]. */
  const bloomAt = (t) => [t < 0.1 ? 0 : Math.min(1.06, Math.pow((t - 0.1) / 0.17, 0.6)) - 0.06 * ease(0.27, 0.36, t), t < 0.1 ? 0.9 : t < 0.9 ? 0.9 * (1 - ease(0.12, 0.34, t)) : Math.min(1, 1.18 * ease(0.9, 0.98, t)) - 0.0 + (t < 1.06 ? 0.12 * Math.sin(U.clamp((t - 0.98) / 0.08, 0, 1) * Math.PI) : 0)];
  const paintLotus = (e, ctx, ox, oy, back) => {
    if (e.brk || e.t < 0.1) return;
    const [g, o] = bloomAt(e.t), x = e.tx + ox, gy = e.gy + oy, s = e.s, f = e.t > 0.9 ? 1 : 1;
    ctx.globalAlpha = f;
    PETALS.forEach(([bk, a0, a1, w, h], i) => { if (!!bk !== back) return; const a = U.lerp(a0, a1, o), z = i === 9 ? 1 - o * 0.45 : 1; V.put(ctx, petal(i, w, h), x + Math.sin(a) * 4 * s, gy + 2, { ay: 1, ang: a, sx: s, sy: s * Math.max(0.05, g) * z }); });
    ctx.globalAlpha = 1;
  };
  const LOTUS_BACK = { life: 1.7, layer: 'back', update(e) { if (e.host.dead) e.dead = true; }, draw(e, ctx, ox, oy) { const h = e.host; paintLotus(h, ctx, ox, oy, true); if (!h.brk) V.light(h.tx + ox, h.gy + oy - 20 * h.s, 40 * h.s, COLD, 0.25); } };
  const LOTUS = {
    name: 'Ice Lotus', dmg: 24, cd: 6, mp: 6, kind: 'custom', life: 1.6,
    desc: 'A flower made of ice comes up round somebody, and shuts. It\'s beautiful in there. It\'s also minus ninety. Then it opens again, all at once.',
    spawn(e, g, A) { H.at(e, A, 0, 0); e.s = big(e); const ax = A.aim(e, 160); e.tx = ax !== null ? ax : e.x + e.dir * 60; e.gy = H.floor(A, e.tx); e.held = []; A.spawn(e, LOTUS_BACK, { host: e }); A.sfx('crystal'); A.fx.decal('frost', e.tx, e.gy, { w: 84 * e.s, life: 3.2 }); mist(A, e.tx, e.gy, 8); },
    update(e, dt, g, A) {
      const s = e.s, t = e.t;
      if (t > 0.14 && !e.up1) {
        e.up1 = true; A.sfx('ice'); splint(A, e.tx, e.gy - 4, 8, { angle: -1.57, spread: 1.8 }); mist(A, e.tx, e.gy, 8);
        A.hitR(e, e.tx, e.gy - 20 * s, 32 * s, { mult: 0.4, kb: 0, onHit: (o) => { freeze(e, o, 1.2); e.held.push(o); } });
      }
      if (e.up1 && !e.open) for (const o of e.held) grip(A, o, e.tx, e.gy - 22 * s, 12, dt);
      if (!e.open && t > 0.3 && Math.random() < dt * 26) twinkle(A, e.tx + A.rnd(-12, 12) * s, e.gy - A.rnd(8, 56) * s, 1);
      if (t > 0.92 && !e.open) {
        e.open = true; e.hit.clear(); e.x = e.tx;
        A.hitR(e, e.tx, e.gy - 24 * s, 58 * s, { mult: 1.15, kb: 0.9, onHit: (o) => H.launch(o, 270) });
        A.shake(7, 0.28); A.sfx('lightShatter'); A.sfx('shatter'); A.fx.flash('#a8e8ff', 0.24, 0.14); A.fx.ripple(e.tx, e.gy - 24, 90 * s, 0.4, 1.4);
        splint(A, e.tx, e.gy - 26 * s, 26, { speed: [80, 300] }); flurry(A, e.tx, e.gy - 26 * s, 18, { speed: [30, 150] }); twinkle(A, e.tx, e.gy - 30 * s, 8, { speed: [40, 120] });
      }
      if (t > 1.46 && !e.brk) { e.brk = true; e.dead = true; A.sfx('shardBurst', { minGap: 0.08 }); for (const [, , a, , h] of PETALS) { const L = h * s * 0.6; splint(A, e.tx + Math.sin(a) * L, e.gy - Math.cos(a) * L, 4, { speed: [20, 110] }); if (Math.abs(a) > 0.3) chips(A, e, e.tx + Math.sin(a) * L, e.gy - Math.cos(a) * L, 1, 80); } }
    },
    draw(e, ctx, ox, oy) {
      const x = e.tx + ox, gy = e.gy + oy, t = e.t, s = e.s;
      if (t < 0.3) { const q = Math.min(1, t / 0.14); ctx.globalAlpha = 1 - t / 0.3; V.flake(ctx, x, gy - 1, 44 * s * q, 0.2, 1, ICE, 3); ctx.globalAlpha = 1; V.light(x, gy - 4, 40 * s, COLD, 0.6 * q); }
      paintLotus(e, ctx, ox, oy, false);
      if (e.open) { const q = (t - 0.92) / 0.4; if (q < 1) { hoop(ctx, x, gy, 86 * s, q); ctx.globalAlpha = 1 - q; V.ring(ctx, x, gy - 24 * s, (14 + q * 50) * s, '#ffffff', 2); ctx.globalAlpha = 1; V.light(x, gy - 26 * s, 64 * s, '#d0f4ff', 0.45 * (1 - q)); } }
    },
  };

  /** A hat with nobody under it. */
  const HAT = { life: 1.6, noGlow: true, update(e, dt, g, A) { if (e.rest) return; e.vy += 360 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt; if (e.vy > 0 && e.y + 4 > A.ground(e.x, e.y - 12)) { e.y = A.ground(e.x, e.y - 12) - 4; e.rest = true; e.rot = 0; } }, draw(e, ctx, ox, oy) { ctx.globalAlpha = Math.min(1, (e.life - e.t) / 0.4); V.put(ctx, hat(), e.x + ox, e.y + oy, { ang: e.rot, sc: e.sc }); ctx.globalAlpha = 1; } };
  /** What's left of anybody who freezes in the blizzard. It lasts until the ice does, or until somebody hits it. */
  const SNOWMAN = {
    life: 8, noGlow: true,
    spawn(e, g, A) { e.sc = U.clamp((e.tg.box.h + 10) / 42, 0.8, 2.2); e.fl = e.tg.facing < 0; SNOWMAN.sit(e, A); flurry(A, e.x, e.y - 16, 12); A.sfx('pop', { minGap: 0.05 }); },
    sit(e, A) { const b = e.tg.box; e.x = b.x + b.w / 2; e.y = b.y + b.h; e.tg._man = A.g.t || 0; },
    update(e, dt, g, A) {
      const t = e.tg;
      if (!t.dead && t.status && t.status.freeze) { SNOWMAN.sit(e, A); return; }
      e.dead = true; const s = e.sc; A.sfx('pop', { minGap: 0.05 });
      flurry(A, e.x, e.y - 18 * s, 26, { speed: [40, 170] }); mist(A, e.x, e.y - 14 * s, 14, { spread: 6.28, speed: [30, 120], a: 0.8 }); A.fx.burst('debris', e.x, e.y - 30 * s, 1, { speed: [80, 140], angle: -1.57, spread: 1, col: '#ff8a2a', size: 3, grav: 420, bounce: 0.4, life: 1.4 });
      A.spawn(e, HAT, { x: e.x, y: e.y - 42 * s, vx: A.rnd(-50, 50), vy: -190, vr: A.rnd(-9, 9), rot: 0, sc: s, dmg: 0 });
    },
    draw(e, ctx, ox, oy) {
      const q = e.t < 0.12 ? Math.pow(e.t / 0.12, 0.6) * 1.12 : e.t < 0.2 ? 1.12 - ((e.t - 0.12) / 0.08) * 0.12 : 1, s = e.sc, j = e.tg.status && e.tg.status.freeze && e.tg.status.freeze.t < 0.4 ? Math.sin(e.t * 70) : 0;
      V.put(ctx, snowman(), e.x + ox + j, e.y + oy + 1, { ay: 1, flip: e.fl, sx: s, sy: s * Math.max(0.1, q) }); V.put(ctx, hat(), e.x + ox + j, e.y + oy - 34 * s * q, { ay: 1, flip: e.fl, sc: s });
    },
  };
  /** The snow the storm leaves behind. */
  const DRIFT = (ctx, d, x, y, f) => { for (let i = -d.w / 2; i < d.w / 2; i += 2) { const h = d.hf(i) * f; if (h >= 1) { V.px(ctx, x + i, y - h, 2, h, SNOW[2]); V.px(ctx, x + i, y - h, 2, 1, '#ffffff'); if (h > 3) V.px(ctx, x + i, y - 1, 2, 1, SNOW[1]); } } };
  const STORM = {
    name: 'Blizzard', dmg: 4, cd: 8, mp: 7, kind: 'custom', life: 3.3,
    desc: 'Snow. A great deal of it, sideways. Everybody who stays in it gets colder, and rounder, and ends up with a carrot for a nose.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0); e.s = big(e); e.soft = true; const ax = A.aim(e, 190); e.x = ax !== null ? ax : e.x + e.dir * 74; e.gy = H.floor(A, e.x); e.R = 84 * e.s; e.H = 128 * e.s; e.seed = (Math.random() * 1e4) | 0; e.life *= e.up ? 1.2 : 1;
      e.hf = (i) => { const q = Math.abs(i) / e.R; return q >= 1 ? 0 : (1 - q * q) * (5 + 4 * Math.sin(i * 0.11 + e.seed) + 2 * Math.sin(i * 0.31)) * e.s; };
      A.sfx('wind', { minGap: 0.1 }); A.sfx('whoosh');
    },
    update(e, dt, g, A) {
      const box = { x: e.x - e.R, y: e.gy - e.H, w: e.R * 2, h: e.H + 4 };
      A.tick(e, box, 0.42, { kb: 0 });
      for (const t of A.targets()) {
        if (!t.status || t.tutorial) continue; const c = A.center(t); if (Math.abs(c.x - e.x) > e.R || c.y < e.gy - e.H || c.y > e.gy + 4) continue;
        if (t.status.freeze) { if ((A.g.t || 0) - (t._man || -9) > 0.15) { t._man = A.g.t || 0; t.status.freeze.t = Math.max(t.status.freeze.t, 2.2); A.spawn(e, SNOWMAN, { tg: t, dmg: 0 }); } } else if (!t.immovable) H.shove(A, t, e.dir * 26 * dt, 0);
      }
      if (Math.random() < dt * 50) flurry(A, e.x + A.rnd(-e.R, e.R), e.gy - A.rnd(4, e.H * 0.8), 1, { angle: e.dir > 0 ? 0.5 : Math.PI - 0.5, spread: 0.5, speed: [80, 200], life: [0.3, 0.8] });
      if (e.t > e.life - 0.35 && !e.down) { e.down = true; const hf = e.hf; A.fx.decal(DRIFT, e.x, e.gy, { w: e.R * 2, life: 4, hf }); }
    },
    draw(e, ctx, ox, oy) {
      const t = e.t, f = U.clamp(Math.min(t / 0.3, (e.life - t) / 0.4), 0, 1), x = e.x + ox, gy = e.gy + oy, R = e.R, Ht = e.H, d = e.dir;
      ctx.save(); ctx.beginPath(); ctx.rect(x - R * 1.6, gy - Ht * 1.5, R * 3.2, Ht * 1.5); ctx.clip();
      for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.17 * f; V.ellipse(ctx, x, gy - Ht * 0.4, R * (1.16 - i * 0.1), Ht * (0.74 - i * 0.07), '#142c54'); }
      for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.13 * f; V.ellipse(ctx, x + Math.sin(t * 3 + i) * 6, gy, R * (1.1 - i * 0.14), (30 - i * 6) * e.s, '#b4cdea'); } ctx.restore(); ctx.globalAlpha = f;
      for (let i = 0; i < 3; i++) V.cloud(ctx, x + (i - 1) * R * 0.62 + Math.sin(t + i * 2) * 4, gy - Ht * (0.98 + (i === 1 ? 0.07 : 0)), R * 0.95, 30 * e.s, t, ['#141f3c', '#283c66', '#456090', '#7896c2'], e.seed + i);
      for (let i = 0; i < 150; i++) {   // the snow, at three distances
        const z = i % 3, v = [170, 260, 380][z], L = [4, 8, 14][z], w = R * 2, u = (V.hash(e.seed, i) * w + t * v) % w, q = Math.abs(u / R - 1), h = (V.hash(e.seed + 1, i) * Ht + t * v * 0.42) % Ht;
        if (V.hash(e.seed + 2, i) < q * q * q) continue;
        const X = x + d * (u - R), Y = gy - Ht + h; ctx.globalAlpha = f * (1 - q * q * 0.8) * [0.55, 0.8, 1][z]; V.line(ctx, X - d * L, Y - L * 0.42, X, Y, [SNOW[1], SNOW[2], '#ffffff'][z], z === 2 && i % 2 ? 2 : 1);
      }
      for (let i = 0; i < 7; i++) { const q = (t * 0.55 + i / 7) % 1; ctx.globalAlpha = f * Math.sin(q * Math.PI); V.flake(ctx, x + d * (q * 2 - 1) * R * 0.9, gy - Ht * (0.85 - q * 0.5 - (i % 3) * 0.16) + Math.sin(t * 6 + i) * 6, 5 + (i % 3) * 2, t * 5 + i, 1, ICE, i + 2); }
      ctx.globalAlpha = f;
      for (let i = 0; i < 3; i++) V.curl(ctx, x - d * (R * 0.9 - i * 22), gy - Ht * (0.24 + i * 0.24), R * 1.15, 9 + i * 2, d, (t * 0.9 + i * 0.34) % 1, '#e2effc', i % 2 === 0);
      ctx.globalAlpha = 1;
      const pile = ease(0.2, e.life - 0.5, t); for (let i = -R; i < R; i += 2) { const h = e.hf(i) * pile; if (h >= 1 && !e.down) { V.px(ctx, x + i, gy - h, 2, h, SNOW[2]); V.px(ctx, x + i, gy - h, 2, 1, '#ffffff'); if (h > 3) V.px(ctx, x + i, gy - 1, 2, 1, SNOW[1]); } }
    },
  };

  const GLOBE_BACK = { life: 2, layer: 'back', update(e) { if (e.host.dead || e.host.brk) e.dead = true; }, draw(e, ctx, ox, oy) { const h = e.host, [x, y, a] = GLOBE.at(h, h.t); V.put(ctx, plinth(), x + ox, y + oy, { ay: -(GR - 7) / 22, ang: a, sc: h.s }); V.put(ctx, village(), x + ox, y + oy, { ang: a, sc: h.s }); } };
  const GLOBE = {
    name: 'Snow Globe', dmg: 26, cd: 8, mp: 7, kind: 'custom', life: 2.1, LAND: 0.16, UP: 0.34, DROP: 1.5, HIT: 1.6,
    desc: 'You put them in a snow globe. It has a village in it, and a moon, and a penguin. Then you pick it up and give it a really good shake.',
    spawn(e, g, A) { H.at(e, A, 0, 0); e.s = e.up ? 1.25 : 1; const ax = A.aim(e, 170); e.cx = ax !== null ? ax : e.x + e.dir * 78; e.gy = H.floor(A, e.cx); e.held = []; e.soft = true; e.n = 0; e.slosh = 0; e.sv = 0; e.seed = (Math.random() * 1e4) | 0; A.spawn(e, GLOBE_BACK, { host: e }); A.sfx('whoosh'); },
    /** Where the middle of the globe is, and how it leans: [x, y, angle]. */
    at(e, t) {
      const G = GLOBE, s = e.s, rest = e.gy - (GR + 13) * s; let y = rest, x = e.cx, a = 0;
      if (t < G.LAND) { const q = t / G.LAND; y = rest - 190 * (1 - q * q); } else if (t < G.UP) y = rest + Math.sin(((t - G.LAND) / (G.UP - G.LAND)) * Math.PI) * 2;
      else if (t < G.DROP) {
        const q = ease(G.UP, G.UP + 0.14, t), m = t - G.UP, env = Math.min(1, m / 0.12) * (1 - ease(1.24, 1.36, t)); y = rest - q * 26 * s - ease(1.3, G.DROP, t) * 34 * s; a = Math.sin(m * 19) * 0.46 * env; x += Math.sin(m * 19) * 20 * env * s;
      } else { const q = U.clamp((t - G.DROP) / (G.HIT - G.DROP), 0, 1); y = rest - 60 * s * (1 - q * q); }
      return [x, y, a];
    },
    update(e, dt, g, A) {
      const G = GLOBE, t = e.t, s = e.s, [x, y, a] = G.at(e, t);
      if (e.brk) return;
      if (t > G.LAND && !e.on) {
        e.on = true; A.shake(5, 0.2); A.sfx('thud'); A.sfx('crystal'); mist(A, e.cx - 40 * s, e.gy, 6); mist(A, e.cx + 40 * s, e.gy, 6);
        for (const o of H.nearby(A, e.cx, e.gy - 40 * s, 62 * s)) { if (o.t.tutorial) continue; e.held.push({ t: o.t, dx: U.clamp(o.c.x - e.cx, -22, 22) * s, dy: 16 * s }); }
        e.x = e.cx; A.hitR(e, e.cx, e.gy - 40 * s, 60 * s, { mult: 0.3, kb: 0 });
      }
      if (e.on) {   // whoever is in there slops about a little behind it
        e.sv += ((a * 1.5 - e.slosh) * 190 - e.sv * 9) * dt; e.slosh += e.sv * dt;
        const c = Math.cos(e.slosh), n = Math.sin(e.slosh); for (const h of e.held) grip(A, h.t, x + h.dx * c - h.dy * n, y + h.dx * n * 0.6 + h.dy * c, 30, dt);
        const m = Math.floor(((t - G.UP) * 19) / Math.PI + 0.5);
        if (t > G.UP && t < 1.3 && m > e.n) { e.n = m; e.x = x; for (const h of e.held) if (!h.t.dead) A.damage(e, h.t, 0.16, 0); A.sfx('thud', { minGap: 0.05 }); A.sfx('shardTink', { minGap: 0.05 }); A.shake(2.4, 0.08); }
      }
      if (t > G.HIT) {
        e.brk = true; e.soft = false; e.hit.clear(); e.x = e.cx; const gy = e.gy;
        A.hitR(e, e.cx, gy - 34 * s, 74 * s, { mult: 1.25, kb: 1, onHit: (o) => H.launch(o, 280) });
        A.shake(10, 0.4); A.sfx('shatter'); A.sfx('crash'); A.sfx('splash', { minGap: 0.1 }); if (A.g.impact) A.g.impact(0.05); A.fx.ripple(e.cx, gy - 20, 120 * s, 0.45, 1.8); A.fx.flash('#d0f4ff', 0.3, 0.15);
        splint(A, e.cx, gy - 40 * s, 44, { speed: [90, 330] }); flurry(A, e.cx, gy - 40 * s, 60, { speed: [30, 200], life: [0.9, 2.2] }); chips(A, e, e.cx, gy - 20 * s, 9, 210); mist(A, e.cx, gy, 14, { speed: [40, 150] });
        A.fx.burst('drop', e.cx, gy - 30 * s, 30, { speed: [60, 240], angle: -1.57, spread: 2.6, col: ['#8ad4f4', '#d0f4ff', '#4a9ad0'], size: 2 }); A.fx.burst('debris', e.cx, gy - 12, 16, { speed: [60, 210], angle: -1.57, spread: 2.4, col: ['#6a3420', '#a8603a', '#e8b84a', '#a8584a', '#ffffff'], size: [2, 3] }); A.fx.decal('puddle', e.cx, gy, { w: 80 * s, life: 4, R: ICE }); A.fx.decal('frost', e.cx, gy, { w: 110 * s, life: 4 });
      }
    },
    draw(e, ctx, ox, oy) {
      const G = GLOBE, t = e.t, s = e.s, gx = e.cx + ox, gy = e.gy + oy;
      if (!e.brk) {
        const [x0, y0, a] = G.at(e, t), x = x0 + ox, y = y0 + oy, wild = t > G.UP && t < G.HIT ? 1 : 0.25, hgt = U.clamp((e.gy - y0 - (GR + 13) * s) / 190, 0, 1);
        ctx.globalAlpha = 0.45 * (1 - hgt * 0.7); V.ellipse(ctx, gx, gy, (46 - hgt * 24) * s, 3, '#000000'); ctx.globalAlpha = 1;
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, (GR - 3) * s, 0, V.TAU); ctx.clip();   // it's snowing in there
        for (let i = 0; i < 60; i++) { const r = Math.sqrt(V.hash(e.seed, i)) * (GR - 5) * s, b = V.hash(e.seed + 1, i) * V.TAU + t * (1.5 + (i % 4)) * wild * (i % 2 ? 1 : -0.7) + e.slosh * 2, yy = wild < 1 ? ((Math.sin(b) * r + t * 20 + 90 * s) % (90 * s)) - 45 * s : Math.sin(b) * r; V.px(ctx, x + Math.cos(b) * r, y + yy, i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 3 ? '#ffffff' : SNOW[2]); }
        ctx.restore(); V.put(ctx, glass(), x, y, { ang: a * 0.35, sc: s }); V.light(x - 14 * s, y - 18 * s, 34 * s, '#d0f4ff', 0.22);
        if (wild === 1) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const b = (q > 0 ? 0 : Math.PI) + (i - 1) * 0.3, r = (GR + 7 + i % 2 * 3) * s; ctx.globalAlpha = 0.7; V.line(ctx, x + Math.cos(b - 0.1) * r, y + Math.sin(b - 0.1) * r, x + Math.cos(b + 0.1) * r, y + Math.sin(b + 0.1) * r, '#ffffff', 1); } ctx.globalAlpha = 1;   // (shake, shake)
        return;
      }
      const q = (t - G.HIT) / 0.42; if (q < 1) { hoop(ctx, gx, gy, 110 * s, q); V.light(gx, gy - 26 * s, 90 * s, '#d0f4ff', 0.8 * (1 - q)); }
    },
  };

  /** One great snowflake, opening in the air round somebody. */
  const CRYSTAL = {
    life: 2,
    update(e, dt, g, A) {
      const t = e.t - e.at, s = e.s;
      if (e.tg && !e.tg.dead && t < 0 && !e.tg.immovable) { const c = A.center(e.tg); e.x = c.x; e.y = c.y - 4; }
      if (t > 0.04 && !e.a1) { e.a1 = true; A.sfx('crystal', { minGap: 0.03 }); twinkle(A, e.x, e.y, 3); }
      if (t > 0.2 && !e.a2) { e.a2 = true; e.held = []; A.hitR(e, e.x, e.y, e.r * 0.95, { mult: 0.35, kb: 0, onHit: (o) => { freeze(e, o, 1.4); e.held.push(o); } }); A.fx.burst('ringp', e.x, e.y, 1, { speed: [0, 0], R: ICE, size: e.r * 0.6, grow: e.r * 0.8, life: 0.3 }); A.sfx('shardTink', { minGap: 0.03 }); }
      if (e.held && !e.pop) for (const o of e.held) grip(A, o, e.x, e.y + 4, 14, dt);
      if (e.t > e.end && !e.pop) {
        e.pop = true; e.hit.clear(); A.hitR(e, e.x, e.y, e.r * 1.3, { mult: 1, kb: 0.7, onHit: (o) => H.launch(o, 200) });
        A.shake(3.5, 0.15); A.sfx('shatter', { minGap: 0.04 }); A.sfx('lightShatter', { minGap: 0.08 }); splint(A, e.x, e.y, 12, { speed: [60, 250] }); flurry(A, e.x, e.y, 10, { speed: [30, 130] });
        for (let i = 0; i < 6; i++) { const a = e.rot(e.t) + i * 1.047; for (let j = 1; j <= 3; j++) splint(A, e.x + Math.cos(a) * e.r * j * 0.33, e.y + Math.sin(a) * e.r * j * 0.33, 1, { angle: a, spread: 0.5, speed: [90, 240] }); }
      }
      if (e.t > e.end + 0.3) e.dead = true;
    },
    draw(e, ctx, ox, oy) {
      const t = e.t - e.at, x = e.x + ox, y = e.y + oy, r = e.r;
      if (t < 0) return;
      if (!e.pop) {
        const k = t < 0.2 ? Math.pow(t / 0.2, 0.7) : 1, a = e.rot(e.t), j = e.end - e.t < 0.1 ? Math.sin(e.t * 160) : 0;
        V.light(x, y, r * 1.5, COLD, 0.34 + (e.end - e.t < 0.12 ? 0.3 : 0));
        if (k < 1) V.flake(ctx, x, y, r, a, k, ICE, e.seed);
        else V.put(ctx, V.pic('icebig' + r + '_' + e.seed, r * 2 + 14, r * 2 + 14, (c, w) => V.flake(c, w / 2, w / 2, r, 0, 1, ICE, e.seed)), x + j, y, { ang: a });
        if (k < 1) { ctx.globalAlpha = 1 - k; V.ring(ctx, x, y, r * (0.4 + k), '#ffffff', 1); ctx.globalAlpha = 1; }
        return;
      }
      const q = (e.t - e.end) / 0.3; if (q >= 1) return;   // the arms fly off it
      for (let i = 0; i < 6; i++) { const a = e.rot(e.end) + i * 1.047, d0 = r * (0.3 + q * 1.5); V.shard(ctx, x + Math.cos(a) * d0, y + Math.sin(a) * d0, r * 0.8 * (1 - q * 0.6), 4 * (1 - q), a, ICE); }
      ctx.globalAlpha = 1 - q; V.ring(ctx, x, y, r * (0.5 + q * 1.1), ICE[4], 2); ctx.globalAlpha = 1; V.light(x, y, r * 2.2, '#d0f4ff', 0.8 * (1 - q));
    },
  };
  const COLDSNAP = {
    name: 'Cold Snap', dmg: 17, cd: 7, mp: 6, kind: 'custom', life: 1.6,
    desc: 'You snap your fingers, and four enormous snowflakes open in mid-air with people in the middle of them. You let everybody admire them. You snap your fingers again.',
    spawn(e, g, A) {
      H.at(e, A, 0, 0); const s = big(e), d = e.dir, n = e.up ? 5 : 4, R = [21, 26, 31, 37, 42], got = [];
      for (const o of H.nearby(A, e.x + d * 90, e.y, 160)) { if ((o.c.x - e.x) * d < 4 || got.length >= n) continue; if (got.some((q) => Math.abs(q.c.x - o.c.x) < 34 && Math.abs(q.c.y - o.c.y) < 30)) continue; got.push(o); }
      const spots = got.map((o) => ({ x: o.c.x, y: o.c.y - 4, tg: o.t }));
      for (let i = 0; spots.length < n && i < 9; i++) { const x = e.x + d * (44 + i * 47), y = e.y - [4, 30, 8, 36, 14][i % 5]; if (!spots.some((q) => Math.abs(q.x - x) < 36)) spots.push({ x, y, tg: null }); }
      spots.sort((a, b) => (a.x - b.x) * d);
      spots.forEach((q, i) => { const dir = i % 2 ? 1 : -1, a0 = Math.random() * 1; A.spawn(e, CRYSTAL, { x: q.x, y: q.y, tg: q.tg, r: Math.round(R[i] * Math.min(1.2, s)), s, seed: 3 + i * 7, at: 0.08 + i * 0.09, end: 1 + i * 0.075, rot: (t) => a0 + t * 0.5 * dir }); });
      A.sfx('shardTink'); A.sfx('orbHum', { minGap: 0.2 });
    },
    update(e, dt, g, A) { H.at(e, A, 12, -8); if (e.t > 0.94 && !e.two) { e.two = true; A.sfx('shardTink'); twinkle(A, e.x, e.y, 2); } },
    draw(e, ctx, ox, oy) {   // (snap)
      for (const t0 of [0, 0.94]) { const q = (e.t - t0) / 0.22; if (q < 0 || q > 1) continue; const x = e.x + ox, y = e.y + oy; V.star(ctx, x, y, Math.round(8 * (1 - q)), ICE[4], '#ffffff'); ctx.globalAlpha = 1 - q; V.ring(ctx, x, y, 3 + q * 18, '#ffffff', 1); ctx.globalAlpha = 1; V.light(x, y, 24, '#ffffff', 0.8 * (1 - q)); }
    },
  };

  const GUILLOTINE = {
    name: 'Guillotine', dmg: 30, cd: 9, mp: 8, kind: 'custom', life: 1.75, FALL: 0.74, CUT: 0.85,
    desc: 'Two posts of old ice, one beam, one blade. It puts itself together round whoever is nearest. They have about half a second to think about what they\'ve done.',
    spawn(e, g, A) { H.at(e, A, 0, 0); e.s = big(e); const ax = A.aim(e, 160); e.tx = ax !== null ? ax : e.x + e.dir * 62; e.gy = H.floor(A, e.tx); e.held = []; A.sfx('ice'); A.sfx('rumble', { dur: 0.4 }); A.fx.decal('frost', e.tx, e.gy, { w: 90 * e.s, life: 3 }); },
    /** How high the blade hangs (px above the floor). */
    blade(e) { const G = GUILLOTINE, top = 82, t = e.t; if (t < G.FALL) return top + (t > G.FALL - 0.12 ? 5 * Math.sin(((t - G.FALL + 0.12) / 0.12) * Math.PI * 0.5) : 0); const q = Math.min(1, (t - G.FALL) / (G.CUT - G.FALL)); return U.lerp(top + 5, 22, q * q); },
    update(e, dt, g, A) {
      const G = GUILLOTINE, t = e.t, s = e.s;
      if (t > 0.05 && !e.p1) { e.p1 = true; for (const q of [-1, 1]) { splint(A, e.tx + q * 31 * s, e.gy - 3, 6, { angle: -1.57, spread: 1.4 }); mist(A, e.tx + q * 31 * s, e.gy, 4); } A.shake(2.5, 0.15); }
      if (t > 0.16 && !e.p2) { e.p2 = true; A.sfx('crystal'); A.hitR(e, e.tx, e.gy - 18 * s, 30 * s, { mult: 0.25, kb: 0, onHit: (o) => { freeze(e, o, 1.3); e.held.push(o); } }); }
      if (t > 0.34 && !e.p3) { e.p3 = true; A.sfx('thud', { minGap: 0.05 }); A.sfx('shardTink'); splint(A, e.tx, e.gy - 100 * s, 8); }
      if (e.p2 && !e.cut) for (const o of e.held) grip(A, o, e.tx, e.gy - Math.max(9, o.box.h / 2) - 1, 14, dt);
      if (t > G.FALL && !e.dr) { e.dr = true; A.sfx('whoosh'); A.sfx('swing'); }
      if (t > G.CUT && !e.cut) {
        e.cut = true; e.hit.clear(); e.x = e.tx;
        A.hit(e, { x: e.tx - 34 * s, y: e.gy - 92 * s, w: 68 * s, h: 94 * s }, { mult: 1.5, kb: 0.6, dir: e.dir, onHit: (o) => H.launch(o, 260) });
        A.shake(11, 0.36); if (A.g.impact) A.g.impact(0.06); A.sfx('landSlam'); A.sfx('crash'); A.sfx('shatter'); A.fx.ripple(e.tx, e.gy - 8, 100 * s, 0.4, 1.8); A.fx.flash('#ffffff', 0.3, 0.1); A.fx.decal('crack', e.tx, e.gy, { w: 80 * s, life: 4, col: '#0a1e3a' });
        for (const q of [-1, 1]) splint(A, e.tx + q * 12 * s, e.gy - 4, 14, { angle: q > 0 ? -0.5 : Math.PI + 0.5, spread: 1, speed: [90, 300] }); mist(A, e.tx, e.gy, 14, { speed: [40, 160] });
      }
      if (t > 1.34 && !e.brk) {
        e.brk = true; A.sfx('shardBurst'); A.sfx('crash', { minGap: 0.1 });
        for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { splint(A, e.tx + q * 31 * s, e.gy - (10 + i * 17) * s, 3, { speed: [20, 110] }); if (i % 2) chips(A, e, e.tx + q * 31 * s, e.gy - (10 + i * 17) * s, 2, 70); }
        chips(A, e, e.tx, e.gy - 14 * s, 5, 120); splint(A, e.tx, e.gy - 100 * s, 14, { speed: [20, 130] });
      }
    },
    draw(e, ctx, ox, oy) {
      if (e.brk) return;
      const G = GUILLOTINE, t = e.t, s = e.s, x = e.tx + ox, gy = e.gy + oy, up = t < 0.24 ? 1 - Math.pow(1 - t / 0.24, 3) : 1, j = e.cut && t < G.CUT + 0.12 ? Math.sin(t * 140) * 1.5 : 0;
      for (const q of [-1, 1]) rise(ctx, post(), x + q * 31 * s + j, gy + 1, up, q > 0, s);
      if (t > 0.26) {   // the beam drops on, and the blade grows under it
        const q = U.clamp((t - 0.26) / 0.08, 0, 1), ty = gy - 111 * s - (1 - q * q) * 40, k = ease(0.36, 0.5, t), by = gy - G.blade(e) * s;
        if (k > 0) {
          ctx.globalAlpha = k; const sh = t > 0.5 && t < G.FALL ? Math.sin(t * 60) * 0.5 : 0;
          if (!e.dr) V.line(ctx, x, ty + 10, x, by - 20 * s, SNOW[1], 1);   // (the rope)
          if (t > G.FALL && !e.cut) { ctx.globalAlpha = 0.3; for (let i = 1; i < 4; i++) V.put(ctx, blade(), x, by - i * 11 * s, { sc: s, flip: e.dir < 0 }); ctx.globalAlpha = 1; for (const q2 of [-1, 0, 1]) V.px(ctx, x + q2 * 17 * s, by - 60 * s, 1, 44 * s, '#ffffff'); }
          ctx.save(); ctx.beginPath(); ctx.rect(x - 90, gy - 300, 180, 301); ctx.clip();
          V.put(ctx, blade(), x + sh + j, by, { sc: s, flip: e.dir < 0, ang: e.cut ? e.dir * 0.05 : 0 }); ctx.restore(); ctx.globalAlpha = 1;
          if (t > 0.5 && t < G.FALL) { const u = (t - 0.5) / (G.FALL - 0.5); V.star(ctx, x + U.lerp(-22, 22, u) * s * e.dir, by + U.lerp(16, -2, u) * s, 4, ICE[4], '#ffffff'); V.light(x, by + 8, 26 * s, '#ffffff', 0.4 * Math.sin(u * Math.PI)); }   // a glint running along the edge
        }
        V.put(ctx, lintel(), x + j, ty, { ay: 0.2, sc: s });
      }
      if (e.cut) { const q = (t - G.CUT) / 0.26; if (q < 1) { hoop(ctx, x, gy, 96 * s, q); V.px(ctx, x - 1 - (1 - q), gy - 130 * s, 2 + (1 - q) * 2, 130 * s * (1 - q * 0.7), '#ffffff'); V.light(x, gy - 14, 80 * s, '#d0f4ff', 0.9 * (1 - q)); } }
    },
  };

  // ------------------------------------------------------------ Absolute Zero
  /** A line of carved ice, middle at (x, y). */
  const inIce = (ctx, str, x, y, sc) => { const w = 6 * sc; let X = x - (str.length * w) / 2 + w / 2; for (const ch of str) { if (ch !== ' ') V.put(ctx, carved(ch === '0' ? 'O' : ch, sc), X, y); X += w; } };   // (the font's 0 has a line through it)
  /**
   * Frost on the inside of the screen: ferns of it, growing in from the edges. grow(k) paints whatever has grown since last time
   * (so a frame only ever pays for the new bits).
   */
  function rime(W, Ht, seed) {
    const cv = ERX.makeCanvas(W, Ht), c = cv.getContext('2d'), S = []; let n = 0, at = 0;
    const r = () => V.hash(seed, n++);
    const fern = (x, y, a, L, t0, d) => {
      const m = Math.round(L / 4), bend = (r() - 0.5) * 0.07;
      for (let i = 0; i < m; i++) {
        a += bend; const nx = x + Math.cos(a) * 4, ny = y + Math.sin(a) * 4, t = t0 + (i * 4) / 190; S.push([t, x, y, nx, ny, d]);
        if (d < 2) for (const s of [-1, 1]) { if ((i + (s > 0 ? 1 : 0)) % 2) continue; const l = L * 0.44 * (1 - i / m) * (0.55 + 0.6 * r()); if (l > 5) fern(nx, ny, a + s * 1.047, l, t + 0.03, d + 1); }
        x = nx; y = ny;
      }
    };
    const N = 30; for (let i = 0; i < N; i++) { const u = ((i + r() * 0.7) / N) * 2 * (W + Ht), L = 44 + r() * 70; if (u < W) fern(u, 0, 1.57 + (r() - 0.5) * 1.2, L, r() * 0.25, 0); else if (u < W + Ht) fern(W, u - W, 3.14 + (r() - 0.5) * 1.2, L, r() * 0.25, 0); else if (u < 2 * W + Ht) fern(u - W - Ht, Ht, -1.57 + (r() - 0.5) * 1.2, L * 0.7, r() * 0.25, 0); else fern(0, u - 2 * W - Ht, (r() - 0.5) * 1.2, L, r() * 0.25, 0); }
    for (const [x, y, a] of [[0, 0, 0.6], [W, 0, 2.54], [0, Ht, -0.5], [W, Ht, 3.64]]) fern(x, y, a, 150, 0, 0);
    S.sort((a, b) => a[0] - b[0]); const end = S[S.length - 1][0];
    for (let j = 0; j < 7; j++) { c.globalAlpha = 0.075; const m = 5 + j * 6; V.px(c, 0, 0, W, m * 0.7, '#e2effc'); V.px(c, 0, Ht - m * 0.6, W, m * 0.6, '#e2effc'); V.px(c, 0, 0, m, Ht, '#e2effc'); V.px(c, W - m, 0, m, Ht, '#e2effc'); }
    return { cv, grow(k) { while (at < S.length && S[at][0] <= k * end) { const [, x0, y0, x1, y1, d] = S[at++]; c.globalAlpha = [0.95, 0.75, 0.5][d]; V.line(c, x0, y0, x1, y1, ['#ffffff', '#d0f4ff', '#8ad4f4'][d], d ? 1 : 2); } } };
  }

  const ZERO = {
    life: 5.6, STOP: 2.3, BREATH: 2.62, BREAK: 3.08,
    /** The temperature at time t (kelvin). It's quick at first. The last few take forever. */
    K: (t) => Math.round(273 * Math.pow(1 - U.clamp((t - 0.15) / (ZERO.STOP - 0.15), 0, 1), 1.75)),
    /** How far the cold has got. */
    reach: (t) => 380 * Math.pow(U.clamp((t - 0.05) / 1.7, 0, 1), 0.75),
    spawn(e, g, A) {
      const p = A.p; e.x = p.cx; e.y = p.y + 10; e.fy = p.feet; e.seed = (Math.random() * 1e4) | 0; e.cold = new Map(); e.lastK = 273; e.cols = []; e.mono = [];
      for (let i = -25; i <= 25; i++) { const x = (Math.floor(p.cx / 16) + i) * 16, gy = A.ground(x + 8, p.y + 2); if (Math.abs(gy - p.feet) < 70) e.cols.push([x, gy]); }
      for (let i = 0; i < 15; i++) { const d = i % 2 ? 1 : -1, r = 46 + i * 19 + V.hash(e.seed, i) * 16, x = p.cx + d * r, gy = A.ground(x, p.y + 2); if (Math.abs(gy - p.feet) > 70) continue; const h = Math.round(52 + V.hash(e.seed + 1, i) * 64 + i * 2); e.mono.push({ x, gy, i, r, w: Math.round(h * (0.3 + 0.12 * V.hash(e.seed + 2, i))), h, a: (V.hash(e.seed + 3, i) - 0.5) * 0.5 + d * 0.12 }); }
      A.spawn(e, ZERO_SKY, { host: e }); A.spawn(e, ZERO_PANE, { host: e }); A.sfx('wind'); A.sfx('orbHum', { minGap: 0.3 });
    },
    update(e, dt, g, A) {
      const Z = ZERO, t = e.t, R = Z.reach(t), p = A.p;
      if (!e.brk) {
        const k = Z.K(t); if (k < e.lastK - 18 || (k < 12 && k < e.lastK)) { e.lastK = k; A.sfx('shardTink', { minGap: 0.05 }); }
        for (const o of A.targets()) {   // the cold reaches people one at a time
          if (o.tutorial) continue; const c = A.center(o);
          if (!e.cold.has(o.uid)) { if (Math.hypot(c.x - e.x, (c.y - e.y) * 1.2) > R) continue; e.cold.set(o.uid, o); A.damage(e, o, 0.6, 0); A.sfx('ice', { minGap: 0.06 }); splint(A, c.x, c.y, 8); flurry(A, c.x, c.y, 8); }
          if (!o.dead && o.applyStatus) { if (!o.status.freeze) o.applyStatus('freeze', 0); if (o.status.freeze) o.status.freeze.t = Math.max(o.status.freeze.t, 0.5); }
        }
        if (t < Z.STOP) {
          for (const m of e.mono) if (!m.on && R > m.r) { m.on = t; A.sfx('crystal', { minGap: 0.05 }); splint(A, m.x, m.gy - 4, 5, { angle: -1.57, spread: 1.6 }); mist(A, m.x, m.gy, 3); }
          if (Math.random() < dt * 90) flurry(A, p.cx + A.rnd(-240, 240), p.y - A.rnd(-10, 150), 1, { speed: [10, 60], life: [1.2, 2.6] });
          if (Math.random() < dt * 30) mist(A, e.x + A.rnd(-R, R) * 0.9, e.fy, 1, { speed: [5, 25], life: [0.6, 1.2] });
        }
      }
      if (t > Z.STOP && !e.stop) { e.stop = true; A.sfx('slowMo'); if (A.g.impact) A.g.impact(0.07); A.fx.flash('#ffffff', 0.5, 0.2); for (const q of g._vfxParts || []) q.hold = [q.vx, q.vy, q.grav]; }
      // nothing moves at zero: not even the snow
      if (e.stop && !e.brk) for (const q of g._vfxParts || []) { if (!q.hold) q.hold = [q.vx, q.vy, q.grav]; q.vx = q.vy = q.grav = q.wob = 0; q.t = Math.max(0, q.t - dt); q.vr = 0; }
      if (t > Z.BREATH && !e.br) { e.br = true; A.sfx('wind', { minGap: 0.1 }); }
      for (const [i, at] of [[1, 2.84], [2, 2.93], [3, 3.0]]) if (t > at && (e.cr || 0) < i) { e.cr = i; A.sfx('glassCrack', { minGap: 0.02 }); A.shake(1 + i, 0.07); }
      if (t > Z.BREAK && !e.brk) {
        e.brk = true;
        for (const q of g._vfxParts || []) if (q.hold) { const a = Math.atan2(q.y - e.y, q.x - e.x), v = 60 + Math.random() * 160; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v - 40; q.grav = 40; }
        for (const o of e.cold.values()) { if (o.dead) continue; const c = A.center(o); if (o.status) delete o.status.freeze; e.x = p.cx; A.damage(e, o, 8, 1.6); H.launch(o, 320); splint(A, c.x, c.y, 26, { speed: [90, 340] }); chips(A, e, c.x, c.y, 6, 230); flurry(A, c.x, c.y, 10, { speed: [40, 160] }); }
        for (const m of e.mono) if (m.on) { for (let i = 0; i < 4; i++) splint(A, m.x + Math.sin(m.a) * m.h * i * 0.25, m.gy - m.h * i * 0.25, 4, { speed: [60, 260] }); chips(A, e, m.x, m.gy - m.h * 0.5, 2, 180); }
        A.shake(16, 0.9); if (A.g.impact) A.g.impact(0.1); A.fx.flash('#d0f4ff', 0.8, 0.4); A.fx.ripple(e.x, e.y, 300, 0.8, 2.8); A.fx.focus(e.x, e.y, 0.5, '#ffffff'); A.sfx('shatter'); A.sfx('lightShatter'); A.sfx('boom'); A.sfx('shockwave'); A.sfx('crash');
        for (let i = 0; i < 90; i++) A.fx.emit('mote', p.cx + A.rnd(-250, 250), p.y - A.rnd(-20, 150), { vx: A.rnd(-12, 12), vy: A.rnd(6, 30), life: A.rnd(1.2, 2.6), col: ['#ffffff', '#d0f4ff', '#8ad4f4'][i % 3], size: 1, glow: 5, grav: 2 });   // diamond dust
      }
    },
    draw(e, ctx, ox, oy, A) {
      const Z = ZERO, t = e.t, R = Z.reach(t), x = e.x + ox, f = e.brk ? Math.max(0, 1 - (t - Z.BREAK) / 1.6) : 1;
      for (const [cx, gy] of e.cols) {   // the floor
        const d = Math.abs(cx + 8 - e.x); if (d > R) continue; const X = cx + ox, Y = gy + oy;
        ctx.globalAlpha = 0.5 * f; V.px(ctx, X, Y, 16, 5, ICE[2]); ctx.globalAlpha = 0.85 * f; V.px(ctx, X, Y - 1, 16, 2, ICE[4]); V.px(ctx, X, Y - 1, 16, 1, '#ffffff');
        for (let i = 0; i < 3; i++) { const h = 1 + V.hash(cx, i) * 4; V.px(ctx, X + V.hash(cx + 1, i) * 14, Y - h, 1, h, '#ffffff'); } ctx.globalAlpha = 0.5 * f; V.line(ctx, X + 4, Y + 4, X + 9, Y, '#ffffff', 1);
      }
      ctx.globalAlpha = 1;
      if (t < 1.75) { const q = t / 1.75; ctx.globalAlpha = 0.9 * (1 - q * 0.6); V.ring(ctx, x, e.fy + oy - 1, R, '#ffffff', 2, 0.14); V.ring(ctx, x, e.y + oy, R * 0.98, ICE[3], 1, 0.7); ctx.globalAlpha = 1; for (const d of [-1, 1]) V.light(x + d * R, e.fy + oy - 10, 40, COLD, 0.5 * (1 - q * 0.5)); }
      if (t > Z.BREATH && t < Z.BREATH + 0.4) { const q = (t - Z.BREATH) / 0.4, d = A.p.facing, mx = A.p.cx + d * 7 + ox, my = A.p.y + 8 + oy; for (let i = 0; i < 5; i++) { const u = q * 1.3 - i * 0.09; if (u <= 0 || u > 1) continue; ctx.globalAlpha = 0.6 * (1 - u); V.disc(ctx, mx + d * u * 42, my - u * 6 + Math.sin(i * 2) * 2, 1.5 + u * 6, '#e2effc'); } ctx.globalAlpha = 1; }   // you breathe on it
      if (e.brk) { const q = (t - Z.BREAK) / 0.6; if (q < 1) { hoop(ctx, x, e.fy + oy, 330, q, '#ffffff'); ctx.globalAlpha = 1 - q; V.ring(ctx, x, e.y + oy, 30 + q * 260, '#d0f4ff', 3); ctx.globalAlpha = 1; V.light(x, e.y + oy, 200, '#d0f4ff', 0.8 * (1 - q)); } }
    },
  };
  /** Behind everybody: the sky going dark, the temperature, and the crystals coming up. */
  const ZERO_SKY = {
    life: 5.6, layer: 'back',
    draw(e, ctx, ox, oy) {
      const Z = ZERO, h = e.host, t = h.t, W = ctx.canvas.width, Ht = ctx.canvas.height, f = U.clamp(Math.min(t / 0.5, (Z.BREAK + 1.5 - t) / 1.3), 0, 1); if (f <= 0) return;
      const cold = 1 - Z.K(t) / 273;
      ctx.globalAlpha = (0.5 + cold * 0.38) * f; V.px(ctx, 0, 0, W, Ht, '#071528'); for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.12 * f; V.px(ctx, 0, h.fy + oy - 24 * (4 - i), W, 24 * (4 - i), '#3f97cf'); } ctx.globalAlpha = 1;
      const cx = Math.round(W / 2), cy = 64;
      if (!h.brk) {
        for (const m of h.mono) if (m.on) { const k = Math.min(1, (t - m.on) / 0.16); ctx.save(); ctx.beginPath(); ctx.rect(0, -50, W, m.gy + oy + 51); ctx.clip(); V.put(ctx, monolith(m.i, m.w, m.h), m.x + ox, m.gy + oy + 4 + (1 - Math.pow(k, 0.6)) * m.h, { ay: 1, ang: m.a }); ctx.restore(); }
        if (t < Z.STOP) {
          const K0 = Z.K(t), j = cold * 2.2 * (1 - 0.5 * Math.random()), s = K0 + ' K';
          ctx.globalAlpha = f; inIce(ctx, s, cx + Math.sin(t * 60) * j, cy + Math.cos(t * 47) * j, 6);
          const n = Math.round(cold * 13), w = s.length * 18; for (let i = 0; i < n; i++) { const L = 3 + V.hash(h.seed, i) * 16 * cold, X = cx - w + ((i + 0.5) / n) * w * 2; V.px(ctx, X, cy + 22, 2, L, ICE[4]); V.px(ctx, X, cy + 22 + L, 1, 3, '#ffffff'); }   // it grows icicles of its own
        } else { const q = U.clamp((t - Z.STOP) / 0.12, 0, 1), s = t > 2.84 ? Math.sin(t * 150) * (t - 2.8) * 5 : 0; V.light(cx, cy + 14, 130, COLD, 0.35); ctx.globalAlpha = 1; if (q < 1) { V.put(ctx, carved('O', 12), cx, cy + 14, { sc: 1 + (1 - q) * 0.8 }); } else inIce(ctx, '0 K', cx + s, cy + 14, 12); V.px(ctx, cx - W * 0.5 * q, cy + 74, W * q, 1, '#ffffff'); }
      } else {
        if (!e.bits) { const pc = ERX.makeCanvas(230, 120), c = pc.getContext('2d'); inIce(c, '0 K', 115, 60, 12); e.bits = V.shatter(pc, 115, 60, 7, h.seed, '#ffffff').map((b, i) => Object.assign(b, { vx: (b.x - 115) * (1.4 + V.hash(h.seed, i)), vy: (b.y - 60) * 1.6 - 60, vr: (V.hash(h.seed + 1, i) - 0.5) * 7 })); }
        const q = t - Z.BREAK; ctx.globalAlpha = Math.max(0, 1 - q / 1.1); for (const b of e.bits) V.put(ctx, b.cv, cx - 115 + b.x + b.vx * q, cy + 14 - 60 + b.y + b.vy * q + 210 * q * q, { ax: b.ax, ay: b.ay, ang: b.vr * q }); ctx.globalAlpha = 1;
      }
    },
  };
  /** In front of everything: frost on the glass you're looking through. It cracks. Then it goes. */
  const ZERO_PANE = {
    life: 5.6, layer: 'screen',
    draw(e, ctx, ox, oy, A) {
      const Z = ZERO, h = e.host, t = h.t, W = ctx.canvas.width, Ht = ctx.canvas.height;
      if (!e.rm) e.rm = rime(W, Ht, h.seed);
      if (!h.brk) {
        if (h.stop) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.8 * Math.min(1, (t - Z.STOP) / 0.1); V.px(ctx, 0, 0, W, Ht, '#808080'); ctx.restore(); }
        e.rm.grow(U.clamp((t - 0.2) / (Z.STOP - 0.25), 0, 1)); ctx.globalAlpha = Math.min(1, t / 0.4) * 0.9; ctx.drawImage(e.rm.cv, 0, 0); ctx.globalAlpha = 1;
        if (h.cr) { const x = A.p.cx + A.p.facing * 44 + ox, y = A.p.y + oy; for (let i = 0; i < h.cr * 4; i++) { const a = (i / 12) * V.TAU * 1.9 + h.seed, P = V.boltPath(x, y, x + Math.cos(a) * W * 0.8, y + Math.sin(a) * W * 0.8, h.seed + i, 0.16, 4); for (let j = 2; j < P.length; j += 2) V.line(ctx, P[j - 2], P[j - 1], P[j], P[j + 1], '#ffffff', i < 4 ? 2 : 1); } }
        return;
      }
      if (!e.bits) e.bits = V.shatter(e.rm.cv, W / 2, Ht / 2, 9, h.seed + 3, '#ffffff').map((b, i) => Object.assign(b, { vx: (b.x - W / 2) * (0.5 + V.hash(h.seed, i)), vy: (b.y - Ht / 2) * 0.7 - 50 - V.hash(h.seed + 2, i) * 60, vr: (V.hash(h.seed + 1, i) - 0.5) * 3.4 }));
      const q = t - Z.BREAK; if (q > 1.3) return; ctx.globalAlpha = Math.max(0, 1 - q / 1.3);
      for (const b of e.bits) V.put(ctx, b.cv, b.x + b.vx * q, b.y + b.vy * q + 330 * q * q, { ax: b.ax, ay: b.ay, ang: b.vr * q, sc: 1 + q * 0.5 }); ctx.globalAlpha = 1;
    },
  };

  // ------------------------------------------------------------------ Shatter
  /** A piece of somebody's ice, on its way to somebody else. */
  const SPLINTER = {
    life: 0.7,
    spawn(e, g, A) { const c = A.center(e.tg), a = Math.atan2(c.y - e.y, c.x - e.x); e.vx = Math.cos(a) * 460; e.vy = Math.sin(a) * 460; e.a = a; e.dir = e.vx > 0 ? 1 : -1; },
    update(e, dt, g, A) {
      e.x += e.vx * dt; e.y += e.vy * dt; let got = false;
      A.hitR(e, e.x, e.y, 9, { kb: 0.5, dir: e.dir, onHit: () => { got = true; } });
      if (got || A.solid(e.x, e.y)) { e.dead = true; splint(A, e.x, e.y, 5); }
    },
    draw(e, ctx, ox, oy) { const x = e.x + ox, y = e.y + oy; V.line(ctx, x - e.vx * 0.05, y - e.vy * 0.05, x, y, ICE[3], 1); V.put(ctx, icicle(e.i || 0, 1), x, y, { ang: e.a, sc: 0.8 }); V.light(x, y, 10, COLD, 0.5); },
  };
  /** Somebody in a block of ice (drawn over them). f: how long they've been in it, left: how long they've got. */
  function encase(ctx, F, t, f, mk) {
    const b = t.box, w = Math.min(140, Math.round((b.w + 12) / 4) * 4), h = Math.min(150, Math.round((b.h + 11) / 4) * 4), st = t.status.freeze, left = st ? st.t : 0, j = left < 0.45 ? Math.round(Math.sin((F.A.g.t || 0) * 70)) : 0;
    const x = b.x + b.w / 2 + F.ox + j, gy = b.y + b.h + F.oy + 2, k = f < 0.13 ? Math.pow(f / 0.13, 0.6) : 1;
    rise(ctx, (mk || block)(w, h), x, gy, k);
    for (const [q, s, a] of [[-0.42, 0.34, -0.42], [0.44, 0.28, 0.5], [-0.2, 0.2, -0.2]]) V.put(ctx, icicle(1, 0), x + q * w, gy, { ax: 0, ang: -Math.PI / 2 + a, sc: s * h * 0.055 * k });   // little spikes round its feet
    if (k < 1) return;
    const g = ((F.A.g.t || 0) * 0.7 + (t.uid % 7) * 0.3) % 2.2; if (g < 0.5) V.star(ctx, x - w * 0.28 + g * w * 0.3, gy - h * (0.9 - g * 0.5), Math.round(3 * Math.sin(g * 2 * Math.PI)), ICE[4], '#ffffff');
    if (left < 0.45) for (let i = 0; i < 4; i++) { const P = V.boltPath(x, gy - h * 0.5, x + (i % 2 ? 1 : -1) * w * 0.45, gy - h * (i < 2 ? 0.92 : 0.1), t.uid + i, 0.3, 3); for (let q = 2; q < P.length; q += 2) V.line(ctx, P[q - 2], P[q - 1], P[q], P[q + 1], '#ffffff', 1); }
  }
  const inBlock = (A, t) => !t.tutorial && t.status && t.status.freeze && (A.g.t || 0) - (t._man || -9) > 0.1;

  // ---------------------------------------------------------------- the kit
  K.ice = {
    status: 'chill', fx: 'snow', ramp: ICE, crisp: true,
    block: ['Ice Wall', 'wall'], dash: ['Ice Slide', 'trail'],
    m1: M1, m1Up: WHEEL,
    s: [LOTUS, STORM, GLOBE, COLDSNAP, GUILLOTINE],
    icons: ['icelotus', 'snowman', 'snowglobe', 'coldsnap', 'guillotine'],
    glyphs: {
      icelotus: '....#..../...#o#.../.#.#o#.#./#o##o##o#/#oo#o#oo#/.#oowoo#./..#owo#../xx.###.xx/.xxxxxxx.',
      snowman: '...xxx.../..xxxxx../...www.../..wkwkw../...wyyy../n.rrrrr.n/.nwwkwwn./.wwwwwww./.wwwkwww.',
      snowglobe: '..#####../.#w...w#./#..w.G..#/#.w.GGG.#/#...GGG.#/.#wwwww#./..#####../.nnyyynn./nnnnnnnnn',
      coldsnap: '#...#...#/.#.#o#.#./..#.o.#../.#.#w#.#./#oowwwoo#/.#.#w#.#./..#.o.#../.#.#o#.#./#...#...#',
      guillotine: 'xxxxxxxxx/x.#####.x/x.#ooo#.x/x.#oo##.x/x.#o#...x/x.##....x/x.......x/x...r...x/xxxxxxxxx',
    },
    ult: {
      name: 'Absolute Zero', dmg: 28,
      desc: 'Everything is warm, if you think about it. 273 degrees above nothing. So you start counting down. At zero there is no sound, the snow hangs in the air, and nobody is moving but you. Then you breathe on it.',
      charge: {
        pose: 'raiseBoth', lift: 0,
        draw(ctx, x, y, k, t, A) {
          ctx.globalAlpha = 0.5 * k; V.px(ctx, 0, 0, ctx.canvas.width, ctx.canvas.height, '#071528'); ctx.globalAlpha = 1;
          const hy = y - 25;
          for (let i = 0; i < 26; i++) { const q = (t * 1.1 + i / 26) % 1, a = i * 2.4 + t * 0.8, r = 70 * (1 - q); V.px(ctx, x + Math.cos(a) * r, hy + Math.sin(a) * r * 0.7, 1 + (i % 2), 1 + (i % 2), i % 3 ? '#d0f4ff' : '#ffffff'); }   // the snow comes to you
          V.light(x, hy, 20 + 26 * k, COLD, 0.6 * k); V.flake(ctx, x, hy, 24, t * 0.6, Math.min(1, 0.12 + k * 1.15), ICE, 3);
          ctx.save(); ctx.beginPath(); ctx.rect(x - 90, y - 60, 180, 74); ctx.clip();   // and it comes up out of the floor round you
          for (let i = 0; i < 10; i++) { const q = U.clamp(k * 2 - Math.abs(i - 4.5) * 0.14, 0, 1), o = i - 4.5; if (q > 0 && Math.abs(o) > 0.6) V.put(ctx, icicle(i, 1), x + o * 9, y + 17, { ax: 0, ang: -1.57 + o * 0.1, sx: q * (0.5 + 0.3 * (i % 2)), sy: 0.8 }); }
          ctx.restore();
          ctx.globalAlpha = 0.7; V.ring(ctx, x, y + 18, 14 + ((t * 40) % 34), ICE[4], 1, 0.2); ctx.globalAlpha = 1;
          const b = (t * 0.9) % 1; ctx.globalAlpha = 0.5 * (1 - b); V.disc(ctx, x + A.p.facing * (7 + b * 10), y - 3 - b * 4, 1 + b * 4, '#e2effc'); ctx.globalAlpha = 1;   // your breath
        },
      },
      run(A, e0) { for (const ch of 'O123456789K') carved(ch, 6); carved('O', 12); carved('K', 12); A.spawn(e0, ZERO, {}); },
    },
    dashUp: {
      name: 'Black Ice', dmg: 13, life: 1.5,
      desc: 'You skate. Behind you, the floor turns to black glass. Whoever steps on it has both feet in the air before they know about it... and then it comes up at them.',
      update(e, dt, g, A) {
        if (H.dashing(e, A)) { const p = A.p; splint(A, p.cx - p.facing * 6, p.feet - 2, 2, { angle: p.facing > 0 ? Math.PI + 0.6 : -0.6, spread: 0.6, speed: [80, 220] }); if (Math.random() < 0.6) mist(A, p.cx - p.facing * 8, p.feet, 1); if (!e.go) { e.go = true; A.sfx('ice', { minGap: 0.05 }); } return; }
        if (!e.S) { e.S = H.span(e); e.S.x0 -= 10; e.S.x1 += 10; e.gy = A.ground((e.S.x0 + e.S.x1) / 2, e.S.f - 2); e.way = Math.sign(H.end(e).x - e.pts[0].x) || e.dir; e.n = Math.max(3, Math.round((e.S.x1 - e.S.x0) / 13)); e.sp = []; for (let i = 0; i < e.n; i++) e.sp.push({ q: (i + 0.5) / e.n, h: Math.round(20 + 16 * Math.sin(((i + 0.5) / e.n) * Math.PI) + (i % 3) * 5), w: 12 + (i % 2) * 3, on: false }); e.t0 = e.t; A.sfx('crystal', { minGap: 0.05 }); }
        const S = e.S, t = e.t - e.t0, L = S.x1 - S.x0;
        if (t < 0.5) A.tick(e, { x: S.x0, y: e.gy - 8, w: L, h: 10 }, 0.4, { mult: 0.3, kb: 0, onHit: (o) => { if (!o.immovable && !o.tutorial) { H.launch(o, 150); o.vx = e.way * 90; A.sfx('whoosh', { minGap: 0.1 }); } } });
        e.sp.forEach((q, i) => {
          const at = 0.52 + i * 0.026; if (q.on || t < at) return; q.on = true; const x = e.way > 0 ? S.x0 + q.q * L : S.x1 - q.q * L; q.x = x; if (i === 0) { e.hit.clear(); A.shake(3.5, 0.3); A.sfx('ice'); }
          A.hit(e, { x: x - 9, y: e.gy - q.h - 6, w: 18, h: q.h + 8 }, { mult: 1.2, kb: 0.5, dir: e.way, onHit: (o) => H.launch(o, 240) }); splint(A, x, e.gy - 4, 2, { angle: -1.57, spread: 1 }); A.sfx('shardTink', { minGap: 0.03 });
        });
        if (t > 1 && !e.brk) { e.brk = true; A.sfx('shardBurst', { minGap: 0.08 }); for (const q of e.sp) if (q.on) splint(A, q.x, e.gy - q.h * 0.5, 4, { speed: [20, 130] }); }
      },
      draw(e, ctx, ox, oy) {
        if (!e.S) return;
        const S = e.S, t = e.t - e.t0, x0 = S.x0 + ox, L = S.x1 - S.x0, gy = e.gy + oy, f = t > 1 ? Math.max(0, 1 - (t - 1) / 0.3) : Math.min(1, t / 0.08);
        ctx.globalAlpha = 0.9 * f; V.px(ctx, x0 + 3, gy - 2, L - 6, 1, '#5f86b8'); V.px(ctx, x0, gy - 1, L, 5, '#0a1226'); V.px(ctx, x0 + 2, gy + 4, L - 4, 1, '#16243e'); V.px(ctx, x0, gy - 1, L, 1, '#a8c8e8');
        for (let i = 0; i < L; i += 23) { const u = (i + t * 34) % (L - 8); V.line(ctx, x0 + u + 5, gy, x0 + u, gy + 4, '#3a5a8a', 1); V.px(ctx, x0 + u + 5, gy - 1, 4, 1, '#ffffff'); } ctx.globalAlpha = 1;
        if (t < 1) for (const q of e.sp) { if (!q.on) continue; const k = Math.min(1, (t - 0.52 - e.sp.indexOf(q) * 0.026) / 0.06); ctx.save(); ctx.beginPath(); ctx.rect(x0 - 40, gy - 200, L + 80, 201); ctx.clip(); V.put(ctx, V.ice('black' + q.w + '_' + q.h, q.w, q.h, { R: ['#04070f', '#0c1830', '#1c3258', '#3a5a8a', '#8ab0d8', '#f0faff'], seed: q.h, n: 5, a: 0.94, band: 13, P: [0.5, 0, 0.86, 0.4, 1, 1, 0, 1, 0.16, 0.4] }), q.x + ox, gy + 2 + (1 - k) * q.h, { ay: 1, ang: e.way * 0.18 }); ctx.restore(); }
      },
    },
    hitFx(A, x, y, dmg, e, sp) { splint(A, x, y, sp ? 2 : 3 + Math.min(8, Math.round(dmg / 4))); if (!sp) { flurry(A, x, y, 2); A.spawn(e, PRICK, { x, y, r: 8 + Math.min(12, dmg / 3), dmg: 0 }); } },
    passive: {
      // SHATTER: hit somebody who's frozen solid and the ice breaks: x2.5, and the pieces fly at everybody near them.
      init(m) { m.fz = new Map(); m.n = 0; m.pop = 0; m.brk = null; },
      power(m, e, tg) { const f = m.fz.get(tg.uid); if (!f || f.t < 0.3 || e.soft || e.isUlt || !tg.status || !tg.status.freeze) return 1; m.brk = tg; return 2.5; },
      onHit(m, A, tg, dmg, e) {
        if (m.brk !== tg) return;
        m.brk = null; m.pop = 1; delete tg.status.freeze; m.fz.delete(tg.uid);
        const c = A.center(tg), b = tg.box; let n = 0;
        A.sfx('shatter', { minGap: 0.05 }); A.shake(Math.min(8, 3 + dmg / 12), 0.2); A.fx.ripple(c.x, c.y, 60, 0.3, 1.2); A.g.floatText(c.x, b.y - 24, 'SHATTER!', '#d0f4ff');
        splint(A, c.x, c.y, 22, { speed: [80, 300] }); chips(A, e, c.x, c.y, 5 + Math.min(6, Math.round(b.w / 10)), 190); mist(A, c.x, b.y + b.h, 5);
        for (const o of H.nearby(A, c.x, c.y, 130)) if (o.t !== tg && n < 5) A.spawn(e, SPLINTER, { x: c.x, y: c.y, tg: o.t, i: n++, dmg: dmg * 0.35, kb: 0.5 });
      },
      update(m, A, dt) {
        m.pop = Math.max(0, m.pop - dt * 1.6); m.n = 0; const seen = new Set();
        for (const t of A.targets()) if (t.status && t.status.freeze) { seen.add(t.uid); let f = m.fz.get(t.uid); if (!f) { f = { t: 0 }; m.fz.set(t.uid, f); if (inBlock(A, t)) A.sfx('ice', { minGap: 0.08 }); } f.t += dt; m.n++; }
        for (const id of [...m.fz.keys()]) if (!seen.has(id)) m.fz.delete(id);
      },
      draw(ctx, F) { for (const t of F.A.targets()) if (inBlock(F.A, t)) encase(ctx, F, t, (F.m.fz.get(t.uid) || { t: 0 }).t); },
      hud(ctx, x, y, m, el, t, T) {
        const n = Math.min(4, m.n || 0), on = Math.floor(t * 7) % 2;
        for (let i = 0; i < 4; i++) { T.rect(ctx, x + i * 7, y - 2, 6, 7, T.ink); T.rect(ctx, x + i * 7 + 1, y - 1, 4, 5, i < n ? (on ? '#d0f4ff' : '#8ad4f4') : '#12243c'); if (i < n) { T.rect(ctx, x + i * 7 + 1, y - 1, 2, 1, '#ffffff'); T.rect(ctx, x + i * 7 + 4, y + 2, 1, 2, '#4a9ad0'); } }
        if (m.pop > 0 || n) ERX.Font.draw(ctx, m.pop > 0 ? 'SHATTER!' : 'FROZEN: HIT IT!', x + 31, y - 2, { color: m.pop > 0 || on ? '#ffffff' : '#8ad4f4', outline: T.ink });
      },
    },
  };

  // ---------------------------------------------------------------- the block
  if (ERX.Guards) ERX.Guards.ice = {
    sound: 'glass',
    draw(ctx, G) {
      const { x, bot, t, d, up, k } = G, cv = wall(up), w = cv.width, h = cv.height, j = k < 0.33 ? Math.round(Math.sin(t * 55)) : 0, X = Math.round(x - w / 2) + j, Y = bot - h + 1;
      if (d < 0) V.put(ctx, cv, X + w / 2, Y + h / 2, { flip: true }); else ctx.drawImage(cv, X, Y);
      const n = k < 0.33 ? 5 : k < 0.66 ? 3 : k < 0.95 ? 1 : 0;   // white cracks, more of them as your guard goes
      for (let i = 0; i < n; i++) { const a = i * 1.3 + 0.4, P = V.boltPath(X + w * 0.6, Y + h * 0.5, X + w * 0.5 + Math.cos(a) * w * 0.55, Y + h * 0.5 + Math.sin(a) * h * 0.5, i + 3, 0.3, 3); for (let q = 2; q < P.length; q += 2) V.line(ctx, P[q - 2], P[q - 1], P[q], P[q + 1], '#ffffff', 1); }
      const g = (t * 0.6) % 1.4; if (g < 1) { ctx.globalAlpha = 0.6; V.line(ctx, X + 3, Y + g * h + 4, X + w - 4, Y + g * h - 8, '#ffffff', 1); ctx.globalAlpha = 1; }
      for (let i = 0; i < 5; i++) V.px(ctx, X - 3 + i * 6, bot - 1 - (i % 2), 4, 2, SNOW[2 + (i % 2)]);
      V.light(x, bot - h * 0.5, 18, COLD, 0.2);
    },
    hit(g, x, y, d) {
      V.burst(g, 'shard', x, y, 18, { speed: [70, 240], angle: d > 0 ? 0 : Math.PI, spread: 2.4, R: ICE.slice(1), size: [2, 5], life: [0.3, 0.7], grav: 380 });
      V.burst(g, 'flake', x, y, 8, { speed: [20, 90], angle: d > 0 ? 0 : Math.PI, spread: 2.4, col: '#ffffff', size: [1, 2], life: [0.4, 1] });
    },
  };

  // ==================================================================
  // AWAKENED: the Aurora Monarch
  // ==================================================================
  /*
   * Opal ice, with the northern lights shut up inside it. It's your winter now. Everybody else is just standing in it.
   * Passive: HANGING ICE. Every hit hangs an icicle in the air over that enemy's head, pointing down. There's room for five.
   * When the fifth one goes up, they all come down.
   *
   *   M1    Frost Fang          two cuts that freeze in the air and stay there. The third one breaks them both
   *   S1    Glacier Spear       it doesn't stop at the first person. Or the second. Everybody stops at the same time
   *   S2    Frozen Domain       a cathedral of ice, with a floor like a mirror, and a ceiling full of swords
   *   S3    Frost Wolf          the size of a horse. It's a good dog. It isn't good to anybody else
   *   S4    Ice Skater Slash    build the track as you skate it: up, over, and upside down
   *   S5    Snowball Avalanche  it starts in your hand. It picks people up as it goes
   *   ULT   Absolute Zero       you don't freeze the enemy. You freeze the picture. Then you cut it up
   *   DASH  Glacial Afterimage  three of you stay behind, in ice. Then they go off
   *   BLOCK Frozen Fortress     a castle. A small one. With a flag
   */
  const AW = ERX.Awakened, W = ERX.AwkHelp, OLD = AW.ice || {};
  // ART-BEGIN-AWK
  const OPAL = ['#0a0c2c', '#26377e', '#5a82e0', '#a6ccff', '#e6f2ff', '#ffffff'];      // the monarch's ice
  const NIGHT = ['#05061a', '#10164a', '#25358a', '#4a6cd0', '#9ac0ff', '#eef6ff'];     // the same, in the dark
  const AUR = ['#3affb0', '#4af0e8', '#6ab4ff', '#a884ff', '#ff8ae8'];                   // northern lights, from the hem up
  const TINT = ['#3affb0', '#b48aff', '#4af0e8', '#ff9ae8'];
  const opal = (key, w, h, o) => V.ice('op' + key, w, h, Object.assign({ R: OPAL, tint: TINT, a: 0.82 }, o));

  /** A curtain of northern lights from x0 to x1 with its hem along y, h tall. It's made of light, and it moves. */
  function aurora(ctx, x0, x1, y, h, t, a, seed) {
    if (a <= 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let x = Math.round(x0); x < x1; x += 2) {
      const u = (x - x0) / (x1 - x0), ed = Math.sin(u * Math.PI), ray = 0.5 + 0.5 * Math.sin(u * 46 + t * 1.9 + Math.sin(u * 11 + seed) * 3), yb = Math.round(y + Math.sin(u * 8 + t * 0.8 + seed) * h * 0.1 + Math.sin(u * 19 - t * 1.2 + seed * 2) * h * 0.05), hh = h * (0.5 + 0.5 * Math.abs(Math.sin(u * 5 + t * 0.4 + seed)));
      for (let j = 0; j < 5; j++) { ctx.globalAlpha = a * ed * [0.5, 0.36, 0.25, 0.16, 0.08][j] * (0.45 + 0.55 * ray); ctx.fillStyle = AUR[j]; ctx.fillRect(x, Math.round(yb - (hh * (j + 1)) / 5), 2, Math.ceil(hh / 5)); }
      ctx.globalAlpha = a * ed * (0.35 + 0.5 * ray); ctx.fillStyle = '#c8ffe8'; ctx.fillRect(x, yb, 2, 1);
    }
    ctx.restore();
  }
  /** The fang: a curved blade of opal, pointing right, hilt at the left end. */
  const fang = () => V.pic('iafang', 46, 18, (c) => {
    c.drawImage(opal('fangA', 40, 16, { seed: 11, n: 6, ax: 0.15, band: 13, P: [0, 0.42, 0.3, 0.2, 0.7, 0.12, 1, 0, 0.86, 0.5, 0.55, 0.86, 0.18, 1, 0, 0.8] }), 6, 0);
    V.px(c, 0, 8, 8, 4, NIGHT[1]); V.px(c, 0, 8, 8, 1, NIGHT[4]); V.px(c, 6, 4, 3, 11, NIGHT[2]); V.px(c, 6, 4, 1, 11, OPAL[4]); V.px(c, 2, 9, 2, 2, AUR[0]);
  });
  /** The long one, for stabbing: a thorn of ice with barbs along it, pointing right. */
  const tusk = () => V.pic('iatusk', 100, 22, (c) => {
    for (const [x, y, w, h, a, s] of [[30, 8, 17, 6, -0.5, 1], [32, 14, 17, 6, 0.5, 2], [52, 8, 14, 5, -0.42, 3], [54, 13, 14, 5, 0.42, 4]]) V.put(c, opal('tuskb' + s, w, h, { seed: 130 + s, n: 3, ax: 0, band: 0, P: [0, 0.2, 0.4, 0, 1, 0.5, 0.4, 1, 0, 0.8] }), x, y, { ax: 0, ang: a });
    c.drawImage(opal('tuskA', 90, 13, { seed: 17, n: 9, ax: 0, a: 0.94, band: 19, P: [0, 0.3, 0.1, 0.08, 0.34, 0, 0.7, 0.22, 1, 0.5, 0.7, 0.76, 0.34, 1, 0.1, 0.9, 0, 0.7] }), 10, 4);
    V.px(c, 0, 9, 12, 4, NIGHT[1]); V.px(c, 0, 9, 12, 1, NIGHT[4]); V.px(c, 10, 4, 3, 13, NIGHT[2]); V.px(c, 10, 4, 1, 13, OPAL[4]); V.px(c, 4, 10, 2, 2, AUR[0]);
  });
  /** One tooth of a frozen cut, root at the left end. */
  const tooth = (i, w, h) => opal('tooth' + (i % 3) + '_' + w + 'x' + h, w, h, { seed: 14 + (i % 3), n: 3, ax: 0, a: 0.9, band: 0, P: [0, 0.16, 0.3, 0, 1, 0.56, 0.3, 0.92, 0, 0.84] });
  /** The Glacier Spear, pointing right. */
  const SPEAR = [132, 32];
  const gspear = () => V.pic('iaspear', SPEAR[0], SPEAR[1], (c) => {
    for (let x = 4; x < 92; x++) { const tw = Math.sin(x * 0.42); V.px(c, x, 13, 1, 6, NIGHT[1]); V.px(c, x, 14, 1, 4, tw > 0 ? OPAL[2] : NIGHT[2]); V.px(c, x, 14 + Math.round((tw + 1) * 1.2), 1, 1, '#ffffff'); if (x % 13 < 2) V.px(c, x, 13, 1, 6, AUR[(x / 13 | 0) % 4]); }
    for (const [x, y, w, h, a, s] of [[84, 11, 24, 10, -2.62, 21], [84, 21, 24, 10, 2.62, 22], [10, 13, 20, 7, -2.7, 23], [10, 19, 20, 7, 2.7, 24], [22, 13, 16, 6, -2.7, 25], [22, 19, 16, 6, 2.7, 26]]) V.put(c, opal('spb' + s, w, h, { seed: s, n: 3, ax: 0, band: 0, P: [0, 0.2, 0.4, 0, 1, 0.5, 0.4, 1, 0, 0.8] }), x, y, { ax: 0, ang: a });
    c.drawImage(opal('spA', 58, 26, { seed: 27, n: 11, ax: 0, band: 17, P: [0, 0.4, 0.12, 0.16, 0.3, 0, 1, 0.5, 0.3, 1, 0.12, 0.84, 0, 0.6] }), 74, 3);
    V.line(c, 80, 16, 128, 16, '#ffffff', 1);
  });
  /** The cathedral: pointed arches full of coloured ice with the lights behind it, and a window that's a snowflake. */
  const HALL = [296, 176];
  function cathedral() {
    return V.pic('iacathedral', HALL[0], HALL[1], (c, w, h) => {
      const bw = 52, x0 = 18, fl = h - 6, B = [0, 1, 2, 3, 4].map((i) => (i === 2 ? { x: x0 + 2.5 * bw, half: 19, spring: 46, top: 33 } : { x: x0 + (i + 0.5) * bw, half: 18, spring: 64, top: 34 }));
      const wide = (b, y) => { if (y <= b.spring) return b.half; const u = (y - b.spring) / b.top; return u >= 1 ? 0 : (b.half * (Math.sqrt(1 - u * u * 0.75) - 0.5)) / 0.5; };   // half its width, y px up: two arcs leaning on each other
      const roof = (x) => { const d = Math.abs(x - B[2].x); return d < bw / 2 + 4 ? 162 - d * 1.5 : 112 + (Math.floor(x / 4) % 2 ? 3 : 0); };
      for (let x = x0 - 2; x < x0 + 5 * bw + 2; x++) {   // the wall
        const t = roof(x); for (let y = 0; y < t; y++) { let hole = false; for (const b of B) if (Math.abs(x + 0.5 - b.x) < wide(b, y)) hole = true; if (hole) continue; const yy = fl - 1 - y, n = V.hash(Math.floor(x / 9 + (Math.floor(y / 7) % 2) * 0.5) * 31 + Math.floor(y / 7), 3); V.px(c, x, yy, 1, 1, y > t - 2 ? '#ffffff' : y > t - 4 ? OPAL[3] : y % 7 === 0 ? NIGHT[0] : n > 0.8 ? NIGHT[2] : NIGHT[1]); }
      }
      for (const b of B) for (let y = 0; y < b.spring + b.top; y++) {   // the glass: diamonds of it
        const ww = wide(b, y); if (ww < 1) break; const yy = fl - 1 - y, q = y / (b.spring + b.top);
        for (let x = Math.round(b.x - ww); x < Math.round(b.x + ww); x++) {
          const u = x - Math.round(b.x) + 200, p1 = (u + y) % 11, p2 = (u - y + 400) % 11, k = V.hash(Math.floor((u + y) / 11) * 5 + Math.round(b.x), Math.floor((u - y + 400) / 11) * 3 + 2);
          if (p1 === 0 || p2 === 0) { c.globalAlpha = 0.95; V.px(c, x, yy, 1, 1, NIGHT[1]); continue; }
          c.globalAlpha = 0.5 + k * 0.4; V.px(c, x, yy, 1, 1, k > 0.93 ? '#e8fff8' : AUR[Math.min(4, Math.max(0, Math.floor(q * 4.4 + (k - 0.5) * 1.6)))]);
          if (p1 === 1 && p2 < 7) { c.globalAlpha = 0.6; V.px(c, x, yy, 1, 1, '#ffffff'); }
        }
        c.globalAlpha = 1; for (const s of [-1, 1]) { V.px(c, b.x + s * ww - (s > 0 ? 0 : 3), yy, 3, 1, OPAL[3]); V.px(c, b.x + s * ww - (s > 0 ? -2 : 3), yy, 1, 1, s > 0 ? OPAL[2] : '#ffffff'); }
      }
      c.globalAlpha = 1; for (const b of B) { V.poly(c, [b.x, fl - b.spring - b.top - 9, b.x + 4, fl - b.spring - b.top - 1, b.x, fl - b.spring - b.top + 3, b.x - 4, fl - b.spring - b.top - 1], OPAL[4]); V.px(c, b.x - 1, fl - b.spring - b.top - 3, 2, 3, AUR[1]); }
      const rx = B[2].x, ry = fl - 109; V.disc(c, rx, ry, 22, NIGHT[0]);   // the rose window
      for (let i = 0; i < 12; i++) { const an = (i / 12) * V.TAU; V.disc(c, rx + Math.cos(an) * 15.5, ry + Math.sin(an) * 15.5, 3.6, AUR[i % 5]); V.disc(c, rx + Math.cos(an + 0.26) * 8.5, ry + Math.sin(an + 0.26) * 8.5, 2, AUR[(i + 2) % 5]); }
      V.ring(c, rx, ry, 22, OPAL[4], 2); V.ring(c, rx, ry, 20, NIGHT[2], 1); V.flake(c, rx, ry, 19, 0.52, 1, OPAL, 3);
      for (let i = 0; i <= 5; i++) {   // the columns, and a spire on every one
        const x = x0 + i * bw, mid = i === 2 || i === 3, ch = mid ? 130 : 116, sh = mid ? 46 : i === 0 || i === 5 ? 34 : 40;
        c.drawImage(opal('col' + ch + '_' + i, 11, ch, { seed: 31 + i, n: 10, band: 23, a: 1, P: [0.1, 0, 0.9, 0, 0.84, 0.06, 0.84, 0.94, 1, 1, 0, 1, 0.16, 0.94, 0.16, 0.06] }), x - 5, fl - ch);
        for (const y of [fl - ch - 2, fl - ch + 44, fl - 46]) { V.px(c, x - 7, y, 15, 3, OPAL[3]); V.px(c, x - 7, y, 15, 1, '#ffffff'); V.px(c, x - 7, y + 3, 15, 1, NIGHT[0]); }
        c.drawImage(opal('spire' + sh + '_' + i, mid ? 13 : 11, sh, { seed: 41 + i, n: 5, band: 15, a: 1, P: [0.5, 0, 0.7, 0.4, 1, 1, 0, 1, 0.3, 0.4] }), x - (mid ? 6 : 5), fl - ch - 2 - sh); V.star(c, x, fl - ch - sh - 1, 2, AUR[0], '#ffffff');
        V.px(c, x - 8, fl - 5, 17, 5, OPAL[2]); V.px(c, x - 8, fl - 5, 17, 1, '#ffffff');
      }
      for (const s of [0, 1, 2]) { const q = 24 + s * 5; V.px(c, w / 2 - 2 - q, fl + s * 2, q * 2, 2, OPAL[4 - s]); V.px(c, w / 2 - 2 - q, fl + s * 2, q * 2, 1, '#ffffff'); }   // three steps up to the door
    });
  }
  /** One of the swords in the ceiling, point down. */
  const sword = (i) => V.pic('iasword' + (i % 3), 13, 46, (c) => { c.drawImage(opal('sw' + (i % 3), 9, 36, { seed: 51 + (i % 3), n: 4, band: 15, P: [0.1, 0, 0.9, 0, 0.94, 0.72, 0.5, 1, 0.06, 0.72] }), 2, 10); V.px(c, 0, 8, 13, 3, NIGHT[3]); V.px(c, 0, 8, 13, 1, '#ffffff'); V.px(c, 5, 0, 3, 9, NIGHT[2]); V.px(c, 5, 0, 1, 9, OPAL[4]); V.disc(c, 6, 1, 2, AUR[i % 4]); });

  // the wolf is put together from parts, so that it can run, bite and howl
  const WOLF = [92, 56];
  const wbody = () => opal('wbody', 50, 25, { seed: 61, n: 13, ax: 0.1, band: 19, P: [0, 0.34, 0.16, 0.14, 0.46, 0.16, 0.74, 0, 0.94, 0.1, 1, 0.46, 0.92, 0.9, 0.74, 1, 0.56, 0.78, 0.34, 0.62, 0.16, 0.86, 0.03, 0.72] });
  const wmane = () => opal('wmane', 34, 32, { seed: 62, n: 10, ax: 0.7, band: 13, P: [0, 0.24, 0.24, 0.26, 0.2, 0.04, 0.46, 0.14, 0.52, 0, 0.8, 0.18, 1, 0.42, 0.9, 0.78, 0.66, 1, 0.5, 0.8, 0.3, 0.86, 0.3, 0.62, 0.06, 0.6, 0.2, 0.42] });
  const whead = () => V.pic('iawhead', 36, 26, (c) => {   // (the neck joint is at 8, 16)
    c.drawImage(opal('wear2', 8, 12, { R: NIGHT, seed: 64, n: 2, band: 0, P: [0.3, 0, 1, 0.9, 0.5, 1, 0, 0.7] }), 11, 0);
    c.drawImage(opal('wheadA', 34, 18, { seed: 63, n: 8, ax: 0.1, band: 15, P: [0, 0.3, 0.2, 0.08, 0.42, 0.14, 0.6, 0.4, 0.96, 0.46, 1, 0.66, 0.9, 0.82, 0.5, 0.84, 0.3, 1, 0.06, 0.9] }), 2, 6);
    c.drawImage(opal('wear1', 8, 13, { seed: 65, n: 2, band: 0, P: [0.34, 0, 1, 0.9, 0.4, 1, 0, 0.74] }), 6, 0);
    V.px(c, 33, 13, 3, 3, NIGHT[0]); V.px(c, 33, 13, 2, 1, NIGHT[3]); V.poly(c, [17, 11, 23, 13, 18, 14], NIGHT[0]); V.px(c, 18, 12, 4, 1, AUR[0]); V.px(c, 19, 12, 2, 1, '#ffffff');
    for (const x of [22, 25, 28, 31]) { V.px(c, x, 20, 2, 1, '#ffffff'); V.px(c, x, 21, 1, 2, '#ffffff'); }
  });
  const wjaw = () => V.pic('iawjaw', 22, 9, (c) => { c.drawImage(opal('wjawA', 22, 7, { seed: 66, n: 3, ax: 0, band: 0, P: [0, 0.1, 0.9, 0, 1, 0.4, 0.8, 1, 0.2, 0.9] }), 0, 2); for (const x of [9, 12, 15, 18]) V.px(c, x, 0, 1, 3, '#ffffff'); });
  const wtail = () => opal('wtail', 32, 16, { seed: 67, n: 5, ax: 0.2, band: 11, P: [0, 0.3, 0.14, 0.34, 0.2, 0.02, 0.5, 0.16, 1, 0.5, 1, 0.8, 0.6, 0.86, 0.3, 1, 0.22, 0.72, 0.06, 0.64] });
  /** The legs, frame by frame (four of a gallop, then standing): [front, front, back, back], each hip, knee, paw. */
  const GAIT = [
    [[61, 33, 72, 35, 83, 41], [57, 34, 66, 39, 76, 46], [22, 30, 12, 36, 3, 45], [26, 31, 18, 39, 9, 48]],
    [[61, 33, 66, 42, 68, 53], [57, 34, 59, 43, 57, 54], [22, 30, 15, 38, 8, 42], [26, 31, 21, 40, 13, 46]],
    [[61, 33, 59, 42, 48, 46], [57, 34, 62, 43, 53, 50], [22, 30, 30, 39, 41, 47], [26, 31, 33, 41, 35, 53]],
    [[61, 33, 70, 37, 69, 45], [57, 34, 65, 40, 72, 47], [22, 30, 20, 41, 14, 53], [26, 31, 28, 42, 24, 54]],
    [[61, 33, 62, 43, 62, 54], [56, 34, 56, 44, 55, 54], [22, 30, 17, 41, 21, 54], [27, 31, 24, 42, 28, 54]],
  ];
  /** The whole animal, feet at (x, gy), facing d. fr: 0..3 running, 4 standing. nod: its head turned up (-) or down, jaw: 0..1 open. */
  function wolf(ctx, x, gy, d, s, fr, nod, jaw) {
    const sm = ctx.imageSmoothingEnabled, bob = [-1, 1, 2, 0, 0][fr], L = GAIT[fr];
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(gy)); ctx.scale(d * s, s); ctx.translate(-WOLF[0] / 2, -54);
    const leg = (q, far) => { const [a, b, c0, e, f, g] = q, C = far ? [NIGHT[0], NIGHT[2], NIGHT[3]] : [NIGHT[1], OPAL[3], '#ffffff']; V.line(ctx, a, b + bob, c0, e, C[0], 8); V.line(ctx, c0, e, f, g, C[0], 5); V.line(ctx, a, b + bob, c0, e, C[1], 6); V.line(ctx, c0, e, f, g, C[1], 3); V.line(ctx, a - 1, b + bob - 1, c0 - 1, e - 1, C[2], 1); V.line(ctx, c0 - 1, e, f - 1, g - 1, C[2], 1); V.px(ctx, f - 2, g - 2, 6, 3, C[0]); V.px(ctx, f - 1, g - 2, 5, 2, C[1]); };
    leg(L[1], true); leg(L[3], true);
    V.put(ctx, wtail(), 18, 25 + bob, { ax: 1, ay: 0.7, ang: [0.25, 0.1, -0.15, 0.05, 0.5][fr] });
    ctx.drawImage(wbody(), 16, 14 + bob);
    leg(L[2]); leg(L[0]);
    V.put(ctx, wmane(), 59, 22 + bob, { ang: (nod || 0) * 0.5 || 1e-6 });
    ctx.save(); ctx.translate(66, 18 + bob); ctx.rotate(nod || 0); V.put(ctx, wjaw(), 6, 5, { ax: 0, ay: 0.3, ang: 0.08 + (jaw || 0) * 0.65 }); ctx.drawImage(whead(), -8, -16); ctx.restore();
    ctx.restore(); ctx.imageSmoothingEnabled = sm;
  }
  /** The snowball, r px across its middle: things have stuck to it. */
  const snowball = (r) => V.pic('iaball' + r, r * 2 + 4, r * 2 + 4, (c, w) => {
    const m = w / 2; V.disc(c, m, m, r, SNOW[0]); V.disc(c, m - r * 0.04, m - r * 0.05, r - 1, SNOW[1]); V.disc(c, m - r * 0.12, m - r * 0.14, r * 0.84, SNOW[2]); V.disc(c, m - r * 0.26, m - r * 0.3, r * 0.5, '#ffffff');
    c.save(); c.beginPath(); c.arc(m, m, r - 0.5, 0, V.TAU); c.clip();
    for (let i = 0; i < r * 1.6; i++) { const a = V.hash(i, 5) * V.TAU, q = Math.sqrt(V.hash(i, 6)) * r * 0.94, x = m + Math.cos(a) * q, y = m + Math.sin(a) * q; V.px(c, x, y, 2, 1, i % 3 ? SNOW[1] : SNOW[0]); V.px(c, x, y - 1, 2, 1, '#ffffff'); }
    for (let q = 0; q < 1; q += 0.6 / r) { const a = q * 12; V.px(c, m + Math.cos(a) * r * 0.86 * q, m + Math.sin(a) * r * 0.86 * q, 1, 1, SNOW[0]); }   // it's rolled up, like a carpet
    if (r > 11) { V.line(c, m + r * 0.5, m - r * 0.6, m + r * 0.8, m - r * 0.3, '#5a3418', 2); V.line(c, m + r * 0.7, m - r * 0.42, m + r * 0.78, m - r * 0.6, '#5a3418', 1); V.px(c, m - r * 0.7, m + r * 0.3, 5, 3, '#c8303a'); }   // a stick, a mitten
    if (r > 17) { V.px(c, m - 3, m + r * 0.62, 7, 3, '#ff8a2a'); V.px(c, m + 3, m + r * 0.62, 2, 2, '#ffb45a'); V.px(c, m + r * 0.3, m + r * 0.45, 3, 3, '#14101c'); V.px(c, m + r * 0.55, m + r * 0.3, 3, 3, '#14101c'); }   // (that used to be a snowman)
    c.restore();
  });
  /** The castle you block with. */
  const castle = (up) => V.pic('iacastle' + (up ? 1 : 0), 34, up ? 52 : 44, (c, w, h) => {
    const top = up ? 14 : 8;
    const tower = (x, y, tw, s) => { c.drawImage(opal('tw' + s + (up ? 'u' : ''), tw, h - y, { R: s % 2 ? NIGHT : OPAL, seed: 71 + s, n: 7, band: 19, a: 0.9, P: [0.06, 0, 0.94, 0, 1, 1, 0, 1] }), x, y); for (let i = 0; i < tw; i += 4) { V.px(c, x + i, y - 3, 3, 4, OPAL[3]); V.px(c, x + i, y - 3, 3, 1, '#ffffff'); V.px(c, x + i + 2, y - 2, 1, 3, OPAL[2]); } };
    tower(2, top + 12, 30, 1); tower(0, top + 2, 11, 2); tower(23, top + 2, 11, 4); tower(11, top - 2, 12, 3);
    for (let y = top + 18; y < h - 3; y += 7) V.px(c, 3, y, 28, 1, NIGHT[2]);
    V.poly(c, [12, h, 12, h - 12, 17, h - 18, 22, h - 12, 22, h], NIGHT[0]); for (const x of [14, 17, 20]) V.px(c, x, h - 15, 1, 15, NIGHT[3]); V.px(c, 12, h - 8, 10, 1, NIGHT[3]);   // the gate
    for (const [x, y, col] of [[4, top + 10, AUR[0]], [27, top + 10, AUR[0]], [15, top + 6, AUR[3]]]) { V.px(c, x, y, 3, 5, NIGHT[0]); V.px(c, x + 1, y + 1, 1, 4, col); V.px(c, x, y + 2, 3, 2, col); }
  });
  /** An icicle hanging in the air, point down. */
  const hanger = (i) => opal('hang' + (i % 3), 8, 23, { seed: 81 + (i % 3), n: 3, band: 9, a: 0.92, P: [0.1, 0.1, 0.5, 0, 0.9, 0.1, 0.8, 0.5, 0.5, 1, 0.2, 0.5] });
  // ART-END-AWK

  // ------------------------------------------------------------ shared effects
  const NGLOW = '#8ac0ff';                                                              // what opal ice glows like
  const osplint = (A, x, y, n, o) => splint(A, x, y, n, Object.assign({ R: OPAL.slice(1) }, o));
  const lights = (A, x, y, n, o) => A.fx.burst('mote', x, y, n, Object.assign({ speed: [10, 80], col: AUR, size: [1, 2], life: [0.5, 1.3], glow: 6, grav: -16 }, o));
  const abig = (e) => (e.up ? 1.3 : 1);
  if (ERX.SfxBank && !ERX.SfxBank.wolfHowl) ERX.SfxBank.wolfHowl = (a, d, t) => {   // (it goes up, it holds, it comes down, and a second one answers)
    for (const [f, at, v, len] of [[392, 0, 0.1, 1.15], [523, 0.32, 0.045, 1]]) {
      a.tone(d, { wave: 'triangle', freq: f * 0.62, freqEnd: f, slideTime: 0.28, t: t + at, dur: 0.32, vol: v, attack: 0.06, release: 0.05 });
      a.tone(d, { wave: 'triangle', freq: f, freqEnd: f * 0.7, slideTime: len, t: t + at + 0.3, dur: len, vol: v, attack: 0.03, release: 0.4, vibrato: f * 0.02, vibratoRate: 5.5, vibratoDelay: 0.2 });
      a.tone(d, { wave: 'sine', freq: f * 2, freqEnd: f * 1.4, slideTime: len, t: t + at + 0.3, dur: len, vol: v * 0.22, attack: 0.1, release: 0.4, vibrato: f * 0.04, vibratoRate: 5.5 });
    }
    a.noiseBurst(d, { t, dur: 1.1, vol: 0.03, type: 'bandpass', freq: 900, Q: 1.4, attack: 0.3, release: 0.6 });
  };
  /**
   * A floor like a mirror: whatever is standing above gy (x0..x1), upside down under it, n px deep.
   * Only for effects on the 'screen' layer (that's where the finished picture is). e keeps the little canvas it needs.
   */
  function mirror(e, ctx, x0, x1, gy, n, f, t) {
    const W0 = ctx.canvas.width, H0 = ctx.canvas.height; x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W0, Math.round(x1)); gy = Math.round(gy); n = Math.min(n, H0 - gy); const w = x1 - x0, tall = Math.min(gy, Math.round(n * 1.7));
    if (n < 4 || w < 8 || tall < 4 || f <= 0.01) return;
    if (!e.glass) e.glass = ERX.makeCanvas(W0, 120);
    const c = e.glass.getContext('2d'), th = Math.min(120, tall); c.clearRect(0, 0, W0, 120); c.drawImage(ctx.canvas, x0, gy - th, w, th, 0, 0, w, th);
    ctx.globalAlpha = 0.86 * f; V.px(ctx, x0, gy, w, n, NIGHT[0]);
    for (let y = 0; y < n; y += 2) { const q = y / n, sx = Math.round(Math.sin(y * 0.4 + t * 2.4) * q * 2.2), sy = th - 2 - Math.round(q * (th - 4)); ctx.globalAlpha = f * 0.68 * (1 - q * 0.85); ctx.drawImage(e.glass, 0, sy, w, 2, x0 + sx, gy + y, w, 2); }
    ctx.globalAlpha = 0.9 * f; V.px(ctx, x0, gy, w, 1, '#ffffff'); ctx.globalAlpha = 0.4 * f; V.px(ctx, x0, gy + 1, w, 1, NGLOW);
    for (let i = 0; i < 7; i++) { const X = x0 + V.hash(i, 31) * w; ctx.globalAlpha = 0.25 * f; V.line(ctx, X, gy + 2, X - 14 - V.hash(i, 32) * 16, gy + n * 0.7, '#e6f2ff', 1); } ctx.globalAlpha = 1;   // (somebody has been skating on it)
  }

  // --------------------------------------------------------------- Frost Fang
  /** A cut that has frozen (2 of them), drawn once: the curve of it, and teeth growing off the outside. Its middle is the middle of the swing. */
  const CUTS = [[-0.42, 1.18, 37], [0.46, 1.12, 42]];   // [where it points, how far each way, radius]
  const frozen = (v) => V.pic('iafrozen' + v, 148, 148, (c) => {
    const [mid, span, r] = CUTS[v], n = 13;
    for (let i = 0; i < n; i++) { const u = i / (n - 1), a = mid - span + u * 2 * span, k = Math.pow(Math.sin(Math.PI * (0.08 + u * 0.84)), 0.8), L = Math.round((9 + 19 * k) * (i % 2 ? 0.72 : 1)); V.put(c, tooth(i, L, 5 + Math.round(k * 4)), 74 + Math.cos(a) * (r - 4), 74 + Math.sin(a) * (r - 4), { ax: 0, ang: a + (v ? 0.42 : -0.42) }); }
    V.crescent(c, 74, 74, r, mid, 9, OPAL, span); V.crescent(c, 74, 74, r - 4, mid, 3, [NIGHT[1], NIGHT[2], AUR[1]], span * 0.82);
  });
  const HUNG = {
    life: 2.6,
    spawn(e, g) { e.born = g.t || 0; e.seed = (Math.random() * 100) | 0; },
    update(e, dt, g, A) {
      const b = A.p._fangAt || -9, now = g.t || 0;
      if (e.brk) return;
      if (b > e.born && now >= b + e.wait) {   // (stabbed)
        e.brk = true; e.bt = e.t; e.life = e.t + 0.34; A.hitR(e, e.x + e.dir * 22 * e.s, e.y, 44 * e.s, { mult: 0.85, kb: 0.5, dir: e.dir }); A.shake(2.5, 0.12); A.sfx('shatter', { minGap: 0.05 });
        const [mid, span, r] = CUTS[e.v]; for (let i = 0; i < 12; i++) { const a = mid - span + (i / 11) * 2 * span, x = e.x + e.dir * Math.cos(a) * r * e.s, y = e.y + Math.sin(a) * r * e.s; osplint(A, x, y, 2, { speed: [70, 260] }); if (i % 3 === 0) lights(A, x, y, 1); }
      } else if (e.t > e.life - 0.3) { e.brk = true; e.bt = e.t; e.soft = true; }   // (nobody did)
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, s = e.s, d = e.dir, cv = frozen(e.v), [mid, span, r] = CUTS[e.v];
      if (e.brk) {
        const q = (e.t - e.bt) / (e.life - e.bt);
        if (e.soft) { ctx.globalAlpha = 1 - q; V.put(ctx, cv, x, y + q * q * 10, { flip: d < 0, sc: s }); ctx.globalAlpha = 1; return; }
        for (let i = 0; i < 9; i++) { const a = mid - span + (i / 8) * 2 * span, rr = (r + q * 60 * (0.6 + V.hash(e.seed, i))) * s; V.put(ctx, tooth(i, 18, 7), x + d * Math.cos(a) * rr, y + Math.sin(a) * rr + q * q * 22, { ang: (d > 0 ? a : Math.PI - a) + q * 5 * (i % 2 ? 1 : -1), sc: s * (1 - q * 0.6) }); }
        V.light(x + d * r * 0.7 * s, y, 60 * s, '#e0f0ff', 0.6 * (1 - q)); return;
      }
      const k = Math.min(1, e.t / 0.1);
      if (k < 1) {   // the cut itself, with the fang at the front of it
        const a0 = e.v ? mid - span : mid + span, a1 = e.v ? mid + span : mid - span, A0 = d > 0 ? a0 : Math.PI - a0, A1 = d > 0 ? a1 : Math.PI - a1, a = U.lerp(A0, A1, k);
        V.slash(ctx, x, y, r * s + 4, A0, A1, 13 * s, ['#26377e', '#5a82e0', '#8ae8ff', '#ffffff'], 0.12 + k * 0.3); V.put(ctx, fang(), x + Math.cos(a) * r * 0.55 * s, y + Math.sin(a) * r * 0.55 * s, { ax: 0.2, ang: a, sc: s * 0.8 });
        if (k < 0.6) return;
      }
      const j = e.t < 0.2 ? Math.sin(e.t * 90) * 1.2 : 0, bob = Math.sin(e.t * 2.4 + e.v) * 0.8;
      V.put(ctx, cv, x + j, y + bob, { flip: d < 0, sc: s * (k < 1 ? 0.94 : 1) });
      V.light(x + d * Math.cos(mid) * r * s, y + Math.sin(mid) * r * s, 34 * s, NGLOW, 0.26);
      const g = (e.t * 0.9 + e.v * 0.4) % 1.1; if (g < 0.6) { const a = mid - span + (g / 0.6) * 2 * span; V.star(ctx, x + d * Math.cos(a) * r * s, y + bob + Math.sin(a) * r * s, 3, OPAL[4], '#ffffff'); }   // a glint running along it
    },
  };
  const FANGS = {
    name: 'Frost Fang', dmg: 10, cd: 0.34, kind: 'custom', life: 0.2,
    desc: 'Two cuts, up and down, with a fang of ice. They freeze solid where you made them, and hang there in the air. Then you stab straight through them both.',
    spawn(e, g, A) {
      e.step = H.combo(A, '_ifang', 1); H.at(e, A, 4, 0); e.s = H.sc(e) * 0.8;
      if (e.step < 2) { A.spawn(e, HUNG, { x: e.x, y: e.y, v: e.step, s: e.s, dmg: e.dmg * 0.7, wait: 0.02 + (1 - e.step) * 0.05 }); A.sfx('swing', { minGap: 0.04 }); A.sfx('ice', { minGap: 0.05 }); }
      else { e.life = 0.46; A.p.ab.cd.m1 = 0.46; A.p._fangAt = (g.t || 0) + 0.08; A.sfx('whoosh', { minGap: 0.05 }); A.p.vx += e.dir * 60; }
    },
    update(e, dt, g, A) {
      const s = e.s, d = e.dir;
      if (e.step < 2) { if (!e.did) { e.did = true; A.hitR(e, e.x + d * 24 * s, e.y + (e.step ? 8 : -8) * s, 37 * s, { kb: 0.25, dir: d }); } return; }
      H.at(e, A, 6, 0);
      if (!e.did && e.t > 0.07) {
        e.did = true; A.hit(e, { x: d > 0 ? e.x - 6 : e.x - 88 * s, y: e.y - 13 * s, w: 94 * s, h: 26 * s }, { mult: 1.5, kb: 1.1, dir: d }); A.shake(3.5, 0.14); A.sfx('crystal', { minGap: 0.05 });
        osplint(A, e.x + d * 82 * s, e.y, 10, { angle: d > 0 ? 0 : Math.PI, spread: 1.3 }); lights(A, e.x + d * 60 * s, e.y, 6);
      }
    },
    draw(e, ctx, ox, oy) {
      if (e.step < 2) return;
      const s = e.s, d = e.dir, t = e.t, x = e.x + ox, y = e.y + oy, k = t < 0.07 ? (t / 0.07) * 0.2 - 0.12 : Math.min(1, Math.pow((t - 0.07) / 0.05, 0.5)), f = U.clamp((e.life - t) / 0.16, 0, 1);
      ctx.globalAlpha = f;
      if (t > 0.07) for (let i = 0; i < 6; i++) { const u = U.clamp((t - 0.07) / 0.22, 0, 1), yy = (i - 2.5) * 4.2 * s, L = (64 - Math.abs(i - 2.5) * 13) * s; ctx.globalAlpha = f * (1 - u); V.px(ctx, d > 0 ? x + u * 30 : x - u * 30 - L, y + yy, L, 1, i % 2 ? '#ffffff' : AUR[i % 5]); }
      ctx.globalAlpha = f; V.put(ctx, tusk(), x + d * (k * 14 - 12) * s, y + 1, { ax: 0, flip: d < 0, sc: s }); ctx.globalAlpha = 1;
      if (t > 0.07 && t < 0.2) { const q = (t - 0.07) / 0.13; ctx.globalAlpha = 1 - q; V.ring(ctx, x + d * 88 * s, y, 4 + q * 16 * s, '#ffffff', 1); V.ring(ctx, x + d * 88 * s, y, 2 + q * 10 * s, AUR[1], 1); ctx.globalAlpha = 1; }
      V.light(x + d * 84 * s * Math.max(0, k), y, 20 * s, '#d0e8ff', 0.5 * f);
    },
  };

  // ----------------------------------------------------------- Glacier Spear
  /** The glacier it leaves: [dx, w, h, lean, which]. The first five stand behind whoever is in it. */
  const BERGS = [[-50, 20, 62, -0.46, 0], [49, 21, 66, 0.42, 1], [-25, 24, 92, -0.2, 2], [27, 25, 98, 0.18, 3], [1, 29, 118, -0.02, 4], [-64, 14, 34, -0.74, 5], [66, 14, 36, 0.72, 1], [-36, 15, 40, -0.4, 3], [38, 15, 44, 0.4, 2], [-12, 17, 38, -0.12, 0], [16, 16, 34, 0.18, 5]];
  const berg = (i, w, h) => opal('berg' + i + '_' + w + 'x' + h, w, h, { seed: 91 + i * 3, n: 9, band: 21, a: 0.62, P: i % 2 ? [0.4, 0, 0.8, 0.12, 1, 1, 0, 1, 0.12, 0.2] : [0.62, 0, 0.94, 0.17, 0.98, 1, 0.02, 1, 0.2, 0.13] });
  const paintBergs = (e, ctx, ox, oy, back) => {
    if (!e.land || e.brk) return;
    const q = e.t - e.land, x = e.cx + ox, gy = e.gy + oy, s = e.s, j = e.t > e.land + 0.68 ? Math.sin(e.t * 130) * 1.2 : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 200, gy - 260, 400, 261); ctx.clip();
    BERGS.forEach(([dx, w, h, a, i], n) => { if (n < 5 !== back) return; const k = U.clamp((q - Math.abs(dx) * 0.0016) / 0.11, 0, 1); if (k <= 0) return; const g = Math.pow(k, 0.55) * (k < 1 ? 1.08 : 1); V.put(ctx, berg(i, w, h), x + dx * s + j, gy + 3 + (1 - Math.min(1, g)) * h * s, { ay: 1, ang: a, sc: s }); });
    ctx.restore();
  };
  const BERG_BACK = { life: 2, layer: 'back', update(e) { if (e.host.dead || e.host.brk) e.dead = true; }, draw(e, ctx, ox, oy) { paintBergs(e.host, ctx, ox, oy, true); } };
  const GSPEAR = {
    name: 'Glacier Spear', dmg: 24, cd: 6, mp: 6, kind: 'custom', life: 2.4, THROW: 0.22, FLY: 0.31,
    desc: 'A spear as long as a bus. It goes through the first person it meets, and takes them with it to meet the second. Where it lands, there\'s a glacier.',
    spawn(e, g, A) { H.at(e, A, 0, 0); e.s = e.up ? 1.2 : 1; e.held = []; e.tx = e.x; e.ty = e.y; e.ang = 0; A.sfx('crystal'); A.sfx('orbHum', { minGap: 0.3 }); },
    update(e, dt, g, A) {
      const G = GSPEAR, t = e.t, d = e.dir, s = e.s, p = A.p;
      if (t < G.THROW) { e.tx = p.cx + d * 66 * s - d * 22 * s * ease(0.08, 0.2, t); e.ty = p.y - 3 * s; if (Math.random() < dt * 60) lights(A, e.tx - d * A.rnd(0, 120) * s, e.ty + A.rnd(-8, 8), 1); return; }
      if (!e.go) { e.go = true; e.x0 = e.tx; e.y0 = e.ty; p.vx -= d * 90; A.sfx('whoosh'); A.sfx('swing'); A.shake(3, 0.12); A.fx.burst('ringp', e.x0 - d * 40, e.y0, 1, { speed: [0, 0], R: OPAL, size: 6, grow: 34, life: 0.3 }); }
      if (!e.land) {
        const q = (t - G.THROW) / G.FLY, v = 600; e.tx += d * v * dt; e.ang = 0.4 * ease(0.35, 1, q);
        const fl = A.ground(e.tx - d * 10, e.y0 - 6); e.ty = U.lerp(e.y0, fl + 5, ease(0.2, 1, q)); const ca = Math.cos(e.ang), sa = Math.sin(e.ang);
        A.hit(e, { x: Math.min(e.tx, e.tx - d * 100 * s) - 4, y: e.ty - 22 * s - sa * 40 * s, w: 100 * s + 8, h: 40 * s + sa * 40 * s }, { mult: 0.5, kb: 0, dir: d, onHit: (o) => { e.held.push({ t: o, off: (26 + e.held.length * 17) * s }); A.sfx('punchHit', { minGap: 0.03 }); osplint(A, A.center(o).x, A.center(o).y, 8); } });
        for (const h of e.held) grip(A, h.t, e.tx - d * ca * h.off, Math.min(e.ty - sa * h.off, A.ground(e.tx, e.y0 - 6) - h.t.box.h * 0.5), 40, dt);
        if (Math.random() < 0.9) { osplint(A, e.tx - d * A.rnd(20, 120) * s, e.ty + A.rnd(-6, 6), 1, { speed: [10, 60] }); lights(A, e.tx - d * A.rnd(60, 130) * s, e.ty, 1, { speed: [5, 30] }); }
        if (A.solid(e.tx, e.ty - 6) || q >= 1) {
          e.land = t; e.cx = e.tx - d * 22 * s; e.gy = A.ground(e.cx, Math.min(e.ty, e.y0) - 4); A.spawn(e, BERG_BACK, { host: e }); e.x = e.cx; e.hit.clear();
          A.hitR(e, e.cx, e.gy - 24 * s, 66 * s, { mult: 0.6, kb: 0, onHit: (o) => { freeze(e, o, 1.3); if (!e.held.some((h) => h.t === o)) e.held.push({ t: o, off: 0 }); } }); for (const h of e.held) freeze(e, h.t, 1.3);
          A.shake(9, 0.35); A.sfx('landSlam'); A.sfx('crash', { minGap: 0.05 }); A.sfx('ice'); A.fx.ripple(e.cx, e.gy - 10, 100 * s, 0.4, 1.6); if (A.g.impact) A.g.impact(0.05);
          osplint(A, e.cx, e.gy - 8, 22, { speed: [80, 300], angle: -1.57, spread: 2.4 }); mist(A, e.cx, e.gy, 14, { speed: [40, 150] }); A.fx.decal('frost', e.cx, e.gy, { w: 150 * s, life: 4.5 });
        }
        return;
      }
      const q = t - e.land;
      if (!e.brk) { e.held.forEach((h, i) => grip(A, h.t, e.cx + (i - (e.held.length - 1) / 2) * 15 * s, e.gy - Math.max(16, h.t.box.h * 0.5 + 5) - (i % 2) * 12, 16, dt)); if (Math.random() < dt * 20) twinkle(A, e.cx + A.rnd(-50, 50) * s, e.gy - A.rnd(10, 100) * s, 1); }
      if (q > 0.82 && !e.brk) {
        e.brk = true; e.hit.clear(); A.hitR(e, e.cx, e.gy - 34 * s, 92 * s, { mult: 1.5, kb: 1.1, onHit: (o) => { if (o.status) delete o.status.freeze; H.launch(o, 320); } });
        A.shake(11, 0.4); A.sfx('shatter'); A.sfx('lightShatter'); A.sfx('crash'); A.fx.flash('#bfe0ff', 0.32, 0.16); A.fx.ripple(e.cx, e.gy - 30, 130 * s, 0.45, 1.8);
        for (const [dx, , h, a] of BERGS) for (let i = 1; i <= 3; i++) { const L = h * s * i * 0.3, X = e.cx + dx * s + Math.sin(a) * L, Y = e.gy - Math.cos(a) * L; osplint(A, X, Y, 3, { speed: [70, 300] }); if (i === 2) { chips(A, e, X, Y, 1, 210); lights(A, X, Y, 2, { speed: [30, 130] }); } }
        mist(A, e.cx, e.gy, 16, { speed: [50, 200] });
      }
      if (q > 1.2) e.dead = true;
    },
    draw(e, ctx, ox, oy) {
      const G = GSPEAR, t = e.t, d = e.dir, s = e.s, x = e.tx + ox, y = e.ty + oy;
      if (!e.brk) {
        const k = t < G.THROW ? Math.min(1, t / 0.14) : 1, shake = e.land && t - e.land < 0.2 ? Math.sin(t * 110) * 0.05 * (1 - (t - e.land) / 0.2) : 0;
        if (e.go && !e.land) {   // a piece of the northern lights, tied to the end of it
          for (let b = 0; b < 5; b++) { let X = x - d * 112 * s * Math.cos(e.ang), Y = y - 112 * s * Math.sin(e.ang) + (b - 2) * 3; for (let i = 0; i < 9; i++) { const nx = X - d * 11, ny = Y + Math.sin(t * 22 - i * 0.9 + b * 0.5) * (1 + i * 0.5); ctx.globalAlpha = 0.75 * (1 - i / 9); V.line(ctx, X, Y, nx, ny, AUR[b], 2); X = nx; Y = ny; } }
          ctx.globalAlpha = 1; for (const q of [-1, 1]) V.line(ctx, x - d * 4, y + q * 3, x - d * 30 * s, y + q * 17 * s, '#ffffff', 1);
        }
        ctx.save(); if (e.land) { ctx.beginPath(); ctx.rect(0, -100, ctx.canvas.width, e.gy + oy + 104); ctx.clip(); }
        V.put(ctx, gspear(), x, y, { ax: 1, flip: d < 0, ang: d * e.ang + shake || 1e-6, sx: s * Math.max(0.15, k), sy: s }); ctx.restore();
        V.light(x - d * 24 * s, y, 40 * s, NGLOW, 0.4); if (t < G.THROW) V.star(ctx, x - d * 6, y, Math.round(7 * (1 - t / G.THROW)), AUR[1], '#ffffff');
      }
      paintBergs(e, ctx, ox, oy, false);
      if (e.land) {
        const X = e.cx + ox, gy = e.gy + oy, q = (t - e.land) / 0.4; if (q < 1) { hoop(ctx, X, gy, 120 * s, q, '#ffffff'); V.light(X, gy - 30, 100 * s, '#d0e8ff', 0.6 * (1 - q)); }
        if (!e.brk) V.light(X, gy - 40 * s, 70 * s, NGLOW, 0.22);
        else { const u = (t - e.land - 0.82) / 0.38; ctx.globalAlpha = Math.max(0, 1 - u); V.ring(ctx, X, gy - 34 * s, (24 + u * 90) * s, '#ffffff', 3); V.ring(ctx, X, gy - 34 * s, (14 + u * 66) * s, AUR[1], 2); ctx.globalAlpha = 1; V.light(X, gy - 34 * s, 120 * s, '#d0e8ff', 0.7 * Math.max(0, 1 - u)); }
      }
    },
  };

  // ----------------------------------------------------------- Frozen Domain
  /** A sword out of the ceiling. */
  const SWORD = {
    life: 1.5,
    spawn(e) { e.y = e.top; e.i = e.i || 0; },
    update(e, dt, g, A) {
      const t = e.t;
      if (t < 0.24) return;
      if (!e.down) {
        if (!e.snd) { e.snd = true; A.sfx('swing', { minGap: 0.06 }); }
        e.y += 620 * dt; A.hitR(e, e.x, Math.min(e.y, e.gy - 8), 13 * e.s, { mult: 1, kb: 0.2 });
        if (e.y >= e.gy) { e.y = e.gy; e.down = t; A.sfx('shardTink', { minGap: 0.03 }); A.shake(1.6, 0.07); osplint(A, e.x, e.gy - 2, 5, { angle: -1.57, spread: 2 }); }
      } else if (t > e.down + 0.55) { e.dead = true; osplint(A, e.x, e.gy - 16, 7, { speed: [20, 120] }); lights(A, e.x, e.gy - 18, 2); }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, gy = e.gy + oy, t = e.t, s = e.s;
      if (t < 0.24) { const k = t / 0.24; ctx.globalAlpha = k * 0.8; V.ring(ctx, x, gy - 1, 14 * (1.3 - k * 0.6), AUR[1], 1, 0.24); ctx.globalAlpha = k * 0.3; V.px(ctx, x, y, 1, gy - y, '#e0f0ff'); ctx.globalAlpha = 1; V.put(ctx, sword(e.i), x, y - (1 - k) * 22, { ay: 0.9, sc: s * Math.max(0.2, k) }); return; }
      if (!e.down) { ctx.globalAlpha = 0.6; V.px(ctx, x - 2, y - 92, 1, 54, AUR[0]); V.px(ctx, x + 2, y - 92, 1, 54, AUR[3]); V.px(ctx, x, y - 110, 1, 70, '#ffffff'); ctx.globalAlpha = 1; }
      const j = e.down && t - e.down < 0.2 ? Math.sin(t * 90) * 0.09 * (1 - (t - e.down) / 0.2) : 0; V.put(ctx, sword(e.i), x, y + (e.down ? 4 : 0), { ay: 1, sc: s, ang: j + (e.down ? (e.i % 2 ? 0.1 : -0.08) : 0) || 1e-6 }); V.light(x, y - 18, 18, NGLOW, 0.4);
    },
  };
  /** Behind everybody: the night, the lights, and the building. */
  const DOM_BACK = {
    life: 6, layer: 'back',
    draw(e, ctx, ox, oy) {
      const h = e.host, D = DOMAIN, t = h.t, f = U.clamp(Math.min(t / 0.4, (h.life - t) / 0.55), 0, 1), x = h.cx + ox, gy = h.gy + oy; if (h.dead || f <= 0) { if (h.dead) e.dead = true; return; }
      ctx.globalAlpha = 0.72 * f; V.px(ctx, 0, 0, ctx.canvas.width, ctx.canvas.height, NIGHT[0]); ctx.globalAlpha = 1;
      for (let i = 0; i < 40; i++) { ctx.globalAlpha = f * (0.3 + 0.5 * Math.abs(Math.sin(t * 1.6 + i))); V.px(ctx, V.hash(i, 41) * ctx.canvas.width, V.hash(i, 42) * (gy - 60), 1, 1, i % 5 ? '#9ac0ff' : '#ffffff'); } ctx.globalAlpha = 1;
      aurora(ctx, x - 230, x + 230, gy - 92, 96, t, 0.75 * f, 3);
      if (!h.brk) {
        const k = U.clamp((t - 0.08) / (D.UP - 0.08), 0, 1), g = 1 - Math.pow(1 - k, 2.4), j = k < 1 ? Math.sin(t * 80) * 1.2 : 0; rise(ctx, cathedral(), x + j, gy + 1, g);
        ctx.globalAlpha = 0.34; V.px(ctx, x - 136, gy - 170 * g, 272, 170 * g, NIGHT[0]); ctx.globalAlpha = 1;   // (it's night in there: you should be able to see who you're hitting)
        if (k >= 1) { for (let i = 0; i < 5; i++) { const X = x + (i - 2) * 52, pu = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.3); V.light(X, gy - 52, 44, AUR[i % 5], 0.2 * pu); } V.light(x, gy - 115, 34, '#d0e8ff', 0.4); }
        return;
      }
      if (!e.bits) e.bits = V.shatter(cathedral(), HALL[0] / 2, HALL[1] * 0.45, 8, h.seed, '#ffffff').map((b, i) => Object.assign(b, { vx: (b.x - HALL[0] / 2) * (0.5 + V.hash(h.seed, i) * 0.6), vy: -50 - V.hash(h.seed + 1, i) * 130, vr: (V.hash(h.seed + 2, i) - 0.5) * 4.5 }));
      const q = t - h.brk; ctx.globalAlpha = Math.max(0, 1 - q / 0.62); for (const b of e.bits) V.put(ctx, b.cv, x - HALL[0] / 2 + b.x + b.vx * q, gy + 1 - HALL[1] + b.y + b.vy * q + 420 * q * q, { ax: b.ax, ay: b.ay, ang: b.vr * q || 1e-6 }); ctx.globalAlpha = 1;
    },
  };
  /** On top of everything: the floor. */
  const DOM_FLOOR = { life: 6, layer: 'screen', draw(e, ctx, ox, oy) { const h = e.host; if (h.dead) { e.dead = true; return; } const f = U.clamp(Math.min((h.t - 0.2) / 0.3, (h.life - h.t) / 0.5), 0, 1), w = 160 * U.clamp((h.t - 0.15) / 0.35, 0, 1); mirror(e, ctx, h.cx + ox - w, h.cx + ox + w, h.gy + oy, 58, f, h.t); } };
  const DOMAIN = {
    name: 'Frozen Domain', dmg: 6, cd: 9, mp: 8, kind: 'custom', life: 5, UP: 0.5, END: 4.3,
    desc: 'A cathedral made of ice comes up round everybody. The windows are lovely. The floor is so clean you can see yourself in it, and nobody can stand up on it. There are swords in the ceiling.',
    spawn(e, g, A) {
      const p = A.p; H.at(e, A, 0, 0); e.s = abig(e); const ax = A.aim(e, 220); e.cx = ax !== null ? (ax + p.cx) / 2 + e.dir * 26 : p.cx + e.dir * 70; e.gy = H.floor(A, p.cx); e.seed = (Math.random() * 1e4) | 0; e.nx = 0.7; e.sl = new Map(); e.n = 0; e.x = e.cx;
      A.spawn(e, DOM_BACK, { host: e }); A.spawn(e, DOM_FLOOR, { host: e }); A.sfx('crystal'); A.sfx('rumble', { dur: 0.7 }); A.sfx('ice');
    },
    in(e, c) { return Math.abs(c.x - e.cx) < 152 && c.y > e.gy - 190 && c.y < e.gy + 8; },
    update(e, dt, g, A) {
      const D = DOMAIN, t = e.t, s = e.s;
      if (t < D.UP) { A.shake(2.4, 0.06); if (Math.random() < dt * 90) { const x = e.cx + A.rnd(-140, 140); osplint(A, x, e.gy - 3, 1, { angle: -1.57, spread: 1.2 }); mist(A, x, e.gy, 1); } }
      if (t > D.UP && !e.on) { e.on = true; A.sfx('lightShatter'); A.sfx('thud'); A.shake(5, 0.25); A.fx.flash('#a8d0ff', 0.22, 0.2); lights(A, e.cx, e.gy - 80, 30, { speed: [40, 190] }); A.hit(e, { x: e.cx - 152, y: e.gy - 170, w: 304, h: 176 }, { mult: 1, kb: 0 }); }
      if (e.on && !e.brk) {
        const inside = [];
        for (const o of A.targets()) {   // nobody can stand up in here
          if (o.tutorial || o.dead) continue; const c = A.center(o); if (!D.in(e, c)) continue; inside.push(o); if (o.immovable || (o.status && o.status.freeze)) continue;
          let v = e.sl.get(o.uid); if (v === undefined) { v = (c.x < e.cx ? 1 : -1) * 74; e.sl.set(o.uid, v); }
          if (!H.shove(A, o, v * dt, 0) || (c.x - e.cx) * Math.sign(v) > 128) e.sl.set(o.uid, -v);
          if (Math.random() < dt * 9) osplint(A, c.x - Math.sign(v) * 6, e.gy - 2, 1, { angle: v > 0 ? 3.6 : -0.5, spread: 0.6, speed: [40, 110] });
        }
        e.nx -= dt;
        if (e.nx <= 0 && t < D.END - 0.35) { e.nx = e.up ? 0.15 : 0.21; const o = inside.length ? inside[e.n % inside.length] : null, c = o && A.center(o), x = c && e.n % 3 < 2 ? c.x + (e.sl.get(o.uid) || 0) * 0.26 : e.cx + A.rnd(-135, 135); A.spawn(e, SWORD, { x: U.clamp(x, e.cx - 146, e.cx + 146), top: e.gy - 148, gy: A.ground(x, e.gy - 20), i: e.n++, s: s * 1.3, dmg: e.dmg * 1.15 }); }
        if (Math.random() < dt * 14) flurry(A, e.cx + A.rnd(-140, 140), e.gy - A.rnd(90, 160), 1, { speed: [4, 18], life: [1.6, 2.6] });
      }
      if (t > D.END && !e.brk) {   // closing time
        e.brk = t; e.hit.clear(); e.x = e.cx; A.hit(e, { x: e.cx - 158, y: e.gy - 180, w: 316, h: 190 }, { mult: 4, kb: 0.8, onHit: (o) => H.launch(o, 260) }); A.shake(12, 0.5); if (A.g.impact) A.g.impact(0.05); A.sfx('shatter'); A.sfx('lightShatter'); A.sfx('crash'); A.fx.flash('#d0e8ff', 0.4, 0.2); A.fx.ripple(e.cx, e.gy - 60, 190, 0.5, 2);
        for (let i = 0; i < 26; i++) { const x = e.cx + A.rnd(-140, 140), y = e.gy - A.rnd(10, 150); osplint(A, x, y, 3, { speed: [50, 260] }); if (i % 3 === 0) lights(A, x, y, 3, { speed: [20, 120] }); }
      }
    },
    draw(e, ctx, ox, oy) { const x = e.cx + ox, gy = e.gy + oy, q = (e.t - DOMAIN.UP) / 0.4; if (q > 0 && q < 1) { hoop(ctx, x, gy, 190, q, '#ffffff'); V.light(x, gy - 60, 180, '#a8d0ff', 0.5 * (1 - q)); } },
  };

  // -------------------------------------------------------------- Frost Wolf
  const WOLFY = {
    name: 'Frost Wolf', dmg: 18, cd: 8, mp: 7, kind: 'custom', life: 4,
    desc: 'You whistle. It comes out of the snow behind you, and it\'s the size of a horse. It fetches somebody. It shakes them, the way dogs do. Then it sits down and sings.',
    spawn(e, g, A) { H.at(e, A, -24, 0); e.s = abig(e); e.gy = H.floor(A, A.p.cx); e.st = 'form'; e.q0 = 0; e.ph = 0; e.v = 0; e.far = 0; A.sfx('wind', { minGap: 0.2 }); mist(A, e.x, e.gy, 14, { speed: [20, 90] }); flurry(A, e.x, e.gy - 20, 26, { speed: [30, 120] }); },
    go(e, st) { e.st = st; e.q0 = e.t; },
    /** Where its mouth is. */
    mouth: (e) => [e.x + e.dir * (e.st === 'howl' ? 36 : 49) * e.s, e.gy - (e.st === 'howl' ? 50 : 31) * e.s],
    update(e, dt, g, A) {
      const s = e.s, d = e.dir, q = e.t - e.q0, G = WOLFY, gy = A.ground(e.x + d * 16, e.gy - 18); e.gy = gy - e.gy > 12 ? e.gy + 300 * dt : gy;
      if (e.st === 'form') { if (q > 0.24) { G.go(e, 'run'); A.sfx('vampireBite', { minGap: 0.1 }); A.sfx('whoosh'); osplint(A, e.x, e.gy - 24, 12); } }
      else if (e.st === 'run') {
        e.v = Math.min(380, e.v + 1500 * dt); e.x += d * e.v * dt; e.far += e.v * dt; const f0 = Math.floor(e.ph); e.ph += (e.v * dt) / (17 * s);
        if (Math.floor(e.ph) !== f0 && Math.floor(e.ph) % 2 === 0) { A.sfx('thud', { minGap: 0.07 }); A.shake(1.6, 0.06); mist(A, e.x - d * 20 * s, e.gy, 2); osplint(A, e.x + d * A.rnd(-30, 30) * s, e.gy - 2, 3, { angle: -1.57, spread: 1.8 }); A.fx.decal('frost', e.x + d * 10, e.gy, { w: 16, life: 2.4 }); }
        A.hit(e, { x: e.x - 46 * s, y: e.gy - 46 * s, w: 92 * s, h: 48 * s }, { mult: 0.6, kb: 0.7, dir: d, onHit: (o) => { if (!e.prey && !o.tutorial) e.prey = o; } });
        if (e.prey) { G.go(e, 'bite'); e.n = 0; A.sfx('vampireBite'); A.sfx('punchHit', { minGap: 0.04 }); A.shake(4, 0.14); } else if (A.solid(e.x + d * 48 * s, e.gy - 18) || e.far > 290) G.go(e, 'howl');
      } else if (e.st === 'bite') {
        e.v *= Math.exp(-7 * dt); if (!A.solid(e.x + d * 46 * s, e.gy - 18)) e.x += d * e.v * dt; e.ph += (e.v * dt) / (17 * s);
        const [mx, my] = G.mouth(e), sh = Math.sin(q * 34); if (!e.prey.dead) grip(A, e.prey, mx + sh * 7 * s, my + Math.cos(q * 34) * 5 * s, 40, dt);
        const n = Math.floor(q / 0.125); if (n > e.n && n < 6) { e.n = n; if (!e.prey.dead) A.damage(e, e.prey, 0.24, 0); osplint(A, mx, my, 5); A.sfx('shardTink', { minGap: 0.05 }); A.shake(2, 0.06); }
        if (q > 0.74) { if (!e.prey.dead && !e.prey.immovable) { H.launch(e.prey, 300); e.prey.vx = d * 50; } A.sfx('whoosh', { minGap: 0.05 }); G.go(e, 'howl'); }
      } else if (e.st === 'howl') {
        if (q > 0.2 && !e.sung) { e.sung = true; e.hit.clear(); A.sfx('wolfHowl'); }
        if (q > 0.34 && !e.rang) { e.rang = true; const [mx, my] = G.mouth(e); A.hitR(e, e.x, e.gy - 30 * s, 138 * s, { mult: 1.1, kb: 0, onHit: (o) => freeze(e, o, 1.3) }); A.shake(5, 0.6); A.sfx('ice'); A.fx.ripple(mx, my, 150 * s, 0.6, 1.5); }
        if (e.rang && q < 1 && Math.random() < dt * 50) lights(A, G.mouth(e)[0], G.mouth(e)[1], 1, { angle: -1.57, spread: 1.4, speed: [40, 130] });
        if (q > 1.2) { e.dead = true; A.sfx('shatter', { minGap: 0.08 }); for (let i = 0; i < 12; i++) { const x = e.x + A.rnd(-40, 40) * s, y = e.gy - A.rnd(14, 44) * s; osplint(A, x, y, 3, { speed: [20, 150] }); lights(A, x, y, 2); } chips(A, e, e.x, e.gy - 24 * s, 6, 120); flurry(A, e.x, e.gy - 24, 20, { speed: [20, 110] }); }
      }
    },
    draw(e, ctx, ox, oy) {
      const s = e.s, d = e.dir, q = e.t - e.q0, x = e.x + ox, gy = e.gy + oy, t = e.t; let fr = 4, nod = 0, jaw = 0, sc = s, A0 = 1;
      if (e.st === 'form') { const k = Math.min(1, q / 0.24); fr = 0; A0 = k; sc = s * (0.7 + 0.3 * k); }
      else if (e.st === 'run') { fr = Math.floor(e.ph) % 4; jaw = 0.35 + 0.3 * Math.sin(t * 20); }
      else if (e.st === 'bite') { fr = e.v > 60 ? Math.floor(e.ph) % 4 : 4; nod = Math.sin(q * 34) * 0.22 + 0.1; jaw = 0.3; }
      else { const k = ease(0.02, 0.26, q) * (1 - ease(1, 1.15, q)); nod = -0.95 * k; jaw = 0.15 + 0.75 * k; }
      ctx.globalAlpha = 0.45 * A0; V.ellipse(ctx, x, gy, 36 * s, 2, NIGHT[0]);
      // its mane is made of the lights, and they stream out behind it
      const run = e.st === 'run' ? 1 : e.st === 'bite' ? Math.min(1, e.v / 200) : 0.15;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 6; b++) { let X = x + d * (14 - b * 5) * s, Y = gy - (40 - b * 1.4) * s; const L = Math.round(5 + run * 8); for (let i = 0; i < L; i++) { const nx = X - d * (3 + run * 5) * s, ny = Y - (1 - run) * 2.4 * s + Math.sin(t * 11 - i * 0.7 + b) * (0.6 + i * 0.22); ctx.globalAlpha = A0 * 0.55 * (1 - i / L); V.line(ctx, X, Y, nx, ny, AUR[b % 5], i < 3 ? 3 : 2); X = nx; Y = ny; } }
      ctx.restore(); ctx.globalAlpha = A0; wolf(ctx, x, gy + 1, d, sc, fr, nod, jaw); ctx.globalAlpha = 1;
      const ex = x + d * (nod < -0.4 ? 27 : 31) * s, ey = gy - (nod < -0.4 ? 47 : 40) * s; V.light(ex, ey, 9 * s, AUR[0], 0.8); if (run > 0.5) { ctx.globalAlpha = 0.6; V.px(ctx, d > 0 ? ex - 15 : ex, ey, 15, 1, AUR[0]); ctx.globalAlpha = 1; } V.light(x, gy - 26 * s, 50 * s, NGLOW, 0.22);
      if (e.st === 'howl' && q > 0.3 && q < 1.15) {   // (you can see it, if you know where to look)
        const [mx, my] = WOLFY.mouth(e), m = Math.sin(U.clamp((q - 0.3) / 0.85, 0, 1) * Math.PI), X = x - d * 40 * s, Y = gy - 96 * s;
        for (let i = 0; i < 4; i++) { const u = (q - 0.3) * 1.6 - i * 0.22; if (u <= 0 || u >= 1) continue; ctx.globalAlpha = 1 - u; V.ring(ctx, mx + ox, my + oy, 8 + u * 130 * s, AUR[i], 2); ctx.globalAlpha = 1; }
        hoop(ctx, x, gy, 150 * s, (q - 0.34) / 0.5, '#ffffff');
        ctx.globalAlpha = m; V.disc(ctx, X, Y, 13, '#e6f2ff'); V.disc(ctx, X + d * 4, Y - 3, 3, '#a6ccff'); V.disc(ctx, X - d * 4, Y + 4, 2, '#a6ccff'); ctx.globalAlpha = 1; V.light(X, Y, 40, '#a6ccff', 0.4 * m);   // it brought its own moon
      }
    },
  };

  // -------------------------------------------------------- Ice Skater Slash
  /** A cut that stays on the air for a moment, w px long each way. */
  const SLIT = { life: 0.28, draw(e, ctx, ox, oy) { const k = e.t / e.life, x = e.x + ox, y = e.y + oy, c = Math.cos(e.a) * e.w, n = Math.sin(e.a) * e.w; V.stroke(ctx, x - c, y - n, x + c, y + n, e.b || 5, ['#26377e', e.col || AUR[1], '#ffffff'], k); V.light(x, y, e.w * 0.8, '#d0e8ff', 0.6 * (1 - k)); } };
  const SKATER = {
    name: 'Ice Skater Slash', dmg: 13, cd: 6, mp: 6, kind: 'custom', life: 2.5, RIDE: 0.92,
    desc: 'You skate, and the ice builds itself under you: along, up, upside down, over the top of everybody, and out the other side. Cut on the way through. Then the track falls on them.',
    spawn(e, g, A) {
      const p = A.p; H.at(e, A, 0, 0); e.s = abig(e); e.R = 38 * e.s; e.fy = p.feet; e.x0 = p.cx; e.n = 0; e.cuts = 0; e.pics = {};
      let far = 0; while (far < 240 * e.s && !A.solid(p.cx + e.dir * (far + 12), p.feet - 20) && !A.solid(p.cx + e.dir * (far + 12), p.feet - 5)) far += 6;   // how much room is there?
      const ax = A.aim(e, 190), want = ax !== null ? Math.abs(ax - p.cx) : 100; e.L = Math.max(30, far); e.mid = U.clamp(want, Math.min(40, e.L * 0.5), Math.max(Math.min(40, e.L * 0.5), e.L - 34)); e.L = Math.min(e.L, e.mid + 96 * e.s);
      e.part = [e.mid, V.TAU * e.R, e.L - e.mid]; e.all = e.part[0] + e.part[1] + e.part[2]; A.sfx('ice'); A.sfx('whoosh');
    },
    /** Where the track is, u 0..1 of the way along it: [x, y, which way it leans]. */
    at(e, u) {
      let s = U.clamp(u, 0, 1) * e.all; const d = e.dir; if (s <= e.part[0]) return [e.x0 + d * s, e.fy, 0]; s -= e.part[0];
      if (s <= e.part[1]) { const a = s / e.R; return [e.x0 + d * (e.mid + Math.sin(a) * e.R), e.fy - (1 - Math.cos(a)) * e.R, -a * d]; } return [e.x0 + d * (e.mid + s - e.part[1]), e.fy, 0];
    },
    update(e, dt, g, A) {
      const S = SKATER, p = A.p, d = e.dir, u = e.t / S.RIDE, s = e.s;
      if (u < 1) {
        p.vanishT = 0.06; p.invulnT = Math.max(p.invulnT || 0, 0.12); p.vx = (d * e.L) / S.RIDE; p.vy = 0; p.lungeT = 0.1;
        const [x, y, a] = S.at(e, u), hx = x + Math.sin(a) * 12, hy = y - Math.cos(a) * 12; e.x = hx; e.y = hy;
        osplint(A, x - d * Math.cos(a) * 5, y - d * Math.sin(a) * 5, 1, { angle: a + (d > 0 ? Math.PI + 0.5 : -0.5), spread: 0.7, speed: [60, 190] }); if (Math.random() < 0.6) lights(A, x, y, 1, { speed: [4, 24] });
        A.hitR(e, hx, hy, 25 * s, { mult: 0.62, kb: 0.1, dir: d, onHit: (o) => { const c = A.center(o); A.spawn(e, SLIT, { x: c.x, y: c.y, a: a + (e.n % 2 ? 0.7 : -0.6), w: 26 * s, col: AUR[e.n++ % 5], dmg: 0 }); } });
        const n = Math.floor(u * 6); if (n > e.cuts) { e.cuts = n; e.hit.clear(); A.sfx('swing', { minGap: 0.05 }); A.sfx('shardTink', { minGap: 0.04 }); }
        return;
      }
      if (!e.stop) { e.stop = true; e.hit.clear(); A.sfx('ice', { minGap: 0.05 }); osplint(A, p.cx + d * 6, p.feet - 2, 12, { angle: d > 0 ? -0.6 : Math.PI + 0.6, spread: 0.7, speed: [90, 260] }); mist(A, p.cx + d * 8, p.feet, 6); }
      if (e.t > S.RIDE + 0.2 && !e.brk) {   // now it knows it isn't attached to anything
        e.brk = true; A.sfx('shatter'); A.sfx('glassCrack', { minGap: 0.02 }); A.shake(4, 0.2); e.P = []; const n = Math.round(e.all / 13);
        for (let i = 0; i < n; i++) { const [x, y, a] = S.at(e, (i + 0.5) / n); e.P.push({ x, y, a, fl: e.fy, vy: -20 - A.rnd(0, 50), vx: A.rnd(-14, 14), w: A.rnd(0, 0.1) + (e.fy - y) * 0.0006, vr: A.rnd(-3, 3), i }); }
      }
      if (e.brk) {
        let y0 = 1e9; for (const q of e.P) { if (q.in) continue; q.w -= dt; if (q.w > 0) continue; q.vy += 780 * dt; q.y += q.vy * dt; q.x += q.vx * dt; const down = Math.PI / 2; q.a += (down - q.a) * Math.min(1, dt * 9); if (q.y >= q.fl) { q.y = q.fl; q.in = e.t; if (q.i % 3 === 0) A.sfx('shardTink', { minGap: 0.04 }); osplint(A, q.x, q.fl - 2, 2, { angle: -1.57, spread: 2 }); } y0 = Math.min(y0, q.y); }
        if (e.t > S.RIDE + 0.36 && !e.fell) { e.fell = true; e.x = e.x0 + d * e.mid; A.hit(e, { x: e.x - 62 * s, y: e.fy - 92 * s, w: 124 * s, h: 96 * s }, { mult: 1.7, kb: 0.4, dir: d, onHit: (o) => { H.launch(o, 190); osplint(A, A.center(o).x, A.center(o).y, 10); } }); A.shake(6, 0.25); A.sfx('crash', { minGap: 0.05 }); }
        if (e.t > e.life - 0.35 && !e.bye) { e.bye = true; A.sfx('shardBurst', { minGap: 0.08 }); for (const q of e.P) osplint(A, q.x, q.fl - 8, 2, { speed: [20, 110] }); }
      }
    },
    draw(e, ctx, ox, oy, A) {
      const S = SKATER, d = e.dir, u = Math.min(1, e.t / S.RIDE), s = e.s;
      if (!e.brk) {
        const n = Math.round((e.all * u) / 5), N = Math.round(e.all / 5), jig = e.t > S.RIDE + 0.08 ? Math.sin(e.t * 120) * 0.8 : 0; let P = S.at(e, 0);
        for (let i = 1; i <= n; i++) {   // what's holding it up
          const [x, y] = S.at(e, i / N); if (i % 5 || e.fy - y < 8 || e.fy - y > e.R * 1.5) continue; ctx.globalAlpha = 0.5; V.px(ctx, x + ox, y + oy, 2, e.fy - y, OPAL[2]); V.px(ctx, x + ox, y + oy, 1, e.fy - y, OPAL[4]); ctx.globalAlpha = 1;
        }
        for (let i = 1; i <= n; i++) {
          const q = S.at(e, i / N), x0 = P[0] + ox + jig, y0 = P[1] + oy, x1 = q[0] + ox + jig, y1 = q[1] + oy, nx = Math.sin(q[2]), ny = -Math.cos(q[2]);   // (nx, ny): up, to whoever's on it
          V.line(ctx, x0 - nx * 3, y0 - ny * 3, x1 - nx * 3, y1 - ny * 3, NIGHT[2], 3); V.line(ctx, x0 - nx * 5, y0 - ny * 5, x1 - nx * 5, y1 - ny * 5, AUR[(i >> 1) % 5], 1); V.line(ctx, x0 - nx, y0 - ny, x1 - nx, y1 - ny, OPAL[3], 3); V.line(ctx, x0, y0, x1, y1, '#ffffff', 1);
          if (i % 4 === 0) V.light(x1, y1, 12, AUR[(i >> 2) % 5], 0.3); P = q;
        }
      } else for (const q of e.P) {
        const f = e.bye ? Math.max(0, 1 - (e.t - (e.life - 0.35)) / 0.2) : 1; if (f <= 0) continue; ctx.globalAlpha = f; V.put(ctx, tooth(q.i, 24, 8), q.x + ox, q.y + oy + (q.in ? 3 : 0), { ax: 1, ang: q.a || 1e-6, sc: s }); ctx.globalAlpha = 1; if (q.i % 4 === 0) V.light(q.x + ox, q.y + oy - 8, 12, NGLOW, 0.3);
      }
      if (u >= 1) return;
      const PS = ERX.PlayerSide, look = A.p.look, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;   // you, four of you, going round
      for (let i = 4; i >= 0; i--) {
        const uu = u - i * 0.032; if (uu < 0) continue; const [x, y, a] = S.at(e, uu), ph = Math.floor(uu * 10) % 4, key = ph + '_' + i;
        let cv = e.pics[key]; if (!cv) { const j = W.RUN.skate(ph * 1.57 + 0.6, {}); j.FA = [[11.4, 12.6], [14, 12 - (ph % 2)]]; j.fist = true; const base = PS.frameJoints(look, j, d); cv = e.pics[key] = i ? ERX.Sprites.tint(base, AUR[i % 5]) : base; }
        ctx.save(); ctx.globalAlpha = i ? 0.6 - i * 0.11 : 1; ctx.translate(Math.round(x + ox), Math.round(y + oy)); ctx.rotate(a); PS.draw(ctx, cv, 0, 0, d); if (!i) V.put(ctx, fang(), d * 8, -12, { ax: 0, flip: d < 0, ang: d * -0.25, sc: s * 0.72 }); ctx.restore();
      }
      ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = sm; V.light(e.x + ox, e.y + oy, 26, '#d0e8ff', 0.4);
    },
  };

  // ------------------------------------------------------ Snowball Avalanche
  const CLUMP = {   // a piece of it
    noGlow: true, life: 1.3,
    update(e, dt, g, A) { e.vy += 560 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vx * 0.03 * dt * 6; if (e.vy > 0) { const gy = A.ground(e.x, e.y - 12); if (e.y + e.r > gy) { if (e.vy < 120 || e.n > 1) { e.dead = true; flurry(A, e.x, gy - 2, 6, { speed: [20, 90], angle: -1.57, spread: 2.4 }); mist(A, e.x, gy, 2); } else { e.y = gy - e.r; e.vy *= -0.42; e.vx *= 0.7; e.n = (e.n || 0) + 1; } } } },
    draw(e, ctx, ox, oy) { ctx.globalAlpha = Math.min(1, (e.life - e.t) / 0.3); V.put(ctx, snowball(e.r), e.x + ox, e.y + oy, { ang: e.rot || 1e-6 }); ctx.globalAlpha = 1; },
  };
  const BALL = {
    name: 'Snowball Avalanche', dmg: 12, cd: 8, mp: 7, kind: 'custom', life: 3, ROLL: 1.65, FAR: 236,
    desc: 'A snowball, about so big. You roll it down the cave. It picks up snow. It picks up a hat. It picks up Gerald. By the time it finds a wall it\'s the size of a house.',
    spawn(e, g, A) { H.at(e, A, 12, 0); e.s = e.up ? 1.25 : 1; e.r = 5; e.rot = 0; e.v = 130; e.far = 0; e.gy = H.floor(A, e.x); e.y = A.p.y + 8; e.fall = 0; e.stuck = []; e.dust = []; e.tk = 0; A.sfx('pop'); A.sfx('cloth', { minGap: 0.1 }); },
    update(e, dt, g, A) {
      const G = BALL, d = e.dir, s = e.s; for (const q of e.dust) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; } e.dust = e.dust.filter((q) => q.t < q.l);
      if (e.brk) return;
      e.v = Math.min(350, e.v + 230 * dt); e.x += d * e.v * dt; e.far += e.v * dt; e.r = (5 + 35 * Math.pow(Math.min(1, e.far / 215), 0.85)) * s; e.rot += (d * e.v * dt) / Math.max(8, e.r);
      const gy = A.ground(e.x, Math.min(e.y, e.gy - 10)); e.gy = gy; if (e.y + e.r < gy - 1) { e.fall += 900 * dt; e.y = Math.min(gy - e.r, e.y + e.fall * dt); } else { if (e.fall > 160) { A.sfx('thud', { minGap: 0.05 }); mist(A, e.x, gy, 5); } e.fall = 0; e.y = gy - e.r; }
      A.hitR(e, e.x, e.y, e.r + 7, { mult: 0.7, kb: 0, dir: d, onHit: (o) => { if (o.tutorial) return; const c = A.center(o); e.stuck.push({ t: o, a: Math.atan2(c.y - e.y, c.x - e.x) - e.rot }); A.sfx('pop', { minGap: 0.04 }); flurry(A, c.x, c.y, 12, { speed: [40, 140] }); } });
      for (const q of e.stuck) grip(A, q.t, e.x + Math.cos(q.a + e.rot) * e.r * 0.72, Math.min(e.y + Math.sin(q.a + e.rot) * e.r * 0.72, gy - q.t.box.h * 0.5 - 1), 60, dt);
      e.tk += dt; if (e.tk > 0.24) { e.tk = 0; for (const q of e.stuck) if (!q.t.dead) A.damage(e, q.t, 0.2, 0); A.sfx('thud', { minGap: 0.1 }); } if (e.r > 16) A.shake(e.r * 0.07, 0.06);
      const n = e.r > 14 ? 2 : 1; for (let i = 0; i < n; i++) if (Math.random() < dt * 55) e.dust.push({ x: e.x - d * e.r * A.rnd(0.3, 1), y: gy - A.rnd(1, 5), vx: -d * A.rnd(0, 40), vy: -A.rnd(6, 34), r: A.rnd(0.2, 0.46) * e.r + 2, l: A.rnd(0.35, 0.75), t: 0 }); if (Math.random() < dt * 50) flurry(A, e.x - d * e.r * 0.6, gy - 3, 1, { angle: d > 0 ? Math.PI + 0.9 : -0.9, spread: 0.8, speed: [60, 190] }); if (Math.random() < dt * 16) A.fx.decal('frost', e.x, gy, { w: e.r * 1.4, life: 2.4 });
      if (A.solid(e.x + d * (e.r + 1), e.y) || e.far > G.FAR || e.t > G.ROLL) {
        e.brk = e.t; e.life = e.t + 0.9; e.br = e.r; e.hit.clear(); const r = e.r; A.hitR(e, e.x, gy - r * 0.8, r + 56 * s, { mult: 2.6, kb: 1.2, onHit: (o) => { H.launch(o, 330); H.inflict(e, o, 'chill'); } });
        A.shake(12, 0.5); if (A.g.impact) A.g.impact(0.05); A.sfx('landSlam'); A.sfx('crash'); A.sfx('splash', { minGap: 0.1 }); A.fx.ripple(e.x, gy - r, 140 * s, 0.45, 1.8); A.fx.flash('#eaf4ff', 0.35, 0.2);
        flurry(A, e.x, gy - r, 70, { speed: [60, 320], life: [0.7, 1.7] }); mist(A, e.x, gy - r * 0.6, 26, { spread: 6.28, speed: [60, 260], size: [3, 7], grow: 10, a: 0.75 }); chips(A, e, e.x, gy - r, 8, 260); lights(A, e.x, gy - r, 16, { speed: [50, 220] });
        for (let i = 0; i < 9; i++) A.spawn(e, CLUMP, { x: e.x + A.rnd(-r, r) * 0.6, y: gy - r + A.rnd(-r, r) * 0.5, vx: A.rnd(-210, 210), vy: -A.rnd(120, 330), rot: 0, r: [3, 4, 6, 8][i % 4], dmg: 0 }); const w = 130 * s, hs = (Math.random() * 99) | 0; A.fx.decal(DRIFT, e.x, gy, { w, life: 4.5, hf: (i) => { const q = Math.abs(i) / (w / 2); return q >= 1 ? 0 : (1 - q * q) * (13 + 5 * Math.sin(i * 0.12 + hs) + 2 * Math.sin(i * 0.4)) * s; } });
      }
    },
    draw(e, ctx, ox, oy) {
      const x = e.x + ox, y = e.y + oy, gy = e.gy + oy, d = e.dir;
      for (const q of e.dust) { const k = q.t / q.l; ctx.globalAlpha = 0.75 * (1 - k); V.disc(ctx, q.x + ox, q.y + oy, q.r * (0.6 + k * 0.8), k > 0.4 ? SNOW[1] : SNOW[2]); V.disc(ctx, q.x + ox - q.r * 0.2, q.y + oy - q.r * 0.3, q.r * 0.5 * (0.6 + k * 0.8), '#ffffff'); } ctx.globalAlpha = 1;
      if (!e.brk) {
        const R = Math.max(5, Math.round(e.r / 3) * 3); ctx.globalAlpha = 0.4; V.ellipse(ctx, x, gy, e.r * 0.9, 2, NIGHT[0]); ctx.globalAlpha = 1;
        V.put(ctx, snowball(R), x, y, { ang: e.rot || 1e-6, sc: e.r / R });
        if (e.r > 12) { ctx.globalAlpha = 0.5; for (let i = 0; i < 3; i++) V.line(ctx, x - d * (e.r + 5 + i * 5), y - e.r * 0.7 + i * e.r * 0.5, x - d * (e.r + 22 + i * 9), y - e.r * 0.7 + i * e.r * 0.5, i === 1 ? AUR[1] : '#ffffff', 1); ctx.globalAlpha = 1; } V.light(x - e.r * 0.3, y - e.r * 0.4, e.r * 1.2, '#d0e8ff', 0.2);
        return;
      }
      const q = (e.t - e.brk) / 0.45; if (q < 1) { const r = e.br; hoop(ctx, x, gy, r + 100 * e.s, q, '#ffffff'); ctx.globalAlpha = 1 - q; for (let i = 0; i < 11; i++) { const a = -Math.PI * (i + 0.5) / 11, L = r * 0.5 + q * (60 + 50 * V.hash(i, 8)) * e.s; V.disc(ctx, x + Math.cos(a) * L, gy - r * 0.4 + Math.sin(a) * L, (r * 0.42) * (1 - q * 0.6), i % 2 ? SNOW[2] : '#ffffff'); } ctx.globalAlpha = 1; V.light(x, gy - r, 110 * e.s, '#eaf4ff', 0.6 * (1 - q)); }
    },
  };
  // ------------------------------------------------- Absolute Zero (awakened)
  /** The far north at night, w px wide; its foot is the horizon. The moon has a ring round it, the way it does when it's cold enough. */
  const NORTHH = 230, polar = (w) => V.pic('iapolar' + w, w, NORTHH, (c) => {
    const SKY = ['#03041a', '#060a2a', '#0a123e', '#101e56', '#1a2f72', '#274690'], n = SKY.length, bh = Math.ceil(NORTHH / n);
    for (let i = 0; i < n; i++) { V.px(c, 0, i * bh, w, bh, SKY[i]); if (i) for (let j = 0; j < 3; j++) { c.fillStyle = SKY[i]; for (let x = (j * 2) % 4; x < w; x += 4) c.fillRect(x, i * bh - 2 - j * 2, 2, 1); } }
    for (let i = 0; i < 130; i++) { const b = V.hash(i, 53); c.globalAlpha = 0.35 + b * 0.65; V.px(c, V.hash(i, 51) * w, V.hash(i, 52) * NORTHH * 0.8, b > 0.93 ? 2 : 1, 1, b > 0.6 ? '#ffffff' : '#9ac0ff'); } c.globalAlpha = 1;
    const mx = w * 0.78, my = 58; c.globalAlpha = 0.14; V.disc(c, mx, my, 44, '#9ac0ff'); c.globalAlpha = 0.6; V.ring(c, mx, my, 44, '#a6ccff', 1); c.globalAlpha = 0.25; V.ring(c, mx, my, 46, AUR[4], 1); V.ring(c, mx, my, 42, AUR[1], 1); c.globalAlpha = 1;
    V.disc(c, mx, my, 15, '#a6bce8'); V.disc(c, mx - 1, my - 1, 14, '#e6f0ff'); V.disc(c, mx - 2, my - 3, 10, '#ffffff'); for (const [x, y, r] of [[5, 4, 3], [-5, 6, 2], [3, -6, 2], [8, -3, 1]]) V.disc(c, mx + x, my + y, r, '#c4d6f4'); for (const s of [-1, 1]) { V.star(c, mx + s * 44, my, 4, '#a6ccff', '#ffffff'); }
    for (const [row, col] of [[0, ['#16265c', '#22387c', '#3552a4']], [1, ['#0e1a48', '#1a2c6c', '#5a82d0']]]) for (let i = 0, x = -30 - row * 24; x < w + 40; i++) {   // mountains, lit by the moon
      const pw = 46 + V.hash(i, 61 + row) * 56, ph = (row ? 30 : 48) + V.hash(i, 63 + row) * (row ? 30 : 46), px = x + pw * (0.42 + V.hash(i, 65 + row) * 0.2), by = NORTHH;
      V.poly(c, [x, by, px, by - ph, x + pw, by], col[0]); V.poly(c, [px, by - ph, x + pw, by, px + pw * 0.06, by, px - pw * 0.05, by - ph * 0.52, px + pw * 0.04, by - ph * 0.3], col[1]); V.poly(c, [px, by - ph, px + pw * 0.2, by - ph * 0.62, px + pw * 0.06, by - ph * 0.7, px - pw * 0.04, by - ph * 0.6, px - pw * 0.14, by - ph * 0.68], col[2]); V.line(c, px, by - ph, px + pw * 0.2, by - ph * 0.62, '#e6f0ff', 1); x += pw * (0.5 + V.hash(i, 67 + row) * 0.22);
    }
  });
  /** One crystal, the size of a block of flats. */
  const HEART = [124, 196], heart = (back) => V.ice('iaheart' + (back ? 1 : 0), HEART[0], HEART[1], { R: back ? NIGHT : OPAL, seed: back ? 103 : 101, n: back ? 20 : 15, tint: TINT, ta: back ? 0.3 : 0.16, a: back ? 0.86 : 0.17, band: 41, P: [0.4, 0, 0.56, 0.03, 0.97, 0.27, 1, 0.8, 0.93, 1, 0.07, 1, 0, 0.8, 0.04, 0.31] });
  /** The crown: five points of ice that hang in the air over your head. */
  function crown(ctx, x, y, t, d) {
    const b = Math.sin(t * 2.1) * 0.8, Y = Math.round(y - 3 + b);
    V.px(ctx, x - 5, Y, 11, 1, OPAL[4]); V.px(ctx, x - 5, Y + 1, 11, 1, OPAL[2]);
    for (const [dx, h] of [[-5, 3], [-3, 5], [0, 8], [3, 5], [5, 3]]) { V.px(ctx, x + dx, Y - h, 1, h, '#ffffff'); if (h > 3) V.px(ctx, x + dx + (dx < 0 ? 1 : dx > 0 ? -1 : 1), Y - h + 2, 1, h - 2, OPAL[3]); if (h > 7) V.px(ctx, x + dx - 1, Y - h + 3, 1, h - 3, OPAL[2]); }
    V.px(ctx, x, Y - 2, 1, 2, AUR[Math.floor(t * 1.5) % 5]); V.light(x, Y - 3, 9, NGLOW, 0.4 + 0.08 * Math.sin(t * 3)); if ((t * 0.7) % 2 < 0.3) V.star(ctx, x + d * 3, Y - 5, 2, OPAL[4], '#ffffff');
  }

  const AZ = {
    life: 6.4, GROW: 0.5, SHUT: 1.2, STOP: 1.9, CUT: 2.25, EVERY: 0.135, N: 8, BACK: 3.46, CLICK: 3.78, BREAK: 4.04, OUT: 5.55,
    /** The eight cuts, in the order you make them: [which way, which end you finish at]. */
    WAYS: [[0.42, 1], [-0.5, -1], [1.18, 1], [-1.02, -1], [0.04, 1], [0.8, -1], [-0.22, 1], [1.5, -1]],
    done: (t) => U.clamp(Math.floor((t - AZ.CUT) / AZ.EVERY) + 1, 0, AZ.N),
    dark: (t) => U.clamp(Math.min(t / 0.5, (AZ.life - t) / 0.8), 0, 1),
    /** Where the i-th of them hangs inside it. */
    slot: (e, i) => [e.cx + [0, -30, 30, -17, 17, 0][i % 6], e.fy - [58, 44, 48, 98, 94, 134][i % 6] - Math.floor(i / 6) * 8],
    spawn(e, g, A) {
      const p = A.p, t = A.near(p.cx, p.y, 260), d = t ? (A.center(t).x >= p.cx ? 1 : -1) : p.facing; e.d = e.dir = d; let off = 118; while (off > 56 && A.solid(p.cx + d * (off + 26), p.feet - 26)) off -= 12;
      e.cx = p.cx + d * off; e.fy = A.ground(p.cx, p.y + 4); e.seed = (Math.random() * 1e4) | 0; e.held = []; e.n = 0; A.spawn(e, AZ_SKY, { host: e }); A.spawn(e, AZ_PANE, { host: e }); A.sfx('wind'); A.sfx('orbHum', { minGap: 0.3 });
    },
    update(e, dt, g, A) {
      const Z = AZ, t = e.t, p = A.p;
      if (g.camera && !g.camera.focus && t < Z.STOP) g.camera.look = U.approach(g.camera.look, e.d * 62, 3, dt);
      if (t < Z.BREAK) {
        for (const o of H.nearby(A, e.cx, e.fy - 40, 330)) if (!e.held.includes(o.t) && !o.t.tutorial && t < Z.SHUT + 0.1) { e.held.push(o.t); e.x = p.cx; A.damage(e, o.t, 0.5, 0); osplint(A, o.c.x, o.c.y, 8); lights(A, o.c.x, o.c.y, 5); A.sfx('ice', { minGap: 0.06 }); }
        e.held.forEach((o, i) => { if (o.dead) return; if (o.applyStatus) { if (!o.status.freeze) o.applyStatus('freeze', 0); if (o.status.freeze) { o.status.freeze.t = Math.max(o.status.freeze.t, 0.5); o._man = g.t || 0; } } const [x, y] = Z.slot(e, i); if (t > Z.GROW) grip(A, o, x, y + Math.sin(t * 1.3 + i) * (t < Z.STOP ? 2 : 0), t < Z.SHUT ? 7 : 26, dt); });
      }
      if (t > Z.GROW && t < Z.SHUT) { A.shake(2.6, 0.06); if (Math.random() < dt * 110) { const x = e.cx + A.rnd(-76, 76); osplint(A, x, e.fy - 3, 1, { angle: -1.57, spread: 1 }); mist(A, x, e.fy, 1); } if (!e.gr) { e.gr = true; A.sfx('crystal'); A.sfx('rumble', { dur: 0.8 }); } }
      if (t > Z.SHUT && !e.shut) { e.shut = true; A.sfx('lightShatter'); A.sfx('thud'); A.shake(8, 0.3); A.fx.flash('#bcd8ff', 0.35, 0.2); e.x = e.cx; for (const o of e.held) if (!o.dead) A.damage(e, o, 0.9, 0); osplint(A, e.cx, e.fy - 90, 30, { speed: [80, 320] }); lights(A, e.cx, e.fy - 90, 26, { speed: [40, 200] }); }
      if (t > Z.STOP - 0.06 && t < Z.BREAK + 0.05) { p.vanishT = 0.06; p.invulnT = Math.max(p.invulnT || 0, 0.2); }   // (you're not in the picture)
      if (t > Z.STOP && !e.stop) { e.stop = true; A.sfx('slowMo'); if (g.impact) g.impact(0.07); }
      const n = Z.done(t); while (e.n < n) { const i = e.n++; A.sfx('swing', { minGap: 0.03 }); A.sfx(i % 2 ? 'glassCrack' : 'shardTink', { minGap: 0.02 }); e.x = e.cx; for (const o of e.held) if (!o.dead) A.damage(e, o, 0.5, 0); }
      if (t > Z.CLICK && !e.click) { e.click = true; A.sfx('shardTink'); A.sfx('glassCrack'); }
      if (t > Z.BREAK && !e.brk) {
        e.brk = true; e.x = e.cx; e.hit.clear();
        for (const o of e.held) { if (o.dead) continue; if (o.status) delete o.status.freeze; const c = A.center(o); A.damage(e, o, 5.4, 1.5); H.launch(o, 260); osplint(A, c.x, c.y, 18, { speed: [90, 340] }); }
        for (const o of H.nearby(A, e.cx, e.fy - 60, 170)) if (!e.held.includes(o.t)) A.damage(e, o.t, 4, 1.5);
        A.shake(18, 1); if (g.impact) g.impact(0.09); A.fx.ripple(e.cx, e.fy - 80, 320, 0.9, 3); A.fx.focus(e.cx, e.fy - 80, 0.5, '#e6f2ff'); A.sfx('shatter'); A.sfx('lightShatter'); A.sfx('boom'); A.sfx('crash'); A.sfx('shockwave');
        for (let i = 0; i < 40; i++) { const x = e.cx + A.rnd(-60, 60), y = e.fy - A.rnd(6, 190); osplint(A, x, y, 3, { speed: [80, 380] }); if (i % 2) lights(A, x, y, 3, { speed: [40, 260], life: [0.9, 2.2] }); if (i % 4 === 0) chips(A, e, x, y, 1, 280); } mist(A, e.cx, e.fy, 26, { speed: [60, 260], size: [2, 5], grow: 9 });
      }
      if (e.brk && !e.lit && t > Z.BREAK + 0.1) { e.lit = true; A.fx.flash('#ffffff', 0.85, 0.4); }
      if (e.brk && Math.random() < dt * 40) flurry(A, p.cx + A.rnd(-240, 240), p.y - A.rnd(20, 150), 1, { speed: [6, 26], life: [1.4, 2.6] });
    },
    draw(e, ctx, ox, oy) {   // the front half of the crystal, over the people in it
      const Z = AZ, t = e.t, x = e.cx + ox, gy = e.fy + oy; if (t > Z.GROW && !e.brk) { const k = Z.tall(t); rise(ctx, heart(false), x, gy + 4, k); AZ.feet(e, ctx, x, gy, k, false); V.light(x, gy - 90, 90, NGLOW, 0.25 * k); if (t > Z.SHUT) { const q = (t - Z.SHUT) / 0.45; if (q < 1) { hoop(ctx, x, gy, 210, q, '#ffffff'); V.star(ctx, x - 12, gy - 176, Math.round(14 * Math.sin(q * Math.PI)), AUR[1], '#ffffff'); } } }
      if (e.brk) { const q = (t - Z.BREAK) / 0.8; if (q < 1) { hoop(ctx, x, gy, 360, q, '#ffffff'); ctx.globalAlpha = 1 - q; for (let i = 0; i < 4; i++) V.ring(ctx, x, gy - 84, 26 + q * (150 + i * 46), AUR[i], 3 - (i >> 1)); ctx.globalAlpha = 1; V.light(x, gy - 84, 220, '#d0e8ff', 0.9 * (1 - q)); } }
    },
    tall: (t) => { const q = U.clamp((t - AZ.GROW) / (AZ.SHUT - AZ.GROW), 0, 1); return 1 - Math.pow(1 - q, 2.2); },
    feet(e, ctx, x, gy, k, back) { ctx.save(); ctx.beginPath(); ctx.rect(x - 200, gy - 260, 400, 261); ctx.clip(); BERGS.forEach(([dx, w, h, a, i], n) => { if (n < 4 !== back || n === 4) return; V.put(ctx, berg(i, w, h), x + dx * 1.35, gy + 3 + (1 - Math.min(1, k * 1.15)) * h, { ay: 1, ang: a * 1.15 }); }); ctx.restore(); },
  };
  /** Behind everybody. */
  const AZ_SKY = {
    life: 6.4, layer: 'back',
    draw(e, ctx, ox, oy) {
      const h = e.host, t = h.t, Z = AZ, f = Z.dark(t), W0 = ctx.canvas.width, gy = Math.round(h.fy + oy), x = h.cx + ox; if (f <= 0) return;
      ctx.globalAlpha = f; if (gy > NORTHH) V.px(ctx, 0, 0, W0, gy - NORTHH, '#03041a'); ctx.drawImage(polar(W0), 0, gy - NORTHH); V.px(ctx, 0, gy, W0, ctx.canvas.height - gy, NIGHT[0]); ctx.globalAlpha = 1;
      const a = f * (h.brk ? 1 : 0.7) * U.clamp((t - 0.2) / 0.6, 0, 1); aurora(ctx, -20, W0 + 20, gy - 118, 100, t, a, 7); aurora(ctx, W0 * 0.1, W0 * 0.95, gy - 70, 74, t * 1.2 + 9, a * 0.7, 11);
      if (t > Z.GROW && !h.brk) { const k = Z.tall(t); Z.feet(h, ctx, x, gy, k, true); rise(ctx, heart(true), x, gy + 1, k); }
    },
  };
  /** In front of everything: the floor, and then the picture. */
  const AZ_PANE = {
    life: 6.4, layer: 'screen',
    /** You, at (x, y feet) on the screen: in colour, or just the shape of you. */
    me(ctx, A, pose, x, y, d, col, a) {
      const PS = ERX.PlayerSide, cv = typeof pose === 'string' ? PS.frame(A.p.look, pose, Math.min(1, PS.FRAMES[pose] - 1), d) : PS.frameJoints(A.p.look, pose, d);
      ctx.globalAlpha = a === undefined ? 1 : a;
      if (col) { for (const [dx, dy, i] of [[-2, 0, 0], [2, 0, 3], [0, -2, 1], [0, 1, 4]]) PS.draw(ctx, H.ghost(A, pose, d, AUR[i]), x + dx, y + dy, d); PS.draw(ctx, H.ghost(A, pose, d, col), x, y, d); } else PS.draw(ctx, cv, x, y, d);
      ctx.globalAlpha = 1;
    },
    draw(e, ctx, ox, oy, A) {
      const Z = AZ, h = e.host, t = h.t, W0 = ctx.canvas.width, H0 = ctx.canvas.height, gy = Math.round(h.fy + oy), p = A.p;
      if (t < Z.STOP) { mirror(e, ctx, 0, W0, gy, 76, Z.dark(t), t); return; }
      if (!h.brk) {
        if (!e.pic) {   // stop. Everything. That's the picture
          mirror(e, ctx, 0, W0, gy, 76, 1, t); const cv = e.pic = V.snapshot(ctx), c = cv.getContext('2d'), X = U.clamp(h.cx + ox, 60, W0 - 60), Y = gy - 84;
          c.globalCompositeOperation = 'saturation'; c.globalAlpha = 0.6; V.px(c, 0, 0, W0, H0, '#808080'); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; V.px(c, 0, 0, W0, H0, '#8ab0ff'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
          e.X = X; e.Y = Y; e.px = p.cx + ox; e.py = p.feet + oy; e.cuts = Z.WAYS.map(([a], i) => [X + (V.hash(h.seed, i) - 0.5) * 44, Y + (V.hash(h.seed + 1, i) - 0.5) * 60, a]);
          e.bits = V.shatter(cv, X, Y, 0, h.seed, null, e.cuts); for (const b of e.bits) b.side = e.cuts.map(([lx, ly, a]) => Math.sign(-(b.x - lx) * Math.sin(a) + (b.y - ly) * Math.cos(a)));
        }
        const n = Z.done(t), L = W0, last = n ? t - (Z.CUT + (n - 1) * Z.EVERY) : 9, j = last < 0.1 ? Math.round(Math.sin(t * 190) * 2) : t > Z.CLICK ? Math.round(Math.sin(t * 160) * (t - Z.CLICK) * 6) : 0;
        ctx.drawImage(e.pic, 0, 0);
        if (n) for (const b of e.bits) { let dx = j, dy = 0; for (let i = 0; i < n; i++) { const a = e.cuts[i][2], k = Math.min(1, (t - (Z.CUT + i * Z.EVERY)) / 0.12) * b.side[i]; dx += (Math.cos(a) * 3.4 - Math.sin(a) * 0.8) * k; dy += (Math.sin(a) * 3.4 + Math.cos(a) * 0.8) * k; } V.put(ctx, b.cv, b.x + dx, b.y + dy, { ax: b.ax, ay: b.ay }); }   // every cut slides it a little further out of true
        for (let i = 0; i < n; i++) {
          const [lx, ly, a] = e.cuts[i], q = (t - (Z.CUT + i * Z.EVERY)) / 0.16, c = Math.cos(a), s = Math.sin(a), ln = (o, col, w) => V.line(ctx, lx - c * L - s * o, ly - s * L + c * o, lx + c * L - s * o, ly + s * L + c * o, col, w);
          if (q < 1) { const bl = (o, w, col) => V.poly(ctx, [lx - c * L - s * o, ly - s * L + c * o, lx - s * (o + w), ly + c * (o + w), lx + c * L - s * o, ly + s * L + c * o, lx - s * (o - w), ly + c * (o - w)], col), w = 11 * (1 - q) + 0.6; ctx.globalAlpha = 0.85 * (1 - q * 0.6); bl(-w * 0.5, w, AUR[0]); bl(w * 0.5, w, AUR[3]); ctx.globalAlpha = 1; bl(0, w, '#ffffff'); V.light(lx, ly, 120, '#e6f2ff', 0.55 * (1 - q)); } else { ctx.globalAlpha = t > Z.CLICK ? 1 : 0.75; ln(0, '#ffffff', 1); if (t > Z.CLICK) { ctx.globalAlpha = (t - Z.CLICK) * 2.4; ln(1, AUR[i % 5], 1); } ctx.globalAlpha = 1; }
        }
        for (let i = Math.max(0, n - 3); i < n; i++) {   // where you've been
          const q = (t - (Z.CUT + i * Z.EVERY)) / 0.36; if (q >= 1) continue; const [lx, ly, a] = e.cuts[i], s = Z.WAYS[i][1], c = Math.cos(a) * s, v = Math.sin(a) * s; let r = 190; while (r > 40 && (lx + c * r < 22 || lx + c * r > W0 - 22 || ly + v * r < 34 || ly + v * r > gy)) r -= 6;
          AZ_PANE.me(ctx, A, 'attack', lx + c * r, Math.min(gy, ly + v * r + 10), c < 0 ? -1 : 1, NIGHT[0], Math.min(1, 1.4 * (1 - q)));
        }
        if (t < Z.CUT - 0.02 || t > Z.BACK) {   // you're the only thing in here with any colour left
          const back = t > Z.BACK, d = back ? -h.d : h.d, q = back ? U.clamp((t - Z.BACK) / (Z.CLICK - Z.BACK), 0, 1) : 0, x = e.px, y = e.py;
          V.light(x, y - 12, 30, '#d0e8ff', 0.5); AZ_PANE.me(ctx, A, back ? (q < 1 ? W.J({ lean: 0, FL: [[10, 19], [11, 22]], BL: [[6, 19], [5, 22]], FA: [[11, 14], [12.5 - q * 3, 15 + q]], BA: [[7, 14], [8, 15.6]], eyesClosed: q > 0.5 }) : W.IDLE.regal(0)) : W.IDLE.regal(t), x, y, d); crown(ctx, x - d, y - 18, t, d);
          if (back && q < 1) V.put(ctx, fang(), x + d * (6 - q * 4), y - 8, { ax: 0.1, flip: d < 0, ang: d * (0.5 + q * 0.9) }); if (t > Z.CLICK && t < Z.CLICK + 0.2) { const k = (t - Z.CLICK) / 0.2; V.star(ctx, x + d * 3, y - 8, Math.round(11 * Math.sin(k * Math.PI)), AUR[1], '#ffffff'); V.light(x, y - 8, 40, '#ffffff', 0.7 * (1 - k)); }   // (click)
        }
        return;
      }
      const q = t - Z.BREAK; if (q < 1.6) mirror(e, ctx, 0, W0, gy, 76, Z.dark(t), t); else if (Z.dark(t) > 0) mirror(e, ctx, 0, W0, gy, 76, Z.dark(t), t);
      if (!e.fly && e.pic) { e.fly = V.shatter(e.pic, e.X, e.Y, 0, h.seed, '#ffffff', e.cuts).map((b, i) => { const a = Math.atan2(b.y - e.Y, b.x - e.X), r = 50 + V.hash(h.seed, i) * 130; return Object.assign(b, { vx: (b.x - e.X) * 0.7 + Math.cos(a) * r, vy: (b.y - e.Y) * 0.5 + Math.sin(a) * r * 0.6 - 60, vr: (V.hash(h.seed + 1, i) - 0.5) * 4 }); }); }
      if (!e.fly || q > 1.35) return; ctx.globalAlpha = Math.max(0, 1 - Math.pow(q / 1.35, 2));
      for (const b of e.fly) V.put(ctx, b.cv, b.x + b.vx * q, b.y + b.vy * q + 330 * q * q, { ax: b.ax, ay: b.ay, ang: b.vr * q || 1e-6, sc: 1 + q * 0.35 }); ctx.globalAlpha = 1;
    },
  };

  // ------------------------------------------------------------ odds and ends
  /** You, in ice. */
  function statue(A, pose, d) {
    const PS = ERX.PlayerSide, b = PS.frame(A.p.look, pose, Math.min(1, PS.FRAMES[pose] - 1), d), w = b.width, h = b.height, cv = ERX.makeCanvas(w, h), c = cv.getContext('2d'), t = ERX.makeCanvas(w, h), q = t.getContext('2d'), G = H.ghost(A, pose, d, '#ffffff');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(G, dx, dy);
    q.drawImage(b, 0, 0); q.globalCompositeOperation = 'color'; q.fillStyle = '#6ab4ff'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'screen'; q.fillStyle = '#34509a'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 0.36; q.drawImage(opal('stat' + w + 'x' + h, w, h, { seed: 121, n: 12, a: 1, band: 10, ta: 0.6, P: [0, 0, 1, 0, 1, 1, 0, 1] }), 0, 0);
    q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(b, 0, 0); c.drawImage(t, 0, 0); return cv;
  }
  const oblock = (w, h) => opal('oblk' + w + 'x' + h, w, h, { seed: 111 + (w % 5), n: Math.max(6, Math.round((w * h) / 130)), a: 0.46, band: 15, P: [0.16, 0.05, 0.42, 0.02, 0.62, 0, 0.9, 0.07, 1, 0.3, 0.97, 0.94, 0.86, 1, 0.1, 1, 0, 0.9, 0.04, 0.22] });
  /** Where an awakened hit lands: a snowflake opens, and goes. */
  const FLOWER = {
    life: 0.26, noGlow: true, spawn(e) { e.a = Math.random() * 6; e.i = 2 + ((Math.random() * 9) | 0); },
    draw(e, ctx, ox, oy) { const k = e.t / e.life, x = e.x + ox, y = e.y + oy; ctx.globalAlpha = Math.min(1, 2 * (1 - k)); V.flake(ctx, x, y, e.r * (0.7 + k * 0.5), e.a + k * 0.7, Math.min(1, k * 2.6), OPAL, e.i); V.ring(ctx, x, y, e.r * (0.5 + k * 1.1), AUR[e.i % 5], 1); ctx.globalAlpha = 1; V.light(x, y, e.r * 2, NGLOW, 0.4 * (1 - k)); },
  };
  /** Where the i-th icicle hangs over somebody: [dx from their middle, px above the top of them]. */
  const hangAt = (t, i) => [(i - 2) * U.clamp(t.box.w / 5, 8, 18), 21 - Math.abs(i - 2) * 3];
  /** All five of them, coming down. */
  const FIVE = {
    life: 1.1,
    spawn(e) { e.n = 0; FIVE.sit(e); }, sit(e) { const b = e.tg.box; e.x = b.x + b.w / 2; e.y = b.y + b.h * 0.4; e.top = b.y; },
    update(e, dt, g, A) {
      if (!e.tg.dead) FIVE.sit(e);
      while (e.n < 5 && e.t > 0.2 + [2, 1, 3, 0, 4].indexOf(e.n) * 0 + e.n * 0.07 + 0.08) {
        const [dx] = hangAt(e.tg, e.n); e.n++; if (!e.tg.dead) A.damage(e, e.tg, 0.2, 0); osplint(A, e.x + dx * 0.6, e.top + 4, 6, { speed: [60, 230] }); lights(A, e.x + dx * 0.6, e.top + 2, 2); A.sfx('shardTink', { minGap: 0.02 }); A.shake(1.8, 0.07);
        if (e.n === 5) { A.sfx('shatter', { minGap: 0.05 }); A.sfx('ice'); A.fx.ripple(e.x, e.y, 60, 0.3, 1.2); freeze(e, e.tg, 1.4); }
      }
      if (e.t > 0.75) e.dead = true;
    },
    draw(e, ctx, ox, oy) {
      for (let i = e.n; i < 5; i++) { const [dx, up] = hangAt(e.tg, i), q = U.clamp((e.t - 0.2 - i * 0.07) / 0.08, 0, 1), x = e.x + dx * (1 - q * 0.4) + ox + (q ? 0 : Math.sin(e.t * 90 + i) * 0.8), y = e.top - up + (up + 8) * q * q - (q ? 0 : Math.sin(U.clamp(e.t / 0.2, 0, 1) * Math.PI * 0.5) * 4) + oy; if (q > 0) V.px(ctx, x, y - 36, 1, 24, AUR[i]); V.put(ctx, hanger(i), x, y, { ay: 1, sc: 1.1 }); V.light(x, y - 8, 12, AUR[i], 0.55); }
    },
  };

  // ---------------------------------------------------------------- the awakened kit
  AW.ice = {
    color: '#c8f0ff', up: '#7ab8ff', status: 'chill', fx: 'snow', crisp: true, ramp: OPAL,
    block: ['Frozen Fortress', 'wall'],
    icons: ['glacier', 'icehall', 'wolf', 'skater', 'snowball'],
    glyphs: { icehall: '....#..../...#o#.../..#owo#../.#owwwo#./.#.owo.#./.##.o.##./#o#o#o#o#/#o#o#o#o#/xxxxxxxxx' },
    look: {
      back(ctx, F) {   // a cape of northern lights
        const c = F.at('chest'), d = F.d, sp = U.clamp(Math.abs(F.speed || 0) / 150, 0, 1);
        for (let b = 4; b >= 0; b--) {   // (five strips of it, fanned out: nearly still when you are)
          let x = c.x - d * 2, y = c.y - 4; const lean = U.lerp(0.16 + b * 0.2, 1.1 + b * 0.1, sp), n = 8 + (b % 2) + Math.round(sp * 4);
          for (let i = 0; i < n; i++) { const a = lean + Math.sin(F.t * (1.6 + sp * 8) - i * 0.55 + b * 0.9) * (0.16 + sp * 0.14) * (i / n + 0.3), nx = x - d * Math.sin(a) * 2.1, ny = y + Math.cos(a) * 2.1; ctx.globalAlpha = 0.85 * (1 - (i / n) * 0.8); V.line(ctx, x, y, nx, ny, AUR[b], 2); if (i % 3 === 1) V.px(ctx, nx, ny, 1, 1, '#ffffff'); x = nx; y = ny; }
        }
        ctx.globalAlpha = 1; V.light(c.x - d * 8, c.y + 5, 16, AUR[1], 0.16);
      },
      fx(ctx, F) {
        const ey = F.at('eye'), ch = F.at('cheek'), ht = F.at('headTop'), d = F.d; V.px(ctx, ey.x, ey.y, 1, 1, AUR[1]); V.light(ey.x + d, ey.y, 4, AUR[1], 0.5);
        V.px(ctx, ch.x, ch.y, 1, 1, '#ffffff'); V.px(ctx, ch.x - d, ch.y + 1, 1, 1, OPAL[3]); V.px(ctx, ch.x, ch.y - 1, 1, 1, OPAL[4]); crown(ctx, ht.x, ht.y, F.t, d);
      },
    },
    idle: {
      pose: OLD.idle ? OLD.idle.pose : (t) => W.IDLE.pockets(t),
      back(ctx, F) {   // a snowflake as tall as you are, turning over very slowly
        const x = F.x, y = F.y - 15, cv = V.pic('iahalo', 60, 60, (c) => V.flake(c, 30, 30, 27, 0, 1, OPAL, 12)); ctx.globalAlpha = 0.42 + 0.08 * Math.sin(F.t * 1.3); V.put(ctx, cv, x, y, { ang: F.t * 0.22 || 1e-6 }); ctx.globalAlpha = 0.5; V.ring(ctx, x, y, 29, AUR[Math.floor(F.t * 0.5) % 5], 1); ctx.globalAlpha = 1; V.light(x, y, 30, NGLOW, 0.16);
      },
      fx(ctx, F) {   // frost on the floor round your feet, and your breath
        for (let i = 0; i < 13; i++) { const q = (i - 6) * 3, h = 1 + Math.round((2 + 2 * V.hash(i, 4)) * (1 - Math.abs(i - 6) / 8)); V.px(ctx, F.x + q, F.ground - h, 1, h, i % 3 ? OPAL[4] : '#ffffff'); } ctx.globalAlpha = 0.7; V.px(ctx, F.x - 20, F.ground - 1, 41, 1, OPAL[4]); ctx.globalAlpha = 1;
        const m = F.at('cheek'), k = (F.t * 0.55) % 1; if (k < 0.5) { ctx.globalAlpha = 0.45 * (1 - k * 2); V.disc(ctx, m.x + F.d * (3 + k * 9), m.y - k * 4, 1 + k * 3, '#e6f2ff'); ctx.globalAlpha = 1; }
      },
    },
    run: {
      pose: OLD.run ? OLD.run.pose : (ph) => W.RUN.skate(ph * 0.6, { pockets: true }),
      back(ctx, F) { for (let i = 0; i < 26; i++) { const x = F.x - F.d * (i * 2 - 4); ctx.globalAlpha = 0.85 * (1 - i / 26); V.px(ctx, x, F.ground - 1, 2, 2, '#ffffff'); V.px(ctx, x, F.ground - 2 - Math.sin(F.t * 13 - i * 0.5) * 1.4 - i * 0.14, 2, 1, AUR[i % 5]); } ctx.globalAlpha = 1; V.light(F.x - F.d * 12, F.ground - 2, 18, AUR[1], 0.25); },
      step(A, p, dt) { if (!p.onGround) return; if (W.every(p, 'ice', 0.07, dt)) osplint(A, p.cx - p.facing * 5, p.feet - 1, 1, { angle: p.facing > 0 ? Math.PI + 0.5 : -0.5, spread: 0.5, speed: [50, 130], size: [2, 3] }); if (W.footfall(p)) A.fx.decal((ctx, q, x, y, f) => { ctx.globalAlpha = f; V.ellipse(ctx, x, y, 9, 1, OPAL[3]); for (let i = -4; i <= 4; i++) V.px(ctx, x + i * 2, y - 1 - (i % 2 ? 0 : 1 + (4 - Math.abs(i)) / 2), 1, 2, '#ffffff'); ctx.globalAlpha = 1; }, p.cx, p.feet, { w: 18, life: 1.5 }); },
    },
    dash: {
      name: 'Glacial Afterimage', dmg: 13, life: 1.7, POSES: ['raiseBoth', 'push', 'block'],
      update(e, dt, g, A) {
        const p = A.p;
        if (H.dashing(e, A)) {
          if (!e.go) { e.go = true; e.st = []; A.sfx('whoosh', { minGap: 0.05 }); } const q = H.end(e), n = e.st.length;
          if (n < 3 && Math.abs(q.x - e.pts[0].x) >= n * 17) { e.st.push({ x: q.x, f: q.f, d: p.facing, at: e.t, cv: statue(A, AW.ice.dash.POSES[n], p.facing) }); A.sfx('ice', { minGap: 0.03 }); osplint(A, q.x, q.y, 7); }
          lights(A, p.cx - p.facing * 5, p.cy, 1, { speed: [4, 30] }); osplint(A, p.cx - p.facing * 6, p.feet - 2, 1, { angle: p.facing > 0 ? Math.PI + 0.5 : -0.5, spread: 0.5 }); return;
        }
        (e.st || []).forEach((q, i) => {
          if (q.gone || H.since(e) < 0.42 + i * 0.15) return; q.gone = e.t; e.hit.clear(); A.hitR(e, q.x, q.f - 12, 36, { mult: 0.62, kb: 0.8, onHit: (t) => H.launch(t, 170) });
          A.shake(3.4, 0.14); A.sfx('shatter', { minGap: 0.04 }); A.fx.ripple(q.x, q.f - 12, 44, 0.25, 1); osplint(A, q.x, q.f - 12, 18, { speed: [80, 300] }); lights(A, q.x, q.f - 12, 5); chips(A, e, q.x, q.f - 12, 2, 150);
        });
      },
      draw(e, ctx, ox, oy) {
        for (const [i, q] of (e.st || []).entries()) {
          const x = q.x + ox, f = q.f + oy; if (q.gone) { const k = (e.t - q.gone) / 0.3; if (k < 1) { ctx.globalAlpha = 1 - k; V.ring(ctx, x, f - 12, 8 + k * 32, AUR[i + 1], 2); V.ring(ctx, x, f - 12, 5 + k * 24, '#ffffff', 1); ctx.globalAlpha = 1; V.light(x, f - 12, 44, '#d0e8ff', 0.6 * (1 - k)); } continue; }
          const left = e.over ? 0.42 + i * 0.15 - H.since(e) : 1, j = left < 0.16 ? Math.sin(e.t * 130) : 0; ERX.PlayerSide.draw(ctx, q.cv, x + j, f, q.d); V.ellipse(ctx, x, f, 9, 1, OPAL[4]); V.light(x, f - 12, 18, NGLOW, 0.3);
          const k = ((e.t - q.at) * 2.4) % 1.3; if (k < 1) V.star(ctx, x - 5 + k * 10, f - 4 - k * 18, 2, OPAL[4], '#ffffff'); if (left < 0.2) for (let n = 0; n < 4; n++) V.line(ctx, x + (n % 2 ? 4 : -4), f - 4 - n * 5, x + (n % 2 ? -3 : 3), f - 8 - n * 5, '#ffffff', 1);
        }
      },
    },
    guard: {
      name: 'Frozen Fortress', sound: 'glass',
      draw(ctx, G) {
        const { x, bot, t, d, up, k } = G, cv = castle(up), w = cv.width, h = cv.height, j = k < 0.33 ? Math.round(Math.sin(t * 52)) : 0, X = Math.round(x - w / 2) + j, Y = bot - h + 1, fx = X + 17, fy = Y + (up ? 10 : 4);
        V.px(ctx, fx, fy - 11, 1, 13, NIGHT[1]); V.px(ctx, fx + 1, fy - 11, 1, 13, OPAL[3]); for (let i = 0; i < 12; i++) { const yy = Math.round(Math.sin(t * 8 - i * 0.6) * (i * 0.16)); V.px(ctx, fx - d * (i + 1), fy - 11 + yy + (i > 9 ? 1 : 0), 1, i > 9 ? 4 : 6, i % 4 < 2 ? AUR[1] : AUR[0]); } V.star(ctx, fx, fy - 13, 1, '#ffffff', '#ffffff');   // the flag
        if (d < 0) V.put(ctx, cv, X + w / 2, Y + h / 2, { flip: true }); else ctx.drawImage(cv, X, Y);
        const n = k < 0.33 ? 5 : k < 0.66 ? 3 : k < 0.95 ? 1 : 0; for (let i = 0; i < n; i++) { const a = i * 1.3 + 0.5, P = V.boltPath(X + w * 0.5, Y + h * 0.5, X + w * 0.5 + Math.cos(a) * w * 0.5, Y + h * 0.5 + Math.sin(a) * h * 0.45, i + 5, 0.3, 3); for (let q = 2; q < P.length; q += 2) V.line(ctx, P[q - 2], P[q - 1], P[q], P[q + 1], '#ffffff', 1); }
        for (const [q, yy, c] of [[4, 16, 0], [27, 16, 0], [15, 12, 3]]) V.light(X + (d < 0 ? w - q : q) + 1, Y + yy + (up ? 6 : 0), 8 + Math.sin(t * 5 + q) * 1, AUR[c], 0.6); V.light(x, bot - h * 0.4, 26, NGLOW, 0.22); for (let i = 0; i < 8; i++) V.px(ctx, X - 3 + i * 5, bot - 1 - (i % 2), 4, 2, SNOW[2 + (i % 2)]);   // somebody's in: the lights are on
      },
      hit(g, x, y, d) {
        V.burst(g, 'shard', x, y, 20, { speed: [80, 270], angle: d > 0 ? 0 : Math.PI, spread: 2.4, R: OPAL.slice(1), size: [2, 5], life: [0.3, 0.7], grav: 380 }); V.burst(g, 'mote', x, y, 10, { speed: [30, 130], angle: d > 0 ? 0 : Math.PI, spread: 2.6, col: AUR, size: [1, 2], life: [0.4, 1], glow: 6 });
      },
    },
    m1: FANGS,
    s: [GSPEAR, DOMAIN, WOLFY, SKATER, BALL],
    ult: {
      name: 'Absolute Zero', dmg: 26,
      desc: 'One crystal, with everybody in it, under the northern lights. Then you stop it. Not them: IT. The light, the snow, the second hand. You walk into the picture and cut it eight times, and you walk out again, and you don\'t look back.',
      charge: {
        pose: OLD.ult && OLD.ult.charge ? OLD.ult.charge.pose : 'raiseBoth', lift: 0,
        draw(ctx, x, y, k, t, A) {
          const q = U.clamp(k * 1.2, 0, 1), d = A.p.facing, hx = x + d * 10, hy = y + 2, u = ease(0.12, 0.5, q), cx = U.lerp(hx, x, u), cy = U.lerp(hy, y - 17, u), r = 3 + 25 * ease(0.2, 0.95, q);
          ctx.globalAlpha = 0.62 * q; V.px(ctx, 0, 0, ctx.canvas.width, ctx.canvas.height, NIGHT[0]); ctx.globalAlpha = 1; aurora(ctx, x - 96, x + 96, y + 2, 64, t * 1.4, 0.85 * q, 5);
          for (let i = 0; i < 24; i++) { const s = (t * 0.7 + i / 24) % 1, a = i * 2.4 - t * 0.9, R = 64 * (1 - s); V.px(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.75, 1, 1, i % 4 ? AUR[i % 5] : '#ffffff'); }
          for (let i = 0; i < 12; i++) { const a = -t * 0.7 + i * 0.524, R = r * 1.34; V.px(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 1, 1, '#ffffff'); if (i % 2 === 0 && r > 12) V.flake(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 4, t * 2, 1, OPAL, i + 2); }   // small ones, going round the other way
          ctx.globalAlpha = 0.7 * q; V.ring(ctx, cx, cy, r * 1.34, AUR[1], 1); V.ring(ctx, cx, cy, r * 1.12, AUR[3], 1); ctx.globalAlpha = 1; V.light(cx, cy, 12 + r * 1.3, NGLOW, 0.5 * q);
          ctx.globalAlpha = U.lerp(1, 0.62, ease(0.4, 0.9, q));
          if (r > 18) V.put(ctx, V.pic('iamandala', 62, 62, (c) => V.flake(c, 31, 31, 28, 0, 1, OPAL, 21)), cx, cy, { ang: t * 0.5, sc: r / 28 }); else V.flake(ctx, cx, cy, r, t * 0.5, 1, OPAL, 21); ctx.globalAlpha = 1;
          for (let i = 0; i < 11; i++) { const o = i - 5, g = U.clamp(q * 1.6 - Math.abs(o) * 0.12, 0, 1); if (g > 0 && o) V.put(ctx, tooth(i, 18, 7), x + o * 9, y + 16, { ax: 0, ang: -1.57 + o * 0.1, sx: g * (0.6 + 0.4 * (i % 2)), sy: 0.9 }); }
          ctx.globalAlpha = 0.8 * q; V.ring(ctx, x, y + 15, 16 + ((t * 34) % 36), OPAL[4], 1, 0.2); ctx.globalAlpha = 1;
        },
      },
      run(A, e0) {
        W.hold(A, W.IDLE.regal, 0, AZ.BREAK + 0.5); polar(A.g.view.width); heart(false); heart(true); for (const [, w, h, , i] of BERGS) berg(i, w, h);   // (paint the big pictures now, while the screen is still white)
        A.spawn(e0, AZ, {});
      },
    },
    hitFx(A, x, y, dmg, e, sp) { osplint(A, x, y, sp ? 2 : 3 + Math.min(8, Math.round(dmg / 5))); if (!sp) { lights(A, x, y, 2); A.spawn(e, FLOWER, { x, y, r: 8 + Math.min(9, dmg / 4), dmg: 0 }); } },
    /** Every third awakened hit: a little light gets out. */
    finish(A, e, x, y) { lights(A, x, y, 6, { speed: [30, 130] }); },
    passive: {
      // HANGING ICE: every hit hangs an icicle over them. There's room for five
      init(m) { m.T = new Map(); m.fz = new Map(); m.n = 0; m.pop = 0; m.top = 0; m.fell = 0; },
      onHit(m, A, tg, dmg, e, sp) {
        if (sp || e.hang || e.isUlt || tg.dead) return; const now = A.g.t || 0, p = A.p; let h = m.T.get(tg.uid); if (!h) m.T.set(tg.uid, (h = { t: tg, n: 0, last: -9, wait: -9, at: [] }));
        if (h.last > now) { h.last = -9; h.wait = -9; } if (now - h.last < 0.1 || now < h.wait) return; h.last = now; h.at[h.n++] = now; A.sfx('shardTink', { minGap: 0.05 }); if (h.n < 5) return;
        h.n = 0; h.wait = now + 1.1; m.fell = 1; A.spawn(e, FIVE, { tg, dmg: 34 * (1 + 0.06 * ((p.level || 1) - 1)), kb: 0, hang: true, up: false });
      },
      update(m, A, dt) { K.ice.passive.update(m, A, dt); m.fell = Math.max(0, m.fell - dt); const now = A.g.t || 0; m.top = 0; for (const [id, h] of m.T) { if (h.t.dead || now - h.last > 7 || h.last > now + 1) { m.T.delete(id); continue; } m.top = Math.max(m.top, h.n); } },
      draw(ctx, F) {
        const now = F.A.g.t || 0; for (const t of F.A.targets()) if (inBlock(F.A, t)) encase(ctx, F, t, (F.m.fz.get(t.uid) || { t: 0 }).t, oblock);
        for (const h of F.m.T.values()) {
          if (h.t.dead || !h.n) continue; const b = h.t.box, x = b.x + b.w / 2 + F.ox, y = b.y + F.oy;
          for (let i = 0; i < h.n; i++) { const [dx, up] = hangAt(h.t, i), a = U.clamp((now - h.at[i]) / 0.14, 0, 1), k = a < 1 ? a * 1.3 : 1, yy = y - up + Math.sin(now * 2.2 + i * 0.9) * 1.2; V.put(ctx, hanger(i), x + dx, yy, { ay: 1, sc: k }); V.light(x + dx, yy - 8, 9, AUR[i], 0.5); if (h.n >= 4 && Math.floor(now * 9 + i) % 5 === 0) V.px(ctx, x + dx, yy - 2, 1, 2, '#ffffff'); }
        }
      },
      hud(ctx, x, y, m, el, t, T) {
        const n = m.top || 0, on = Math.floor(t * 8) % 2;
        for (let i = 0; i < 5; i++) { const X = x + i * 7; T.rect(ctx, X, y - 2, 6, 4, T.ink); T.rect(ctx, X + 1, y + 2, 4, 3, T.ink); T.rect(ctx, X + 2, y + 5, 2, 1, T.ink); const c = i < n ? (n === 4 && on ? '#ffffff' : AUR[i]) : '#16224a'; T.rect(ctx, X + 1, y - 1, 4, 2, c); T.rect(ctx, X + 2, y + 1, 2, 3, c); if (i < n) T.rect(ctx, X + 1, y - 1, 1, 2, '#ffffff'); }
        if (m.fell > 0) ERX.Font.draw(ctx, 'LOOK UP!', x + 38, y - 2, { color: on ? '#ffffff' : AUR[1], outline: T.ink }); else if (n) ERX.Font.draw(ctx, n === 4 ? 'ONE MORE' : 'HANGING ICE', x + 38, y - 2, { color: n === 4 && on ? '#ffffff' : '#a6ccff', outline: T.ink });
      },
    },
  };
})(window.ERX = window.ERX || {});
