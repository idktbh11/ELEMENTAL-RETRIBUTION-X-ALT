/*
 * CHAOS IN WORLD 1 (and under it): what changes when you carry Chaos.
 *
 *   node tools/test-chaos.js            (Node 22+, Chrome or Edge)
 *   node tools/test-chaos.js --shots    (also saves screenshots to tools/screenshots/chaos-*.png)
 *
 * Drops a Chaos character straight into each place that changes (no playing through the story to get
 * there): the monsters, the voice behind the bars in the old cave, the Deeper Ends' trial, the Azure
 * Zombie's three extra moves and its music, and its death (UNMAKE). The game can be frozen and stepped
 * forward by exact amounts (window.__run) so moments in the cutscene can be checked and photographed.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { launch, sleep } = require('./cdp.js');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html?seed=7';
const SHOTS = process.argv.includes('--shots');
const SHOT_DIR = path.join(__dirname, 'screenshots');
if (SHOTS) fs.mkdirSync(SHOT_DIR, { recursive: true });

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? '  PASS ' : '  FAIL ') + name + (!ok && detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''));
}

// freeze the game whenever we like, and run it forward by exact amounts (rendering carries on)
const STEPPER = `(() => {
  const S = ERX.Scenes, u = S.update;
  window.__freeze = false;
  S.update = function (dt, input) { if (!window.__freeze) return u.call(this, dt, input); };
  window.__run = (sec, step) => { step = step || 1 / 60; for (let t = 0; t < sec - 1e-9; t += step) u.call(S, step, ERX.Input); return true; };
  return true;
})()`;

(async () => {
  console.log('ELEMENTAL RETRIBUTION X — Chaos in World 1\n');
  const b = await launch({ width: 1280, height: 720 });
  const ev = (e) => b.eval(e);
  const G = 'ERX.Scenes.find("game")';
  const BOSS = `${G}.enemies.find(e => e.boss)`;
  const waitFor = async (expr, ms = 5000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(60); }
    return false;
  };
  const shot = async (n) => { if (SHOTS) { await sleep(120); await b.screenshot(path.join(SHOT_DIR, 'chaos-' + n + '.png')); } };
  /** A fresh game: a Chaos character, god mode on (nothing here is about you dying), loaded at `stage`. */
  const fresh = async (stage) => {
    await b.goto(URL);
    await waitFor('!!(window.ERX && ERX.Game && ERX.Game.ready)', 15000);
    await ev(STEPPER);
    await ev(`(() => {
      localStorage.clear(); ERX.Admin.load(); ERX.Admin.unlock(); ERX.Admin.set('god', true);
      ERX.Saves.load();
      const c = ERX.Saves.create('Tester', { gender: 1, skin: 1, hair: 3, hairColor: 7, eyes: 2, outfit: 6, outfitColor: 2, pants: 3 });
      c.element = 'chaos'; c.progress = { stage: '${stage}', vrd: true, world1: true };
      ERX.Saves.update(c); ERX.Scenes.push('game', { character: c }); return true; })()`);
    await waitFor(`!!${G} && !!${G}.level && !ERX.Scenes.busy`, 8000);
    await sleep(400);
  };

  try {
    await b.viewport(1280, 720);

    // ============================================================ the monsters
    console.log('[monsters: quicker, tougher, harder-hitting]');
    await fresh('deeperEnds');
    const m = await ev(`(() => {
      const g = ${G}, out = {};
      const mk = (el, type) => { ERX.Admin.set('element', el); const e = ERX.Enemies.create(g, { type, x: 40 * 16 }); ERX.Admin.set('element', null); return e; };
      const a = mk('chaos', 'zombie'), z = mk('fire', 'zombie');
      out.hp = [a.maxHp, z.maxHp]; out.dmg = [a.damage, z.damage]; out.speed = [a.speedMul || 1, z.speedMul || 1];
      let got = 0; a.think = (dt) => { got = dt; }; a.update(0.1); out.dt = got;      // its brain gets more time, every frame
      const az = mk('chaos', 'azure'), az2 = mk('fire', 'azure');
      out.boss = [az.chaos, az2.chaos, az.dmg(12), az2.dmg(12), az.maxHp, az2.maxHp, az.speedMul, az2.speedMul];
      return out; })()`);
    check('Chaos: monsters are tougher and hit harder', m.hp[0] > m.hp[1] && m.dmg[0] > m.dmg[1], m);
    check('...and they are a bit quicker about everything (their whole brain runs faster)', m.speed[0] > 1.05 && m.speed[0] < 1.3 && m.speed[1] === 1 && Math.abs(m.dt - 0.1 * m.speed[0]) < 1e-6, m);
    check('the Azure Zombie too: tougher, quicker, and its own moves hit harder', m.boss[0] === true && m.boss[1] === false && m.boss[2] > m.boss[3] && m.boss[4] > m.boss[5] && m.boss[6] > 1 && m.boss[7] === 1, m.boss);

    // ============================================================ the old cave
    console.log('[the old cave: the thing behind the bars]');
    await ev(`(() => { ${G}.loadLevel('oldcave', {}); return true; })()`);
    await sleep(500);
    await ev(`(() => { const g = ${G}, L = g.level; g.player.placeAt(L.barsX - 8, L.floorY); g.player.facing = 1; L.barsDone = true; g.runScript(ERX.Story.world.theBars); return true; })()`);
    check('its eyes snap open at once: wide, and trembling', await waitFor(`${G}.level.eyes.on && ${G}.level.eyes.urgent`, 3000));
    check('"LEAVE, NOW."', await waitFor(`${G}.dialogue.active && ${G}.dialogue.plain === 'LEAVE, NOW.'`, 4000), await ev(`${G}.dialogue.plain`));
    check('...in a far more urgent voice (faster, strained, its own sound)', await ev(`${G}.dialogue.speaker.voice === 'voiceDeepUrgent' && ${G}.dialogue.speaker.speed > 6 && typeof ERX.SfxBank.voiceDeepUrgent === 'function' && typeof ERX.SfxBank.eyesOpenUrgent === 'function'`));
    await sleep(900);
    await shot('01-leave-now');
    check('(without Chaos it is still just "LEAVE.")', await ev(`/'LEAVE\\.'/.test(String(ERX.Story.world.theBars))`));
    for (let i = 0; i < 3 && (await ev(`${G}.dialogue.active`)); i++) { await b.key('Enter'); await sleep(250); }
    check('...and then the floor gives way, as it always does', await waitFor(`!!${G}.level.crack || ${G}.levelId === 'deeper'`, 6000));

    // ============================================================ the trial
    console.log('[the trial: four waves of the rift]');
    await fresh('deeperEnds');
    const tr = await ev(`(() => { const g = ${G}, T = g.level.trial; T.syncChaos(g); return { chaos: T.chaos, waves: T.waves.length, runes: T.runeT.length, sign: (g.level.signs.find(s => /^THE TRIAL/.test(s.text)) || {}).text }; })()`);
    check('carrying Chaos, the trial is FOUR waves (not six), and the door has four runes', tr.chaos && tr.waves === 4 && tr.runes === 4, tr);
    check('...the sign outside has been scratched out', /Four waves/.test(tr.sign || ''), tr.sign);
    const kinds = await ev(`(() => { const D = ERX.DeeperTrial, a = new Set(D.WAVES.flat()), c = new Set(D.CHAOS_WAVES.flat()); return { chaos: [...c], overlap: [...c].filter(x => a.has(x)), registered: [...c].every(x => !!ERX.Enemies.TYPES[x]) }; })()`);
    check('...of monsters that never come through for anyone else (shard slimes, rift wraiths, prism eyes, null knights)', kinds.overlap.length === 0 && kinds.registered && kinds.chaos.length === 4, kinds);
    const str = await ev(`(() => {
      const g = ${G}, D = ERX.DeeperTrial, uniq = (w) => [...new Set(w.flat())];
      ERX.Admin.set('element', 'fire');      // (the same rules for both, so this is just how strong they are)
      const avg = (list, k) => { const es = list.map(type => ERX.Enemies.create(g, { type, x: 230 * 16, zone: 'test' })); return es.reduce((s, e) => s + e[k], 0) / es.length; };
      const out = { nHp: avg(uniq(D.WAVES), 'maxHp'), cHp: avg(uniq(D.CHAOS_WAVES), 'maxHp'), nD: avg(uniq(D.WAVES), 'damage'), cD: avg(uniq(D.CHAOS_WAVES), 'damage') };
      ERX.Admin.set('element', null); return out; })()`);
    check('...and every one of them is a LOT stronger than the usual ones', str.cHp > str.nHp * 2 && str.cD > str.nD * 1.4, str);
    await ev(`(() => { const g = ${G}, T = g.level.trial; g.player.placeAt(T.x0 + 6 * 16, g.level.floorY); g.player.facing = 1; return true; })()`);
    check('walk in: CLANG. "THE TRIAL: Four waves. No reward. No mercy."', await waitFor(`!!(${G}.banner && /Four waves/.test(${G}.banner.sub))`, 5000), await ev(`${G}.banner && ${G}.banner.sub`));
    check('wave 1 comes through white portals swirling with colour', await waitFor(`${G}.level.trial.portals.some(p => p.t > 0.3)`, 6000));
    await shot('02-trial-portals');
    check('...and out step the rift\'s monsters', await waitFor(`${G}.enemies.some(e => e.zone === 'trial' && (e.spawn.type === 'shardSlime' || e.spawn.type === 'riftWraith'))`, 6000));
    await sleep(1500);
    await shot('03-trial-wave1');
    const seenTypes = new Set();
    let objective = '';
    for (let w = 0; w < 4; w++) {
      await waitFor(`${G}.level.trial.state === 'fight' && ${G}.level.trial.portals.length === 0 && ${G}.level.trial.wave === ${w}`, 12000);
      objective = (await ev(`${G}.objective && ${G}.objective.label`)) || objective;
      for (const t of await ev(`${G}.enemies.filter(e => e.zone === 'trial').map(e => e.spawn.type)`)) seenTypes.add(t);
      if (w === 3) { await sleep(1800); await shot('04-trial-wave4'); }
      // knock everything in there down (and whatever splits off it)
      for (let k = 0; k < 8 && (await ev(`${G}.level.trial.wave === ${w}`)); k++) {
        await ev(`(() => { for (const e of ${G}.enemies) if (e.zone === 'trial' && !e.dead) { e.grace = 0; e.die(); } return true; })()`);
        await sleep(300);
      }
    }
    check('each wave is "WAVE n OF 4"', /OF 4/.test(objective || ''), objective);
    check('all four kinds turned up across the waves', ['shardSlime', 'riftWraith', 'prismEye', 'nullKnight'].every((k) => seenTypes.has(k)), [...seenTypes]);
    check('four waves down: four runes lit, and the door grinds open', await waitFor(`${G}.level.trial.cleared && ${G}.level.trial.runeT.filter(r => r >= 0).length === 4 && ${G}.level.trial.door > 0.5`, 9000));
    await sleep(800);
    await shot('05-trial-door');

    // ---- the rift's monsters, one at a time, doing what they do (in the empty arena; you can't be hurt)
    console.log('[the rift\'s monsters, up close]');
    const spawnOne = (type, dx) => ev(`(() => {
      const g = ${G}, T = g.level.trial, p = g.player;
      g.zoom = 2;                // (in close, for the pictures)
      for (const e of g.enemies) if (e.zone === 'solo') e.dead = true;
      g.bolts = [];
      p.placeAt(T.x0 + 12 * 16, g.level.floorY); p.facing = 1; p.vx = 0;
      const e = ERX.Enemies.create(g, { type: '${type}', x: p.cx + ${dx}, zone: 'solo', noReward: true });
      if (e.airborne) { e.y = g.level.floorY - 80; e.airborne(); }
      e.facing = -1; e._seen = []; e._bursts = 0;
      if (e.setState) { const ss = e.setState.bind(e); e.setState = (s) => { if (!e._seen.includes(s)) e._seen.push(s); ss(s); }; }
      if (e.burst) { const bu = e.burst.bind(e); e.burst = () => { e._bursts++; bu(); }; }
      g.enemies.push(e); window.__solo = e;
      p._tried = []; if (!p._th) { p._th = p.takeHit.bind(p); p.takeHit = (d, x, s) => { p._tried.push({ d, who: s && s.spawn ? s.spawn.type : '?' }); return p._th(d, x, s); }; }
      return true; })()`);
    // (each waits for its moment, and freezes the game right there: window.__freeze inside the condition)
    await spawnOne('shardSlime', 70);
    check('shard slimes leap at you, and every landing sprays shards of glass', await waitFor(`__solo._bursts > 0 && ${G}.bolts.some(b => b.popSfx === 'shardTink') && (window.__freeze = true)`, 5000));
    await ev('__run(0.12)');
    await shot('06-shard-slime');
    check('...and break one: it comes apart into two shardlings', await ev(`(() => { const g = ${G}; __solo.die(); return g.enemies.filter(e => !e.dead && e.spawn.type === 'shardSlime' && e.mini).length === 2; })()`));
    await ev('window.__freeze = false');
    await spawnOne('riftWraith', 210);
    await ev('__solo.blinkCd = 0.4');     // (well out of reach, and about ready to step through)
    check('back off from a rift wraith and it steps into a tear in the air...', await waitFor(`__solo._seen.includes('tear') && (window.__freeze = true)`, 6000), await ev('__solo._seen'));
    await ev(`(() => { for (let i = 0; i < 30 && __solo.state === 'tear' && __solo.stateT < 0.3; i++) __run(1 / 60); return true; })()`);
    await shot('07-wraith-tear');
    const tear = await ev(`({ x: __solo.rift ? __solo.rift.x : null, p: ${G}.player.cx, f: ${G}.player.facing, gone: __solo.gone, hit: (() => { const h = __solo.hp; __solo.hurt(30, 1, false); return __solo.hp !== h; })() })`);
    check('...which opens right behind you (and nothing can touch it while it is through)', tear.x !== null && Math.sign(tear.x - tear.p) === -tear.f && tear.gone && !tear.hit, tear);
    await ev('window.__freeze = false');
    check('...then out it comes, slashing', await waitFor(`__solo._seen.includes('slash') && ${G}.player._tried.some(t => t.who === 'riftWraith')`, 4000), await ev('__solo._seen'));
    await spawnOne('prismEye', 110);
    check('prism eyes hang back and take aim (a line of light tracks you, then holds still)...', await waitFor(`__solo._seen.includes('aim') && __solo.locked && (window.__freeze = true)`, 6000), await ev('__solo._seen'));
    await shot('08-eye-aim');
    check('...and fire a beam straight down it', await ev(`(() => { for (let i = 0; i < 60 && __solo.state !== 'fire'; i++) __run(1 / 60); __run(0.05); return __solo.state === 'fire'; })()`));
    await shot('09-eye-beam');
    check('...which hits you if you stay in the line', await ev(`${G}.player._tried.some(t => t.who === 'prismEye')`), await ev(`${G}.player._tried`));
    await ev('window.__freeze = false');
    await spawnOne('nullKnight', 30);
    const blk = await ev(`(() => { const k = __solo, h0 = k.hp; k.hurt(40, 1, false); const front = h0 - k.hp; k.facing = 1; const h1 = k.hp; k.hurt(40, -1, false); const back = h1 - k.hp; k.facing = -1; return { front, back }; })()`);
    check('null knights: the shield takes nearly all of a hit from the front; from behind, the lot', blk.front > 0 && blk.front <= 12 && blk.back >= 40, blk);
    check('...it lifts the shield over its head and SLAMS it down: crystal spikes race along the floor', await waitFor(`__solo._seen.includes('lift') && ${G}.bolts.some(b => b.rift) && (window.__freeze = true)`, 5000), await ev('__solo._seen'));
    await ev('__run(0.1)');
    await shot('10-knight-slam');
    check('...and its guard is down while the shield is stuck in the floor', await ev(`(() => { for (let i = 0; i < 30 && __solo.state !== 'open'; i++) __run(1 / 60); return __solo.state === 'open' && !__solo.guarded; })()`));
    await ev('window.__freeze = false');

    // ============================================================ the Azure Zombie
    console.log('[the Azure Zombie, with Chaos]');
    await fresh('abyss');
    await ev(`(() => { const g = ${G}, L = g.level; g.player.placeAt(L.triggerX + 40, L.floorY); g.player.facing = 1; return true; })()`);
    check('walk out into the middle: the lights, the warning... it comes', await waitFor(`!!${BOSS}`, 9000));
    check('...and the fight starts', await waitFor(`${BOSS} && ${BOSS}.active`, 20000));
    check('its music is a little broken too: "Blue Flame Rampage (Fractured)"', await ev(`ERX.Audio.music.wanted === 'azureChaos'`), await ev('ERX.Audio.music.wanted'));
    const mus = await ev(`(() => { const a = ERX.MusicTracks.azure, c = ERX.MusicTracks.azureChaos, ca = a.chords.split(' '), cc = c.chords.split(' ');
      return { title: c.title, faster: c.bpm > a.bpm && c.bpm - a.bpm <= 12, chordsChanged: ca.filter((x, i) => x !== cc[i]).length, bars: cc.length === ca.length, glitch: c.arp && c.arp.inst === 'glitch' && typeof ERX.MusicVoices.glitch === 'function' && typeof ERX.MusicVoices.shredX === 'function' }; })()`);
    check('...the same song, slightly altered (a bit faster, one chord gone wrong, a glitching arpeggio over it)', /Fractured/.test(mus.title) && mus.faster && mus.chordsChanged === 1 && mus.bars && mus.glitch, mus);
    check('it has three new moves, only for Chaos', await ev(`ERX.AzureBoss.MOVES.filter(m => m.chaos).map(m => m.id).join() === 'rift,maelstrom,nova' && ${BOSS}.chaos === true`));
    await sleep(1200);
    await shot('11-boss-fight');

    // RIFT POUNCE
    const rift = await ev(`(() => {
      const g = ${G}, b = ${BOSS}, p = g.player, seen = [];
      window.__freeze = true;
      g.bolts = []; b.setState('chase'); b.cool = 99; b.queue = null;
      p.placeAt(b.cx + 130, g.level.floorY); p.facing = -1; p.vx = 0;
      b.facing = 1; b.start('rift');
      const tearX = b.riftAt.x, out = { behind: Math.sign(tearX - p.cx) === -p.facing };
      let phased = false, hurtPhased = false;
      for (let i = 0; i < 260 && b.state !== 'chase'; i++) {
        __run(1 / 60);
        if (!seen.includes(b.state)) seen.push(b.state);
        if (b.phased) { phased = true; const h = b.hp; b.hurt(40, 1, false); if (b.hp !== h) hurtPhased = true; }
        if (b.state === 'riftWait' && b.stateT > 0.3 && !out.shotT) out.shotT = true;
        if (b.state === 'riftLand' && out.land === undefined) out.land = Math.abs(b.cx - p.cx);
      }
      return Object.assign(out, { seen, phased, hurtPhased }); })()`);
    check('RIFT POUNCE: it comes apart, a tear opens in the air behind you...', rift.behind && ['riftOut', 'riftWait'].every((s) => rift.seen.includes(s)) && rift.phased && !rift.hurtPhased, rift);
    check('...and out it dives, landing right on you (a cross of blue fire)', rift.seen.includes('riftPounce') && rift.seen.includes('riftLand') && rift.land < 40, rift);
    // (a picture of the tear, mid-pounce)
    await ev(`(() => { const g = ${G}, b = ${BOSS}, p = g.player; b.setState('chase'); p.placeAt(b.cx + 130, g.level.floorY); p.facing = -1; b.start('rift'); __run(0.75); return true; })()`);
    await shot('12-boss-rift');
    await ev(`(() => { __run(0.4); return true; })()`);
    await shot('13-boss-rift-dive');
    await ev(`(() => { __run(2.0); return true; })()`);

    // MAELSTROM
    const mael = await ev(`(() => {
      const g = ${G}, b = ${BOSS}, p = g.player, seen = [];
      g.bolts = []; b.setState('chase'); b.cool = 99; b.queue = null; b.x = g.level.centerX - b.w / 2;
      p.placeAt(b.cx + 95, g.level.floorY); p.facing = 1; p.vx = 0;
      b.facing = 1; b.start('maelstrom');
      for (let i = 0; i < 60 && b.state !== 'mael'; i++) __run(1 / 60);
      const d0 = p.cx - b.cx, px0 = p.cx;
      __run(0.7);
      const pulled = px0 - p.cx;
      for (let i = 0; i < 200 && b.state !== 'chase'; i++) { __run(1 / 60); if (!seen.includes(b.state)) seen.push(b.state); }
      return { d0, pulled, seen, balls: g.bolts.filter(x => x.constructor === ERX.AzureBoss.AzureFireball).length }; })()`);
    check('MAELSTROM: it spins up into a whirlwind of blue fire that drags you in...', mael.pulled > 6, mael);
    check('...and blows apart into fireballs', mael.seen.includes('maelEnd') && mael.balls >= 6, mael);
    await ev(`(() => { const g = ${G}, b = ${BOSS}, p = g.player; g.bolts = []; b.setState('chase'); p.placeAt(b.cx + 70, g.level.floorY); b.start('maelstrom'); __run(1.2); return true; })()`);
    await shot('14-boss-maelstrom');
    await ev(`(() => { __run(2.5); ${G}.bolts = []; return true; })()`);

    // SUPERNOVA
    const nova = await ev(`(() => {
      const g = ${G}, b = ${BOSS}, p = g.player, seen = [];
      g.bolts = []; b.setState('chase'); b.cool = 99; b.queue = null; b.phase = 2;
      p.placeAt(b.cx - 150, g.level.floorY); p.facing = 1;
      let waves = 0, balls = 0; const ap = g.addProjectile.bind(g);
      g.addProjectile = (x) => { if (x.constructor === ERX.AzureBoss.AzureWave) waves++; if (x.constructor === ERX.AzureBoss.AzureFireball) balls++; return ap(x); };
      b.start('nova');
      let high = 0, maxR = 0;
      for (let i = 0; i < 420 && b.state !== 'chase'; i++) { __run(1 / 60); if (!seen.includes(b.state)) seen.push(b.state); high = Math.max(high, g.level.floorY - (b.y + b.h)); if (b.nova) maxR = Math.max(maxR, b.nova.r); }
      g.addProjectile = ap;
      return { seen, waves, balls, high: Math.round(high), maxR: Math.round(maxR), centre: Math.abs(b.cx - g.level.centerX) }; })()`);
    check('SUPERNOVA (phase 2): up into the middle of the arena, a sun of blue fire swelling over its head...', ['novaLeap', 'novaRise', 'novaThrow'].every((s) => nova.seen.includes(s)) && nova.high > 40 && nova.maxR >= 15 && nova.centre < 40, nova);
    check('...thrown down: three rings of fire racing out both ways, fireballs everywhere, and it lands wide open', nova.seen.includes('novaBoom') && nova.seen.includes('novaLand') && nova.waves === 6 && nova.balls >= 10, nova);
    await ev(`(() => { const g = ${G}, b = ${BOSS}; g.bolts = []; b.setState('chase'); b.phase = 2; b.start('nova'); __run(1.9); return true; })()`);
    await shot('15-boss-nova-charge');
    await ev(`(() => { for (let i = 0; i < 200 && ${BOSS}.state !== 'novaBoom'; i++) __run(1 / 60); __run(0.12); return true; })()`);
    await shot('16-boss-nova-boom');
    await ev(`(() => { __run(2.5); ${G}.bolts = []; return true; })()`);
    const roar = await ev(`(() => {
      const g = ${G}, b = ${BOSS}, seen = [];
      b.phase = 1; b.setState('chase'); b.cool = 0.2; b.queue = null; b.hp = Math.floor(b.maxHp * 0.45); g.player.placeAt(b.cx - 60, g.level.floorY);
      for (let i = 0; i < 400; i++) { __run(1 / 60); if (seen[seen.length - 1] !== b.state) seen.push(b.state); if (seen.includes('novaLeap')) break; }
      const r = seen.indexOf('roar'); return { seen: seen.slice(0, 8), next: seen.slice(r + 1).find(s => s !== 'chase') }; })()`);
    check('...and at half health, the first thing it does after it roars is the Supernova', roar.next === 'novaLeap', roar);
    await ev(`(() => { __run(4); ${G}.bolts = []; return true; })()`);

    // ============================================================ UNMAKE
    console.log('[its death: UNMAKE]');
    const fin = await ev(`(() => {
      const g = ${G}, b = ${BOSS}, p = g.player;
      b.setState('chase'); b.cool = 99; b.queue = null; b.phase = 2; g.bolts = [];
      b.x = g.level.centerX - b.w / 2; b.y = g.level.floorY - b.h; p.placeAt(b.cx - 70, g.level.floorY); p.facing = 1;
      b.hp = 1; b.hurt(20, 1, false);
      return { on: !!g.cutscene, name: g.cutscene && g.cutscene.fin.name }; })()`);
    check('bring it to zero: the finale, and with Chaos the finisher is UNMAKE', fin.on && fin.name === 'UNMAKE', fin);
    await ev(`(() => { const C = ${G}.cutscene; for (let i = 0; i < 600 && C.phase !== 'kill'; i++) __run(1 / 60); return true; })()`);
    const at = (sec) => ev(`(() => { const C = ${G}.cutscene; if (!C || !C.kill) return null; while (C.kill && C.kill.t < ${sec} - 1e-6 && ${G}.cutscene) __run(1 / 60); const f = C.kill; return { t: +f.t.toFixed(2), white: !!f.white, seize: !!f.seize, sparked: !!f.sparked, bits: !!f.bits, show: f.show, dy: f.dy }; })()`);
    let s = await at(0.4);
    check('CUT: a front view of you, looking at it (its body still its own colours, for now)', s && !s.white && (await ev(`!!${G}.cutscene.fin.screen`)), s);
    await shot('17-unmake-front');
    s = await at(0.8);
    check('...your eyes go white, every colour round their edges', s && !s.white && (await ev(`${G}.cutscene.kill.lit === true`)), s);
    await shot('18-unmake-eyes');
    s = await at(1.3);
    await shot('19-unmake-closeup');
    s = await at(1.85);
    check('CUT back: its body has suddenly gone WHITE, with a rainbow outline', s && s.white && !s.show && !s.bits, s);
    await shot('20-unmake-white');
    s = await at(2.6);
    check('...then a rainbow light appears in its chest', s && s.sparked && s.seize, s);
    await shot('21-unmake-light');
    s = await at(3.55);
    check('...and expands (it lifts off the floor, shaking)', s && s.sparked && !s.bits && s.dy < 0, s);
    await shot('22-unmake-swell');
    s = await at(3.82);
    const dust = await ev(`(() => { const f = ${G}.cutscene.kill; if (!f.bits) return null; const grey = f.bits.filter(b => { const c = parseInt(b.col.slice(1), 16), r = c >> 16, g2 = (c >> 8) & 255, bl = c & 255; return b.col[0] === '#' && Math.max(r, g2, bl) - Math.min(r, g2, bl) < 40; }).length; return { n: f.bits.length, grey, fast: f.bits.filter(b => Math.hypot(b.vx, b.vy) > 80).length }; })()`);
    check('...until it violently explodes the zombie into nothing but dust', s && s.bits && dust && dust.n > 100 && dust.grey / dust.n > 0.85 && dust.fast / dust.n > 0.5, { s, dust });
    await shot('23-unmake-boom');
    await at(4.0);
    await shot('24-unmake-blast');
    await at(4.7);
    await shot('25-unmake-dust');
    const end = await ev(`(() => { for (let i = 0; i < 900 && ${G}.cutscene; i++) __run(1 / 60); __run(0.1); const b = ${G}.enemies.find(e => e.boss); return { over: !${G}.cutscene, gone: !b || b.dead }; })()`);
    check('...the dust settles, the bars slide away, and the story carries on', end.over && end.gone, end);
    await ev(`(() => { __run(3); window.__freeze = false; return true; })()`);
    check('(and the passage opens, like it always does)', await waitFor(`${G}.character.progress.bossDefeated === true`, 5000));

    // ---- everyone else still gets their own finisher (the finale's new hooks don't change them)
    const other = await ev(`(() => {
      const g = ${G}; window.__freeze = true; ERX.Admin.set('element', 'fire');
      const b = ERX.Enemies.create(g, { type: 'azure', x: g.level.centerX, y: g.level.floorY }); g.enemies.push(b); b.setState('chase'); b.active = true; b.alpha = 1;
      b.hp = 1; b.hurt(20, 1, false);
      const name = g.cutscene && g.cutscene.fin.name;
      for (let i = 0; i < 900 && g.cutscene; i++) __run(1 / 60);
      ERX.Admin.set('element', null); window.__freeze = false;
      return { name, over: !g.cutscene, chaos: b.chaos }; })()`);
    check('without Chaos: the old Azure Zombie, and its usual finisher (fire: INCINERATE)', other.name === 'INCINERATE' && other.over && other.chaos === false, other);

    check('no errors in the console', b.errors.length === 0, b.errors.slice(0, 5));
  } catch (e) {
    check('test run crashed', false, String(e && e.stack || e));
  } finally {
    console.log('ERRORS', JSON.stringify(b.errors.slice(0, 8)));
    await b.close();
    const passed = results.filter((r) => r.ok).length;
    console.log('\n' + passed + '/' + results.length + ' checks passed.');
    process.exit(passed === results.length ? 0 : 1);
  }
})();
