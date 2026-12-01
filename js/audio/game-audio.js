/*
 * Gameplay audio: extra instruments, the in-game soundtrack, gameplay SFX
 * and the cave soundscape. Extends the banks defined in music.js, sfx.js
 * and ambience.js.
 */
(function (ERX) {
  'use strict';

  const V = ERX.MusicVoices;
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---------------------------------------------------------- instruments
  V.kazoo = (a, d, f, t, dur, tr) => {
    a.tone(d, { wave: 'sawtooth', freq: f, t, dur: Math.min(dur * 0.9, 0.7), vol: tr.lead.vol * 0.55, attack: 0.03, release: 0.06, vibrato: f * 0.04, vibratoRate: 7, vibratoDelay: 0.02 });
    a.tone(d, { wave: 'pulse25', freq: f * 1.003, t, dur: Math.min(dur * 0.9, 0.7), vol: tr.lead.vol * 0.4, attack: 0.03, release: 0.06, vibrato: f * 0.03, vibratoRate: 6.3 });
  };
  V.boing = (a, d, f, t, dur, tr) => {
    a.tone(d, { wave: 'triangle', freq: f * 0.85, freqEnd: f, slideTime: 0.05, t, dur: dur * 0.7, vol: tr.bass.vol, attack: 0.003, decay: 0.1, sustain: 0.5, release: 0.05 });
  };
  V.drone = (a, d, f, t, dur, tr) => {
    a.tone(d, { wave: 'sawtooth', freq: f, t, dur: dur * 0.98, vol: tr.pad.vol, attack: 0.2, release: 0.3, vibrato: 2, vibratoRate: 0.5 });
  };
  // a lute by the fire (the Sleepy Goose): plucked, warm, gone quickly
  V.lute = (a, d, f, t, dur, tr) => {
    a.tone(d, { wave: 'triangle', freq: f, t, dur: Math.min(dur * 0.95, 0.9), vol: tr.lead.vol, attack: 0.003, decay: 0.22, sustain: 0.3, release: 0.25 });
    a.tone(d, { wave: 'square', freq: f * 2, t, dur: 0.06, vol: tr.lead.vol * 0.12, attack: 0.002, release: 0.05 });
  };

  // ------------------------------------------------------------- tracks
  Object.assign(ERX.MusicTracks, {
    // Exploring the cave: quiet, echoey, a little lonely.
    cave: {
      title: 'Somewhere Underground',
      bpm: 70, stepsPerBar: 16, restEvery: 2,
      chords: 'Am Am F G Am Am Dm E',
      lead: {
        inst: 'bell', vol: 0.05, res: 8,
        notes:
          'E5 - - . . . A5 - | G5 - - . E5 - - . | F5 - - . C5 - - . | D5 - - - B4 - - . |' +
          'E5 - - . . . C6 - | B5 - - . A5 - - . | F5 - - . D5 - A5 - | G#5 - - - E5 - - .',
      },
      bass: { octave: 2, vol: 0.15, pattern: 'R - - - - - - - - - - - - - - -' },
      arp: { octave: 4, vol: 0.022, wave: 'triangle', pattern: [0, null, null, null, 2, null, null, null, 1, null, null, null, 3, null, null, null] },
      pad: { octave: 3, vol: 0.012 },
      drums: { vol: 0.45, pattern: '. . . . . . . . . . . . . . x .' },
    },

    // The "boss" is coming. (It is not.)
    boss: {
      title: 'An Ominous Rumble',
      bpm: 150, stepsPerBar: 16, swing: 0,
      chords: 'Em Em C B Em Em C B',
      bass: { octave: 2, vol: 0.2, pattern: 'R R 8 R R R 8 R R R 8 R R 8 R 8' },
      stab: { octave: 4, vol: 0.02, pattern: 'x . . . . . . . x . . . . . x .' },
      arp: { octave: 5, vol: 0.016, pattern: [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1, 3, 2, 1, 0] },
      pad: { octave: 2, vol: 0.02, inst: 'drone' },
      drums: { vol: 0.9, pattern: 'k . h . kc . h . k k h . kc . h h' },
    },

    // The Voice: goofy, confused, slightly off-kilter waltz with a kazoo.
    voice: {
      title: 'Who Even Are You (Kazoo Waltz)',
      bpm: 104, stepsPerBar: 12, swing: 0, restEvery: 0,
      chords: 'C Ab C Db C Ab G7 G7',
      lead: {
        inst: 'kazoo', vol: 0.06, res: 6,
        notes:
          'E5 . G5 . C6 B5 | C6 . Ab5 . Eb5 . | G5 F5 E5 D#5 E5 . | F5 . Ab5 . Db6 - |' +
          'C6 . G5 . E5 G5 | Ab5 . Eb5 . C5 . | B4 C5 D5 F5 G5 . | F5 E5 D5 C#5 D5 -',
      },
      bass: { octave: 2, vol: 0.2, inst: 'boing', pattern: 'R . . . . . . . . . . .' },
      stab: { octave: 4, vol: 0.02, pattern: '. . . . x . . . x . . .' },
      drums: { vol: 0.55, pattern: 'k . . . s . . . s . . .' },
    },

    // After the gates open: let's go.
    onward: {
      title: 'Go Hit Something',
      bpm: 128, stepsPerBar: 16, swing: 0.1, restEvery: 4,
      chords: 'Am F C G Am F G E',
      lead: {
        inst: 'lead', vol: 0.045, res: 8,
        notes:
          'A4 C5 E5 . A5 . G5 E5 | F5 . A5 . C6 . A5 F5 | E5 . G5 . C6 . G5 E5 | D5 . G5 . B5 . D6 . |' +
          'E5 . A5 C6 . B5 A5 . | F5 . A5 . C6 . F6 . | D6 . B5 . G5 . D5 . | E5 - G#5 - B5 - E6 .',
      },
      bass: { octave: 2, vol: 0.2, pattern: 'R . 8 R . 8 R . R . 8 R . 8 7 .' },
      stab: { octave: 4, vol: 0.015, pattern: '. . x . . . x . . . x . . x . .' },
      drums: { vol: 0.8, pattern: 'k . h . kc . h k . k h . kc . o .' },
    },
  });

  // A dark choir for the abyss: two detuned saws swelling in, a hum an octave down under them.
  V.choir = (a, d, f, t, dur, tr) => {
    const v = tr.lead.vol, len = Math.min(dur * 0.95, 1.8);
    a.tone(d, { wave: 'sawtooth', freq: f, t, dur: len, vol: v * 0.5, attack: 0.09, release: 0.3, vibrato: f * 0.012, vibratoRate: 5.2, vibratoDelay: 0.12 });
    a.tone(d, { wave: 'sawtooth', freq: f * 1.007, t, dur: len, vol: v * 0.38, attack: 0.12, release: 0.3, vibrato: f * 0.01, vibratoRate: 4.3, vibratoDelay: 0.12 });
    a.tone(d, { wave: 'triangle', freq: f / 2, t, dur: len, vol: v * 0.55, attack: 0.06, release: 0.35 });
  };

  Object.assign(ERX.MusicTracks, {
    // THE ABYSS: a boss is coming. Built on the tutorial's 'boss' (An Ominous Rumble): the same
    // tempo, the same i-i-VI-V shape, the same galloping bass, beat, arpeggio and stabs, but a key
    // lower (C# minor, darker), a slow dark choir chanting over it, and a timpani BOOM on every one.
    abyssboss: {
      title: 'It Comes From Below',
      bpm: 150, stepsPerBar: 16, swing: 0, restEvery: 0, fadeIn: 0.3,
      chords: 'C#m C#m A G# C#m C#m A G#',
      lead: {
        inst: 'choir', vol: 0.038, res: 4,
        notes:
          'C#5 - - - | E5 - D#5 - | C#5 - - - | C5 - D#5 - | ' +
          'G#5 - - - | E5 - F#5 - | E5 - C#5 - | C5 - - -',
      },
      bass: { octave: 2, vol: 0.2, pattern: 'R R 8 R R R 8 R R R 8 R R 8 R 8' },
      stab: { octave: 4, vol: 0.02, pattern: 'x . . . . . . . x . . . . . x .' },
      arp: { octave: 5, vol: 0.016, pattern: [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1, 3, 2, 1, 0] },
      pad: { octave: 2, vol: 0.02, inst: 'drone' },
      drums: { vol: 0.9, pattern: 'bk . h . kc . h . k k h . kc . h h' },
    },
  });

  // ---------------------------------------------------------- guitars (for the boss fight)
  /** A soft-clipping curve for a WaveShaper: the fuzz pedal. Made once. */
  function fuzz(a) {
    if (a._fuzzCurve) return a._fuzzCurve;
    const n = 2048, c = new Float32Array(n), k = 22;
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); }
    a._fuzzCurve = c;
    return c;
  }
  /**
   * One distorted guitar note: sawtooth oscillators -> fuzz -> a "cabinet" (lowpass) -> envelope -> out.
   * o: { vol, len, tone (the cabinet's cutoff), detune [cents per oscillator], scoop (start this flat and bend up), vibrato, sustain, release }
   */
  function gtr(a, d, f, t, o) {
    const ctx = a.ctx;
    if (!ctx || !ctx.createWaveShaper) { a.tone(d, { wave: 'sawtooth', freq: f, t, dur: o.len, vol: o.vol * 0.6, attack: 0.004, release: 0.06 }); return; }
    const pre = ctx.createGain(), sh = ctx.createWaveShaper(), cab = ctx.createBiquadFilter(), env = ctx.createGain();
    pre.gain.value = 0.7;
    sh.curve = fuzz(a); sh.oversample = '2x';
    cab.type = 'lowpass'; cab.frequency.value = o.tone || 3000; cab.Q.value = 0.9;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(o.vol, t + 0.004);
    env.gain.setTargetAtTime(o.vol * (o.sustain || 0.75), t + 0.03, 0.1);
    env.gain.setTargetAtTime(0.0001, t + o.len, o.release || 0.05);
    pre.connect(sh); sh.connect(cab); cab.connect(env); env.connect(d);
    const end = t + o.len + 0.4;
    for (const det of o.detune || [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.detune.value = det;
      if (o.scoop) { osc.frequency.setValueAtTime(f * o.scoop, t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.06); }
      else osc.frequency.setValueAtTime(f, t);
      if (o.vibrato) {
        const lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * o.vibrato, t + 0.25);
        lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(end);
      }
      osc.connect(pre); osc.start(t); osc.stop(end);
    }
  }
  /**
   * A horror-film BRAAAM: detuned sawtooths through the fuzz, into a filter that blares open and slowly
   * closes. freqs: the notes (low, and clashing). o: { vol, len, open, close (filter Hz), sag (pitch drop) }
   */
  function braam(a, d, t, freqs, o) {
    const ctx = a.ctx, len = o.len || 2, vol = o.vol || 0.08;
    if (!ctx || !ctx.createWaveShaper) {
      for (const f of freqs) a.tone(d, { wave: 'sawtooth', freq: f, freqEnd: o.sag ? f * o.sag : undefined, slideTime: len, t, dur: len, vol: vol * 0.45, attack: 0.03, release: 0.8 });
      return;
    }
    const pre = ctx.createGain(), sh = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), env = ctx.createGain();
    pre.gain.value = 0.45;
    sh.curve = fuzz(a); sh.oversample = '2x';
    lp.type = 'lowpass'; lp.Q.value = 3;
    lp.frequency.setValueAtTime(140, t);
    lp.frequency.exponentialRampToValueAtTime(o.open || 1500, t + 0.09);
    lp.frequency.exponentialRampToValueAtTime(o.close || 260, t + len);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.025);
    env.gain.setTargetAtTime(vol * 0.55, t + 0.12, 0.35);
    env.gain.setTargetAtTime(0.0001, t + len, 0.4);
    pre.connect(sh); sh.connect(lp); lp.connect(env); env.connect(d);
    const end = t + len + 2;
    for (const f of freqs) for (const det of [-12, 0, 13]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth'; osc.detune.value = det;
      osc.frequency.setValueAtTime(f, t);
      if (o.sag) osc.frequency.exponentialRampToValueAtTime(f * o.sag, t + len);
      osc.connect(pre); osc.start(t); osc.stop(end);
    }
  }
  /** Rhythm guitar (the guitar channel's power chords): ringing ('x'), or palm-muted chugs ('m'). */
  V.guitar = (a, d, f, t, dur, tr, ev) => {
    const mute = ev && ev.mute, g = tr.guitar;
    gtr(a, d, f, t, { vol: g.vol * (mute ? 0.85 : 1), len: mute ? Math.min(dur, 0.08) : Math.min(dur * 0.95, 1.2), tone: mute ? 1300 : 3200, detune: mute ? [0] : [-6, 6], release: mute ? 0.025 : 0.08, sustain: mute ? 0.5 : 0.8 });
  };
  /** Lead guitar: it scoops up into every note and adds vibrato as it holds. */
  V.shred = (a, d, f, t, dur, tr) => {
    gtr(a, d, f, t, { vol: tr.lead.vol, len: Math.min(dur * 0.95, 1.4), tone: 4200, detune: [-4, 5], scoop: 0.94, vibrato: 0.012, sustain: 0.85, release: 0.09 });
  };
  // ---------------------------------------------------------- an orchestra (for the trial)
  /** Brass stabs (the stab channel): a short punchy swell. */
  V.brass = (a, d, f, t, dur, tr) => {
    const v = tr.stab.vol;
    a.tone(d, { wave: 'sawtooth', freq: f, t, dur: 0.22, vol: v, attack: 0.03, decay: 0.12, sustain: 0.6, release: 0.12 });
    a.tone(d, { wave: 'square', freq: f * 1.003, t, dur: 0.2, vol: v * 0.4, attack: 0.04, release: 0.1 });
  };
  /** A heroic horn (the lead channel). */
  V.horn = (a, d, f, t, dur, tr) => {
    const v = tr.lead.vol, len = Math.min(dur * 0.92, 1.2);
    a.tone(d, { wave: 'sawtooth', freq: f, t, dur: len, vol: v * 0.7, attack: 0.05, decay: 0.2, sustain: 0.8, release: 0.12, vibrato: f * 0.008, vibratoRate: 5, vibratoDelay: 0.2 });
    a.tone(d, { wave: 'triangle', freq: f, t, dur: len, vol: v * 0.6, attack: 0.03, release: 0.12 });
    a.tone(d, { wave: 'square', freq: f / 2, t, dur: len, vol: v * 0.2, attack: 0.06, release: 0.1 });
  };
  /** A choir holding the chord (the pad channel). */
  V.choirPad = (a, d, f, t, dur, tr) => {
    const v = tr.pad.vol, len = dur * 0.98;
    a.tone(d, { wave: 'sawtooth', freq: f, t, dur: len, vol: v * 0.5, attack: 0.3, release: 0.4, vibrato: f * 0.01, vibratoRate: 4.5, vibratoDelay: 0.3 });
    a.tone(d, { wave: 'triangle', freq: f * 1.005, t, dur: len, vol: v * 0.7, attack: 0.25, release: 0.4 });
  };

  Object.assign(ERX.MusicTracks, {
    // THE TRIAL: war drums, brass, strings sawing away underneath, a choir. Prove yourself.
    // NORMALTON: a perfectly normal village tune. A happy flute, a bouncing bass, a plucky arp, a gentle shuffle. D major.
    // The Sleepy Goose: a slow, cosy waltz for the inn (a lute by the fire).
    sleepygoose: {
      title: 'The Sleepy Goose',
      bpm: 84, stepsPerBar: 12, swing: 0.1, restEvery: 4,
      chords: 'F F Bb F Dm Gm C C F F Bb Bb Gm C F F',
      lead: {
        inst: 'lute', vol: 0.05, res: 6,
        notes:
          'A4 . C5 . F5 . | E5 . D5 . C5 . | D5 . F5 . Bb5 . | A5 - - . . . | ' +
          'F5 . A5 . D6 . | D6 . C6 . Bb5 . | G5 . A5 . Bb5 . | C6 - - . . . | ' +
          'A5 . C6 . F6 . | E6 . C6 . A5 . | Bb5 . A5 . G5 . | F5 . D5 . Bb4 . | ' +
          'G4 . Bb4 . D5 . | E5 . G5 . Bb5 . | A5 . G5 . E5 . | F5 - - . . .',
      },
      bass: { octave: 2, vol: 0.14, pattern: 'R . . . 5 . . . 5 . . .' },
      arp: { octave: 4, vol: 0.013, wave: 'triangle', pattern: [0, null, 1, null, 2, null, 1, null, 2, null, 1, null] },
      pad: { octave: 3, vol: 0.009, inst: 'strings' },
      drums: { vol: 0.16, pattern: 'k . . . h . . . h . . .' },
    },

    normalton: {
      title: 'Population: 31',
      bpm: 104, stepsPerBar: 16, swing: 0.16, restEvery: 4,
      chords: 'D G D A D G A D Bm G D A G A D D',
      lead: {
        inst: 'flute', vol: 0.05, res: 8,
        notes:
          'F#5 - A5 . D6 - A5 . | B5 - G5 . D5 - . . | F#5 - A5 . D6 - F#6 . | E6 - - - - - . . | ' +
          'F#5 - E5 . D5 - F#5 . | G5 - B5 . D6 - B5 . | A5 - C#6 . E6 - C#6 . | D6 - - - - - . . | ' +
          'B5 - A5 . F#5 - D5 . | G5 - - . B5 - D6 . | F#5 - - . A5 - F#5 . | E5 - - - A5 - . . | ' +
          'B5 - G5 . E5 - G5 . | A5 - C#6 . E6 - G6 . | F#6 - E6 . D6 - A5 . | D6 - - - - - . .',
      },
      bass: { octave: 2, vol: 0.16, pattern: 'R . . 5 . . R . 8 . . 5 . R . .' },
      arp: { octave: 4, vol: 0.012, wave: 'triangle', pattern: [0, null, 2, null, 1, null, 2, null, 0, null, 2, null, 1, null, 3, null] },
      pad: { octave: 3, vol: 0.011, inst: 'strings' },
      drums: { vol: 0.34, pattern: 'k . h . s . h h k . h k s . h .' },
    },
    trial: {
      title: 'Six Waves',
      bpm: 132, stepsPerBar: 16, swing: 0, restEvery: 0,
      chords: 'Dm Dm Bb C Dm Dm Gm A',
      lead: {
        inst: 'horn', vol: 0.045, res: 8,
        notes:
          'D5 - - A4 D5 - F5 - | E5 - D5 - C5 - A4 - | Bb4 - - D5 F5 - Bb5 - | A5 - G5 - E5 - C5 - | ' +
          'D5 - F5 - A5 - D6 - | C6 - A5 - F5 - D5 - | G5 - Bb5 - D6 - C6 Bb5 | A5 - - - C#6 - E6 -',
      },
      bass: { octave: 2, vol: 0.2, pattern: 'R . . R . . R . R . . R . R 8 .' },
      arp: { octave: 4, vol: 0.015, wave: 'triangle', pattern: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 3] },
      stab: { octave: 4, vol: 0.026, inst: 'brass', pattern: 'x . . x . . x . . . x . x . . .' },
      pad: { octave: 3, vol: 0.016, inst: 'choirPad' },
      drums: { vol: 0.95, pattern: 'bk . t . ks . t t bk . t . ks t t h' },
    },
    // THE AZURE ZOMBIE: the boss fight. Galloping palm-muted guitars, a screaming lead guitar,
    // double-kick drums. E minor, 172 bpm, no mercy.
    azure: {
      title: 'Blue Flame Rampage',
      bpm: 172, stepsPerBar: 16, swing: 0, restEvery: 0, fadeIn: 0.05,
      chords: 'Em Em C D Em Em Am B',
      lead: {
        inst: 'shred', vol: 0.04, res: 8,
        notes:
          'E5 - G5 - B5 - A5 G5 | F#5 - G5 - E5 - - - | C6 - B5 - A5 - G5 - | A5 - F#5 - D5 - - - | ' +
          'E5 - G5 - B5 - E6 - | D6 - B5 - G5 - - - | A5 - C6 - E6 - D6 C6 | B5 - - - D#6 - F#6 -',
      },
      guitar: { octave: 2, vol: 0.05, pattern: 'x - m m x - m m x - m m x - x -' },
      bass: { octave: 2, vol: 0.2, pattern: 'R . R R R . R R R . R R R . 8 .' },
      pad: { octave: 2, vol: 0.012, inst: 'drone' },
      drums: { vol: 1, pattern: 'kx k kh k ks k kh k kh k kh k ks k kh ks' },
    },
    // ...and when you carry Chaos: the same fight song, a little broken. Faster; one chord gone wrong
    // (an F where the second Em should be) and the riff bent to fit it; a flattened second in bar two;
    // a glitching arpeggio stuttering over the top; a ghost of the lead, an octave up, that keeps dropping out.
    azureChaos: {
      title: 'Blue Flame Rampage (Fractured)',
      bpm: 180, stepsPerBar: 16, swing: 0, restEvery: 0, fadeIn: 0.05,
      chords: 'Em Em C D Em F Am B',
      lead: {
        inst: 'shredX', vol: 0.04, res: 8,
        notes:
          'E5 - G5 - B5 - A5 G5 | F5 - G5 - E5 - - - | C6 - B5 - A5 - G5 - | A5 - F#5 - D5 - - - | ' +
          'E5 - G5 - B5 - E6 - | C6 - A5 - F5 - - - | A5 - C6 - E6 - D6 C6 | B5 - - - D#6 - F#6 -',
      },
      guitar: { octave: 2, vol: 0.05, pattern: 'x - m m x - m m x - m m x - x -' },
      bass: { octave: 2, vol: 0.2, pattern: 'R . R R R . R R R . R R R . 8 .' },
      arp: { octave: 5, vol: 0.011, inst: 'glitch', pattern: [0, null, 2, 1, null, 3, 0, null, 2, null, 1, 3, null, 0, 2, null] },
      pad: { octave: 2, vol: 0.012, inst: 'drone' },
      drums: { vol: 1, pattern: 'kx k kh k ks k kh k kh k kh k ks k khc ks' },
    },
  });
  /** (Chaos's boss music) a glitching arpeggio: short, crushed blips that jump octaves and stutter. */
  V.glitch = (a, d, f, t, dur, tr) => {
    const v = tr.arp.vol, r = Math.random(), oct = r < 0.22 ? 2 : r < 0.3 ? 0.5 : 1, n = Math.random() < 0.2 ? 3 : 1;
    for (let i = 0; i < n; i++) a.tone(d, { wave: 'pulse125', freq: f * oct, t: t + (i * dur) / 3, dur: Math.min(0.04, dur / 3), vol: v * (1 - i * 0.25), attack: 0.001, release: 0.02 });
  };
  /** ...and its lead: the screaming guitar, with a ghost of itself an octave up that flickers in and out. */
  V.shredX = (a, d, f, t, dur, tr) => {
    V.shred(a, d, f, t, dur, tr);
    if (Math.random() < 0.6) a.tone(d, { wave: 'pulse25', freq: f * 2.004, t: t + 0.01, dur: Math.min(dur * 0.6, 0.4), vol: tr.lead.vol * 0.18, attack: 0.004, release: 0.04, vibrato: f * 0.02, vibratoRate: 9 });
  };

  // A glassy crystal lead for the Deeper Ends: a sine body, a bright ping on top, and an echo off the cave walls.
  V.crystal = (a, d, f, t, dur, tr) => {
    const v = tr.lead.vol;
    a.tone(d, { wave: 'sine', freq: f, t, dur: Math.min(dur * 0.8, 0.5), vol: v, attack: 0.004, decay: 0.2, sustain: 0.5, release: 0.25, vibrato: f * 0.01, vibratoRate: 5.5, vibratoDelay: 0.15 });
    a.tone(d, { wave: 'triangle', freq: f * 2.003, t, dur: 0.03, vol: v * 0.3, attack: 0.002, release: 0.35 });
    a.tone(d, { wave: 'sine', freq: f, t: t + 0.24, dur: 0.05, vol: v * 0.28, attack: 0.01, release: 0.3 });
  };

  Object.assign(ERX.MusicTracks, {
    // THE DEEPER ENDS: dark and mysterious... but it's got a groove. D minor,
    // a swung slap bass, a low drone, a glassy crystal lead that echoes off the
    // walls, and the A7 / C# that keep it uneasy.
    deeperends: {
      title: 'Something Glows Down Here',
      bpm: 108, stepsPerBar: 16, swing: 0.14, restEvery: 4,
      chords: 'Dm7 Dm7 Bbmaj7 A7 Dm7 Gm7 Bbmaj7 A7',
      lead: {
        inst: 'crystal', vol: 0.045, res: 8,
        notes:
          'D5 . F5 . A5 - G5 . | F5 . E5 . D5 - . . | F5 . A5 . C6 - Bb5 . | A5 - - . C#5 - E5 . | ' +
          'D5 . F5 . A5 . D6 . | C6 . Bb5 . G5 - . . | F5 . G5 . A5 . Bb5 . | A5 - G5 - E5 - C#5 .',
      },
      bass: { octave: 2, vol: 0.2, pattern: 'R . 8 . R R . 7 . R . 8 R . 5 7' },
      arp: { octave: 3, vol: 0.018, wave: 'triangle', pattern: [0, null, 2, null, 1, null, 3, null, 0, null, 2, null, 3, null, 1, null] },
      pad: { octave: 2, vol: 0.014, inst: 'drone' },
      stab: { octave: 4, vol: 0.012, pattern: '. . . . x . . . . . . x . . x .' },
      drums: { vol: 0.75, pattern: 'k . h k s . h . k h . k s . h o' },
    },
    // THE DEEP ENDS: bright, sparkly, a little bouncy. Monsters? What monsters?
    deepends: {
      title: 'Bright Down Here',
      bpm: 104, stepsPerBar: 16, swing: 0.12, restEvery: 3,
      chords: 'Fmaj7 G Em7 Am7 Fmaj7 G Am7 C',
      lead: {
        inst: 'lead', vol: 0.042, res: 8,
        notes:
          'C6 . A5 . G5 . E5 . | D5 . G5 . B5 . D6 . | E6 . D6 B5 . G5 . E5 | A5 - - . C6 . E6 . |' +
          'F6 . E6 . C6 . A5 . | G5 . B5 . D6 . G6 . | E6 . C6 . A5 . E5 . | G5 - A5 - B5 - C6 .',
      },
      bass: { octave: 2, vol: 0.18, pattern: 'R . . 8 . . 5 . R . . 8 . 5 7 .' },
      arp: { octave: 5, vol: 0.016, wave: 'triangle', pattern: [0, null, 2, null, 3, null, 2, null, 1, null, 3, null, 2, null, 0, null] },
      drums: { vol: 0.65, pattern: 'k . h . c . h k . . h . c . h x' },
    },
    // Elevator music. Smooth. Cheesy. Unstoppable. (It stops.)
    elevator: {
      title: 'Going Up (Smooth Mix)',
      bpm: 96, stepsPerBar: 16, swing: 0.2, restEvery: 0,
      chords: 'Cmaj7 Am7 Dm7 G7 Cmaj7 A7 Dm7 G7',
      lead: {
        inst: 'bell', vol: 0.05, res: 8,
        notes:
          'E5 - G5 . B5 - A5 . | G5 - E5 . C5 - . . | F5 - A5 . C6 - B5 . | A5 - G5 . F5 - D5 . |' +
          'E5 - G5 . B5 - D6 . | C#6 - A5 . G5 - E5 . | F5 - E5 . D5 - C5 . | B4 - D5 . G5 - . .',
      },
      bass: { octave: 2, vol: 0.17, pattern: 'R . . 5 . . R . . . 5 . R . 8 .' },
      pad: { octave: 4, vol: 0.013 },
      drums: { vol: 0.5, pattern: 'x . h x . h x . x . h x . h x .' },
    },
  });

  // ---------------------------------------------------------- gameplay SFX
  Object.assign(ERX.SfxBank, {
    step(a, d, t) { a.noiseBurst(d, { t, dur: 0.03, vol: 0.025, type: 'lowpass', freq: 500, release: 0.03 }); },
    jump(a, d, t) { a.tone(d, { wave: 'pulse25', freq: 300, freqEnd: 560, slideTime: 0.08, t, dur: 0.08, vol: 0.05, release: 0.04 }); },
    land(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 130, freqEnd: 60, t, dur: 0.07, vol: 0.12, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.05, vol: 0.04, type: 'lowpass', freq: 700, release: 0.05 });
    },
    dash(a, d, t) {
      // FWOOSH: an airy sweep, a falling tone and a little push-off thump
      a.noiseBurst(d, { t, dur: 0.22, vol: 0.17, type: 'bandpass', freq: 3200, freqEnd: 450, Q: 1.6, attack: 0.004, release: 0.18 });
      a.tone(d, { wave: 'triangle', freq: 620, freqEnd: 150, slideTime: 0.16, t, dur: 0.16, vol: 0.09, release: 0.06 });
      a.tone(d, { wave: 'sine', freq: 110, freqEnd: 45, t, dur: 0.07, vol: 0.18, release: 0.06 });
    },
    swing(a, d, t) {
      // a quick, sharp WHFF of air
      a.noiseBurst(d, { t, dur: 0.11, vol: 0.14, type: 'bandpass', freq: 1400, freqEnd: 4200, Q: 2.2, attack: 0.008, release: 0.06 });
      a.noiseBurst(d, { t: t + 0.03, dur: 0.08, vol: 0.06, type: 'highpass', freq: 3000, release: 0.05 });
      a.tone(d, { wave: 'triangle', freq: 380, freqEnd: 900, slideTime: 0.07, t, dur: 0.07, vol: 0.035, release: 0.03 });
    },
    punchHit(a, d, t) {
      // THWACK
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.2, type: 'lowpass', freq: 1400, release: 0.06 });
      a.tone(d, { wave: 'sine', freq: 190, freqEnd: 60, t, dur: 0.08, vol: 0.22, release: 0.06 });
      a.tone(d, { wave: 'square', freq: 900, freqEnd: 300, t, dur: 0.02, vol: 0.04, release: 0.02 });
    },
    slimeHop(a, d, t) { a.tone(d, { wave: 'sine', freq: 260, freqEnd: 520, slideTime: 0.08, t, dur: 0.08, vol: 0.05, release: 0.05 }); },
    slimeHurt(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 520, freqEnd: 180, t, dur: 0.12, vol: 0.08, release: 0.06, vibrato: 40, vibratoRate: 30, vibratoDelay: 0.01 });
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.06, type: 'lowpass', freq: 900, release: 0.06 });
    },
    slimeDie(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.18, vol: 0.14, type: 'lowpass', freq: 1200, freqEnd: 200, release: 0.15 });
      a.tone(d, { wave: 'sine', freq: 440, freqEnd: 90, slideTime: 0.25, t, dur: 0.25, vol: 0.1, release: 0.08, vibrato: 30, vibratoRate: 25 });
    },
    batFlap(a, d, t) { a.noiseBurst(d, { t, dur: 0.04, vol: 0.03, type: 'bandpass', freq: 900, Q: 1, release: 0.04 }); },
    batScreech(a, d, t) { a.tone(d, { wave: 'square', freq: 1900, freqEnd: 2600, slideTime: 0.1, t, dur: 0.12, vol: 0.025, release: 0.05, vibrato: 80, vibratoRate: 40, vibratoDelay: 0.01 }); },
    batHurt(a, d, t) { a.tone(d, { wave: 'square', freq: 1500, freqEnd: 900, t, dur: 0.07, vol: 0.04, release: 0.04 }); },
    batDie(a, d, t) {
      a.tone(d, { wave: 'square', freq: 1800, freqEnd: 300, slideTime: 0.3, t, dur: 0.3, vol: 0.04, release: 0.08, vibrato: 60, vibratoRate: 30 });
      a.noiseBurst(d, { t, dur: 0.1, vol: 0.06, type: 'bandpass', freq: 1200, release: 0.1 });
    },
    // the goblin: a startled cackle, a heavy club whoosh, a thud in the dirt, squawks
    goblinAlert(a, d, t) {
      for (let i = 0; i < 3; i++) a.tone(d, { wave: 'pulse25', freq: 760 - i * 60, freqEnd: 560 - i * 60, t: t + i * 0.075, dur: 0.055, vol: 0.045, release: 0.03, vibrato: 30, vibratoRate: 30 });
    },
    goblinSwing(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.18, vol: 0.13, type: 'bandpass', freq: 420, freqEnd: 1500, Q: 1.3, attack: 0.03, release: 0.08 });
      a.tone(d, { wave: 'pulse25', freq: 300, freqEnd: 520, slideTime: 0.08, t, dur: 0.08, vol: 0.035, release: 0.04 });
    },
    goblinThud(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 140, freqEnd: 55, t, dur: 0.09, vol: 0.14, release: 0.06 });
      a.noiseBurst(d, { t, dur: 0.07, vol: 0.06, type: 'lowpass', freq: 600, release: 0.06 });
    },
    goblinHurt(a, d, t) {
      a.tone(d, { wave: 'pulse25', freq: 820, freqEnd: 420, t, dur: 0.09, vol: 0.055, release: 0.04, vibrato: 60, vibratoRate: 32, vibratoDelay: 0.01 });
    },
    goblinDie(a, d, t) {
      a.tone(d, { wave: 'pulse25', freq: 700, freqEnd: 150, slideTime: 0.42, t, dur: 0.42, vol: 0.055, release: 0.1, vibrato: 45, vibratoRate: 18 });
      a.noiseBurst(d, { t: t + 0.05, dur: 0.12, vol: 0.07, type: 'lowpass', freq: 900, release: 0.1 });
    },
    // the spewer: a leafy rustle as it wakes, a gurgle as it charges, a wet PTOO, splats
    spewerWake(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.12, vol: 0.05, type: 'bandpass', freq: 2400, Q: 1.2, release: 0.08 });
      a.tone(d, { wave: 'sine', freq: 300, freqEnd: 620, slideTime: 0.14, t: t + 0.04, dur: 0.14, vol: 0.05, release: 0.05 });
    },
    spewerCharge(a, d, t) {
      a.tone(d, { wave: 'triangle', freq: 180, freqEnd: 520, slideTime: 0.55, t, dur: 0.55, vol: 0.05, attack: 0.05, release: 0.05, vibrato: 25, vibratoRate: 18 });
      a.noiseBurst(d, { t, dur: 0.5, vol: 0.03, type: 'lowpass', freq: 500, freqEnd: 1400, attack: 0.2, release: 0.1 });
    },
    spewerSpit(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.12, type: 'bandpass', freq: 900, Q: 1.5, release: 0.05 });
      a.tone(d, { wave: 'square', freq: 520, freqEnd: 180, t, dur: 0.07, vol: 0.05, release: 0.04 });
    },
    pelletPop(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.05, vol: 0.07, type: 'lowpass', freq: 1200, release: 0.05 });
      a.tone(d, { wave: 'sine', freq: 700, freqEnd: 300, t, dur: 0.04, vol: 0.04, release: 0.03 });
    },
    spewerHurt(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.06, type: 'bandpass', freq: 2500, Q: 1.4, release: 0.05 });
      a.tone(d, { wave: 'pulse25', freq: 620, freqEnd: 400, t, dur: 0.08, vol: 0.045, release: 0.04 });
    },
    spewerDie(a, d, t) {
      a.tone(d, { wave: 'pulse25', freq: 500, freqEnd: 90, slideTime: 0.5, t, dur: 0.5, vol: 0.05, release: 0.1, vibrato: 35, vibratoRate: 22 });
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.06, type: 'lowpass', freq: 1600, freqEnd: 300, release: 0.15 });
    },
    // the goblin thrower: a grunt and a whoosh, rocks clacking off things
    goblinThrow(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.1, vol: 0.1, type: 'bandpass', freq: 1200, freqEnd: 3000, Q: 1.6, attack: 0.01, release: 0.06 });
      a.tone(d, { wave: 'pulse25', freq: 420, freqEnd: 680, slideTime: 0.06, t, dur: 0.06, vol: 0.04, release: 0.03 });
    },
    rockClack(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.04, vol: 0.07, type: 'highpass', freq: 2500, release: 0.03 });
      a.tone(d, { wave: 'square', freq: 900, freqEnd: 600, t, dur: 0.03, vol: 0.04, release: 0.02 });
    },
    // the goblin mage: a rising chant, a zap, fizzles, and the mana bomb's tick... tick... BOOM
    mageCast(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 400, freqEnd: 1200, slideTime: 0.5, t, dur: 0.5, vol: 0.04, attack: 0.05, release: 0.05, vibrato: 30, vibratoRate: 12 });
      a.tone(d, { wave: 'triangle', freq: 800, freqEnd: 2400, slideTime: 0.5, t, dur: 0.5, vol: 0.02, attack: 0.1, release: 0.05 });
    },
    mageBolt(a, d, t) {
      a.tone(d, { wave: 'square', freq: 1400, freqEnd: 500, t, dur: 0.12, vol: 0.04, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.05, type: 'bandpass', freq: 2000, Q: 1.2, release: 0.05 });
    },
    manaFizz(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.05, type: 'highpass', freq: 3000, release: 0.06 });
      a.tone(d, { wave: 'sine', freq: 1200, freqEnd: 600, t, dur: 0.06, vol: 0.03, release: 0.04 });
    },
    manaDrop(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 180, freqEnd: 90, t, dur: 0.08, vol: 0.1, release: 0.05 });
      a.tone(d, { wave: 'triangle', freq: 1320, t: t + 0.03, dur: 0.12, vol: 0.03, release: 0.1 });
    },
    manaTick(a, d, t) { a.tone(d, { wave: 'pulse25', freq: 1760, t, dur: 0.025, vol: 0.025, release: 0.02 }); },
    // the wisp: a ghostly shimmer as it forms, a rising whine as it charges, a rushing swoop, a sigh as it fades
    wispAppear(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 600, freqEnd: 900, slideTime: 0.5, t, dur: 0.5, vol: 0.03, attack: 0.15, release: 0.15, vibrato: 25, vibratoRate: 9 });
      a.tone(d, { wave: 'triangle', freq: 1200, freqEnd: 1800, slideTime: 0.4, t: t + 0.1, dur: 0.4, vol: 0.015, attack: 0.1, release: 0.15 });
    },
    wispCharge(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 500, freqEnd: 1400, slideTime: 0.45, t, dur: 0.45, vol: 0.035, attack: 0.05, release: 0.05, vibrato: 40, vibratoRate: 20 });
    },
    wispDash(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.25, vol: 0.08, type: 'bandpass', freq: 1800, freqEnd: 600, Q: 1.2, attack: 0.02, release: 0.12 });
      a.tone(d, { wave: 'triangle', freq: 900, freqEnd: 300, slideTime: 0.2, t, dur: 0.2, vol: 0.03, release: 0.08 });
    },
    wispHurt(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 900, freqEnd: 500, t, dur: 0.12, vol: 0.045, release: 0.05, vibrato: 60, vibratoRate: 30 });
    },
    wispDie(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 800, freqEnd: 200, slideTime: 0.6, t, dur: 0.6, vol: 0.045, release: 0.15, vibrato: 25, vibratoRate: 8 });
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.03, type: 'highpass', freq: 3000, release: 0.2 });
    },
    // the old cave: wood you can smash, eyes in the dark, a floor that gives way, rocks coming down
    woodHit(a, d, t) {
      a.tone(d, { wave: 'triangle', freq: 240, freqEnd: 150, t, dur: 0.07, vol: 0.12, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.05, vol: 0.08, type: 'bandpass', freq: 900, Q: 1.4, release: 0.04 });
    },
    woodBreak(a, d, t) {
      for (let i = 0; i < 4; i++) a.noiseBurst(d, { t: t + i * 0.05, dur: 0.07, vol: 0.12, type: 'bandpass', freq: 700 + i * 260, Q: 1.2, release: 0.06 });
      a.tone(d, { wave: 'triangle', freq: 200, freqEnd: 70, slideTime: 0.25, t, dur: 0.25, vol: 0.12, release: 0.1 });
      a.noiseBurst(d, { t: t + 0.18, dur: 0.3, vol: 0.06, type: 'lowpass', freq: 1200, release: 0.2 });
    },
    eyesOpen(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 62, freqEnd: 74, slideTime: 1.4, t, dur: 1.4, vol: 0.12, attack: 0.5, release: 0.6, vibrato: 2, vibratoRate: 3 });
      a.tone(d, { wave: 'triangle', freq: 1240, freqEnd: 1180, t: t + 0.2, dur: 1.0, vol: 0.012, attack: 0.5, release: 0.5, vibrato: 8, vibratoRate: 5 });
      a.noiseBurst(d, { t, dur: 1.2, vol: 0.025, type: 'lowpass', freq: 300, attack: 0.5, release: 0.5 });
    },
    voiceDeep(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: rand(78, 92), t, dur: 0.12, vol: 0.06, attack: 0.01, release: 0.08, vibrato: 4, vibratoRate: 18 });
      a.tone(d, { wave: 'sine', freq: rand(40, 46), t, dur: 0.14, vol: 0.09, attack: 0.01, release: 0.1 });
    },
    // ...the same voice when you're carrying Chaos: pushed up out of its chest, strained, shaking, a rasp of breath in it
    voiceDeepUrgent(a, d, t) {
      const f = rand(96, 114);
      a.tone(d, { wave: 'sawtooth', freq: f, freqEnd: f * 0.9, t, dur: 0.09, vol: 0.075, attack: 0.004, release: 0.06, vibrato: 9, vibratoRate: 31 });
      a.tone(d, { wave: 'square', freq: f * 2.02, freqEnd: f * 1.8, t, dur: 0.07, vol: 0.016, attack: 0.004, release: 0.05, vibrato: 14, vibratoRate: 27 });
      a.tone(d, { wave: 'sine', freq: rand(44, 50), t, dur: 0.11, vol: 0.1, attack: 0.004, release: 0.08 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.03, type: 'bandpass', freq: rand(700, 1100), Q: 1.4, attack: 0.005, release: 0.05 });
    },
    // the eyes behind the bars, when it knows what you're carrying: no slow swell. They SNAP open (a thud, a shriek of strings)
    eyesOpenUrgent(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 70, freqEnd: 36, t, dur: 0.5, vol: 0.26, release: 0.35 });
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.12, type: 'lowpass', freq: 900, freqEnd: 200, release: 0.25 });
      a.tone(d, { wave: 'sawtooth', freq: 1244, freqEnd: 1318, slideTime: 0.9, t, dur: 0.9, vol: 0.018, attack: 0.02, release: 0.4, vibrato: 24, vibratoRate: 9 });
      a.tone(d, { wave: 'sawtooth', freq: 1318, freqEnd: 1397, slideTime: 0.9, t, dur: 0.9, vol: 0.016, attack: 0.02, release: 0.4, vibrato: 28, vibratoRate: 11 });
      a.tone(d, { wave: 'sawtooth', freq: 62, freqEnd: 74, slideTime: 0.8, t: t + 0.05, dur: 0.8, vol: 0.06, attack: 0.05, release: 0.4, vibrato: 4, vibratoRate: 14 });
      for (let i = 0; i < 10; i++) a.noiseBurst(d, { t: t + 0.04 + i * 0.05 + rand(0, 0.02), dur: 0.012, vol: 0.05, type: 'bandpass', freq: rand(1400, 2600), Q: 3, release: 0.02, pan: rand(-0.4, 0.4) });   // the bars, rattling
    },
    floorCrack(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.12, vol: 0.12, type: 'highpass', freq: 2200, release: 0.06 });
      a.tone(d, { wave: 'square', freq: 320, freqEnd: 70, t, dur: 0.12, vol: 0.05, release: 0.06 });
      a.tone(d, { wave: 'sine', freq: 90, freqEnd: 40, t: t + 0.05, dur: 0.25, vol: 0.14, release: 0.12 });
    },
    rockWarn(a, d, t) { a.tone(d, { wave: 'square', freq: 220, freqEnd: 180, t, dur: 0.05, vol: 0.035, release: 0.03 }); },
    rockWhoosh(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.22, vol: 0.07, type: 'bandpass', freq: 500, freqEnd: 1500, Q: 1.1, attack: 0.04, release: 0.1 });
    },
    manaBoom(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 140, freqEnd: 40, slideTime: 0.3, t, dur: 0.3, vol: 0.18, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.14, type: 'lowpass', freq: 1800, freqEnd: 300, release: 0.2 });
      a.tone(d, { wave: 'triangle', freq: 900, freqEnd: 200, slideTime: 0.25, t, dur: 0.25, vol: 0.05, release: 0.08 });
    },
    // ---- the Deeper Ends' monsters (js/game/enemies-deep.js) ----
    // dark slimes: a thick, low squelch; the big one bursts and splits in two
    darkSlimeHurt(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 260, freqEnd: 120, t, dur: 0.1, vol: 0.09, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.07, vol: 0.06, type: 'lowpass', freq: 500, release: 0.06 });
    },
    darkSlimeSplit(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 140, freqEnd: 420, slideTime: 0.12, t, dur: 0.12, vol: 0.1, release: 0.05 });
      a.tone(d, { wave: 'sine', freq: 200, freqEnd: 560, slideTime: 0.1, t: t + 0.08, dur: 0.1, vol: 0.08, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.16, vol: 0.08, type: 'lowpass', freq: 900, freqEnd: 300, release: 0.1 });
    },
    // vampires: a hiss, the snap of a bite, a gulp as it drinks, a shriek, a swarm of wings
    vampireHiss(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.06, type: 'highpass', freq: 3800, attack: 0.04, release: 0.15 });
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.03, type: 'bandpass', freq: 6000, Q: 2, attack: 0.05, release: 0.12 });
    },
    vampireBite(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.04, vol: 0.1, type: 'highpass', freq: 2600, release: 0.03 });
      a.tone(d, { wave: 'square', freq: 1100, freqEnd: 700, t, dur: 0.035, vol: 0.04, release: 0.02 });
    },
    vampireDrain(a, d, t) {
      for (let i = 0; i < 2; i++) a.tone(d, { wave: 'sine', freq: 320 - i * 40, freqEnd: 140, slideTime: 0.12, t: t + i * 0.16, dur: 0.12, vol: 0.08, release: 0.06 });
      a.tone(d, { wave: 'triangle', freq: 660, freqEnd: 990, slideTime: 0.3, t: t + 0.1, dur: 0.3, vol: 0.025, attack: 0.05, release: 0.1 });
    },
    vampireHurt(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 1200, freqEnd: 700, t, dur: 0.1, vol: 0.03, release: 0.05, vibrato: 80, vibratoRate: 40, vibratoDelay: 0.01 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.04, type: 'highpass', freq: 4000, release: 0.05 });
    },
    vampireDie(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 1400, freqEnd: 180, slideTime: 0.7, t, dur: 0.7, vol: 0.04, release: 0.15, vibrato: 60, vibratoRate: 24 });
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.05, type: 'highpass', freq: 3000, freqEnd: 800, release: 0.2 });
    },
    batSwarm(a, d, t) {
      for (let i = 0; i < 7; i++) a.noiseBurst(d, { t: t + i * 0.045, dur: 0.03, vol: 0.05, type: 'bandpass', freq: rand(1400, 2600), Q: 2, release: 0.03, pan: rand(-0.4, 0.4) });
      a.tone(d, { wave: 'sine', freq: rand(2600, 3200), freqEnd: 2000, t: t + 0.05, dur: 0.06, vol: 0.015, release: 0.03 });
    },
    // zombies: a groan, a lunge, a wet thud, a long moan; falling down, and dragging itself back up
    zombieGroan(a, d, t) {
      const f = rand(92, 118);
      a.tone(d, { wave: 'sawtooth', freq: f, freqEnd: f * 0.78, slideTime: 0.8, t, dur: 0.8, vol: 0.05, attack: 0.15, release: 0.25, vibrato: 4, vibratoRate: 6 });
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.02, type: 'bandpass', freq: 500, Q: 2.5, attack: 0.2, release: 0.2 });
    },
    zombieGrab(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 160, freqEnd: 110, t, dur: 0.18, vol: 0.06, release: 0.06 });
      a.noiseBurst(d, { t, dur: 0.12, vol: 0.06, type: 'bandpass', freq: 1200, freqEnd: 500, Q: 1.2, release: 0.06 });
    },
    zombieHurt(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.08, type: 'lowpass', freq: 700, release: 0.05 });
      a.tone(d, { wave: 'sawtooth', freq: 140, freqEnd: 100, t, dur: 0.12, vol: 0.05, release: 0.05 });
    },
    zombieDie(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 130, freqEnd: 55, slideTime: 1.0, t, dur: 1.0, vol: 0.06, attack: 0.05, release: 0.3, vibrato: 5, vibratoRate: 5 });
      a.noiseBurst(d, { t: t + 0.3, dur: 0.2, vol: 0.1, type: 'lowpass', freq: 500, release: 0.15 });
    },
    zombieFall(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 110, freqEnd: 45, t, dur: 0.2, vol: 0.16, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.15, vol: 0.1, type: 'lowpass', freq: 600, release: 0.12 });
    },
    zombieRise(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 120, slideTime: 0.7, t, dur: 0.7, vol: 0.06, attack: 0.1, release: 0.2, vibrato: 3, vibratoRate: 7 });
      for (let i = 0; i < 3; i++) a.noiseBurst(d, { t: t + 0.1 + i * 0.18, dur: 0.06, vol: 0.05, type: 'highpass', freq: 2200, release: 0.04 });   // bones cracking
    },
    // dark deepers: a rumble under the floor, the ground bursting open, a slurp as it sinks, a gurgling screech
    deeperRumble(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 48, freqEnd: 62, slideTime: 0.7, t, dur: 0.7, vol: 0.16, attack: 0.15, release: 0.1, vibrato: 4, vibratoRate: 12 });
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.06, type: 'lowpass', freq: 220, freqEnd: 500, attack: 0.2, release: 0.1 });
    },
    deeperBurst(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.28, vol: 0.16, type: 'lowpass', freq: 1800, freqEnd: 300, release: 0.15 });
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 40, t, dur: 0.25, vol: 0.16, release: 0.1 });
      a.tone(d, { wave: 'sawtooth', freq: 300, freqEnd: 700, slideTime: 0.15, t: t + 0.05, dur: 0.15, vol: 0.03, release: 0.06 });
    },
    deeperSink(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 420, freqEnd: 90, slideTime: 0.4, t, dur: 0.4, vol: 0.07, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.06, type: 'lowpass', freq: 900, freqEnd: 200, release: 0.12 });
    },
    deeperHurt(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 360, freqEnd: 220, t, dur: 0.12, vol: 0.05, release: 0.05, vibrato: 50, vibratoRate: 35, vibratoDelay: 0.01 });
      a.noiseBurst(d, { t, dur: 0.07, vol: 0.06, type: 'lowpass', freq: 800, release: 0.05 });
    },
    deeperDie(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 420, freqEnd: 60, slideTime: 0.8, t, dur: 0.8, vol: 0.05, release: 0.2, vibrato: 40, vibratoRate: 20 });
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.1, type: 'lowpass', freq: 1200, freqEnd: 150, release: 0.25 });
    },
    // the pool in the basin: jumping in, and wading through
    waterSplash(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.22, vol: 0.1, type: 'bandpass', freq: 1300, freqEnd: 600, Q: 0.9, release: 0.16 });
      a.tone(d, { wave: 'sine', freq: 500, freqEnd: 1100, slideTime: 0.08, t, dur: 0.08, vol: 0.05, release: 0.05 });
    },
    waterWade(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.1, vol: 0.035, type: 'bandpass', freq: rand(800, 1200), Q: 1.1, release: 0.08 });
      a.tone(d, { wave: 'sine', freq: rand(700, 900), freqEnd: rand(1000, 1300), t, dur: 0.04, vol: 0.015, release: 0.03 });
    },
    // ---- the Trial, the dark corridor, the bones, the abyss ----
    trialHorn(a, d, t) {      // a great horn in the dark: the trial begins
      a.tone(d, { wave: 'sawtooth', freq: 73, freqEnd: 70, t, dur: 1.4, vol: 0.06, attack: 0.25, release: 0.5, vibrato: 1.5, vibratoRate: 4 });
      a.tone(d, { wave: 'sawtooth', freq: 110, freqEnd: 104, t: t + 0.05, dur: 1.3, vol: 0.04, attack: 0.3, release: 0.5, vibrato: 2, vibratoRate: 4.5 });
      a.tone(d, { wave: 'sine', freq: 36.7, t, dur: 1.5, vol: 0.12, attack: 0.2, release: 0.6 });
    },
    trialWave(a, d, t) {      // a deep gong: here they come
      a.tone(d, { wave: 'sine', freq: 98, freqEnd: 92, t, dur: 0.05, vol: 0.16, attack: 0.002, release: 1.4 });
      a.tone(d, { wave: 'sine', freq: 263, t, dur: 0.05, vol: 0.05, attack: 0.002, release: 1.0 });
      a.tone(d, { wave: 'sine', freq: 415, t, dur: 0.05, vol: 0.03, attack: 0.002, release: 0.8 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.05, type: 'lowpass', freq: 800, release: 0.1 });
    },
    portalOpen(a, d, t) {     // a purple vortex tears open...
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.05, type: 'bandpass', freq: 300, freqEnd: 1600, Q: 2, attack: 0.3, release: 0.15 });
      a.tone(d, { wave: 'sine', freq: 140, freqEnd: 280, slideTime: 0.6, t, dur: 0.6, vol: 0.04, attack: 0.2, release: 0.1, vibrato: 12, vibratoRate: 14 });
    },
    portalPop(a, d, t) {      // ...and something steps out of it
      a.tone(d, { wave: 'sine', freq: 240, freqEnd: 70, slideTime: 0.18, t, dur: 0.18, vol: 0.12, release: 0.08 });
      a.noiseBurst(d, { t, dur: 0.12, vol: 0.07, type: 'lowpass', freq: 1500, freqEnd: 300, release: 0.1 });
    },
    runeLight(a, d, t) {      // a rune on the great door lights up
      [1318.5, 1975.5, 2637].forEach((f, i) => a.tone(d, { wave: i ? 'sine' : 'triangle', freq: f, t: t + i * 0.06, dur: 0.02, vol: 0.05 / (i + 1), attack: 0.002, release: 0.9 }));
      a.tone(d, { wave: 'sine', freq: 110, t, dur: 0.4, vol: 0.06, attack: 0.01, release: 0.4 });
    },
    doorGrind(a, d, t) {      // the great door grinds up into the rock
      a.noiseBurst(d, { t, dur: 2.6, vol: 0.1, type: 'lowpass', freq: 260, freqEnd: 420, attack: 0.3, release: 0.4 });
      a.noiseBurst(d, { t, dur: 2.5, vol: 0.03, type: 'bandpass', freq: 1200, Q: 3, attack: 0.3, release: 0.3 });
      a.tone(d, { wave: 'sawtooth', freq: 41, freqEnd: 46, slideTime: 2.5, t, dur: 2.5, vol: 0.05, attack: 0.3, release: 0.4, vibrato: 3, vibratoRate: 9 });
    },
    doorBoom(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 80, freqEnd: 38, t, dur: 0.35, vol: 0.2, release: 0.25 });
      a.noiseBurst(d, { t, dur: 0.25, vol: 0.1, type: 'lowpass', freq: 600, release: 0.2 });
    },
    torchGrab(a, d, t) {      // the torch comes off the wall: a whoosh of flame
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.08, type: 'bandpass', freq: 500, freqEnd: 1800, Q: 0.8, attack: 0.02, release: 0.2 });
      for (let i = 0; i < 4; i++) a.noiseBurst(d, { t: t + 0.1 + i * 0.07, dur: 0.01, vol: 0.05, type: 'highpass', freq: 3000, release: 0.02 });
      a.tone(d, { wave: 'square', freq: 220, freqEnd: 330, t, dur: 0.06, vol: 0.02, release: 0.04 });
    },
    boneStep(a, d, t) {       // walking on skulls. crunch. clack.
      const f = rand(1800, 3200);
      a.noiseBurst(d, { t, dur: 0.015, vol: 0.06, type: 'bandpass', freq: f, Q: 3, release: 0.02 });
      a.noiseBurst(d, { t: t + rand(0.02, 0.05), dur: 0.012, vol: 0.04, type: 'bandpass', freq: f * 0.7, Q: 3, release: 0.02 });
      a.tone(d, { wave: 'square', freq: rand(500, 800), freqEnd: rand(300, 400), t, dur: 0.02, vol: 0.015, release: 0.015 });
    },
    skullRattle(a, d, t) {    // every skull in the corridor starts to rattle
      for (let i = 0; i < 26; i++) a.noiseBurst(d, { t: t + i * 0.06 + rand(0, 0.04), dur: 0.012, vol: 0.05, type: 'bandpass', freq: rand(1500, 3500), Q: 3, release: 0.02, pan: rand(-0.5, 0.5) });
      a.tone(d, { wave: 'sine', freq: 50, freqEnd: 40, t, dur: 1.6, vol: 0.1, attack: 0.3, release: 0.3, vibrato: 4, vibratoRate: 10 });
    },
    boneCollapse(a, d, t) {   // ...and down they all go
      a.noiseBurst(d, { t, dur: 0.9, vol: 0.16, type: 'lowpass', freq: 1400, freqEnd: 200, release: 0.6 });
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 30, slideTime: 0.8, t, dur: 0.8, vol: 0.2, release: 0.4 });
      for (let i = 0; i < 30; i++) a.noiseBurst(d, { t: t + rand(0, 1.2), dur: 0.012, vol: 0.05, type: 'bandpass', freq: rand(1500, 3800), Q: 3, release: 0.02, pan: rand(-0.6, 0.6) });
    },
    lightsOn(a, d, t) {       // CLUNK: a great purple light comes on
      a.tone(d, { wave: 'sine', freq: 95, freqEnd: 42, t, dur: 0.22, vol: 0.2, release: 0.15 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.12, type: 'lowpass', freq: 1800, release: 0.08 });
      a.tone(d, { wave: 'sawtooth', freq: 55, freqEnd: 110, slideTime: 0.35, t: t + 0.03, dur: 0.6, vol: 0.03, attack: 0.05, release: 0.4, vibrato: 3, vibratoRate: 30 });
    },
    slimeWhistle(a, d, t) {   // something falling from very high up (a slide whistle, obviously)
      a.tone(d, { wave: 'sine', freq: 1900, freqEnd: 380, slideTime: 1.1, t, dur: 1.1, vol: 0.05, attack: 0.05, release: 0.08, vibrato: 18, vibratoRate: 7 });
    },
    lavaBubble(a, d, t) {     // the black lava, far below: blorp
      a.tone(d, { wave: 'sine', freq: rand(60, 90), freqEnd: rand(110, 150), slideTime: 0.12, t, dur: 0.14, vol: 0.05, attack: 0.02, release: 0.1 });
    },
    // ---- the trial, when you carry Chaos: the rift's monsters (js/game/enemies-rift.js) ----
    trialWaveChaos(a, d, t) { // the gong, but wrong: it rings out, then something sucks it back in, glittering
      a.tone(d, { wave: 'sine', freq: 98, freqEnd: 92, t, dur: 0.05, vol: 0.16, attack: 0.002, release: 1.2 });
      a.tone(d, { wave: 'sine', freq: 277, t, dur: 0.05, vol: 0.05, attack: 0.002, release: 0.9 });
      a.tone(d, { wave: 'sine', freq: 392, t, dur: 0.05, vol: 0.035, attack: 0.002, release: 0.8 });   // (a tritone over the gong)
      a.noiseBurst(d, { t: t + 0.2, dur: 0.7, vol: 0.06, type: 'highpass', freq: 3000, attack: 0.65, release: 0.03 });   // a cymbal, backwards
      for (let i = 0; i < 8; i++) a.tone(d, { wave: 'triangle', freq: [1568, 1865, 2093, 2489, 2794, 3136, 3729, 4186][i], t: t + 0.25 + i * 0.07, dur: 0.02, vol: 0.02, attack: 0.002, release: 0.25 });
    },
    // shard slimes: glassy plinks and clinks, a crash of glass
    shardHop(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 300, freqEnd: 640, slideTime: 0.08, t, dur: 0.08, vol: 0.05, release: 0.05 });
      a.tone(d, { wave: 'triangle', freq: 2637, t, dur: 0.01, vol: 0.02, attack: 0.002, release: 0.12 });
    },
    shardBurst(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 150, freqEnd: 60, t, dur: 0.12, vol: 0.14, release: 0.08 });
      for (let i = 0; i < 6; i++) a.tone(d, { wave: 'triangle', freq: rand(2200, 4200), t: t + i * 0.025, dur: 0.01, vol: 0.03, attack: 0.001, release: 0.15 });
      a.noiseBurst(d, { t, dur: 0.1, vol: 0.07, type: 'highpass', freq: 4000, release: 0.08 });
    },
    shardTink(a, d, t) { a.tone(d, { wave: 'triangle', freq: rand(2600, 3600), t, dur: 0.01, vol: 0.03, attack: 0.001, release: 0.12 }); a.noiseBurst(d, { t, dur: 0.03, vol: 0.03, type: 'highpass', freq: 5000, release: 0.03 }); },
    shardHurt(a, d, t) {
      a.tone(d, { wave: 'triangle', freq: rand(1800, 2400), t, dur: 0.015, vol: 0.05, attack: 0.001, release: 0.18 });
      a.tone(d, { wave: 'sine', freq: 420, freqEnd: 200, t, dur: 0.08, vol: 0.06, release: 0.05 });
    },
    shardDie(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.12, type: 'highpass', freq: 2800, release: 0.25 });
      for (let i = 0; i < 12; i++) a.tone(d, { wave: 'triangle', freq: rand(1800, 5200), t: t + rand(0, 0.35), dur: 0.01, vol: 0.03, attack: 0.001, release: 0.2, pan: rand(-0.5, 0.5) });
      a.tone(d, { wave: 'sine', freq: 300, freqEnd: 80, slideTime: 0.3, t, dur: 0.3, vol: 0.08, release: 0.1 });
    },
    shardSplit(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 520, freqEnd: 1300, slideTime: 0.1, t, dur: 0.1, vol: 0.05, release: 0.05 });
      a.tone(d, { wave: 'sine', freq: 700, freqEnd: 1700, slideTime: 0.08, t: t + 0.07, dur: 0.08, vol: 0.04, release: 0.05 });
    },
    // rift wraiths: a dry hiss, the static of something coming apart, a RIP in the air, quick slashes
    wraithHiss(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.45, vol: 0.05, type: 'bandpass', freq: 5200, Q: 2, attack: 0.08, release: 0.2 });
      a.tone(d, { wave: 'sawtooth', freq: 120, freqEnd: 90, t, dur: 0.4, vol: 0.025, attack: 0.05, release: 0.2, vibrato: 10, vibratoRate: 23 });
    },
    wraithBlink(a, d, t) {
      for (let i = 0; i < 8; i++) a.noiseBurst(d, { t: t + i * 0.03, dur: 0.02, vol: 0.06, type: 'bandpass', freq: rand(800, 5000), Q: 4, release: 0.015 });
      a.tone(d, { wave: 'square', freq: 1400, freqEnd: 90, slideTime: 0.3, t, dur: 0.3, vol: 0.025, release: 0.05 });
    },
    riftTear(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.14, type: 'bandpass', freq: 600, freqEnd: 4200, Q: 1.2, attack: 0.005, release: 0.2 });
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 140, slideTime: 0.15, t, dur: 0.25, vol: 0.06, release: 0.15 });
      a.tone(d, { wave: 'sine', freq: 1975, freqEnd: 2637, t, dur: 0.15, vol: 0.02, release: 0.1 });
    },
    wraithSlash(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.1, vol: 0.12, type: 'bandpass', freq: 2400, freqEnd: 6000, Q: 1.8, attack: 0.005, release: 0.05 });
      a.tone(d, { wave: 'triangle', freq: 1800, freqEnd: 900, t, dur: 0.06, vol: 0.025, release: 0.03 });
    },
    wraithHurt(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 260, freqEnd: 170, t, dur: 0.1, vol: 0.04, release: 0.05, vibrato: 30, vibratoRate: 40 });
      for (let i = 0; i < 3; i++) a.noiseBurst(d, { t: t + i * 0.025, dur: 0.015, vol: 0.04, type: 'bandpass', freq: rand(1500, 4000), Q: 3, release: 0.01 });
    },
    wraithDie(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 300, freqEnd: 50, slideTime: 0.7, t, dur: 0.7, vol: 0.05, release: 0.15, vibrato: 20, vibratoRate: 30 });
      for (let i = 0; i < 14; i++) a.noiseBurst(d, { t: t + i * 0.04, dur: 0.02, vol: 0.05 * (1 - i / 14), type: 'bandpass', freq: rand(700, 5000), Q: 4, release: 0.015 });
    },
    // prism eyes: a rising whine as one takes aim, a click as it locks, a searing beam
    eyeAim(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 600, freqEnd: 1900, slideTime: 0.6, t, dur: 0.6, vol: 0.03, attack: 0.05, release: 0.05, vibrato: 20, vibratoRate: 14 });
      a.tone(d, { wave: 'triangle', freq: 1200, freqEnd: 3800, slideTime: 0.6, t, dur: 0.6, vol: 0.012, attack: 0.1, release: 0.05 });
    },
    eyeLock(a, d, t) {
      a.tone(d, { wave: 'square', freq: 2400, t, dur: 0.03, vol: 0.03, release: 0.02 });
      a.tone(d, { wave: 'square', freq: 3200, t: t + 0.05, dur: 0.03, vol: 0.03, release: 0.02 });
    },
    eyeBeam(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 880, freqEnd: 820, t, dur: 0.38, vol: 0.04, attack: 0.005, release: 0.12, vibrato: 30, vibratoRate: 50 });
      a.tone(d, { wave: 'square', freq: 1760, freqEnd: 1700, t, dur: 0.36, vol: 0.02, attack: 0.005, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.1, type: 'highpass', freq: 3500, attack: 0.005, release: 0.2 });
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 60, t, dur: 0.2, vol: 0.12, release: 0.1 });
    },
    eyeHurt(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 1300, freqEnd: 800, t, dur: 0.08, vol: 0.04, release: 0.05 });
      a.tone(d, { wave: 'triangle', freq: rand(2600, 3400), t, dur: 0.01, vol: 0.025, attack: 0.001, release: 0.12 });
    },
    eyeDie(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 1600, freqEnd: 200, slideTime: 0.5, t, dur: 0.5, vol: 0.04, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.09, type: 'highpass', freq: 2600, release: 0.2 });
      for (let i = 0; i < 8; i++) a.tone(d, { wave: 'triangle', freq: rand(2000, 5000), t: t + rand(0, 0.3), dur: 0.01, vol: 0.025, attack: 0.001, release: 0.18 });
    },
    // null knights: hollow armour. Clanks, a groan of metal, a shield like a church bell, a crash of iron
    knightAlert(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 62, freqEnd: 58, t, dur: 0.6, vol: 0.05, attack: 0.1, release: 0.3, vibrato: 3, vibratoRate: 8 });
      a.noiseBurst(d, { t, dur: 0.15, vol: 0.05, type: 'bandpass', freq: 1800, Q: 3, release: 0.1 });
    },
    knightStep(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 90, freqEnd: 50, t, dur: 0.07, vol: 0.1, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.03, vol: 0.05, type: 'bandpass', freq: rand(2000, 2600), Q: 4, release: 0.04 });
    },
    knightLift(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.05, type: 'bandpass', freq: 400, freqEnd: 1400, Q: 2, attack: 0.3, release: 0.1 });
      a.tone(d, { wave: 'sawtooth', freq: 80, freqEnd: 120, slideTime: 0.6, t, dur: 0.6, vol: 0.04, attack: 0.1, release: 0.1, vibrato: 5, vibratoRate: 12 });
    },
    knightSlam(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 36, t, dur: 0.5, vol: 0.3, release: 0.35 });
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.16, type: 'lowpass', freq: 1600, freqEnd: 200, release: 0.25 });
      for (const f of [523, 740, 1108]) a.tone(d, { wave: 'triangle', freq: f, t, dur: 0.02, vol: 0.03, attack: 0.002, release: 0.8 });
      for (let i = 0; i < 8; i++) a.tone(d, { wave: 'triangle', freq: rand(2400, 4400), t: t + 0.05 + i * 0.05, dur: 0.01, vol: 0.02, attack: 0.001, release: 0.15 });
    },
    knightBrace(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 55, t, dur: 0.4, vol: 0.05, attack: 0.05, release: 0.15, vibrato: 8, vibratoRate: 20 });
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.05, type: 'lowpass', freq: 500, attack: 0.1, release: 0.1 });
    },
    knightBash(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.12, type: 'bandpass', freq: 300, freqEnd: 1600, Q: 1, attack: 0.01, release: 0.2 });
      a.tone(d, { wave: 'sawtooth', freq: 110, freqEnd: 80, t, dur: 0.35, vol: 0.05, release: 0.15 });
    },
    knightWall(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 110, freqEnd: 34, t, dur: 0.5, vol: 0.28, release: 0.3 });
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.18, type: 'lowpass', freq: 2000, freqEnd: 200, release: 0.3 });
      for (const f of [311, 466, 698]) a.tone(d, { wave: 'triangle', freq: f, t, dur: 0.02, vol: 0.04, attack: 0.002, release: 0.9 });
    },
    knightBlock(a, d, t) {   // a hit bounces off the shield: a bell, and a ring of glass inside it
      for (const [f, v] of [[1046, 0.05], [1568, 0.03], [2637, 0.015]]) a.tone(d, { wave: 'triangle', freq: f * rand(0.98, 1.02), t, dur: 0.02, vol: v, attack: 0.002, release: 0.6 });
      a.noiseBurst(d, { t, dur: 0.04, vol: 0.08, type: 'highpass', freq: 3000, release: 0.04 });
    },
    knightHurt(a, d, t) {
      a.tone(d, { wave: 'triangle', freq: rand(400, 470), t, dur: 0.02, vol: 0.06, attack: 0.002, release: 0.3 });
      a.tone(d, { wave: 'sawtooth', freq: 90, freqEnd: 70, t, dur: 0.12, vol: 0.04, release: 0.06 });
    },
    knightDie(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.8, vol: 0.14, type: 'lowpass', freq: 2200, freqEnd: 300, release: 0.5 });
      for (let i = 0; i < 10; i++) a.tone(d, { wave: 'triangle', freq: rand(300, 1400), t: t + i * 0.07 + rand(0, 0.03), dur: 0.02, vol: 0.04, attack: 0.002, release: 0.3, pan: rand(-0.5, 0.5) });
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 30, slideTime: 1.0, t, dur: 1.0, vol: 0.05, release: 0.3, vibrato: 4, vibratoRate: 10 });
    },
    // ---- the Azure Zombie (js/game/boss-azure.js) and its finale (js/game/finale.js) ----
    azureEmerge(a, d, t) {    // the sigil's eye tears open into a portal... (a rush, two drones a semitone apart, a heartbeat from the other side, whispers)
      a.noiseBurst(d, { t, dur: 1.7, vol: 0.1, type: 'bandpass', freq: 160, freqEnd: 1600, Q: 1.6, attack: 1.2, release: 0.6 });
      a.tone(d, { wave: 'sawtooth', freq: 55, freqEnd: 82.4, slideTime: 1.7, t, dur: 1.7, vol: 0.07, attack: 0.6, release: 0.5, vibrato: 3, vibratoRate: 7 });
      a.tone(d, { wave: 'sawtooth', freq: 58.3, freqEnd: 87.3, slideTime: 1.7, t, dur: 1.7, vol: 0.05, attack: 0.6, release: 0.5, vibrato: 4, vibratoRate: 6 });
      for (let i = 0; i < 4; i++) a.tone(d, { wave: 'sine', freq: 48, freqEnd: 34, t: t + 0.2 + i * 0.4, dur: 0.15, vol: 0.18, release: 0.15 });
      a.noiseBurst(d, { t: t + 0.3, dur: 1.4, vol: 0.035, type: 'bandpass', freq: 2600, freqEnd: 1800, Q: 6, attack: 0.5, release: 0.6 });
    },
    azureGroan(a, d, t) {     // ...out drops a zombie. It groans. That's it.
      const f = rand(88, 100);
      a.tone(d, { wave: 'sawtooth', freq: f, freqEnd: f * 0.8, slideTime: 0.9, t, dur: 0.9, vol: 0.05, attack: 0.15, release: 0.3, vibrato: 4, vibratoRate: 6 });
    },
    azureIgnite(a, d, t) {    // its hands go up in blue fire: a WHOOMPH, its snarl, and dread climbing straight into the name (0.9 s later)
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.2, type: 'bandpass', freq: 250, freqEnd: 2800, Q: 0.9, attack: 0.03, release: 0.5 });
      a.tone(d, { wave: 'sine', freq: 70, freqEnd: 34, t, dur: 0.6, vol: 0.26, release: 0.3 });
      a.tone(d, { wave: 'sawtooth', freq: 82, freqEnd: 62, slideTime: 0.9, t, dur: 0.9, vol: 0.1, attack: 0.03, release: 0.3, vibrato: 16, vibratoRate: 30 });
      // two strings a semitone apart, sliding up an octave together
      a.tone(d, { wave: 'sawtooth', freq: 233, freqEnd: 466, slideTime: 0.8, t: t + 0.1, dur: 0.8, vol: 0.024, attack: 0.6, release: 0.04, vibrato: 6, vibratoRate: 7 });
      a.tone(d, { wave: 'sawtooth', freq: 247, freqEnd: 494, slideTime: 0.8, t: t + 0.1, dur: 0.8, vol: 0.024, attack: 0.6, release: 0.04, vibrato: 6, vibratoRate: 6 });
      a.noiseBurst(d, { t: t + 0.1, dur: 0.8, vol: 0.07, type: 'highpass', freq: 2500, attack: 0.78, release: 0.03 });   // (a cymbal, backwards)
      for (let i = 0; i < 26; i++) a.noiseBurst(d, { t: t + 0.08 + Math.random() * 0.9, dur: 0.01, vol: 0.05, type: 'bandpass', freq: rand(1800, 4200), Q: 3, release: 0.015 });
    },
    azureSting(a, d, t) {     // AZURE ZOMBIE: BRAAAM. Low, wrong (E against F, and the tritone), and very loud
      braam(a, d, t, [41.2, 82.41, 87.31, 116.54], { vol: 0.12, len: 2.6, open: 1800, close: 200, sag: 0.93 });
      a.tone(d, { wave: 'sine', freq: 62, freqEnd: 26, slideTime: 2.0, t, dur: 2.0, vol: 0.32, attack: 0.01, release: 0.8 });   // the sub drop
      a.noiseBurst(d, { t, dur: 1.2, vol: 0.2, type: 'lowpass', freq: 1400, freqEnd: 90, release: 1.0 });                     // the impact
      // a thin, high scream over the top: two notes a semitone apart, wavering
      a.tone(d, { wave: 'sine', freq: 1864.7, t: t + 0.05, dur: 1.8, vol: 0.018, attack: 0.25, release: 0.8, vibrato: 22, vibratoRate: 5.5 });
      a.tone(d, { wave: 'sine', freq: 1975.5, t: t + 0.05, dur: 1.8, vol: 0.016, attack: 0.25, release: 0.8, vibrato: 25, vibratoRate: 6.3 });
      // and under it all, the thing itself, growling
      a.tone(d, { wave: 'sawtooth', freq: 58, freqEnd: 46, slideTime: 2.2, t: t + 0.1, dur: 2.2, vol: 0.09, attack: 0.2, release: 0.6, vibrato: 9, vibratoRate: 31 });
      a.noiseBurst(d, { t: t + 0.1, dur: 2.0, vol: 0.07, type: 'bandpass', freq: 220, Q: 2.5, attack: 0.3, release: 1.6 });
    },
    bossBarDrop(a, d, t) {    // the health bar slams down into place: a heavy, dissonant iron CLANG
      a.tone(d, { wave: 'sine', freq: 95, freqEnd: 40, t, dur: 0.3, vol: 0.24, release: 0.2 });
      a.noiseBurst(d, { t, dur: 0.12, vol: 0.14, type: 'lowpass', freq: 1800, release: 0.12 });
      a.tone(d, { wave: 'triangle', freq: 311, t: t + 0.01, dur: 0.02, vol: 0.06, attack: 0.002, release: 0.9 });
      a.tone(d, { wave: 'triangle', freq: 330, t: t + 0.01, dur: 0.02, vol: 0.05, attack: 0.002, release: 0.8 });
      a.tone(d, { wave: 'square', freq: 155.6, t: t + 0.01, dur: 0.05, vol: 0.03, release: 0.4 });
    },
    azureRoar(a, d, t) {      // a big roar
      a.tone(d, { wave: 'sawtooth', freq: 120, freqEnd: 70, slideTime: 1.3, t, dur: 1.3, vol: 0.13, attack: 0.08, release: 0.4, vibrato: 9, vibratoRate: 22 });
      a.tone(d, { wave: 'square', freq: 180, freqEnd: 95, slideTime: 1.2, t, dur: 1.2, vol: 0.05, attack: 0.1, release: 0.4, vibrato: 12, vibratoRate: 30 });
      a.noiseBurst(d, { t, dur: 1.2, vol: 0.14, type: 'bandpass', freq: 700, freqEnd: 300, Q: 0.8, attack: 0.1, release: 0.5 });
    },
    azureClaw(a, d, t) {      // a swipe of blue fire
      a.noiseBurst(d, { t, dur: 0.14, vol: 0.12, type: 'bandpass', freq: 900, freqEnd: 3200, Q: 1.2, attack: 0.01, release: 0.08 });
      for (let i = 0; i < 5; i++) a.noiseBurst(d, { t: t + i * 0.02, dur: 0.01, vol: 0.05, type: 'highpass', freq: 3000, release: 0.015 });
    },
    azureLeap(a, d, t) { a.noiseBurst(d, { t, dur: 0.3, vol: 0.08, type: 'bandpass', freq: 400, freqEnd: 1600, Q: 1, attack: 0.05, release: 0.15 }); },
    azureSlam(a, d, t) {      // it lands: the floor takes it badly
      a.tone(d, { wave: 'sine', freq: 110, freqEnd: 38, t, dur: 0.45, vol: 0.26, release: 0.3 });
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.18, type: 'lowpass', freq: 1200, freqEnd: 200, release: 0.3 });
      for (let i = 0; i < 12; i++) a.noiseBurst(d, { t: t + Math.random() * 0.4, dur: 0.01, vol: 0.05, type: 'bandpass', freq: rand(1800, 3600), Q: 3, release: 0.015 });
    },
    azureFireball(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.25, vol: 0.1, type: 'bandpass', freq: 500, freqEnd: 2200, Q: 1, attack: 0.02, release: 0.12 });
      a.tone(d, { wave: 'triangle', freq: 300, freqEnd: 600, t, dur: 0.15, vol: 0.04, release: 0.08 });
    },
    azureBurst(a, d, t) {     // a blue fireball going off
      a.noiseBurst(d, { t, dur: 0.18, vol: 0.12, type: 'lowpass', freq: 2000, freqEnd: 400, release: 0.12 });
      a.tone(d, { wave: 'sine', freq: 200, freqEnd: 70, t, dur: 0.15, vol: 0.1, release: 0.08 });
    },
    azureHurt(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 150, freqEnd: 110, t, dur: 0.12, vol: 0.05, release: 0.05 });
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.06, type: 'lowpass', freq: 700, release: 0.05 });
    },
    azureSummon(a, d, t) {    // up out of the floor, in blue fire: little ones
      a.tone(d, { wave: 'sawtooth', freq: 62, freqEnd: 124, slideTime: 1.0, t, dur: 1.0, vol: 0.07, attack: 0.3, release: 0.3, vibrato: 4, vibratoRate: 8 });
      a.noiseBurst(d, { t, dur: 1.0, vol: 0.08, type: 'bandpass', freq: 250, freqEnd: 1800, Q: 1.3, attack: 0.4, release: 0.3 });
    },
    azureInhale(a, d, t) {    // it draws breath: a long, rattling, rising hiss
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.1, type: 'bandpass', freq: 400, freqEnd: 2400, Q: 1.4, attack: 0.5, release: 0.08 });
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 95, slideTime: 0.6, t, dur: 0.6, vol: 0.05, attack: 0.4, release: 0.05, vibrato: 10, vibratoRate: 26 });
    },
    azureBreath(a, d, t) {    // ...and a roaring stream of blue fire
      for (let i = 0; i < 5; i++) a.noiseBurst(d, { t: t + i * 0.24, dur: 0.3, vol: 0.13, type: 'lowpass', freq: 1100 + (i % 2) * 300, Q: 0.7, attack: 0.04, release: 0.4 });
      a.noiseBurst(d, { t, dur: 1.2, vol: 0.07, type: 'bandpass', freq: 2400, freqEnd: 900, Q: 0.8, attack: 0.05, release: 1.2 });
      a.tone(d, { wave: 'sawtooth', freq: 62, t, dur: 1.2, vol: 0.05, attack: 0.05, release: 0.3, vibrato: 8, vibratoRate: 24 });
    },
    azureSnarl(a, d, t) {     // a low, wet snarl (it's about to do something)
      a.tone(d, { wave: 'sawtooth', freq: 95, freqEnd: 75, slideTime: 0.55, t, dur: 0.55, vol: 0.09, attack: 0.04, release: 0.2, vibrato: 14, vibratoRate: 32 });
      a.noiseBurst(d, { t, dur: 0.5, vol: 0.08, type: 'bandpass', freq: 500, Q: 1.2, attack: 0.04, release: 0.4 });
    },
    azureCharge(a, d, t) {    // and it's off
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.12, type: 'bandpass', freq: 300, freqEnd: 1800, Q: 1, attack: 0.02, release: 0.25 });
      a.tone(d, { wave: 'sawtooth', freq: 140, freqEnd: 90, t, dur: 0.5, vol: 0.07, attack: 0.02, release: 0.2, vibrato: 12, vibratoRate: 28 });
    },
    azureStomp(a, d, t) {     // its feet, pounding the floor flat out
      a.tone(d, { wave: 'sine', freq: 80, freqEnd: 40, t, dur: 0.08, vol: 0.14, release: 0.06 });
      a.noiseBurst(d, { t, dur: 0.05, vol: 0.06, type: 'lowpass', freq: 600, release: 0.05 });
    },
    azureWallHit(a, d, t) {   // WHAM. (a bit of the wall comes down, and it's seeing stars)
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 32, t, dur: 0.6, vol: 0.32, release: 0.4 });
      a.noiseBurst(d, { t, dur: 0.5, vol: 0.24, type: 'lowpass', freq: 2200, freqEnd: 180, release: 0.4 });
      for (let i = 0; i < 10; i++) a.noiseBurst(d, { t: t + 0.12 + Math.random() * 0.6, dur: 0.02, vol: 0.05, type: 'bandpass', freq: rand(400, 1400), Q: 2, release: 0.04 });
      a.tone(d, { wave: 'triangle', freq: 620, freqEnd: 300, t: t + 0.25, dur: 0.6, vol: 0.03, release: 0.3, vibrato: 30, vibratoRate: 9 });
    },
    azureSkid(a, d, t) { a.noiseBurst(d, { t, dur: 0.4, vol: 0.09, type: 'bandpass', freq: 1400, freqEnd: 500, Q: 1.5, attack: 0.01, release: 0.3 }); },
    azureKindle(a, d, t) {    // fire gathering in its hand
      a.noiseBurst(d, { t, dur: 0.45, vol: 0.08, type: 'bandpass', freq: 600, freqEnd: 2600, Q: 1.6, attack: 0.35, release: 0.08 });
      a.tone(d, { wave: 'triangle', freq: 180, freqEnd: 420, slideTime: 0.45, t, dur: 0.45, vol: 0.04, attack: 0.3, release: 0.05 });
    },
    azureGeyser(a, d, t) {    // blue fire bursting up out of the floor
      a.noiseBurst(d, { t, dur: 0.45, vol: 0.14, type: 'bandpass', freq: 250, freqEnd: 3000, Q: 0.9, attack: 0.01, release: 0.35 });
      a.tone(d, { wave: 'sine', freq: 70, freqEnd: 140, t, dur: 0.2, vol: 0.14, release: 0.15 });
    },
    azureMeteor(a, d, t) {    // something coming down out of the dark, fast, and burning
      a.tone(d, { wave: 'sawtooth', freq: 1400, freqEnd: 300, slideTime: 0.7, t, dur: 0.7, vol: 0.025, attack: 0.05, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.08, type: 'bandpass', freq: 3000, freqEnd: 600, Q: 1.2, attack: 0.3, release: 0.1 });
    },
    azureHowl(a, d, t) {      // it howls at the ceiling (two voices, a semitone apart)
      a.tone(d, { wave: 'sawtooth', freq: 110, freqEnd: 180, slideTime: 0.5, t, dur: 1.4, vol: 0.12, attack: 0.1, release: 0.5, vibrato: 10, vibratoRate: 20 });
      a.tone(d, { wave: 'sawtooth', freq: 116.5, freqEnd: 190, slideTime: 0.5, t, dur: 1.4, vol: 0.08, attack: 0.1, release: 0.5, vibrato: 12, vibratoRate: 24 });
      a.noiseBurst(d, { t, dur: 1.4, vol: 0.12, type: 'bandpass', freq: 900, freqEnd: 400, Q: 0.8, attack: 0.15, release: 0.8 });
    },
    // (its Chaos moves) RIFT POUNCE: static as it comes apart... then it rips out of the air, snarling
    azureRiftOut(a, d, t) {
      for (let i = 0; i < 12; i++) a.noiseBurst(d, { t: t + i * 0.035, dur: 0.02, vol: 0.07, type: 'bandpass', freq: rand(600, 5200), Q: 4, release: 0.015 });
      a.tone(d, { wave: 'sawtooth', freq: 95, freqEnd: 60, slideTime: 0.45, t, dur: 0.45, vol: 0.07, attack: 0.02, release: 0.15, vibrato: 14, vibratoRate: 32 });
      a.tone(d, { wave: 'square', freq: 1600, freqEnd: 80, slideTime: 0.45, t, dur: 0.45, vol: 0.02, release: 0.05 });
    },
    azureRiftPounce(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.16, type: 'bandpass', freq: 400, freqEnd: 3600, Q: 1, attack: 0.005, release: 0.2 });
      a.tone(d, { wave: 'sawtooth', freq: 150, freqEnd: 80, slideTime: 0.4, t, dur: 0.4, vol: 0.1, attack: 0.01, release: 0.2, vibrato: 16, vibratoRate: 30 });
      a.tone(d, { wave: 'sine', freq: 2349, freqEnd: 1568, t, dur: 0.2, vol: 0.02, release: 0.1 });
    },
    // MAELSTROM: fire gathering round its feet, then a roaring whirlwind (and its gusts as it spins)
    azureMaelWind(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.55, vol: 0.1, type: 'bandpass', freq: 200, freqEnd: 1400, Q: 1.4, attack: 0.4, release: 0.08 });
      a.tone(d, { wave: 'sawtooth', freq: 60, freqEnd: 90, slideTime: 0.55, t, dur: 0.55, vol: 0.06, attack: 0.3, release: 0.05, vibrato: 6, vibratoRate: 18 });
    },
    azureMaelstrom(a, d, t) {
      a.noiseBurst(d, { t, dur: 2.4, vol: 0.12, type: 'bandpass', freq: 500, freqEnd: 900, Q: 0.9, attack: 0.15, release: 0.4 });
      a.noiseBurst(d, { t, dur: 2.4, vol: 0.05, type: 'highpass', freq: 3000, attack: 0.3, release: 0.4 });
      a.tone(d, { wave: 'sawtooth', freq: 55, t, dur: 2.4, vol: 0.06, attack: 0.15, release: 0.4, vibrato: 6, vibratoRate: 9 });
    },
    azureMaelLoop(a, d, t) { a.noiseBurst(d, { t, dur: 0.25, vol: 0.08, type: 'bandpass', freq: rand(700, 1300), freqEnd: rand(300, 600), Q: 1.4, attack: 0.03, release: 0.15, pan: rand(-0.6, 0.6) }); },
    // SUPERNOVA: a rising, swelling roar of fire (and the air rushing into it), a whoosh down... and the biggest boom in the abyss
    azureNovaCharge(a, d, t) {
      a.noiseBurst(d, { t, dur: 1.9, vol: 0.14, type: 'bandpass', freq: 200, freqEnd: 2600, Q: 1.1, attack: 1.6, release: 0.1 });
      a.tone(d, { wave: 'sawtooth', freq: 41, freqEnd: 82, slideTime: 1.9, t, dur: 1.9, vol: 0.08, attack: 0.6, release: 0.1, vibrato: 3, vibratoRate: 7 });
      a.tone(d, { wave: 'sawtooth', freq: 43.6, freqEnd: 87, slideTime: 1.9, t, dur: 1.9, vol: 0.06, attack: 0.6, release: 0.1, vibrato: 4, vibratoRate: 6 });
      a.tone(d, { wave: 'sine', freq: 660, freqEnd: 1980, slideTime: 1.9, t, dur: 1.9, vol: 0.02, attack: 1.0, release: 0.05 });
      for (let i = 0; i < 6; i++) a.tone(d, { wave: 'sine', freq: 50, freqEnd: 36, t: t + i * 0.32, dur: 0.14, vol: 0.14 + i * 0.02, release: 0.12 });   // a heartbeat, faster and harder
    },
    azureNovaThrow(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.14, type: 'bandpass', freq: 3000, freqEnd: 300, Q: 0.9, attack: 0.02, release: 0.1 });
      a.tone(d, { wave: 'sawtooth', freq: 180, freqEnd: 60, slideTime: 0.3, t, dur: 0.3, vol: 0.08, release: 0.1 });
    },
    // ---- its end, when you carry Chaos: UNMAKE (js/game/finale.js F.chaos) ----
    unmakeCut(a, d, t) {      // CUT to you: a deep thump, and then near-silence... a thin ringing, like your ears after a blast
      a.tone(d, { wave: 'sine', freq: 64, freqEnd: 30, t, dur: 0.6, vol: 0.3, release: 0.4 });
      a.noiseBurst(d, { t, dur: 0.15, vol: 0.08, type: 'lowpass', freq: 700, release: 0.2 });
      a.tone(d, { wave: 'sine', freq: 3520, t: t + 0.1, dur: 1.5, vol: 0.006, attack: 0.3, release: 0.3 });
      a.tone(d, { wave: 'sine', freq: 3535, t: t + 0.1, dur: 1.5, vol: 0.005, attack: 0.3, release: 0.3 });
    },
    unmakeEyes(a, d, t) {     // your eyes light up: a glassy shimmer of every note at once, and a low hit
      [1046.5, 1318.5, 1568, 1975.5, 2349, 2793].forEach((f, i) => a.tone(d, { wave: i % 2 ? 'sine' : 'triangle', freq: f, t: t + i * 0.012, dur: 0.02, vol: 0.03, attack: 0.002, release: 1.1 }));
      a.tone(d, { wave: 'sine', freq: 82, freqEnd: 41, t, dur: 0.5, vol: 0.22, release: 0.3 });
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.03, type: 'highpass', freq: 6000, attack: 0.01, release: 0.5 });
    },
    unmakeZoom(a, d, t) {     // CUT, in on your eyes: a sharp rush of air
      a.noiseBurst(d, { t, dur: 0.18, vol: 0.08, type: 'bandpass', freq: 600, freqEnd: 4000, Q: 1, attack: 0.005, release: 0.08 });
      a.tone(d, { wave: 'sine', freq: 50, t, dur: 0.3, vol: 0.18, release: 0.2 });
    },
    unmakeWhite(a, d, t) {    // CUT back: it's gone white. A cymbal sucked backwards into a single bright TING
      a.noiseBurst(d, { t: t - 0.002, dur: 0.05, vol: 0.12, type: 'highpass', freq: 3000, release: 0.05 });
      for (const [f, v] of [[2093, 0.05], [3136, 0.03], [4186, 0.02]]) a.tone(d, { wave: 'triangle', freq: f, t, dur: 0.02, vol: v, attack: 0.002, release: 1.6 });
      a.tone(d, { wave: 'sine', freq: 55, freqEnd: 40, t, dur: 1.2, vol: 0.16, attack: 0.01, release: 0.8 });
    },
    unmakeSeize(a, d, t) {    // its body jerks: chest out, arms flung wide (a crack, a choked groan)
      a.noiseBurst(d, { t, dur: 0.05, vol: 0.12, type: 'bandpass', freq: 1800, Q: 2, release: 0.04 });
      a.tone(d, { wave: 'sawtooth', freq: 120, freqEnd: 150, slideTime: 0.3, t: t + 0.03, dur: 0.4, vol: 0.06, attack: 0.02, release: 0.2, vibrato: 12, vibratoRate: 28 });
    },
    unmakeSpark(a, d, t) {    // a light opens in its chest: a pure, high note
      a.tone(d, { wave: 'sine', freq: 2637, t, dur: 0.02, vol: 0.05, attack: 0.002, release: 1.4 });
      a.tone(d, { wave: 'sine', freq: 3951, t: t + 0.03, dur: 0.02, vol: 0.025, attack: 0.002, release: 1.0 });
    },
    unmakeSwell(a, d, t) {    // ...and swells: a chord of every colour rising, a roar of light under it, faster and faster (1.6 s)
      const len = 1.6;
      [261.6, 329.6, 392, 466.2, 587.3].forEach((f, i) => a.tone(d, { wave: i % 2 ? 'sawtooth' : 'triangle', freq: f, freqEnd: f * 2, slideTime: len, t, dur: len, vol: 0.012 + i * 0.002, attack: len * 0.85, release: 0.02, vibrato: f * 0.01, vibratoRate: 6 + i * 2 }));
      a.noiseBurst(d, { t, dur: len, vol: 0.12, type: 'bandpass', freq: 300, freqEnd: 5000, Q: 0.9, attack: len * 0.95, release: 0.02 });
      a.tone(d, { wave: 'sine', freq: 40, freqEnd: 80, slideTime: len, t, dur: len, vol: 0.14, attack: len * 0.6, release: 0.02 });
      for (let i = 0; i < 10; i++) a.tone(d, { wave: 'sine', freq: 52, freqEnd: 38, t: t + len * (1 - Math.pow(0.78, i + 1)) * 1.05, dur: 0.1, vol: 0.12 + i * 0.012, release: 0.08 });   // heartbeats, closer and closer
    },
    unmakeBoom(a, d, t) {     // BOOM. Nothing but dust (a blast, then a long, soft hiss of it falling)
      braam(a, d, t, [41.2, 55, 82.41, 110], { vol: 0.11, len: 2.2, open: 3200, close: 150, sag: 0.88 });
      a.tone(d, { wave: 'sine', freq: 110, freqEnd: 20, slideTime: 1.8, t, dur: 1.8, vol: 0.42, release: 1.0 });
      a.noiseBurst(d, { t, dur: 0.12, vol: 0.26, type: 'highpass', freq: 2200, release: 0.15 });
      a.noiseBurst(d, { t, dur: 1.4, vol: 0.3, type: 'lowpass', freq: 4000, freqEnd: 120, release: 1.2 });
      a.noiseBurst(d, { t: t + 0.5, dur: 2.4, vol: 0.05, type: 'highpass', freq: 3500, attack: 0.3, release: 1.6 });   // the dust, coming down
      [2093, 2637, 3136].forEach((f, i) => a.tone(d, { wave: 'triangle', freq: f, t: t + 0.02 + i * 0.03, dur: 0.02, vol: 0.025, attack: 0.002, release: 1.8 }));
    },
    azureNovaBoom(a, d, t) {
      braam(a, d, t, [41.2, 61.7, 82.41, 87.31], { vol: 0.1, len: 1.8, open: 2400, close: 160, sag: 0.9 });
      a.tone(d, { wave: 'sine', freq: 90, freqEnd: 22, slideTime: 1.6, t, dur: 1.6, vol: 0.4, release: 0.9 });
      a.noiseBurst(d, { t, dur: 1.5, vol: 0.3, type: 'lowpass', freq: 3000, freqEnd: 100, release: 1.2 });
      a.noiseBurst(d, { t, dur: 0.1, vol: 0.2, type: 'highpass', freq: 2600, release: 0.15 });
      for (let i = 0; i < 20; i++) a.noiseBurst(d, { t: t + 0.1 + Math.random() * 1.2, dur: 0.012, vol: 0.05, type: 'bandpass', freq: rand(1600, 4200), Q: 3, release: 0.02, pan: rand(-0.7, 0.7) });
    },
    // ---- the lift out of the abyss (js/game/sky-launch.js), the launch and the fall (js/game/world-fall.js), Normalton
    liftButton(a, d, t) {     // click... beep boop
      a.noiseBurst(d, { t, dur: 0.02, vol: 0.14, type: 'bandpass', freq: 2600, Q: 3, release: 0.02 });
      a.tone(d, { wave: 'square', freq: 880, t: t + 0.08, dur: 0.1, vol: 0.045, release: 0.04 });
      a.tone(d, { wave: 'square', freq: 660, t: t + 0.22, dur: 0.16, vol: 0.045, release: 0.05 });
    },
    liftClunk(a, d, t) {      // the gate slams down: CLANG
      a.tone(d, { wave: 'sine', freq: 150, freqEnd: 55, t, dur: 0.3, vol: 0.24, release: 0.15 });
      a.noiseBurst(d, { t, dur: 0.14, vol: 0.16, type: 'bandpass', freq: 1300, Q: 1.2, release: 0.15 });
      for (const f of [311, 467, 733, 1046]) a.tone(d, { wave: 'triangle', freq: f, t: t + 0.01, dur: 0.02, vol: 0.035, attack: 0.002, release: 0.7 });
    },
    liftHum(a, d, t) {        // the motor, working hard; the chains clinking
      a.tone(d, { wave: 'sawtooth', freq: 55, t, dur: 0.5, vol: 0.05, attack: 0.04, release: 0.1, vibrato: 2, vibratoRate: 12 });
      a.tone(d, { wave: 'square', freq: 110, t, dur: 0.5, vol: 0.015, attack: 0.04, release: 0.1 });
      a.noiseBurst(d, { t: t + 0.1, dur: 0.02, vol: 0.04, type: 'bandpass', freq: 3200, Q: 4, release: 0.04 });
    },
    liftLurch(a, d, t) {      // a jolt, and the motor groans up a gear
      a.tone(d, { wave: 'sine', freq: 90, freqEnd: 40, t, dur: 0.3, vol: 0.24, release: 0.2 });
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 160, slideTime: 0.7, t, dur: 0.7, vol: 0.06, attack: 0.05, release: 0.2 });
      a.noiseBurst(d, { t, dur: 0.3, vol: 0.1, type: 'bandpass', freq: 700, Q: 1, release: 0.25 });
    },
    liftRattle(a, d, t) {     // everything rattling
      for (let i = 0; i < 4; i++) a.noiseBurst(d, { t: t + i * 0.045 + Math.random() * 0.02, dur: 0.015, vol: 0.06, type: 'bandpass', freq: rand(1600, 3400), Q: 3, release: 0.03 });
      a.tone(d, { wave: 'sawtooth', freq: rand(80, 95), t, dur: 0.28, vol: 0.04, release: 0.06 });
    },
    liftAlarm(a, d, t) {      // an old electric alarm bell: brrrrrring
      for (let i = 0; i < 9; i++) a.tone(d, { wave: 'triangle', freq: i % 2 ? 1750 : 1400, t: t + i * 0.035, dur: 0.028, vol: 0.035, attack: 0.002, release: 0.05 });
    },
    liftSpark(a, d, t) {      // sparks screaming off the rails
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.06, type: 'highpass', freq: 4200, release: 0.05 });
      a.tone(d, { wave: 'square', freq: rand(2400, 3600), freqEnd: rand(800, 1200), t, dur: 0.05, vol: 0.012, release: 0.03 });
    },
    liftRoar(a, d, t) {       // MUCH faster: the roar of it all, rising
      a.noiseBurst(d, { t, dur: 1.6, vol: 0.16, type: 'lowpass', freq: 220, freqEnd: 3600, Q: 0.8, attack: 0.3, release: 0.2 });
      a.tone(d, { wave: 'sawtooth', freq: 70, freqEnd: 320, slideTime: 1.6, t, dur: 1.6, vol: 0.07, attack: 0.2, release: 0.1, vibrato: 6, vibratoRate: 24 });
      a.tone(d, { wave: 'sine', freq: 400, freqEnd: 1800, slideTime: 1.6, t, dur: 1.6, vol: 0.02, attack: 0.3, release: 0.1 });
    },
    liftBlast(a, d, t) {      // ...and out the top. BOOM.
      a.tone(d, { wave: 'sine', freq: 90, freqEnd: 24, slideTime: 1.6, t, dur: 1.6, vol: 0.34, release: 0.8 });
      a.noiseBurst(d, { t, dur: 1.2, vol: 0.26, type: 'lowpass', freq: 2400, freqEnd: 120, release: 1.0 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.2, type: 'highpass', freq: 2600, release: 0.12 });
      a.noiseBurst(d, { t: t + 0.05, dur: 1.4, vol: 0.12, type: 'bandpass', freq: 2600, freqEnd: 500, Q: 0.7, attack: 0.05, release: 0.9 });
    },
    launchWhoosh(a, d, t) {   // rushing air
      a.noiseBurst(d, { t, dur: 0.9, vol: 0.14, type: 'bandpass', freq: 3000, freqEnd: 400, Q: 0.8, attack: 0.04, release: 0.6 });
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.08, type: 'lowpass', freq: 600, release: 0.5 });
    },
    skyHang(a, d, t) {        // at the very top: the wind drops away... uh oh
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.06, type: 'bandpass', freq: 900, freqEnd: 300, Q: 0.8, release: 0.6 });
      a.tone(d, { wave: 'triangle', freq: 784, t: t + 0.35, dur: 0.16, vol: 0.05, release: 0.2 });
      a.tone(d, { wave: 'triangle', freq: 523, t: t + 0.6, dur: 0.3, vol: 0.05, release: 0.35, vibrato: 6, vibratoRate: 6 });
    },
    debrisWhistle(a, d, t) {  // something heavy, falling past, fast
      a.tone(d, { wave: 'sine', freq: 1500, freqEnd: 520, slideTime: 0.7, t, dur: 0.7, vol: 0.03, attack: 0.05, release: 0.1 });
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.03, type: 'bandpass', freq: 2200, freqEnd: 900, Q: 2, attack: 0.2, release: 0.1 });
    },
    debrisClank(a, d, t) {    // a lump of the lift, off your head: CLANK
      a.tone(d, { wave: 'sine', freq: 180, freqEnd: 70, t, dur: 0.2, vol: 0.2, release: 0.12 });
      for (const f of [523, 787, 1109]) a.tone(d, { wave: 'triangle', freq: f * rand(0.97, 1.03), t, dur: 0.02, vol: 0.04, attack: 0.002, release: 0.45 });
      a.noiseBurst(d, { t, dur: 0.08, vol: 0.1, type: 'bandpass', freq: 1800, Q: 1.5, release: 0.08 });
    },
    chickenCluck(a, d, t) {   // bwak bwak BWAAAK
      for (let i = 0; i < 2; i++) a.tone(d, { wave: 'pulse25', freq: rand(620, 760), freqEnd: rand(480, 560), t: t + i * 0.1, dur: 0.05, vol: 0.03, release: 0.03 });
      a.tone(d, { wave: 'pulse25', freq: 860, freqEnd: 520, t: t + 0.24, dur: 0.16, vol: 0.03, release: 0.05 });
    },
    eat(a, d, t) {            // munch munch munch... gulp
      for (let i = 0; i < 3; i++) a.noiseBurst(d, { t: t + i * 0.11, dur: 0.05, vol: 0.09, type: 'bandpass', freq: rand(900, 1500), Q: 1.4, release: 0.04 });
      a.tone(d, { wave: 'sine', freq: 340, freqEnd: 170, t: t + 0.38, dur: 0.1, vol: 0.08, release: 0.06 });
    },
    knock(a, d, t) {          // knock knock knock (on a wooden door)
      for (let i = 0; i < 3; i++) {
        a.tone(d, { wave: 'sine', freq: 200, freqEnd: 120, t: t + i * 0.17, dur: 0.06, vol: 0.2, release: 0.06 });
        a.noiseBurst(d, { t: t + i * 0.17, dur: 0.03, vol: 0.1, type: 'bandpass', freq: 800, Q: 2, release: 0.04 });
      }
    },
    sleepJingle(a, d, t) {    // a little lullaby as you snuggle down
      [523, 659, 784, 659, 523, 392, 523].forEach((f, i) => a.tone(d, { wave: 'triangle', freq: f, t: t + i * 0.2, dur: 0.22, vol: 0.05, attack: 0.02, release: 0.3 }));
    },
    rooster(a, d, t) {        // cock-a-doodle-DOOOO (it's morning)
      const n = (f0, f1, at, dur) => a.tone(d, { wave: 'pulse25', freq: f0, freqEnd: f1, slideTime: dur, t: t + at, dur, vol: 0.035, attack: 0.01, release: 0.05, vibrato: 12, vibratoRate: 30 });
      n(620, 820, 0, 0.12); n(780, 820, 0.16, 0.1); n(900, 1150, 0.3, 0.16); n(1250, 820, 0.5, 0.55);
    },
    gateCreak(a, d, t) {      // the east gate: a long, slow, wooden creeeeak
      a.tone(d, { wave: 'sawtooth', freq: 96, freqEnd: 140, slideTime: 2.3, t, dur: 2.4, vol: 0.05, attack: 0.1, release: 0.3, vibrato: 18, vibratoRate: 9 });
      a.noiseBurst(d, { t, dur: 2.4, vol: 0.04, type: 'bandpass', freq: 600, freqEnd: 900, Q: 6, attack: 0.2, release: 0.4 });
      a.tone(d, { wave: 'square', freq: 310, freqEnd: 260, slideTime: 0.8, t: t + 0.9, dur: 0.8, vol: 0.012, attack: 0.1, release: 0.2, vibrato: 25, vibratoRate: 13 });
    },
    gateBoom(a, d, t) {       // ...and the doors hit the stops: THOOM
      a.tone(d, { wave: 'sine', freq: 82, freqEnd: 38, t, dur: 0.5, vol: 0.26, release: 0.4 });
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.14, type: 'lowpass', freq: 900, freqEnd: 140, release: 0.35 });
      a.noiseBurst(d, { t, dur: 0.05, vol: 0.08, type: 'bandpass', freq: 1400, Q: 1.5, release: 0.06 });
    },
    upgrade(a, d, t) {        // CLANG CLANG CLANG... and it's better
      for (let i = 0; i < 3; i++) for (const f of [880, 1320, 1760]) a.tone(d, { wave: 'triangle', freq: f * rand(0.98, 1.02), t: t + i * 0.16, dur: 0.02, vol: 0.04, attack: 0.002, release: 0.3 });
      for (let i = 0; i < 3; i++) a.noiseBurst(d, { t: t + i * 0.16, dur: 0.03, vol: 0.06, type: 'highpass', freq: 2600, release: 0.05 });
      [1046, 1318, 1568, 2093].forEach((f, i) => a.tone(d, { wave: 'square', freq: f, t: t + 0.55 + i * 0.06, dur: 0.07, vol: 0.03, release: 0.2 }));
    },
    stairs(a, d, t) {         // clump clump clump up (or down) the wooden stairs
      for (let i = 0; i < 4; i++) { a.tone(d, { wave: 'sine', freq: 150 + i * 12, freqEnd: 90, t: t + i * 0.13, dur: 0.05, vol: 0.12, release: 0.05 }); a.noiseBurst(d, { t: t + i * 0.13, dur: 0.02, vol: 0.05, type: 'bandpass', freq: 700, Q: 1.6, release: 0.03 }); }
    },
    fireCrackle(a, d, t) {    // the fire at the inn: pop... pop-pop
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) a.noiseBurst(d, { t: t + Math.random() * 0.25, dur: 0.008, vol: 0.05 * rand(0.5, 1), type: 'bandpass', freq: rand(1800, 4200), Q: 3, attack: 0.001, release: 0.015 });
    },
    cloth(a, d, t) {          // a hat comes off: fwip
      a.noiseBurst(d, { t, dur: 0.16, vol: 0.06, type: 'bandpass', freq: 1400, freqEnd: 700, Q: 1.1, attack: 0.02, release: 0.1 });
    },
    villageGasp(a, d, t) {    // everyone in the square, all at once: *GASP*
      a.noiseBurst(d, { t, dur: 0.35, vol: 0.1, type: 'bandpass', freq: 850, freqEnd: 1300, Q: 2.2, attack: 0.03, release: 0.25 });
      a.noiseBurst(d, { t: t + 0.03, dur: 0.3, vol: 0.06, type: 'bandpass', freq: 1700, freqEnd: 2300, Q: 2.5, attack: 0.03, release: 0.2 });
      a.noiseBurst(d, { t: t + 0.06, dur: 0.28, vol: 0.05, type: 'bandpass', freq: 600, freqEnd: 900, Q: 2, attack: 0.04, release: 0.22 });
    },
    minionPop(a, d, t) { a.tone(d, { wave: 'square', freq: 260, freqEnd: 520, t, dur: 0.06, vol: 0.05, release: 0.04 }); a.noiseBurst(d, { t, dur: 0.08, vol: 0.06, type: 'bandpass', freq: 1800, Q: 1.2, release: 0.06 }); },
    minionClaw(a, d, t) { a.noiseBurst(d, { t, dur: 0.07, vol: 0.07, type: 'bandpass', freq: 1500, freqEnd: 3800, Q: 1.3, release: 0.05 }); },
    minionHurt(a, d, t) { a.tone(d, { wave: 'square', freq: 520, freqEnd: 300, t, dur: 0.06, vol: 0.04, release: 0.04 }); },
    minionDie(a, d, t) { a.tone(d, { wave: 'square', freq: 420, freqEnd: 120, slideTime: 0.2, t, dur: 0.2, vol: 0.04, release: 0.06 }); a.noiseBurst(d, { t, dur: 0.15, vol: 0.06, type: 'lowpass', freq: 1600, release: 0.1 }); },
    slowMo(a, d, t) {         // everything slows right down
      a.tone(d, { wave: 'sine', freq: 180, freqEnd: 40, slideTime: 1.2, t, dur: 1.2, vol: 0.16, attack: 0.02, release: 0.5 });
      a.noiseBurst(d, { t, dur: 1.0, vol: 0.1, type: 'bandpass', freq: 1200, freqEnd: 150, Q: 0.8, release: 0.6 });
    },
    heartbeat(a, d, t) {      // ba-dum. (slowly)
      a.tone(d, { wave: 'sine', freq: 60, freqEnd: 40, t, dur: 0.12, vol: 0.22, release: 0.1 });
      a.tone(d, { wave: 'sine', freq: 55, freqEnd: 38, t: t + 0.22, dur: 0.12, vol: 0.16, release: 0.12 });
    },
    sealBreak(a, d, t) {      // the seal on the far passage cracks and falls away
      a.noiseBurst(d, { t, dur: 0.5, vol: 0.12, type: 'highpass', freq: 1800, release: 0.4 });
      [1046, 1318, 1568].forEach((f, i) => a.tone(d, { wave: 'triangle', freq: f, t: t + i * 0.05, dur: 0.02, vol: 0.05, release: 0.6 }));
      a.tone(d, { wave: 'sine', freq: 80, freqEnd: 40, t, dur: 0.5, vol: 0.16, release: 0.3 });
    },
    levelUp(a, d, t) {
      [523, 659, 784, 1046].forEach((f, i) => a.tone(d, { wave: 'pulse25', freq: f, t: t + i * 0.07, dur: 0.08, vol: 0.08, release: 0.06 }));
      a.tone(d, { wave: 'pulse25', freq: 1318, t: t + 0.3, dur: 0.3, vol: 0.08, release: 0.3, vibrato: 14, vibratoDelay: 0.1 });
      a.tone(d, { wave: 'triangle', freq: 659, t: t + 0.3, dur: 0.3, vol: 0.08, release: 0.3 });
    },
    clap(a, d, t) {
      for (let i = 0; i < 3; i++) a.noiseBurst(d, { t: t + i * 0.008, dur: 0.008, vol: 0.12, type: 'bandpass', freq: 1500, Q: 1.3, release: 0.012 });
      a.noiseBurst(d, { t: t + 0.025, dur: 0.06, vol: 0.06, type: 'bandpass', freq: 1300, release: 0.07 });
    },
    revive(a, d, t) {
      [392, 523, 659, 784, 1046].forEach((f, i) => a.tone(d, { wave: 'triangle', freq: f, t: t + i * 0.09, dur: 0.12, vol: 0.07, release: 0.2 }));
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.04, type: 'highpass', freq: 4000, attack: 0.2, release: 0.4 });
    },
    /** Achievement unlocked: a bright little fanfare. */
    achievement(a, d, t) {
      [784, 988, 1175, 1568].forEach((f, i) => a.tone(d, { wave: 'square', freq: f, t: t + i * 0.08, dur: 0.07, vol: 0.05, release: 0.08 }));
      for (const f of [1568, 1976, 2349]) a.tone(d, { wave: 'triangle', freq: f, t: t + 0.34, dur: 0.5, vol: 0.04, attack: 0.01, release: 0.6 });
      a.noiseBurst(d, { t: t + 0.34, dur: 0.05, vol: 0.06, type: 'highpass', freq: 6000, release: 0.5 });
    },
    ding(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 1318, t, dur: 0.01, vol: 0.09, attack: 0.002, release: 0.8 });
      a.tone(d, { wave: 'sine', freq: 1046, t: t + 0.25, dur: 0.01, vol: 0.09, attack: 0.002, release: 1.0 });
    },
    elevatorHum(a, d, t) { a.tone(d, { wave: 'sawtooth', freq: 55, t, dur: 0.6, vol: 0.03, attack: 0.1, release: 0.2 }); },
    screech(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.7, vol: 0.18, type: 'bandpass', freq: 3500, freqEnd: 1200, Q: 4, attack: 0.01, release: 0.4 });
      a.tone(d, { wave: 'sawtooth', freq: 1800, freqEnd: 400, slideTime: 0.6, t, dur: 0.6, vol: 0.05, release: 0.2, vibrato: 60, vibratoRate: 35 });
      a.tone(d, { wave: 'sine', freq: 70, freqEnd: 35, t: t + 0.5, dur: 0.3, vol: 0.3, release: 0.3 });
    },
    crash(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.4, vol: 0.25, type: 'lowpass', freq: 2000, freqEnd: 200, release: 0.4 });
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 35, t, dur: 0.35, vol: 0.35, release: 0.3 });
      [180, 377, 611].forEach((f, i) => a.tone(d, { wave: 'sine', freq: f, t, dur: 0.01, vol: 0.1 / (i + 1), attack: 0.002, release: 0.7 }));
    },
    npc(a, d, t, o) {
      const p = (o && o.pitch) || 1;
      a.tone(d, { wave: 'triangle', freq: (170 + Math.random() * 60) * p, t, dur: 0.05, vol: 0.06, attack: 0.004, release: 0.03 });
    },
    hitMetal(a, d, t) {
      [380, 917, 1460, 2210].forEach((f, i) => a.tone(d, { wave: 'sine', freq: f * rand(0.97, 1.03), t, dur: 0.01, vol: 0.07 / (i + 1), attack: 0.001, release: 0.35 / (i + 1) }));
      a.noiseBurst(d, { t, dur: 0.03, vol: 0.08, type: 'bandpass', freq: 2500, release: 0.04 });
      a.tone(d, { wave: 'sine', freq: 120, freqEnd: 70, t, dur: 0.06, vol: 0.12, release: 0.06 });
    },
    block(a, d, t) {
      a.tone(d, { wave: 'sine', freq: 1760, t, dur: 0.01, vol: 0.06, attack: 0.001, release: 0.35 });
      a.tone(d, { wave: 'sine', freq: 2637, t, dur: 0.01, vol: 0.04, attack: 0.001, release: 0.25 });
      a.noiseBurst(d, { t, dur: 0.02, vol: 0.06, type: 'highpass', freq: 4000, release: 0.03 });
    },
    /** Raising your guard: a short "fwump". */
    guardUp(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.06, vol: 0.07, type: 'bandpass', freq: 900, release: 0.06 });
      a.tone(d, { wave: 'triangle', freq: 220, freqEnd: 330, t, dur: 0.06, vol: 0.06, release: 0.05 });
    },
    /** A hit stopped by your block: a solid impact + your element's flavour (js/data/kits/guards.js). */
    blockHit(a, d, t, o) {
      const k = (o && o.kind) || 'plain';
      a.tone(d, { wave: 'square', freq: 150, freqEnd: 70, t, dur: 0.07, vol: 0.09, release: 0.06 });
      a.noiseBurst(d, { t, dur: 0.04, vol: 0.1, type: 'lowpass', freq: 1800, release: 0.05 });
      const ring = (fs, vol, rel) => fs.forEach((f, i) => a.tone(d, { wave: 'sine', freq: f * rand(0.98, 1.02), t, dur: 0.01, vol: vol / (i + 1), attack: 0.001, release: rel / (i + 1) }));
      switch (k) {
        case 'clang': ring([520, 1247, 1980, 2890], 0.09, 0.5); break;
        case 'glass': ring([1760, 2637, 3520], 0.06, 0.4); a.noiseBurst(d, { t, dur: 0.03, vol: 0.06, type: 'highpass', freq: 5000, release: 0.05 }); break;
        case 'crackle': for (let i = 0; i < 6; i++) a.noiseBurst(d, { t: t + i * 0.025, dur: 0.01, vol: 0.06, type: 'highpass', freq: 2500 + i * 300, release: 0.02 }); a.noiseBurst(d, { t, dur: 0.15, vol: 0.05, type: 'bandpass', freq: 700, release: 0.1 }); break;
        case 'splash': a.noiseBurst(d, { t, dur: 0.18, vol: 0.09, type: 'bandpass', freq: 1400, release: 0.15 }); a.tone(d, { wave: 'sine', freq: 600, freqEnd: 1200, t, dur: 0.08, vol: 0.05, release: 0.05 }); break;
        case 'whoosh': a.noiseBurst(d, { t, dur: 0.2, vol: 0.08, type: 'bandpass', freq: 500, freqEnd: 1500, release: 0.15 }); break;
        case 'thud': a.tone(d, { wave: 'sine', freq: 90, freqEnd: 40, t, dur: 0.16, vol: 0.18, release: 0.12 }); a.noiseBurst(d, { t, dur: 0.1, vol: 0.08, type: 'lowpass', freq: 600, release: 0.1 }); break;
        case 'zap': a.tone(d, { wave: 'sawtooth', freq: 1400, freqEnd: 300, t, dur: 0.08, vol: 0.05, release: 0.04 }); a.noiseBurst(d, { t, dur: 0.06, vol: 0.06, type: 'highpass', freq: 3000, release: 0.05 }); break;
        case 'chime': [1318, 1760, 2093].forEach((f, i) => a.tone(d, { wave: 'triangle', freq: f, t: t + i * 0.03, dur: 0.02, vol: 0.05, release: 0.35 })); break;
        case 'wood': a.tone(d, { wave: 'triangle', freq: 320, freqEnd: 260, t, dur: 0.05, vol: 0.12, release: 0.08 }); a.tone(d, { wave: 'triangle', freq: 640, t, dur: 0.02, vol: 0.05, release: 0.06 }); break;
        case 'squelch': a.tone(d, { wave: 'sine', freq: 300, freqEnd: 90, t, dur: 0.12, vol: 0.1, release: 0.08, vibrato: 40, vibratoRate: 30 }); a.noiseBurst(d, { t, dur: 0.1, vol: 0.06, type: 'lowpass', freq: 900, release: 0.08 }); break;
        case 'bone': for (let i = 0; i < 3; i++) a.tone(d, { wave: 'square', freq: rand(900, 1300), t: t + i * 0.03, dur: 0.012, vol: 0.05, release: 0.03 }); break;
        case 'tick': a.tone(d, { wave: 'square', freq: 2200, t, dur: 0.01, vol: 0.06, release: 0.02 }); a.tone(d, { wave: 'square', freq: 1600, t: t + 0.12, dur: 0.01, vol: 0.05, release: 0.02 }); break;
        case 'boom': a.tone(d, { wave: 'sine', freq: 70, freqEnd: 45, t, dur: 0.25, vol: 0.2, release: 0.15 }); a.tone(d, { wave: 'square', freq: 140, t, dur: 0.05, vol: 0.05, release: 0.05 }); break;
        case 'psi': a.tone(d, { wave: 'sine', freq: 880, freqEnd: 440, t, dur: 0.2, vol: 0.06, release: 0.1, vibrato: 60, vibratoRate: 14 }); break;
        case 'glitch': for (let i = 0; i < 5; i++) a.tone(d, { wave: 'square', freq: rand(200, 2400), t: t + i * 0.02, dur: 0.02, vol: 0.04, release: 0.01 }); break;
        default: ring([1760, 2637], 0.06, 0.3);
      }
    },
    hurt(a, d, t) { a.tone(d, { wave: 'square', freq: 420, freqEnd: 140, t, dur: 0.16, vol: 0.06, release: 0.06 }); },
    wakePress(a, d, t, o) {
      const v = (o && o.value) || 0;
      a.tone(d, { wave: 'triangle', freq: 180 + v * 420, freqEnd: 220 + v * 460, t, dur: 0.06, vol: 0.07, release: 0.06 });
    },
    wakeUp(a, d, t) {
      a.tone(d, { wave: 'triangle', freq: 160, freqEnd: 780, slideTime: 0.22, t, dur: 0.24, vol: 0.14, release: 0.1, vibrato: 30, vibratoRate: 18, vibratoDelay: 0.05 });
      [1046, 1318, 1568].forEach((f, i) => a.tone(d, { wave: 'pulse125', freq: f, t: t + 0.2 + i * 0.05, dur: 0.05, vol: 0.05, release: 0.1 }));
    },
    gateClang(a, d, t) {
      [110, 233, 371, 587].forEach((f, i) => a.tone(d, { wave: 'sine', freq: f, t, dur: 0.01, vol: 0.12 / (i + 1), attack: 0.002, release: 0.9 / (i + 1) }));
      a.noiseBurst(d, { t, dur: 0.15, vol: 0.12, type: 'lowpass', freq: 1500, release: 0.2 });
    },
    gateRattle(a, d, t) {
      for (let i = 0; i < 6; i++) a.tone(d, { wave: 'sine', freq: rand(700, 1300), t: t + i * 0.05, dur: 0.01, vol: 0.02, attack: 0.001, release: 0.06 });
    },
    rumble(a, d, t, o) {
      const dur = (o && o.dur) || 2.5;
      a.noiseBurst(d, { t, dur, vol: 0.3, type: 'lowpass', freq: 110, attack: dur * 0.4, release: dur * 0.6 });
      a.tone(d, { wave: 'sine', freq: 45, t, dur, vol: 0.18, attack: dur * 0.4, release: 0.4, vibrato: 4, vibratoRate: 9 });
    },
    partyHorn(a, d, t) {
      a.tone(d, { wave: 'sawtooth', freq: 480, freqEnd: 720, slideTime: 0.18, t, dur: 0.75, vol: 0.06, attack: 0.04, release: 0.1, vibrato: 18, vibratoRate: 11, vibratoDelay: 0.12 });
      a.tone(d, { wave: 'pulse25', freq: 482, freqEnd: 724, slideTime: 0.18, t, dur: 0.75, vol: 0.05, attack: 0.04, release: 0.1, vibrato: 15, vibratoRate: 9, vibratoDelay: 0.12 });
      a.noiseBurst(d, { t, dur: 0.75, vol: 0.02, type: 'bandpass', freq: 1500, attack: 0.05, release: 0.1 });
    },
    pop(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.03, vol: 0.12, type: 'bandpass', freq: 1800, release: 0.04 });
      a.tone(d, { wave: 'sine', freq: 900, freqEnd: 300, t, dur: 0.06, vol: 0.08, release: 0.05 });
    },
    confetti(a, d, t) {
      for (let i = 0; i < 10; i++) a.noiseBurst(d, { t: t + rand(0, 0.35), dur: 0.01, vol: 0.03, type: 'highpass', freq: rand(3000, 7000), release: 0.02, pan: rand(-0.7, 0.7) });
    },
    recordScratch(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.25, vol: 0.12, type: 'bandpass', freq: 3200, freqEnd: 300, Q: 3, attack: 0.01, release: 0.1 });
      a.tone(d, { wave: 'sawtooth', freq: 1400, freqEnd: 200, slideTime: 0.25, t, dur: 0.25, vol: 0.04, release: 0.05 });
    },
    voice(a, d, t, o) {
      const p = (o && o.pitch) || 1;
      a.tone(d, { wave: 'pulse25', freq: rand(230, 330) * p, freqEnd: rand(200, 360) * p, slideTime: 0.05, t, dur: 0.045, vol: 0.05, attack: 0.004, release: 0.03, vibrato: 25, vibratoRate: 22, vibratoDelay: 0.005 });
    },
    voiceAngry(a, d, t) {
      a.tone(d, { wave: 'square', freq: rand(320, 420), t, dur: 0.04, vol: 0.05, attack: 0.002, release: 0.02 });
    },
    sigh(a, d, t) {
      a.noiseBurst(d, { t, dur: 1.0, vol: 0.07, type: 'bandpass', freq: 1400, freqEnd: 350, Q: 1.3, attack: 0.15, release: 0.6 });
      a.tone(d, { wave: 'pulse25', freq: 300, freqEnd: 160, slideTime: 0.9, t, dur: 0.9, vol: 0.03, attack: 0.1, release: 0.2, vibrato: 10, vibratoRate: 12 });
    },
    ignite(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.6, vol: 0.12, type: 'bandpass', freq: 400, freqEnd: 2600, Q: 0.8, attack: 0.05, release: 0.5 });
      a.tone(d, { wave: 'sine', freq: 90, freqEnd: 50, t, dur: 0.3, vol: 0.2, release: 0.3 });
    },
    read(a, d, t) {
      a.noiseBurst(d, { t, dur: 0.04, vol: 0.04, type: 'highpass', freq: 3000, release: 0.04 });
      a.noiseBurst(d, { t: t + 0.07, dur: 0.05, vol: 0.035, type: 'highpass', freq: 2500, release: 0.05 });
    },
    bolt(a, d, t) { a.tone(d, { wave: 'pulse25', freq: 980, freqEnd: 380, slideTime: 0.12, t, dur: 0.12, vol: 0.05, release: 0.04 }); },
    objective(a, d, t) {
      a.tone(d, { wave: 'pulse25', freq: 784, t, dur: 0.06, vol: 0.06 });
      a.tone(d, { wave: 'pulse25', freq: 1046, t: t + 0.07, dur: 0.06, vol: 0.06 });
      a.tone(d, { wave: 'pulse25', freq: 1568, t: t + 0.14, dur: 0.12, vol: 0.06, release: 0.15 });
    },
  });

  // --------------------------------------------------------- cave ambience
  class CaveAmbience {
    constructor(a, dest) {
      this.a = a;
      const ctx = a.ctx;
      this.out = ctx.createGain();
      this.out.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 2);
      this.out.connect(dest);
      const src = ctx.createBufferSource();
      src.buffer = a.noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 220;
      const g = ctx.createGain();
      g.gain.value = 0.07;
      src.connect(f); f.connect(g); g.connect(this.out);
      src.start();
      this.src = src;
      this.rumbleT = 12;
    }
    update(dt) {
      const t = this.a.ctx.currentTime;
      this.rumbleT -= dt;
      if (this.rumbleT <= 0) {
        this.rumbleT = rand(14, 28);
        this.a.noiseBurst(this.out, { t, dur: 2, vol: 0.05, type: 'lowpass', freq: 90, attack: 0.8, release: 1.2 });
      }
    }
    stop() {
      const ctx = this.a.ctx;
      this.out.gain.cancelScheduledValues(ctx.currentTime);
      this.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      setTimeout(() => { try { this.src.stop(); } catch (e) { /* ignore */ } this.out.disconnect(); }, 2000);
    }
  }
  ERX.AmbienceBank.cave = CaveAmbience;
})(window.ERX = window.ERX || {});
