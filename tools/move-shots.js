/*
 * Move gallery: fires every element move in the Training Room and saves screenshots of each one
 * mid-flight, so moves can be compared side by side (and before / after a change).
 *
 *   node tools/move-shots.js <folder> [--els=fire,water] [--slots=m1,s1,s2,s3,s4,s5,ult,m1up,dash,block]
 *                                     [--awk] [--up] [--times=0.15,0.45] [--ultTimes=1.5,3.9,4.6]
 *   slots: m1 m1c (the whole three-hit combo) s1..s5 ult dash block
 *
 *   --awk     awakened first (the awakened moveset)
 *   --loose   the dummies can be pushed, pulled and launched (normally they're bolted down)
 *   --up      every move upgraded (M1+ and DASH+ are their own slots: m1up, dash)
 *   --pre=js  run just before the key goes down (g = the game, p = you, m = your mechanic's state): --pre="m.dug = 7"
 *   Each shot is <folder>/<element>[-awk][-up]-<slot>-<n>.png (the whole 960 x 540 screen).
 *
 * The game's clock is frozen while a move plays: it's stepped 1/60 s at a time, so a shot "at 0.15 s"
 * really is 9 frames after the key went down (screenshots take far longer than a frame).
 */
const path = require('path');
const fs = require('fs');
const { launch, sleep } = require('./cdp.js');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'screenshots', 'moves'));
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const AWK = process.argv.includes('--awk'), UP = process.argv.includes('--up'), LOOSE = process.argv.includes('--loose');
const TIMES = arg('times', '0.15,0.45').split(',').map(Number);
const ULT_TIMES = arg('ultTimes', '1.5,3.9,4.6').split(',').map(Number);
const SLOTS = arg('slots', 'm1,s1,s2,s3,s4,s5,ult').split(',');
const PRE = arg('pre', '');
const KEY = { m1: 'KeyJ', m1up: 'KeyJ', s1: 'KeyQ', s2: 'KeyR', s3: 'KeyC', s4: 'KeyX', s5: 'KeyZ', ult: 'KeyV', dash: 'KeyL', block: 'KeyK' };

// Installed in the page once: requestAnimationFrame can be held, and the held frame run by hand.
const STEPPER = `(() => {
  if (window.__stepper) return true;
  window.__stepper = true;
  const real = window.requestAnimationFrame.bind(window);
  window.__frozen = false; window.__pending = null;
  window.requestAnimationFrame = (cb) => { if (window.__frozen) { window.__pending = cb; return 0; } return real(cb); };
  window.__advance = (n) => {
    for (let i = 0; i < n; i++) {
      const cb = window.__pending;
      if (!cb) return false;
      window.__pending = null; window.__t += 1000 / 60; cb(window.__t);
    }
    return true;
  };
  return true;
})()`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await launch({ width: 960, height: 540 });
  const ev = (e) => b.eval(e);
  const G = 'ERX.Scenes.find("game")';
  const waitFor = async (expr, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(expr)) return true; } catch (e) { /* */ } await sleep(30); } return false; };
  /** Stop the clock (once the frame in flight has handed over its callback). */
  const freeze = async () => { await ev('window.__frozen = true; window.__t = ERX.Game.last; true'); await waitFor('!!window.__pending', 2000); };
  /** Start it again. */
  const thaw = async () => { await ev('(() => { window.__frozen = false; const cb = window.__pending; window.__pending = null; if (cb) requestAnimationFrame(cb); return true; })()'); };
  const step = (n) => (n > 0 ? ev(`window.__advance(${n})`) : null);
  try {
    await b.viewport(960, 540);
    await b.goto('file:///' + ROOT.replace(/\\/g, '/') + '/index.html?scene=sky&seed=4');
    await waitFor('!!(window.ERX && ERX.Game && ERX.Game.ready)', 15000);
    await ev(STEPPER);
    await ev(`(() => { localStorage.clear(); ERX.Saves.load(); const c = ERX.Saves.create('Tester', { gender: 0, skin: 1, hair: 2, hairColor: 3, eyes: 1, outfit: 1, outfitColor: 4, pants: 2 }); c.element = 'fire'; c.progress = { stage: 'worldUnlocked' }; ERX.Saves.update(c); ERX.Scenes.push('game', { character: c }); return true; })()`);
    await waitFor(`ERX.Scenes.top().id === 'game' && !ERX.Scenes.busy`, 5000);
    await ev(`(() => { const g = ${G}; g.script = null; g.loadLevel('training', {}); ERX.Admin.unlock(); ERX.Admin.set('infiniteMp', true); ERX.Admin.set('god', true); ERX.Admin.set('skills', ${UP ? "'max'" : "'base'"}); return true; })()`);
    await sleep(500);
    const els = arg('els', '') ? arg('els', '').split(',') : await ev('ERX.Elements.list.map((e) => e.id)');
    const reset = `const g = ${G}, p = g.player; g.effects.length = 0; g.cine = null; if (ERX.VFX) ERX.VFX.reset(g); p.placeAt(9 * 16, g.level.floorY); p.vx = 0; p.vy = 0; p.facing = 1; p.lungeT = 0; p.dashT = 0; p.attackT = 0; p.hurtT = 0; p.ultHold = null; p.vanishT = 0; p.controls = true; p.hp = p.maxHp; p.mp = p.maxMp; for (const k in p.ab.cd) p.ab.cd[k] = 0; p.dashCd = 0; for (const k of Object.keys(p.ab)) if (/Step(T)?$/.test(k)) delete p.ab[k]; p.ab._m1n = 0; p.ab._m1t = -9; g.enemies.forEach((d) => { d.hp = d.maxHp; d.status = {}; d.down = false; ${LOOSE ? 'if (d.kind !== "runner") { d.immovable = false; d.x = d.home - d.w / 2; d.y = g.level.floorY - d.h; d.vx = d.vy = 0; }' : ''} }); g.camera.snap(p.cx, p.y, g.level);`;
    for (const id of els) {
      const tag = id + (AWK ? '-awk' : '') + (UP ? '-up' : '');
      await ev(`(() => { ERX.Admin.set('element', '${id}'); ${G}.player.ab = new ERX.AbilityState(${G}.player); ${reset} return true; })()`);
      if (AWK) {
        await ev(`(() => { const p = ${G}.player; p.ab.awk = 100; p.ab.awaken(); return true; })()`);
        await sleep(2900);
        await ev(`(() => { ${G}.player.ab.awakenT = 999; return true; })()`);
      }
      for (const slot of SLOTS) {
        await ev(`(() => { ${reset} return true; })()`);
        await sleep(150);
        if (slot === 'ult') await ev(`${G}.player.ab.ult = 100`);
        if (PRE) await ev(`(() => { const g = ${G}, p = g.player, m = ERX.Abilities.api(g).mech; ${PRE}; return true; })()`);
        await freeze();
        // m1c: the whole M1 combo (three swings); the times count from the third
        if (slot === 'm1c') for (let n = 0; n < 2; n++) { await b.down(KEY.m1); await step(1); await b.up(KEY.m1); await step(26); }
        // press (and for the block, keep holding) the key for one frame
        await b.down(KEY[slot] || KEY.m1);
        await step(1);
        if (slot !== 'block') await b.up(KEY[slot] || KEY.m1);
        let frame = 1;
        const times = slot === 'ult' ? ULT_TIMES : slot === 'block' ? [0.3] : TIMES;
        for (let i = 0; i < times.length; i++) {
          const want = Math.max(1, Math.round(times[i] * 60));
          await step(want - frame); frame = Math.max(frame, want);
          await b.screenshot(path.join(OUT, `${tag}-${slot}-${i + 1}.png`));
        }
        if (slot === 'block') await b.up(KEY.block);
        await thaw();
        if (slot === 'ult') { await waitFor(`!${G}.cine`, 6000); await sleep(300); } else await sleep(150);
      }
      console.log('  ' + tag);
    }
    await ev(`(() => { ERX.Admin.lock(); return true; })()`);
    if (b.errors.length) console.log('errors', JSON.stringify(b.errors.slice(0, 8)));
  } catch (e) {
    console.error(e);
  } finally {
    await b.close();
  }
})();
