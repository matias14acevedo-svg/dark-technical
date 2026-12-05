// Background music for the browser, composed in code with Web Audio: no
// audio files and no recordings. Each track is an original loop: a chord
// progression, a tempo and a few synthesized instruments that play patterns
// over it, with small variations chosen by a fixed seed, so a track sounds
// the same every time and in every export.
//
// `musicEngine()` is serialised with `toString()` into the interactive
// export, so like runtime.js and sound.js it must stay self-contained: no
// imports and no references to module scope. The editor imports it as a
// module; the track names match `musicTracks` in src/generator/music.js.

export function musicEngine() {
  const Context = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  let shared = null;

  /** The page's audio context, made on first use (browsers allow it after a click). */
  function context() {
    if (!Context) return null;
    if (!shared) shared = new Context();
    if (shared.state === "suspended") shared.resume().catch(() => {});
    return shared;
  }

  // ── Pitch, chords and a fixed-seed chance ─────────────────────────────
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUALITIES = { "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7] };
  /** "Am", "F#m7", "Bb", "Cmaj7" → { root (0–11), notes (semitones above the root) }. */
  function chord(name) {
    const match = /^([A-G])([#b]?)(.*)$/.exec(name);
    const root = (NOTES[match[1]] + (match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0) + 12) % 12;
    return { root, notes: QUALITIES[match[3]] || QUALITIES[""], minor: match[3].startsWith("m") && !match[3].startsWith("maj") };
  }
  /** Chord tone `index` (0 = root, 1 = third…, wrapping up octaves) from MIDI octave `octave`. */
  function tone(item, index, octave) {
    const count = item.notes.length;
    const wrap = Math.floor(index / count);
    return 12 * (octave + 1) + item.root + item.notes[((index % count) + count) % count] + 12 * wrap;
  }
  /** Major or minor pentatonic note `step` above the chord's key, for melodies. */
  function scale(item, step, octave, minor) {
    const steps = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    const wrap = Math.floor(step / 5);
    return 12 * (octave + 1) + item.key + steps[((step % 5) + 5) % 5] + 12 * wrap;
  }
  function chance(bar, slot, salt = 0) {
    let seed = (bar * 7919 + slot * 104729 + salt * 15485863 + 1) % 2147483647;
    for (let i = 0; i < 3; i += 1) seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  function noiseOf(ctx) {
    if (ctx.__dtMusicNoise) return ctx.__dtMusicNoise;
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 11;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    ctx.__dtMusicNoise = buffer;
    return buffer;
  }

  // ── Instruments: each plays one note into `out` at `when` ──────────────
  function gainEnvelope(ctx, out, when, peak, attack, hold, release) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    if (hold > 0) gain.gain.setValueAtTime(Math.max(0.0002, peak), when + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + attack + hold + release);
    gain.connect(out);
    return gain;
  }
  function osc(ctx, out, type, when, freq, length, detune = 0) {
    const node = ctx.createOscillator();
    node.type = type;
    node.frequency.setValueAtTime(freq, when);
    if (detune && node.detune) node.detune.setValueAtTime(detune, when);
    node.connect(out);
    node.start(when);
    node.stop(when + length + 0.05);
    return node;
  }
  function lowpass(ctx, out, cutoff, q = 0.7) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = q;
    filter.connect(out);
    return filter;
  }
  function noise(ctx, out, when, length, type, cutoff, q = 0.8) {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = cutoff;
    filter.Q.value = q;
    filter.connect(out);
    const source = ctx.createBufferSource();
    source.buffer = noiseOf(ctx);
    source.loop = true;
    source.connect(filter);
    source.start(when, (when * 0.37) % 0.9);
    source.stop(when + length + 0.05);
  }
  const ins = {
    /** A soft held chord: two detuned voices per note through a low-pass. */
    pad(ctx, out, when, midis, length, level, { type = "sawtooth", cutoff = 900, attack = 0.5 } = {}) {
      const env = gainEnvelope(ctx, out, when, level, Math.min(attack, length * 0.4), Math.max(0, length - attack - 0.3), 0.9);
      const filter = lowpass(ctx, env, cutoff);
      for (const midi of midis) {
        osc(ctx, filter, type, when, hz(midi), length + 1, -7);
        osc(ctx, filter, type, when, hz(midi), length + 1, 7);
      }
    },
    /** A plucked string or a soft key: quick attack, falling away. */
    pluck(ctx, out, when, midi, level, { type = "triangle", decay = 0.45, cutoff = 2600 } = {}) {
      const env = gainEnvelope(ctx, out, when, level, 0.005, 0, decay);
      osc(ctx, lowpass(ctx, env, cutoff), type, when, hz(midi), decay + 0.05);
    },
    /** A piano-like note: a few sine partials, the higher ones dying sooner. */
    piano(ctx, out, when, midi, level, decay = 1.8) {
      [[1, 1, 1], [2, 0.42, 0.6], [3, 0.18, 0.4], [4, 0.08, 0.3]].forEach(([ratio, amp, share]) => {
        const env = gainEnvelope(ctx, out, when, level * amp, 0.004, 0, decay * share);
        osc(ctx, env, "sine", when, hz(midi) * ratio, decay * share + 0.05);
      });
    },
    /** An electric piano: a warm sine with a soft bell on top. */
    keys(ctx, out, when, midi, length, level) {
      const env = gainEnvelope(ctx, out, when, level, 0.01, length * 0.3, Math.max(0.4, length * 0.8));
      osc(ctx, env, "sine", when, hz(midi), length + 0.6);
      const bell = gainEnvelope(ctx, out, when, level * 0.18, 0.003, 0, 0.35);
      osc(ctx, bell, "sine", when, hz(midi) * 4, 0.4);
    },
    /** A glockenspiel or bell: inharmonic partials, long ring. */
    bell(ctx, out, when, midi, level, decay = 1.4) {
      [[1, 1, 1], [2.76, 0.35, 0.5], [5.4, 0.15, 0.25]].forEach(([ratio, amp, share]) => {
        const env = gainEnvelope(ctx, out, when, level * amp, 0.002, 0, decay * share);
        osc(ctx, env, "sine", when, hz(midi) * ratio, decay * share + 0.05);
      });
    },
    bass(ctx, out, when, midi, length, level, { type = "sine", cutoff = 600 } = {}) {
      const env = gainEnvelope(ctx, out, when, level, 0.01, Math.max(0, length - 0.12), 0.12);
      osc(ctx, lowpass(ctx, env, cutoff), type, when, hz(midi), length + 0.2);
    },
    /** An 8-bit console voice: a square or triangle wave, no filter. */
    chip(ctx, out, when, midi, length, level, type = "square") {
      const env = gainEnvelope(ctx, out, when, level, 0.003, Math.max(0, length - 0.05), 0.05);
      osc(ctx, env, type, when, hz(midi), length + 0.1);
    },
    /** A squelchy synth line: a resonant low-pass that closes on each note. */
    acid(ctx, out, when, midi, length, level, cutoff, accent = false) {
      const env = gainEnvelope(ctx, out, when, level * (accent ? 1.3 : 1), 0.004, length * 0.5, length * 0.5);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = accent ? 14 : 9;
      filter.frequency.setValueAtTime(cutoff * (accent ? 5 : 3), when);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff), when + length);
      filter.connect(env);
      osc(ctx, filter, "sawtooth", when, hz(midi), length + 0.05);
    },
    /** A short brass-like chord stab. */
    stab(ctx, out, when, midis, level) {
      const env = gainEnvelope(ctx, out, when, level, 0.02, 0.08, 0.45);
      const filter = lowpass(ctx, env, 1800, 1.2);
      for (const midi of midis) osc(ctx, filter, "sawtooth", when, hz(midi), 0.6);
    },
    kick(ctx, out, when, level) {
      const env = gainEnvelope(ctx, out, when, level, 0.003, 0, 0.32);
      const node = osc(ctx, env, "sine", when, 150, 0.35);
      node.frequency.exponentialRampToValueAtTime(42, when + 0.14);
    },
    /** A low drum hit with a pitch fall, for news and cinematic beds. */
    timpani(ctx, out, when, midi, level) {
      const env = gainEnvelope(ctx, out, when, level, 0.004, 0, 1.1);
      const node = osc(ctx, env, "sine", when, hz(midi) * 1.5, 1.2);
      node.frequency.exponentialRampToValueAtTime(hz(midi), when + 0.08);
      noise(ctx, gainEnvelope(ctx, out, when, level * 0.3, 0.002, 0, 0.12), when, 0.15, "lowpass", 400);
    },
    snare(ctx, out, when, level) {
      noise(ctx, gainEnvelope(ctx, out, when, level, 0.002, 0, 0.16), when, 0.2, "bandpass", 1800, 0.9);
      osc(ctx, gainEnvelope(ctx, out, when, level * 0.4, 0.002, 0, 0.08), "triangle", when, 190, 0.1);
    },
    clap(ctx, out, when, level) {
      for (const offset of [0, 0.012, 0.024]) noise(ctx, gainEnvelope(ctx, out, when + offset, level * (offset ? 0.6 : 1), 0.002, 0, 0.11), when + offset, 0.14, "bandpass", 1300, 1.4);
    },
    hat(ctx, out, when, level, open = false) {
      noise(ctx, gainEnvelope(ctx, out, when, level, 0.002, 0, open ? 0.22 : 0.045), when, open ? 0.25 : 0.06, "highpass", 7500, 0.7);
    },
  };

  // ── The tracks ─────────────────────────────────────────────────────────
  // `bar(play)` is called once per bar with `play = { ctx, out, t, beat, bar,
  // item }`: `t` the bar's start, `beat` one beat in seconds, `item` the
  // chord (with `key`, the tonic of the progression).
  const tracks = {
    slow: {
      bpm: 66, chords: ["Am", "F", "C", "G"], key: 9, minor: true, gain: 0.77,
      bar({ ctx, out, t, beat, bar, item }) {
        ins.pad(ctx, out, t, [tone(item, 0, 3), tone(item, 1, 3), tone(item, 2, 3), tone(item, 0, 4)], beat * 4, 0.05, { cutoff: 800, attack: 1.2 });
        ins.bass(ctx, out, t, tone(item, 0, 2), beat * 3.8, 0.16);
        [0, 2, 3].forEach((at, slot) => {
          if (chance(bar, slot) < 0.6) ins.bell(ctx, out, t + at * beat, scale(item, Math.floor(chance(bar, slot, 1) * 6), 5, true), 0.05, 2.4);
        });
      },
    },
    retro: {
      bpm: 140, chords: ["C", "Am", "F", "G"], key: 0, minor: false, gain: 1.28,
      bar({ ctx, out, t, beat, bar, item }) {
        for (let i = 0; i < 16; i += 1) ins.chip(ctx, out, t + (i * beat) / 4, tone(item, i % 3, 5), beat / 4 * 0.8, 0.028);
        for (let i = 0; i < 8; i += 1) ins.chip(ctx, out, t + (i * beat) / 2, tone(item, i % 4 === 3 ? 2 : 0, 2), beat / 2 * 0.9, 0.12, "triangle");
        for (let i = 0; i < 8; i += 1) ins.hat(ctx, out, t + (i * beat) / 2, i % 2 ? 0.04 : 0.06);
        ins.kick(ctx, out, t, 0.3);
        ins.kick(ctx, out, t + beat * 2, 0.25);
        ins.snare(ctx, out, t + beat, 0.09);
        ins.snare(ctx, out, t + beat * 3, 0.09);
        for (let i = 0; i < 4; i += 1) {
          if (chance(bar, i) < 0.75) ins.chip(ctx, out, t + i * beat, scale(item, Math.floor(chance(bar, i, 2) * 7), 5, false), beat * (chance(bar, i, 3) < 0.5 ? 0.5 : 0.9), 0.06);
        }
      },
    },
    cheerful: {
      bpm: 118, chords: ["C", "G", "Am", "F"], key: 0, minor: false, gain: 1,
      bar({ ctx, out, t, beat, bar, item }) {
        ins.kick(ctx, out, t, 0.32);
        ins.kick(ctx, out, t + beat * 2, 0.3);
        ins.clap(ctx, out, t + beat, 0.12);
        ins.clap(ctx, out, t + beat * 3, 0.12);
        for (let i = 0; i < 4; i += 1) {
          for (let n = 0; n < 3; n += 1) ins.pluck(ctx, out, t + (i + 0.5) * beat, tone(item, n, 4), 0.06, { decay: 0.3 });
          ins.hat(ctx, out, t + (i + 0.5) * beat, 0.04);
        }
        ins.bass(ctx, out, t, tone(item, 0, 2), beat * 0.9, 0.2);
        ins.bass(ctx, out, t + beat * 1.5, tone(item, 2, 2), beat * 0.45, 0.15);
        ins.bass(ctx, out, t + beat * 2, tone(item, 0, 2), beat * 0.9, 0.2);
        ins.bass(ctx, out, t + beat * 3.5, tone(item, 1, 2), beat * 0.45, 0.15);
        for (let i = 0; i < 8; i += 1) {
          if (chance(bar, i) < 0.45) ins.bell(ctx, out, t + (i * beat) / 2, scale(item, Math.floor(chance(bar, i, 4) * 6), 5, false), 0.05, 0.9);
        }
      },
    },
    sad: {
      bpm: 68, chords: ["Am", "Fmaj7", "C", "E"], key: 9, minor: true, gain: 1.86,
      bar({ ctx, out, t, beat, bar, item }) {
        ins.pad(ctx, out, t, [tone(item, 0, 3), tone(item, 1, 3), tone(item, 2, 3)], beat * 4, 0.035, { cutoff: 650, attack: 1.4 });
        const pattern = [0, 2, 4, 2, 0, 2, 4, 5];
        pattern.forEach((index, i) => ins.piano(ctx, out, t + (i * beat) / 2, tone(item, index, 3), i === 0 ? 0.1 : 0.06, 2.2));
        ins.piano(ctx, out, t, tone(item, 0, 2), 0.1, 3);
        if (chance(bar, 0) < 0.7) ins.piano(ctx, out, t + beat * (chance(bar, 1) < 0.5 ? 1 : 2), scale(item, Math.floor(chance(bar, 2) * 6), 5, true), 0.06, 2.6);
      },
    },
    tutorial: {
      bpm: 96, chords: ["Cmaj7", "Am7", "Dm7", "G7"], key: 0, minor: false, gain: 1,
      bar({ ctx, out, t, beat, item }) {
        const notes = [tone(item, 0, 3), tone(item, 1, 3), tone(item, 2, 3), tone(item, 3, 3)];
        for (const midi of notes) ins.keys(ctx, out, t, midi, beat * 1.4, 0.035);
        for (const midi of notes) ins.keys(ctx, out, t + beat * 2.5, midi, beat * 1.2, 0.028);
        ins.bass(ctx, out, t, tone(item, 0, 2), beat * 1.8, 0.15);
        ins.bass(ctx, out, t + beat * 2, tone(item, 2, 1), beat * 1.8, 0.13);
        ins.kick(ctx, out, t, 0.22);
        ins.kick(ctx, out, t + beat * 2, 0.18);
        for (let i = 0; i < 8; i += 1) ins.hat(ctx, out, t + (i * beat) / 2, i % 2 ? 0.02 : 0.03);
        ins.snare(ctx, out, t + beat * 3, 0.05);
      },
    },
    news: {
      bpm: 112, chords: ["Dm", "Bb", "F", "C"], key: 2, minor: true, gain: 2.2,
      bar({ ctx, out, t, beat, bar, item }) {
        for (let i = 0; i < 16; i += 1) ins.pluck(ctx, out, t + (i * beat) / 4, tone(item, 0, i % 2 ? 3 : 2), i % 4 === 0 ? 0.09 : 0.06, { type: "sawtooth", decay: 0.12, cutoff: 1300 });
        ins.timpani(ctx, out, t, tone(item, 0, 1), 0.3);
        if (bar % 2 === 0) ins.stab(ctx, out, t, [tone(item, 0, 4), tone(item, 1, 4), tone(item, 2, 4)], 0.035);
        else ins.stab(ctx, out, t + beat * 2.5, [tone(item, 0, 4), tone(item, 1, 4), tone(item, 2, 4)], 0.03);
        for (let i = 0; i < 16; i += 1) ins.hat(ctx, out, t + (i * beat) / 4, i % 4 === 2 ? 0.035 : 0.018);
        ins.kick(ctx, out, t + beat * 2, 0.2);
        ins.snare(ctx, out, t + beat * 3, 0.08);
      },
    },
    piano: {
      bpm: 80, chords: ["C", "G", "Am", "Em", "F", "C", "F", "G"], key: 0, minor: false, gain: 2.32,
      bar({ ctx, out, t, beat, bar, item }) {
        ins.piano(ctx, out, t, tone(item, 0, 2), 0.11, 2.8);
        ins.piano(ctx, out, t + beat * 2, tone(item, 2, 2), 0.08, 2.4);
        [0, 1, 2, 3, 2, 1, 2, 3].forEach((index, i) => ins.piano(ctx, out, t + (i * beat) / 2, tone(item, index, 3), 0.05, 1.6));
        [0, 1.5, 3].forEach((at, slot) => {
          if (chance(bar, slot) < 0.65) ins.piano(ctx, out, t + at * beat, scale(item, Math.floor(chance(bar, slot, 5) * 6), 5, false), 0.075, 2);
        });
      },
    },
    electronic: {
      bpm: 112, chords: ["Am", "F", "C", "G"], key: 9, minor: true, gain: 1.29,
      bar({ ctx, out, t, beat, item }) {
        // The pad ducks on every beat, as if the kick pushed it away.
        const duck = ctx.createGain();
        duck.connect(out);
        for (let i = 0; i < 4; i += 1) {
          duck.gain.setValueAtTime(0.25, t + i * beat);
          duck.gain.linearRampToValueAtTime(1, t + i * beat + beat * 0.6);
        }
        ins.pad(ctx, duck, t, [tone(item, 0, 3), tone(item, 1, 3), tone(item, 2, 3)], beat * 4, 0.05, { cutoff: 1400, attack: 0.1 });
        const arp = [0, 2, 1, 2, 0, 2, 1, 3];
        for (let i = 0; i < 16; i += 1) ins.pluck(ctx, out, t + (i * beat) / 4, tone(item, arp[i % 8], 4), 0.045, { type: "sawtooth", decay: 0.16, cutoff: 2200 });
        for (let i = 0; i < 8; i += 1) ins.bass(ctx, out, t + (i * beat) / 2, tone(item, 0, 1), beat * 0.4, 0.16, { type: "sawtooth", cutoff: 260 });
        ins.kick(ctx, out, t, 0.32);
        ins.kick(ctx, out, t + beat * 2, 0.32);
        ins.clap(ctx, out, t + beat, 0.1);
        ins.clap(ctx, out, t + beat * 3, 0.1);
        for (let i = 0; i < 4; i += 1) ins.hat(ctx, out, t + (i + 0.5) * beat, 0.05, i === 3);
      },
    },
    techno: {
      bpm: 128, chords: ["Am", "Am", "F", "G"], key: 9, minor: true, gain: 1.71,
      bar({ ctx, out, t, beat, bar, item }) {
        for (let i = 0; i < 4; i += 1) {
          ins.kick(ctx, out, t + i * beat, 0.36);
          ins.hat(ctx, out, t + (i + 0.5) * beat, 0.05, true);
        }
        for (let i = 0; i < 16; i += 1) if (i % 4 !== 0) ins.hat(ctx, out, t + (i * beat) / 4, 0.015);
        ins.clap(ctx, out, t + beat, 0.07);
        ins.clap(ctx, out, t + beat * 3, 0.07);
        for (let i = 0; i < 16; i += 1) if (i % 4 !== 0) ins.bass(ctx, out, t + (i * beat) / 4, tone(item, 0, 1), beat / 4 * 0.8, 0.12, { type: "sawtooth", cutoff: 220 });
        // The squelchy line opens and closes over eight bars.
        const cutoff = 260 + 520 * (0.5 - 0.5 * Math.cos(((bar % 8) / 8) * Math.PI * 2));
        for (let i = 0; i < 16; i += 1) {
          if (chance(bar % 4, i) < 0.62) ins.acid(ctx, out, t + (i * beat) / 4, scale(item, Math.floor(chance(bar % 4, i, 6) * 7) - 2, 3, true), beat / 4 * 0.9, 0.045, cutoff, chance(bar % 4, i, 7) < 0.25);
        }
      },
    },
  };

  /**
   * Plays a track. `volume` 0 to 1; `at` is the context time it starts
   * (default: now); `length` in seconds stops it with a fade (null: it loops
   * until `stop()`); `destination` another output (to record); `ahead` how far
   * ahead bars are scheduled (Infinity for an OfflineAudioContext, which
   * renders in one go). Returns `{ stop }`.
   */
  function play(name, { volume = 0.4, at = null, length = null, context: ctx = null, destination = null, ahead = 1, fadeIn = 0.6, fadeOut = 1.2 } = {}) {
    const audio = ctx || context();
    const track = tracks[name];
    if (!audio || !track || volume <= 0) return { stop() {} };
    const horizonAhead = Number.isFinite(ahead) || (length !== null && Number.isFinite(length)) ? ahead : 2;
    const zero = at === null ? audio.currentTime + 0.05 : at;
    const end = length === null ? Infinity : zero + Math.max(0.5, length);
    const master = audio.createGain();
    const level = Math.min(1, Math.max(0, volume)) * track.gain;
    master.gain.setValueAtTime(0.0001, zero);
    master.gain.exponentialRampToValueAtTime(level, zero + fadeIn);
    if (end !== Infinity) {
      const fade = Math.min(fadeOut, (end - zero) / 2);
      master.gain.setValueAtTime(level, end - fade);
      master.gain.linearRampToValueAtTime(0.0001, end);
    }
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 6;
    master.connect(limiter);
    limiter.connect(destination || audio.destination);
    const beat = 60 / track.bpm;
    const barLength = beat * 4;
    const timers = [];
    let bar = 0;
    function pump() {
      const horizon = audio.currentTime + horizonAhead;
      while (zero + bar * barLength <= horizon && zero + bar * barLength < end) {
        const item = { ...chord(track.chords[bar % track.chords.length]), key: track.key };
        track.bar({ ctx: audio, out: master, t: zero + bar * barLength, beat, bar, item });
        bar += 1;
      }
      if (zero + bar * barLength < end) timers.push(setTimeout(pump, 250));
    }
    pump();
    return {
      stop() {
        timers.forEach(clearTimeout);
        bar = Infinity;
        try {
          master.gain.cancelScheduledValues(audio.currentTime);
          master.gain.setTargetAtTime(0.0001, audio.currentTime, 0.15);
          setTimeout(() => limiter.disconnect(), 900);
        } catch (error) {
          limiter.disconnect();
        }
      },
    };
  }

  return { available: Boolean(Context), context, play, tracks: Object.keys(tracks), tempo: (name) => (tracks[name] ? tracks[name].bpm : null) };
}
