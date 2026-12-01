/*
 * THE RIFT'S MONSTERS — what the Deeper Ends' trial sends at you instead when you're carrying
 * Chaos (js/game/deeper-trial.js: CHAOS_WAVES). Reality is thin round you, and these come through
 * the cracks. Every one of them is far tougher than anything else down there.
 *
 *   SHARD SLIMES   slimes of living glass. Big leaps, aimed to land on you, and every landing
 *                  sprays shards of itself up and out, both ways. Break one: two shardlings
 *   RIFT WRAITHS   gaunt black things in robes, never quite all there. Back off from one and it
 *                  steps into a tear in the air... which opens again right behind you (watch for
 *                  it), and out it comes, slashing twice
 *   PRISM EYES     floating crystal eyes. They hang back, take aim (a thin line of light tracks
 *                  you, then holds still: that's your cue) and fire a beam straight down it
 *   NULL KNIGHTS   hollow armour and a tower shield cracked through with light. Hit it from the
 *                  front and the shield takes nearly all of it: get round the back, or make it
 *                  commit. It slams the shield into the floor (a shockwave each way: jump it) or
 *                  barges at you, and either way its guard is down for a moment after
 *
 * Wraiths and knights are built on the player's own puppet (js/render/player-side.js), like the
 * zombies and vampires. Everything here glows (light()), which the Deeper Ends' lighting picks up.
 *
 *   ERX.Enemies.TYPES.shardSlime / riftWraith / prismEye / nullKnight
 *   ERX.Rift = { hue, rb, tear, spike, beam, PrismWave }   (the Azure Zombie's Chaos moves use these too)
 */
(function (ERX) {
  'use strict';

  const U = ERX.U, C = ERX.Color, PB = ERX.PixelBuffer;
  const { Physics } = ERX.GameEngine;
  const E = ERX.Enemies, Enemy = E.Enemy;
  const sfx = (n, o) => ERX.Audio.playSfx(n, o);
  const TS = 16;
  const R = (a, b) => a + Math.random() * (b - a);
  const toward = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
  const ground = (L, x) => L._groundBelow(Math.floor(x / TS), 2) * TS;
  const overlap = (a, p) => Physics.rectsOverlap(a, { x: p.x, y: p.y, w: p.w, h: p.h });
  /** A colour round the wheel (h in degrees): the rift's colours. */
  const hue = (h, l) => 'hsl(' + Math.round(((h % 360) + 360) % 360) + ',100%,' + (l || 66) + '%)';
  const RB = ['#ff5a6a', '#ffb83a', '#ffe95a', '#5fe07a', '#3ab8ff', '#b46aff'];
  const rb = (i) => RB[((Math.floor(i) % 6) + 6) % 6];
  const INK = '#0a0812';
  const tints = new Map();
  function tinted(cv, col) { let m = tints.get(col); if (!m) tints.set(col, (m = new WeakMap())); let o = m.get(cv); if (!o) { o = ERX.Sprites.tint(cv, col); m.set(cv, o); } return o; }
  const J = (o) => Object.assign({}, ERX.PlayerSide.STAND, o);

  /** The little health bar (once it's hurt) and status pips, for monsters that draw themselves. */
  function drawBars(ctx, e, cx, top) {
    if (e.hp < e.maxHp) {
      const bw = 14, bx = Math.round(cx - bw / 2), by = Math.round(top) - 4;
      ctx.fillStyle = E.INK; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = '#3a1418'; ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = '#e0403a'; ctx.fillRect(bx, by, Math.max(1, Math.round((bw * e.hp) / e.maxHp)), 2);
    }
    Object.keys(e.status).slice(0, 5).forEach((id, i) => {
      const x = Math.round(cx) - 9 + i * 4, y = Math.round(top) - 10;
      ctx.fillStyle = E.INK; ctx.fillRect(x - 1, y - 1, 4, 4);
      ctx.fillStyle = e._S(id).color; ctx.fillRect(x, y, 2, 2);
    });
  }
  /** A filled pixel disc. */
  function disc(ctx, x, y, r, col) {
    x = Math.round(x); y = Math.round(y); ctx.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35); ctx.fillRect(x - w, y + dy, w * 2 + 1, 1); }
  }

  // ================================================================ the rift's art (shared)
  /**
   * A tear in the air: a jagged crack of white light edged in shifting colour, black through the
   * middle once it's wide enough. Centred on screen point (x, y), h px tall, open to k (0..1).
   */
  function tear(ctx, x, y, h, k, t, seed) {
    if (k <= 0) return;
    x = Math.round(x); y = Math.round(y); seed = seed || 0;
    ctx.save();
    const gl = ctx.createRadialGradient(x, y, 0, x, y, h * 0.8 + 4);
    gl.addColorStop(0, C.rgba('#ffffff', 0.32 * k)); gl.addColorStop(1, C.rgba('#ffffff', 0));
    ctx.fillStyle = gl; ctx.fillRect(x - h - 4, y - h - 4, h * 2 + 8, h * 2 + 8);
    const half = Math.round((h / 2) * Math.min(1, k * 1.6)), wmax = Math.max(1, Math.round(k * 4));
    for (let dy = -half; dy <= half; dy++) {
      const q = 1 - Math.abs(dy) / (half + 1);                       // widest in the middle
      const jag = Math.round(Math.sin(dy * 0.9 + seed * 3.1) * 1.5 + Math.sin(dy * 0.37 + seed) * 1.2 + Math.sin(t * 30 + dy) * 0.4 * k);
      const w = Math.max(0, Math.round(wmax * q)), cx = x + jag;
      ctx.fillStyle = hue(t * 300 + dy * 12); ctx.fillRect(cx - w - 1, y + dy, w * 2 + 3, 1);   // its colours, at the edges
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - w, y + dy, w * 2 + 1, 1);                    // white-hot rims
      if (w >= 2) { ctx.fillStyle = '#030206'; ctx.fillRect(cx - w + 2, y + dy, Math.max(1, w * 2 - 3), 1); }   // ...and nothing, through it
    }
    // sparks spitting off it
    for (let i = 0; i < 5; i++) {
      const s = (t * 2.2 + i / 5) % 1, sy = y + Math.round((i / 4 - 0.5) * half * 1.6);
      ctx.globalAlpha = (1 - s) * k; ctx.fillStyle = rb(i + t * 8);
      ctx.fillRect(x + Math.round((i % 2 ? 1 : -1) * (3 + s * 12)), sy - Math.round(s * 5), 1, 1);
    }
    ctx.restore();
  }
  /** A crystal spike up out of the floor: white, edged in colour; base (x, y) on screen, h px tall. */
  function spike(ctx, x, y, h, ph) {
    h = Math.round(h); if (h < 1) return;
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < h; r++) {
      const hw = Math.max(0, Math.round((1 - r / h) * 2.5));
      ctx.fillStyle = r === h - 1 ? '#ffffff' : hue(ph * 40 + r * 18); ctx.fillRect(x - hw - 1, y - r - 1, hw * 2 + 3, 1);
      ctx.fillStyle = r > h * 0.55 ? '#ffffff' : '#d8d4ff'; ctx.fillRect(x - hw, y - r - 1, hw * 2 + 1, 1);
    }
  }
  /** A beam of light from screen point (x0, y0) along (ux, uy), len px long, w px thick: every colour, a white core. */
  function beam(ctx, x0, y0, ux, uy, len, w, t) {
    const n = Math.ceil(len), hw = w / 2, core = Math.max(1, Math.round(w * 0.4));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ux * i), y = Math.round(y0 + uy * i);
      ctx.fillStyle = hue(t * 600 - i * 5); ctx.fillRect(Math.round(x - hw) - 1, Math.round(y - hw) - 1, Math.round(w) + 2, Math.round(w) + 2);
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + ux * i - core / 2), Math.round(y0 + uy * i - core / 2), core, core);
  }

  /** Crystal spikes racing along the floor (jump them). Lives in the bolt list, like a projectile. */
  class PrismWave {
    constructor(game, o) {
      this.game = game; this.rift = true;
      this.x = o.x; this.y = o.y; this.dir = o.dir; this.speed = o.speed || 170; this.damage = o.damage || 10; this.h = o.h || 12;
      this.life = o.life || 1.2; this.source = o.source || null; this.t = 0; this.dead = false; this.hit = false; this.trail = [];
    }
    update(dt, game) {
      if (this.dead) return;
      this.t += dt;
      this.x += this.dir * this.speed * dt;
      const L = game.level, tx = Math.floor((this.x + this.dir * 4) / TS), ty = Math.floor((this.y - 2) / TS);
      if (this.t > this.life || L.isSolid(tx, ty) || !L.isSolid(tx, Math.floor((this.y + 2) / TS))) { this.dead = true; this.shatter(game); return; }
      // spikes left behind it, sinking back into the floor
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.abs(last.x - this.x) >= 4) this.trail.push({ x: this.x, t: 0, h: this.h * R(0.45, 0.9) });
      for (const s of this.trail) s.t += dt;
      this.trail = this.trail.filter((s) => s.t < 0.3);
      const p = game.player;
      if (this.hit || p.intangible) return;
      const h = this.h * Math.min(1, this.t / 0.1);
      if (Math.abs(p.cx - this.x) < 6 && p.feet > this.y - h && p.y < this.y) {
        const res = p.takeHit(this.damage, this.x - this.dir * 24, this.source);
        if (res === 'hit' || res === 'blocked') this.hit = true;
      }
    }
    shatter(game) {
      for (let i = 0; i < 6; i++) game.fx.add({ x: this.x, y: this.y - 4, vx: R(-60, 60), vy: R(-120, -40), ay: 500, life: R(0.3, 0.5), color: i % 2 ? '#ffffff' : rb(i), size: 1, fadeOut: 0.2 });
    }
    render(ctx, cam) {
      const ox = -cam.ix, oy = -cam.iy, k = Math.min(1, this.t / 0.1) * Math.max(0, Math.min(1, (this.life - this.t) / 0.2));
      for (const s of this.trail) spike(ctx, s.x + ox, this.y + oy, s.h * (1 - s.t / 0.3) * k, this.t * 8 + s.x * 0.1);
      spike(ctx, this.x + ox, this.y + oy, this.h * k, this.t * 8);
      spike(ctx, this.x + ox - this.dir * 3, this.y + oy, this.h * 0.6 * k, this.t * 8 + 2);
    }
  }

  // ================================================================ SHARD SLIME
  const GLASS = { body: '#6a58b8', dark: '#3a2c78', light: '#b8b0f0', edge: '#eef2ff', ink: '#0c0818' };
  const SHARD = { see: [180, 80], vy: [-260, -305], vx: 100, gap: [0.75, 1.15] };
  const shardCache = new Map();
  /** A slime of glass: a faceted dome, three crystals on its back, glinting edges. frame: 0 sitting | 1 squashed | 2 in the air. */
  function shardSprite(frame, mini) {
    const key = frame + (mini ? 'm' : '');
    let cv = shardCache.get(key);
    if (cv) return cv;
    const s = mini ? 0.64 : 1, c = (h) => C.u32(h);
    const dims = [[16, 11], [19, 8], [13, 14]][frame];
    const w = Math.round(dims[0] * s), h = Math.round(dims[1] * s), top = mini ? 1 : 4;
    const b = new PB(w + 2, h + top + 2), cx = (w + 2) / 2 - 0.5, base = h + top;
    for (let y = 0; y < h; y++) {
      const q = y / (h - 1), hw = (w / 2) * Math.sqrt(Math.max(0, 1 - Math.pow(1 - q, 2.2)));
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
        // facets: diagonal bands of light and dark glass (lighter up on the left)
        const band = Math.floor((x - cx) * 0.8 + (y - h * 0.5) * 1.3 + 40) % 6;
        let col = band < 2 ? GLASS.light : band < 4 ? GLASS.body : GLASS.dark;
        if (y > h * 0.8 || x > cx + hw * 0.6) col = GLASS.dark;
        b.set(x, base - h + y, c(col));
      }
    }
    // crystals growing out of its back
    if (!mini) for (const [ox, ht] of [[-3, 3], [0, 4], [3, 2]]) {
      const x = Math.round(cx + ox);
      let yTop = base - h;
      while (yTop < base && !b.solid(x, yTop)) yTop++;
      for (let i = 1; i <= ht; i++) b.set(x, yTop - i, c(i === ht ? '#ffffff' : GLASS.light));
      b.set(x + 1, yTop - 1, c(GLASS.body));
    }
    // a rim of light along the top
    for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) if (b.solid(x, y)) { if (b.get(x, y) !== c('#ffffff')) b.set(x, y, c(GLASS.edge)); break; }
    // eyes: two hard white glints, and a frown
    const ey = base - Math.round(h * 0.55);
    for (const side of [-1, 1]) { const ex = Math.round(cx + side * 2.6 * s); b.set(ex, ey, c('#ffffff')); b.set(ex, ey + 1, c(GLASS.ink)); b.set(ex + side, ey - 1, c(GLASS.ink)); }
    b.outline(c(GLASS.ink));
    cv = b.toCanvas();
    shardCache.set(key, cv);
    return cv;
  }
  /** A shard of it, spinning through the air. */
  function shardLook(ctx, x, y, pr) {
    const a = pr.t * 14 + (pr.spin || 0), dx = Math.cos(a), dy = Math.sin(a);
    ctx.fillStyle = GLASS.ink;
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + Math.round(dx * i) - 1, y + Math.round(dy * i) - 1, 3, 3);
    ctx.fillStyle = GLASS.light;
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + Math.round(dx * i), y + Math.round(dy * i), 1, 1);
    ctx.fillStyle = rb(pr.t * 12 + (pr.spin || 0)); ctx.fillRect(x, y, 1, 1);
  }

  class ShardSlime extends Enemy {
    constructor(game, spawn) {
      super(game, spawn);
      this.mini = spawn.variant === 'mini';
      this.w = this.mini ? 9 : 14; this.h = this.mini ? 7 : 11;
      this.x = spawn.x - this.w / 2;
      this.y = (spawn.y !== undefined ? spawn.y : ground(game.level, spawn.x)) - this.h;
      this.maxHp = this.hp = this.mini ? 12 : 40; this.damage = this.mini ? 6 : 10; this.xp = this.mini ? 4 : 24; this.gold = this.mini ? 2 : 10;
      this.knockback = this.mini ? 1 : 0.55;
      this.color = GLASS.light;
      this.hurtSfx = 'shardHurt'; this.dieSfx = 'shardDie';
      this.hopT = this.mini ? 0.5 : R(0.4, 0.9); this.squash = 0; this.leapt = false;
      this.drawOffset = 2;
      this.grace = this.mini ? 0.3 : 0;          // (just split off: the hit that broke its parent can't land on it too)
      this.facing = Math.random() < 0.5 ? -1 : 1;
    }
    hurt(dmg, dir, crit, kb) { if (!(this.grace > 0)) super.hurt(dmg, dir, crit, kb); }
    think(dt) {
      this.grace = Math.max(0, this.grace - dt);
      const p = this.target(), dx = p.cx - this.cx, dy = p.feet - (this.y + this.h);
      const aggro = Math.abs(dx) < SHARD.see[0] && Math.abs(dy) < SHARD.see[1];
      if (this.onGround) {
        const f = 600 * dt;
        this.vx = Math.abs(this.vx) <= f ? 0 : this.vx - Math.sign(this.vx) * f;
        this.hopT -= dt;
        if (this.hopT <= 0 && this.hurtT <= 0) {
          if (aggro) {
            // a big leap, aimed to come down right on top of you
            this.facing = Math.sign(dx) || 1;
            const vy = this.mini ? -230 : R(SHARD.vy[0], SHARD.vy[1]), air = (2 * -vy) / 900, mx = SHARD.vx * (this.mini ? 1.2 : 1);
            this.vy = vy; this.vx = U.clamp(dx / air, -mx, mx);
            this.hopT = R(SHARD.gap[0], SHARD.gap[1]) * (this.mini ? 0.7 : 1);
            this.leapt = !this.mini;
          } else {
            this.facing = -this.facing;
            this.vy = -120; this.vx = this.facing * 30; this.hopT = R(1.4, 2.4); this.leapt = false;
          }
          this.onGround = false;
          sfx('shardHop', { minGap: 0.05 });
        }
      }
      const was = this.onGround;
      this.vy = Math.min(this.vy + 900 * dt, 420);
      Physics.move(this.game.level, this, dt);
      if (!was && this.onGround) {
        this.squash = 0.16;
        if (this.leapt) { this.leapt = false; this.burst(); }
      }
      this.squash = Math.max(0, this.squash - dt);
    }
    /** It lands hard: shards of itself spray up and out, both ways. */
    burst() {
      const g = this.game, feet = this.y + this.h, dmg = Math.max(4, Math.round(this.damage * 0.7));
      sfx('shardBurst', { minGap: 0.05 });
      g.dust(this.cx, feet, 6);
      for (const [vx, vy] of [[-115, -210], [-50, -285], [50, -285], [115, -210]]) {
        g.addProjectile(new E.Projectile(g, { x: this.cx + Math.sign(vx) * 3, y: feet - 6, vx, vy, gravity: 600, r: 3, damage: dmg, life: 2.2, source: this, look: shardLook, color: GLASS.light, popSfx: 'shardTink' }));
      }
      for (let i = 0; i < 6; i++) g.fx.add({ x: this.cx + R(-6, 6), y: feet - 2, vx: R(-60, 60), vy: R(-90, -20), ay: 400, life: R(0.25, 0.45), color: i % 2 ? GLASS.edge : rb(i), size: 1, fadeOut: 0.15 });
    }
    /** Glass everywhere... and a big one comes apart into two little ones. */
    die() {
      super.die();
      const g = this.game;
      for (let i = 0; i < 16; i++) g.fx.add({ x: this.cx, y: this.cy, vx: R(-130, 130), vy: R(-210, -40), ay: 520, life: R(0.4, 0.8), color: i % 3 === 0 ? rb(i) : i % 2 ? GLASS.light : GLASS.edge, size: Math.random() < 0.4 ? 2 : 1, fadeOut: 0.3 });
      if (this.mini) return;
      sfx('shardSplit');
      for (const side of [-1, 1]) {
        const m = E.create(g, { type: 'shardSlime', variant: 'mini', x: this.cx + side * 5, y: this.y + this.h, zone: this.zone, noReward: this.noReward });
        if (!m) continue;
        m.vx = side * 80; m.vy = -190; m.onGround = false; m.hopT = 0.7;
        g.enemies.push(m);
      }
    }
    sprite() {
      let frame = 0;
      if (!this.onGround) frame = 2;
      else if (this.squash > 0 || (this.hopT < 0.15 && this.hurtT <= 0)) frame = 1;
      return shardSprite(frame, this.mini);
    }
    render(ctx, cam) {
      super.render(ctx, cam);
      if (this._erased) return;
      // light catching its facets: glints that run round the rainbow
      const cv = this.sprite(), x = Math.round(this.cx - cv.width / 2) - cam.ix, y = Math.round(this.y + this.h - cv.height + this.drawOffset) - cam.iy;
      for (let i = 0; i < (this.mini ? 1 : 3); i++) {
        const ph = (this.t * 1.3 + i * 0.37 + this.uid * 0.11) % 1;
        if (ph > 0.3) continue;
        const gx = x + 3 + ((i * 5 + 2) % Math.max(1, cv.width - 6)), gy = y + cv.height - 6 - ((i * 3) % Math.max(1, cv.height - 9));
        ctx.fillStyle = rb(this.t * 10 + i * 2); ctx.fillRect(gx, gy, 1, 1);
        if (ph < 0.12) { ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - 1, gy, 3, 1); ctx.fillRect(gx, gy - 1, 1, 3); }
      }
    }
    light() { return { x: this.cx, y: this.cy, r: this.mini ? 14 : 24, color: '#a898ff', intensity: 0.7 }; }
  }

  // ================================================================ RIFT WRAITH
  const WRAITH_LOOK = {
    gender: 0, skin: 0, hair: 8, hairColor: 0, eyes: 0, outfit: 2, outfitColor: 0, pants: 0,
    skinC: '#2e2840', hairC: '#0c0a12', eyeC: '#ffffff', outfitC: '#110d1a', pantsC: '#0b0912', id: 'riftWraith',
  };
  const WPOSE = {
    // gliding: leaning in, arms trailing behind it
    glide: [
      J({ lean: 2, FA: [[8, 14], [6, 17]], BA: [[7, 14], [5, 16]], FL: [[9, 19], [10, 22]], BL: [[8, 19], [8, 22]] }),
      J({ lean: 2, bob: 1, FA: [[8, 14], [6, 18]], BA: [[7, 14], [4, 16]], FL: [[9, 19], [9, 22]], BL: [[8, 19], [9, 22]] }),
    ],
    idle: [J({ lean: 1, FA: [[10, 14], [11, 18]], BA: [[7, 14], [7, 18]] }), J({ lean: 1, bob: 1, FA: [[10, 14], [11, 18]], BA: [[7, 14], [6, 18]] })],
    wind: J({ lean: -2, FA: [[8, 10], [5, 7]], BA: [[9, 13], [12, 12]], FL: [[10, 19], [11, 22]], BL: [[6, 19], [5, 22]], mouthOpen: true }),
    slash: J({ lean: 3, FA: [[13, 12], [17, 15]], BA: [[10, 14], [10, 18]], FL: [[11, 19], [12, 22]], BL: [[6, 19], [4, 22]], mouthOpen: true }),
    slash2: J({ lean: 3, FA: [[11, 15], [12, 18]], BA: [[13, 11], [17, 9]], FL: [[11, 19], [12, 22]], BL: [[6, 19], [4, 22]], mouthOpen: true }),
    out: J({ lean: -1, bob: 1, FA: [[11, 11], [13, 8]], BA: [[6, 11], [4, 8]], mouthOpen: true }),
  };
  const WR = { see: [230, 80], walk: 50, reach: 24, close: 12, wind: 0.36, quick: 0.2, slash: 0.12, gap: 0.08, recover: 0.45, cooldown: 0.75, out: 0.3, tear: 0.55, blinkCd: 3.4, behind: 30, far: 70, arm: 22 };

  class RiftWraith extends Enemy {
    constructor(game, spawn) {
      super(game, spawn);
      this.w = 10; this.h = 22;
      this.x = spawn.x - this.w / 2;
      this.y = ground(game.level, spawn.x) - this.h;
      this.maxHp = this.hp = 58; this.damage = 12; this.xp = 30; this.gold = 14;
      this.knockback = 0.55;
      this.color = '#2e2840';
      this.hurtSfx = 'wraithHurt'; this.dieSfx = 'wraithDie';
      this.state = 'idle'; this.stateT = 0; this.cool = 0.5; this.blinkCd = 1.5; this.combo = 0; this.quick = false;
      this.stride = 0; this.rift = null; this.swung = false;
    }
    setState(s) { this.state = s; this.stateT = 0; }
    /** Through the tear (or most of the way): nothing touches it. */
    get gone() { return this.state === 'tear' || (this.state === 'out' && this.stateT > WR.out * 0.6); }
    hurt(dmg, dir, crit, kb) { if (!this.gone) super.hurt(dmg, dir, crit, kb); }
    applyStatus(id, potency) { if (!this.gone) super.applyStatus(id, potency); }
    contact() { if (!this.gone && this.state !== 'out') super.contact(); }
    stunnedPhysics(dt) { if (!this.gone) super.stunnedPhysics(dt); }

    think(dt) {
      const p = this.target(), dx = p.cx - this.cx, dy = p.feet - (this.y + this.h), adx = Math.abs(dx);
      const sees = adx < WR.see[0] && Math.abs(dy) < WR.see[1];
      this.stateT += dt;
      this.cool = Math.max(0, this.cool - dt);
      this.blinkCd = Math.max(0, this.blinkCd - dt);
      let want = 0;
      switch (this.state) {
        case 'idle':
          if (sees) { this.setState('stalk'); sfx('wraithHiss', { minGap: 0.5 }); }
          break;
        case 'stalk':
          if (!sees) { this.setState('idle'); break; }
          if (this.hurtT > 0) break;
          this.facing = Math.sign(dx) || this.facing;
          if (adx < WR.reach && Math.abs(dy) < 20 && this.cool <= 0 && this.onGround) { this.combo = 0; this.quick = false; this.setState('wind'); break; }
          if (adx > WR.far && this.blinkCd <= 0 && this.onGround) { this.toRift(); break; }
          if (adx > WR.close) want = this.facing * WR.walk;
          break;
        case 'wind':
          if (this.stateT < 0.08) this.facing = Math.sign(dx) || this.facing;
          if (this.stateT >= (this.quick ? WR.quick : WR.wind)) this.swipe();
          break;
        case 'slash':
          this.slashAt();
          if (this.stateT >= WR.slash + WR.gap) { this.combo++; if (this.combo < 2) this.swipe(); else this.setState('recover'); }
          break;
        case 'recover':
          if (this.stateT >= WR.recover) { this.setState('stalk'); this.cool = WR.cooldown; }
          break;
        case 'out':   // coming apart...
          this.vx = 0;
          if (this.stateT >= WR.out) this.setState('tear');
          return;
        case 'tear':  // ...gone. The tear behind you opens wider and wider
          if (this.stateT >= WR.tear) this.fromRift();
          return;
      }
      if (this.onGround) this.vx = toward(this.vx, this.hurtT > 0 ? 0 : want, (this.state === 'slash' ? 260 : 600) * dt);
      const x0 = this.x;
      this.vy = Math.min(this.vy + 900 * dt, 420);
      Physics.move(this.game.level, this, dt);
      if (this.onGround) this.stride += Math.abs(this.x - x0) / 6;
    }
    swipe() {
      this.setState('slash'); this.swung = false;
      this.vx = this.facing * 110;
      sfx('wraithSlash', { minGap: 0.05 });
    }
    slashAt() {
      if (this.swung || this.stateT > WR.slash) return;
      const pl = this.game.player, box = { x: this.facing > 0 ? this.cx - 2 : this.cx - WR.arm + 2, y: this.y + 2, w: WR.arm, h: 17 };
      if (!overlap(box, pl)) return;
      const r = pl.takeHit(this.damage, this.cx, this);
      if (r === 'hit' || r === 'blocked') this.swung = true;
    }
    /** Into the rift: it picks a spot right behind you (in front, if your back's to a wall), and a tear starts to open there. */
    toRift() {
      const L = this.game.level, pl = this.game.player, feet = pl.onGround ? pl.feet : ground(L, pl.cx), f = pl.facing || 1;
      const ok = (x) => {
        const tx = Math.floor(x / TS), ty = Math.floor((feet - 1) / TS);
        if (L.isSolid(tx, ty) || L.isSolid(tx, ty - 1) || !(L.isSolid(tx, ty + 1) || L.isPlatform(tx, ty + 1))) return false;
        return !Physics.overlapsSolid(L, x - this.w / 2, feet - this.h, this.w, this.h);
      };
      const back = pl.cx - f * WR.behind, front = pl.cx + f * WR.behind;
      const x = ok(back) ? back : ok(front) ? front : null;
      if (x === null) { this.blinkCd = 1; return; }      // nowhere to come out: keep walking
      this.rift = { x, feet, seed: Math.random() * 10 };
      this.setState('out');
      this.vx = 0;
      this.blinkCd = WR.blinkCd;
      sfx('wraithBlink');
    }
    /** ...and out of it, already swinging. */
    fromRift() {
      const g = this.game, T = this.rift, pl = g.player;
      this.x = T.x - this.w / 2; this.y = T.feet - this.h; this.vx = 0; this.vy = 0;
      this.facing = Math.sign(pl.cx - this.cx) || 1;
      this.rift = null; this.quick = true; this.combo = 0;
      this.setState('wind');
      sfx('riftTear');
      for (let i = 0; i < 16; i++) g.fx.add({ x: this.cx, y: this.y + 10 + R(-8, 8), vx: R(-90, 90), vy: R(-80, 30), life: R(0.3, 0.6), color: i % 3 ? hue(i * 40 + this.t * 300) : '#ffffff', size: Math.random() < 0.4 ? 2 : 1, fadeOut: 0.2 });
    }

    poseNow() {
      switch (this.state) {
        case 'wind': return WPOSE.wind;
        case 'slash': return this.combo % 2 ? WPOSE.slash2 : WPOSE.slash;
        case 'recover': return this.combo % 2 ? WPOSE.slash : WPOSE.slash2;
        case 'out': return WPOSE.out;
        default:
          if (this.hurtT > 0) return ['hurt', 0];
          if (!this.onGround) return ['fall', 0];
          if (Math.abs(this.vx) > 6) return WPOSE.glide[Math.floor(this.stride) % 2];
          return WPOSE.idle[Math.floor(this.t * 1.4) % 2];
      }
    }
    render(ctx, cam) {
      if (this._erased) return;
      const t = this.t, ox = -cam.ix, oy = -cam.iy, PS = ERX.PlayerSide;
      if (this.rift) {
        const k = this.state === 'tear' ? Math.min(1, 0.3 + (this.stateT / WR.tear) * 0.7) : Math.min(0.3, (this.stateT / WR.out) * 0.3);
        tear(ctx, this.rift.x + ox, this.rift.feet - 12 + oy, 26, k, t, this.rift.seed);
      }
      if (this.state === 'tear') return;
      const x = Math.round(this.cx) + ox, y = Math.round(this.y + this.h) + oy, pose = this.poseNow();
      const cv = Array.isArray(pose) ? PS.frame(WRAITH_LOOK, pose[0], pose[1], this.facing) : PS.frameJoints(WRAITH_LOOK, pose, this.facing);
      const ax = this.facing < 0 ? cv.width - 1 - PS.ANCHOR.x : PS.ANCHOR.x, X = x - ax, Y = y - PS.ANCHOR.y - 1;
      if (this.state === 'out') {
        // coming apart: slices of it slipping sideways, colour bleeding off it, fading out
        const k = Math.min(1, this.stateT / WR.out);
        ctx.save();
        for (let sy = 0; sy < cv.height; sy += 2) {
          const dx = Math.round((Math.random() - 0.5) * 14 * k), h = Math.min(2, cv.height - sy);
          ctx.globalAlpha = 1 - k;
          ctx.drawImage(Math.random() < 0.3 ? tinted(cv, rb(sy + t * 20)) : cv, 0, sy, cv.width, h, X + dx, Y + sy, cv.width, h);
        }
        ctx.restore();
        return;
      }
      // never quite all there: a split of colour behind it (wider when it moves)
      const split = Math.abs(this.vx) > 20 || this.state === 'wind' ? 2 : 1;
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.drawImage(tinted(cv, '#ff2adf'), X - split, Y); ctx.drawImage(tinted(cv, '#2affff'), X + split, Y);
      ctx.restore();
      ctx.drawImage(cv, X, Y);
      if (this.flash > 0) { ctx.globalAlpha = this.flash; ctx.drawImage(E.whiteOf(cv), X, Y); ctx.globalAlpha = 1; }
      // its eye, white-hot
      const jt = Array.isArray(pose) ? PS.poseOf(pose[0], pose[1]) : pose, pt = PS.points(jt);
      const ex = x + pt.eye.dx * this.facing, ey = y - 1 + pt.eye.dy;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ex, ey, 1, 1);
      ctx.globalAlpha = 0.55; ctx.fillStyle = hue(t * 200); ctx.fillRect(ex - this.facing, ey, 1, 1); ctx.globalAlpha = 1;
      // long white talons off both hands
      for (const [hand, n] of [['handF', 3], ['handB', 2]]) {
        const h = pt[hand], hx = x + h.dx * this.facing, hy = y - 1 + h.dy, down = this.state === 'wind' ? -1 : 1;
        for (let i = 0; i < n; i++) { ctx.fillStyle = i ? '#c8c4dc' : '#ffffff'; ctx.fillRect(hx + this.facing * (1 + i), hy + down * (1 + i), 1, 2); }
      }
      // the slash: a white arc, edged in colour
      if (this.state === 'slash' && this.stateT < WR.slash) {
        const k = this.stateT / WR.slash, sx = x + this.facing * 4, sy = y - 13, dirA = this.combo % 2 ? -1 : 1;
        for (let i = 0; i < 14; i++) {
          const q = i / 13, a = (-1.25 + q * 2.5 * Math.min(1, k * 1.6)) * dirA, r = 15;
          const px = Math.round(sx + Math.cos(a) * r * this.facing), py = Math.round(sy + Math.sin(a) * r);
          ctx.globalAlpha = (1 - k) * (0.35 + q * 0.65);
          ctx.fillStyle = hue(t * 400 + i * 20); ctx.fillRect(px - 1, py - 1, 3, 3);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(px, py, 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      drawBars(ctx, this, x, y - 26);
    }
    light() {
      if (this.state === 'tear' && this.rift) return { x: this.rift.x, y: this.rift.feet - 12, r: 20 + 20 * (this.stateT / WR.tear), color: '#e8e4ff', intensity: 0.9 };
      return { x: this.cx + this.facing * 2, y: this.y + 5, r: 14, color: '#d8d0ff', intensity: 0.5 };
    }
  }

  // ================================================================ PRISM EYE
  const EYE = { see: 270, keep: 110, high: 74, speed: 80, aim: 0.85, lock: 0.3, fire: 0.38, after: 0.5, every: [1.3, 2.3], range: 330, w: 6 };
  let eyeBallCv = null;
  /** The eyeball: a pale crystal sphere, shaded, with a glint (the iris is drawn on top, looking at you). */
  function eyeBall() {
    if (eyeBallCv) return eyeBallCv;
    const r = 5, b = new PB(r * 2 + 3, r * 2 + 3), c = (h) => C.u32(h), o = r + 1;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r * r + 1) continue;
      b.set(o + dx, o + dy, c(dx + dy > 4 ? '#9a92cc' : dx + dy > 1 ? '#cfc8f4' : '#f2f0ff'));
    }
    b.set(o - 3, o - 3, c('#ffffff')); b.set(o - 2, o - 3, c('#ffffff')); b.set(o - 3, o - 2, c('#ffffff'));
    b.outline(c(INK));
    eyeBallCv = b.toCanvas();
    return eyeBallCv;
  }

  class PrismEye extends Enemy {
    constructor(game, spawn) {
      super(game, spawn);
      this.w = 12; this.h = 12;
      this.x = spawn.x - this.w / 2;
      this.y = (spawn.y !== undefined ? spawn.y : ground(game.level, spawn.x) - 80) - this.h / 2;
      this.maxHp = this.hp = 36; this.damage = 9; this.xp = 22; this.gold = 9;
      this.knockback = 0.8;
      this.flying = true;
      this.color = '#d8d0ff';
      this.hurtSfx = 'eyeHurt'; this.dieSfx = 'eyeDie';
      this.state = 'hover'; this.stateT = 0; this.cool = R(0.8, 1.6);
      this.lookX = 1; this.lookY = 0; this.spin = Math.random() * 6; this.side = Math.random() < 0.5 ? -1 : 1;
      this.aim = null; this.locked = false; this.beam = null;
    }
    /** Out of a portal, already in the air (the trial calls this). */
    airborne() { this.state = 'hover'; this.stateT = 0; this.cool = R(0.7, 1.3); }
    setState(s) { this.state = s; this.stateT = 0; }
    /** How far a beam from it goes along (ux, uy) before it hits rock. */
    reach(ux, uy) {
      const L = this.game.level;
      for (let d = 6; d < EYE.range; d += 3) if (L.isSolid(Math.floor((this.cx + ux * d) / TS), Math.floor((this.cy + uy * d) / TS))) return d;
      return EYE.range;
    }
    /** Nothing solid between it and (x, y)? */
    clear(x, y) {
      const dx = x - this.cx, dy = y - this.cy, d = Math.hypot(dx, dy) || 1;
      return this.reach(dx / d, dy / d) >= d - 2;
    }
    think(dt) {
      const g = this.game, L = g.level, p = this.target();
      this.stateT += dt;
      this.cool = Math.max(0, this.cool - dt);
      this.spin += dt * (this.state === 'aim' ? 9 : 2.5);
      const px = p.cx, py = (p.y !== undefined ? p.y : p.feet - 22) + 10;     // your chest
      const dx = px - this.cx, dy = py - this.cy, dist = Math.hypot(dx, dy);
      // where it looks: at you, or down its aim
      const lx = this.aim ? this.aim.x - this.cx : dx, ly = this.aim ? this.aim.y - this.cy : dy, ll = Math.hypot(lx, ly) || 1;
      this.lookX = U.approach(this.lookX, lx / ll, 10, dt); this.lookY = U.approach(this.lookY, ly / ll, 10, dt);
      let tvx = 0, tvy = 0;
      switch (this.state) {
        case 'hover': {
          // off to one side of you, up in the air, bobbing (and now and then it drifts round to your other side)
          this.sideT = (this.sideT === undefined ? R(3, 5) : this.sideT) - dt;
          if (this.sideT <= 0) { this.sideT = R(3, 5); if (Math.random() < 0.5) this.side = -this.side; }
          const floor = p.feet !== undefined ? p.feet : ground(L, px);
          const tx = px + this.side * (EYE.keep + Math.sin(this.t * 0.7) * 20), ty = floor - EYE.high + Math.sin(this.t * 2.1) * 8;
          tvx = U.clamp((tx - this.cx) * 1.8, -EYE.speed, EYE.speed); tvy = U.clamp((ty - this.cy) * 1.8, -EYE.speed, EYE.speed);
          if (this.cool <= 0 && dist < EYE.see && this.hurtT <= 0 && this.clear(px, py)) { this.setState('aim'); this.aim = { x: px, y: py }; this.locked = false; sfx('eyeAim'); }
          break;
        }
        case 'aim':
          // tracking you... then it holds still (the lock: get out of the line)
          if (this.stateT < EYE.aim - EYE.lock) { this.aim.x = U.approach(this.aim.x, px, 12, dt); this.aim.y = U.approach(this.aim.y, py, 12, dt); }
          else if (!this.locked) { this.locked = true; sfx('eyeLock'); }
          if (this.stateT >= EYE.aim) this.fire();
          break;
        case 'fire':
          this.beamHit();
          if (this.stateT >= EYE.fire) { this.setState('after'); this.beam = null; }
          break;
        case 'after':
          if (this.stateT >= EYE.after) { this.setState('hover'); this.aim = null; this.locked = false; this.cool = R(EYE.every[0], EYE.every[1]); }
          break;
      }
      if (this.hurtT > 0) { tvx = this.vx; tvy = this.vy; }
      this.vx = U.approach(this.vx, tvx, 4, dt);
      this.vy = U.approach(this.vy, tvy, 4, dt);
      if (Math.abs(dx) > 2 && this.state === 'hover') this.facing = Math.sign(dx);
      // fly, but never into rock
      const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
      if (!Physics.overlapsSolid(L, nx, this.y, this.w, this.h)) this.x = nx; else this.vx = -this.vx * 0.3;
      if (!Physics.overlapsSolid(L, this.x, ny, this.w, this.h)) this.y = ny; else this.vy = -this.vy * 0.3;
    }
    /** FIRE: a beam of light straight down the line it was holding. */
    fire() {
      const ax = this.aim.x - this.cx, ay = this.aim.y - this.cy, d = Math.hypot(ax, ay) || 1, ux = ax / d, uy = ay / d;
      this.beam = { ux, uy, len: this.reach(ux, uy), hit: false };
      this.setState('fire');
      this.vx = -ux * 70; this.vy = -uy * 70;      // (it kicks back)
      sfx('eyeBeam');
      ERX.FX.shake(1.5, 0.15);
    }
    beamHit() {
      const B = this.beam, pl = this.game.player;
      if (!B || B.hit || pl.intangible) return;
      const pad = EYE.w / 2;
      for (let d = 6; d <= B.len; d += 3) {
        const x = this.cx + B.ux * d, y = this.cy + B.uy * d;
        if (x < pl.x - pad || x > pl.x + pl.w + pad || y < pl.y - pad || y > pl.y + pl.h + pad) continue;
        const r = pl.takeHit(Math.round(this.damage * 1.5), this.cx, this);
        if (r === 'hit' || r === 'blocked') B.hit = true;
        return;
      }
    }
    /** Its little shards, orbiting it (the ones behind it, or the ones in front). */
    drawShards(ctx, x, y, front) {
      for (let i = 0; i < 3; i++) {
        const a = this.spin + i * 2.094, s = Math.sin(a);
        if ((s > 0) !== front) continue;
        const sx = Math.round(x + Math.cos(a) * 9), sy = Math.round(y + s * 3.5);
        ctx.fillStyle = INK; ctx.fillRect(sx - 1, sy - 2, 3, 5); ctx.fillRect(sx - 2, sy - 1, 5, 3);
        ctx.fillStyle = front ? '#e8e4ff' : '#9a92cc'; ctx.fillRect(sx, sy - 1, 1, 3); ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillStyle = this.state === 'aim' ? '#ffffff' : rb(this.t * 6 + i * 2); ctx.fillRect(sx, sy, 1, 1);
      }
    }
    render(ctx, cam) {
      if (this._erased) return;
      const t = this.t, ox = -cam.ix, oy = -cam.iy, x = Math.round(this.cx) + ox, y = Math.round(this.cy) + oy;
      // the aiming line: thin, flickering, tracking you... then solid white and blinking once it locks
      if (this.state === 'aim' && this.aim) {
        const ax = this.aim.x - this.cx, ay = this.aim.y - this.cy, al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al, len = this.reach(ux, uy);
        const k = this.stateT / EYE.aim;
        for (let i = 8; i < len; i += this.locked ? 1 : 2) {
          if (!this.locked && Math.floor(i / 3 + t * 20) % 3 === 0) continue;   // (dashed, running along it)
          ctx.globalAlpha = this.locked ? (Math.floor(t * 24) % 2 ? 0.95 : 0.45) : 0.3 + 0.45 * k;
          ctx.fillStyle = this.locked ? '#ffffff' : hue(t * 300 + i * 3);
          ctx.fillRect(Math.round(x + ux * i), Math.round(y + uy * i), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      // the beam
      if (this.state === 'fire' && this.beam) {
        const B = this.beam, k = 1 - this.stateT / EYE.fire, w = Math.max(1, EYE.w * Math.min(1, k * 1.6));
        ctx.save();
        const gl = ctx.createRadialGradient(x, y, 0, x, y, 18);
        gl.addColorStop(0, C.rgba('#ffffff', 0.7 * k)); gl.addColorStop(1, C.rgba('#ffffff', 0));
        ctx.fillStyle = gl; ctx.fillRect(x - 18, y - 18, 36, 36);
        beam(ctx, x + B.ux * 5, y + B.uy * 5, B.ux, B.uy, B.len - 5, w, t);
        const ex = Math.round(x + B.ux * B.len), ey = Math.round(y + B.uy * B.len);
        disc(ctx, ex, ey, Math.round(2 + 3 * k), '#ffffff');                          // where it hits
        for (let i = 0; i < 5; i++) { ctx.fillStyle = rb(i + t * 30); ctx.fillRect(ex + Math.round(R(-6, 6)), ey + Math.round(R(-6, 6)), 1, 1); }
        ctx.restore();
      }
      this.drawShards(ctx, x, y, false);
      // the eye: charging up, it glows; the iris turns through every colour, and it looks right at you
      if (this.state === 'aim') { const k = this.stateT / EYE.aim; ctx.save(); const gl = ctx.createRadialGradient(x, y, 0, x, y, 10 + 8 * k); gl.addColorStop(0, C.rgba('#ffffff', 0.5 * k)); gl.addColorStop(1, C.rgba('#ffffff', 0)); ctx.fillStyle = gl; ctx.fillRect(x - 20, y - 20, 40, 40); ctx.restore(); }
      const ball = eyeBall();
      ctx.drawImage(ball, x - 6, y - 6);
      if (this.flash > 0) { ctx.globalAlpha = this.flash; ctx.drawImage(E.whiteOf(ball), x - 6, y - 6); ctx.globalAlpha = 1; }
      const ix = Math.round(x + this.lookX * 2), iy = Math.round(y + this.lookY * 2), firing = this.state === 'fire';
      disc(ctx, ix, iy, 2, INK);
      disc(ctx, ix, iy, 2, firing ? '#ffffff' : hue(t * 60 + this.uid * 40, 58));
      ctx.fillStyle = firing ? hue(t * 600) : INK; ctx.fillRect(ix, iy, 1, 1);
      if (this.state !== 'aim') ctx.fillRect(ix + (this.lookX > 0 ? -1 : 1), iy, 1, 1);   // (the pupil narrows as it takes aim)
      this.drawShards(ctx, x, y, true);
      drawBars(ctx, this, x, y - 8);
    }
    light() {
      if (this.state === 'fire') return { x: this.cx, y: this.cy, r: 46, color: '#ffffff', intensity: 1 };
      return { x: this.cx, y: this.cy, r: this.state === 'aim' ? 30 : 20, color: '#d8d0ff', intensity: 0.7 };
    }
    die() {
      super.die();
      for (let i = 0; i < 14; i++) this.game.fx.add({ x: this.cx, y: this.cy, vx: R(-110, 110), vy: R(-140, 40), ay: 380, life: R(0.4, 0.8), color: i % 3 === 0 ? rb(i) : i % 2 ? '#e8e4ff' : '#9a92cc', size: Math.random() < 0.4 ? 2 : 1, fadeOut: 0.3 });
    }
  }

  // ================================================================ NULL KNIGHT
  const KNIGHT_LOOK = {
    gender: 0, skin: 0, hair: 8, hairColor: 0, eyes: 0, outfit: 0, outfitColor: 0, pants: 0,
    skinC: '#0e0a16', hairC: '#0e0a16', eyeC: '#ffffff', outfitC: '#2a2438', pantsC: '#1e1a2a',
    armor: '#cfcbe0', helm: '#bdb8d2', helmKind: 'iron', greaves: '#aaa5c0', boots: '#86819c', id: 'nullKnight',
  };
  const SHIELD_ARM = { FA: [[11, 13], [13, 14]], BA: [[7, 14], [6, 17]] };
  const KPOSE = {
    idle: [J(SHIELD_ARM), J(Object.assign({ bob: 1 }, SHIELD_ARM, { BA: [[7, 15], [6, 18]] }))],
    walk: [
      J(Object.assign({}, SHIELD_ARM, { FL: [[10, 19], [11, 22]], BL: [[6, 19], [5, 22]] })),
      J(Object.assign({ bob: 1 }, SHIELD_ARM, { FL: [[9, 19], [9, 22]], BL: [[8, 19], [8, 22]] })),
      J(Object.assign({}, SHIELD_ARM, { FL: [[7, 19], [6, 22]], BL: [[10, 19], [11, 22]] })),
      J(Object.assign({ bob: 1 }, SHIELD_ARM, { FL: [[9, 19], [9, 22]], BL: [[8, 19], [8, 22]] })),
    ],
    // the shield goes up over its head...
    lift: J({ lean: -1, bob: -1, FA: [[11, 9], [12, 5]], BA: [[6, 9], [6, 5]], FL: [[10, 19], [11, 22]], BL: [[6, 19], [5, 22]] }),
    // ...and down into the floor in front of it
    slam: J({ bob: 3, lean: 3, FA: [[13, 16], [15, 20]], BA: [[11, 16], [13, 20]], FL: [[12, 20], [13, 22]], BL: [[5, 20], [3, 22]] }),
    // dug in behind the shield, about to barge
    brace: J({ bob: 2, lean: 2, FA: [[12, 13], [14, 13]], BA: [[9, 14], [10, 16]], FL: [[11, 20], [12, 22]], BL: [[5, 20], [3, 22]] }),
    bash: J({ lean: 3, FA: [[13, 12], [16, 12]], BA: [[9, 13], [11, 14]], FL: [[12, 19], [14, 22]], BL: [[5, 19], [3, 22]] }),
    // guard down: the shield arm hanging
    open: J({ lean: 1, bob: 1, FA: [[10, 15], [11, 19]], BA: [[7, 15], [6, 18]] }),
  };
  const KN = { see: [210, 70], walk: 30, close: 16, slamAt: 38, bashAt: [60, 170], lift: 0.75, slamHold: 0.12, open: 0.95, brace: 0.45, bash: 0.32, bashSpeed: 230, bashOpen: 0.7, stagger: 1.1, cool: 0.6, block: 0.25 };

  class NullKnight extends Enemy {
    constructor(game, spawn) {
      super(game, spawn);
      this.w = 11; this.h = 22;
      this.x = spawn.x - this.w / 2;
      this.y = ground(game.level, spawn.x) - this.h;
      this.maxHp = this.hp = 110; this.damage = 15; this.xp = 48; this.gold = 20;
      this.knockback = 0.15;
      this.color = '#bdb8d2';
      this.hurtSfx = 'knightHurt'; this.dieSfx = 'knightDie';
      this.state = 'idle'; this.stateT = 0; this.cool = 0.8; this.bashCd = 2; this.stride = 0;
      this.blockFlash = 0; this.blockText = 0; this.hitYou = false;
    }
    setState(s) { this.state = s; this.stateT = 0; }
    /** Its guard is up, unless it's just slammed, just barged, or it's seeing stars. */
    get guarded() { return !/^(slam|open|bashOpen|stagger)$/.test(this.state); }
    hurt(dmg, dir, crit, kb) {
      if (this.dead) return;
      const pl = this.game.player, front = (pl.cx - this.cx) * this.facing > 0;
      kb = kb === undefined ? 1 : kb;
      if (front && this.guarded) {
        // the shield takes nearly all of it
        this.blockFlash = 1;
        sfx('knightBlock', { minGap: 0.06 });
        this.game.sparks(this.cx + this.facing * 8, this.cy - 2, 5, -this.facing);
        if (this.blockText <= 0) { this.game.floatText(this.cx, this.y - 14, 'BLOCKED', '#d8d4ff'); this.blockText = 0.7; }
        super.hurt(Math.max(1, Math.round(dmg * KN.block)), dir, false, 0);
        return;
      }
      // from behind, or with its guard down: it takes everything, and then some
      super.hurt(this.guarded ? dmg : Math.round(dmg * 1.3), dir, crit || !this.guarded, kb * 0.4);
    }
    think(dt) {
      const g = this.game, p = this.target(), dx = p.cx - this.cx, adx = Math.abs(dx), dy = p.feet - (this.y + this.h);
      const sees = adx < KN.see[0] && Math.abs(dy) < KN.see[1];
      this.stateT += dt;
      this.cool = Math.max(0, this.cool - dt);
      this.bashCd = Math.max(0, this.bashCd - dt);
      this.blockFlash = Math.max(0, this.blockFlash - dt * 5);
      this.blockText = Math.max(0, this.blockText - dt);
      let want = 0;
      const face = () => { if (dx) this.facing = Math.sign(dx); };
      switch (this.state) {
        case 'idle':
          if (sees) { this.setState('advance'); sfx('knightAlert', { minGap: 0.5 }); }
          break;
        case 'advance':
          face();
          if (adx > KN.close) want = this.facing * KN.walk;
          if (this.cool > 0 || !this.onGround) break;
          if (adx < KN.slamAt && Math.abs(dy) < 30) { this.setState('lift'); sfx('knightLift'); }
          else if (adx > KN.bashAt[0] && adx < KN.bashAt[1] && this.bashCd <= 0 && Math.abs(dy) < 30) { this.setState('brace'); sfx('knightBrace'); }
          break;
        case 'lift':
          if (this.stateT < 0.15) face();
          if (this.stateT >= KN.lift) this.slam();
          break;
        case 'slam':
          if (this.stateT >= KN.slamHold) this.setState('open');
          break;
        case 'open':      // the shield's stuck in the floor: its guard is down
          if (this.stateT >= KN.open) { this.setState('advance'); this.cool = KN.cool; }
          break;
        case 'brace':
          if (this.stateT < 0.2) face();
          if (Math.random() < dt * 14) g.dust(this.cx - this.facing * 5, this.y + this.h, 1);
          if (this.stateT >= KN.brace) { this.setState('bash'); this.hitYou = false; sfx('knightBash'); }
          break;
        case 'bash': {
          const x0 = this.x, pl = g.player;
          this.vx = this.facing * KN.bashSpeed;
          this.move(dt);
          if (!this.hitYou && !pl.intangible && overlap({ x: this.x - 3, y: this.y, w: this.w + 6, h: this.h }, pl)) {
            const r = pl.takeHit(Math.round(this.damage * 1.1), this.cx - this.facing * 12, this);
            if (r === 'hit' || r === 'blocked') this.hitYou = true;
          }
          if (Math.abs(this.x - x0) < KN.bashSpeed * dt * 0.4) {
            // WHAM: into the wall. It's seeing stars
            this.setState('stagger'); this.vx = -this.facing * 60;
            sfx('knightWall'); ERX.FX.shake(3, 0.25); g.dust(this.cx + this.facing * 6, this.y + this.h - 8, 10);
            return;
          }
          if (this.stateT >= KN.bash) { this.setState('bashOpen'); this.bashCd = R(3, 4.5); }
          if (Math.random() < dt * 20) g.dust(this.cx - this.facing * 4, this.y + this.h, 2);
          return;
        }
        case 'bashOpen':
          if (this.stateT >= KN.bashOpen) { this.setState('advance'); this.cool = KN.cool; }
          break;
        case 'stagger':
          if (this.stateT >= KN.stagger) { this.setState('advance'); this.cool = KN.cool; this.bashCd = R(3, 4.5); }
          break;
      }
      if (this.onGround) this.vx = toward(this.vx, want, (this.state === 'bashOpen' || this.state === 'stagger' ? 300 : 900) * dt);
      const s0 = Math.floor(this.stride);
      this.move(dt);
      if (this.state === 'advance' && Math.floor(this.stride) !== s0 && Math.floor(this.stride) % 2 === 0) sfx('knightStep', { minGap: 0.18 });
    }
    move(dt) {
      const x0 = this.x;
      this.vy = Math.min(this.vy + 900 * dt, 420);
      Physics.move(this.game.level, this, dt);
      if (this.onGround) this.stride += Math.abs(this.x - x0) / 5;
    }
    /** DOWN comes the shield: anything close gets crushed, and spikes of crystal race along the floor both ways. */
    slam() {
      const g = this.game, p = g.player, feet = this.y + this.h, fx = this.cx + this.facing * 9;
      this.setState('slam'); this.vx = 0;
      sfx('knightSlam'); ERX.FX.shake(4, 0.3); g.dust(fx, feet, 16);
      if (!p.intangible && Math.abs(p.cx - fx) < 22 && Math.abs(p.feet - feet) < 24) p.takeHit(Math.round(this.damage * 1.2), this.cx, this);
      for (const dir of [-1, 1]) g.addProjectile(new PrismWave(g, { x: fx + dir * 5, y: feet, dir, damage: Math.round(this.damage * 0.8), speed: 165, h: 13, life: 1.25, source: this }));
      for (let i = 0; i < 12; i++) g.fx.add({ x: fx + R(-6, 6), y: feet - 2, vx: R(-70, 70), vy: R(-150, -40), ay: 500, life: R(0.3, 0.6), color: i % 2 ? '#ffffff' : hue(i * 30 + this.t * 200), size: Math.random() < 0.4 ? 2 : 1, fadeOut: 0.2 });
    }

    poseNow() {
      switch (this.state) {
        case 'lift': return KPOSE.lift;
        case 'slam': case 'open': return KPOSE.slam;
        case 'brace': return KPOSE.brace;
        case 'bash': return KPOSE.bash;
        case 'bashOpen': case 'stagger': return KPOSE.open;
        default:
          if (!this.onGround) return ['fall', 0];
          if (Math.abs(this.vx) > 4) return KPOSE.walk[Math.floor(this.stride) % 4];
          return KPOSE.idle[Math.floor(this.t * 1.2) % 2];
      }
    }
    /** The tower shield, on its front arm (held up high, edge-down in the floor, or out in front), cracked with light. */
    drawShield(ctx, x, y, pt) {
      const f = this.facing, hx = x + pt.handF.dx * f, hy = y - 1 + pt.handF.dy, W = 7;
      let sx, top, bot;
      if (this.state === 'lift') { sx = hx; top = hy - 15; bot = hy + 1; }
      else if (this.state === 'slam' || this.state === 'open') { sx = x + f * 9; top = y - 15; bot = y + 1; }
      else if (this.state === 'bashOpen' || this.state === 'stagger') { sx = hx + f; top = hy - 6; bot = hy + 8; }
      else { sx = hx + f * 2; top = hy - 9; bot = hy + 6; }
      const x0 = Math.round(sx - W / 2), H = bot - top;
      ctx.fillStyle = INK; ctx.fillRect(x0 - 1, top - 1, W + 2, H + 2);
      ctx.fillStyle = '#86819c'; ctx.fillRect(x0, top, W, H);                       // the rim
      ctx.fillStyle = '#cfcbe0'; ctx.fillRect(x0 + 1, top + 1, W - 2, H - 2);       // the face
      ctx.fillStyle = '#efedf8'; ctx.fillRect(x0 + 1, top + 1, W - 2, 1);           // light along the top
      ctx.fillStyle = '#a8a3bf'; ctx.fillRect(x0 + 1, bot - 2, W - 2, 1);           // and shadow along the bottom
      // the crack of light down it, running through every colour
      let cx = x0 + 3;
      for (let yy = top + 2; yy < bot - 2; yy++) {
        if ((yy * 7) % 5 === 0) cx++; else if ((yy * 3) % 7 === 0) cx--;
        cx = U.clamp(cx, x0 + 1, x0 + W - 2);
        ctx.fillStyle = hue(this.t * 160 + yy * 14); ctx.fillRect(cx, yy, 1, 1);
      }
      if (this.blockFlash > 0) { ctx.globalAlpha = this.blockFlash; ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 - 1, top - 1, W + 2, H + 2); ctx.globalAlpha = 1; }
    }
    render(ctx, cam) {
      if (this._erased) return;
      const PS = ERX.PlayerSide, ox = -cam.ix, oy = -cam.iy, x = Math.round(this.cx) + ox, y = Math.round(this.y + this.h) + oy, pose = this.poseNow();
      const cv = Array.isArray(pose) ? PS.frame(KNIGHT_LOOK, pose[0], pose[1], this.facing) : PS.frameJoints(KNIGHT_LOOK, pose, this.facing);
      PS.draw(ctx, cv, x, y, this.facing);
      if (this.flash > 0) { ctx.globalAlpha = this.flash; PS.draw(ctx, E.whiteOf(cv), x, y, this.facing); ctx.globalAlpha = 1; }
      const jt = Array.isArray(pose) ? PS.poseOf(pose[0], pose[1]) : pose, pt = PS.points(jt);
      // the dark inside the helm, and one white eye
      const ex = x + pt.eye.dx * this.facing, ey = y - 1 + pt.eye.dy;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ex, ey, 1, 1);
      ctx.globalAlpha = 0.5; ctx.fillStyle = hue(this.t * 120); ctx.fillRect(ex + this.facing, ey, 1, 1); ctx.globalAlpha = 1;
      this.drawShield(ctx, x, y, pt);
      if (this.state === 'stagger') {
        const h = pt.headTop, hx = x + h.dx * this.facing, hy = y - 1 + h.dy;
        for (let i = 0; i < 3; i++) { const a = this.t * 7 + i * 2.1; ctx.fillStyle = i ? '#e8e4ff' : '#ffffff'; ctx.fillRect(Math.round(hx + Math.cos(a) * 7), Math.round(hy - 2 + Math.sin(a) * 2), 2, 1); }
      }
      if (!this.guarded && this.state !== 'stagger' && Math.floor(this.t * 8) % 2 === 0) { ctx.fillStyle = '#ffe95a'; ctx.fillRect(x - 1, y - 30, 2, 3); ctx.fillRect(x - 1, y - 26, 2, 1); }   // "!" (now's your chance)
      drawBars(ctx, this, x, y - 26);
    }
    light() { return { x: this.cx + this.facing * 8, y: this.y + 10, r: 22, color: '#d8d4ff', intensity: 0.55 }; }
    die() {
      super.die();
      for (let i = 0; i < 18; i++) this.game.fx.add({ x: this.cx + R(-4, 4), y: this.y + R(2, 20), vx: R(-100, 100), vy: R(-180, -30), ay: 520, life: R(0.5, 0.9), color: i % 4 === 0 ? rb(i) : i % 2 ? '#cfcbe0' : '#86819c', size: Math.random() < 0.5 ? 2 : 1, fadeOut: 0.3 });
    }
  }

  Object.assign(E.TYPES, { shardSlime: ShardSlime, riftWraith: RiftWraith, prismEye: PrismEye, nullKnight: NullKnight });
  Object.assign(E, { ShardSlime, RiftWraith, PrismEye, NullKnight, WRAITH_LOOK, KNIGHT_LOOK });
  ERX.Rift = { hue, rb, tear, spike, beam, PrismWave, shardSprite, eyeBall };
})(window.ERX = window.ERX || {});
