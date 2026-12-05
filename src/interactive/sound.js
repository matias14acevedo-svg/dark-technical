// Synthesized motion sounds for the browser (Web Audio): no audio files.
//
// `soundEngine()` is serialised with `toString()` into the interactive export,
// so like runtime.js it must stay self-contained: no imports and no references
// to module scope. The editor imports it as a module. It plays the timelines
// that `soundTimeline()` (src/generator/sound.js) builds.

export function soundEngine() {
  const Context = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  let shared = null;

  /** The page's audio context, made on first use (browsers allow it after a click). */
  function context() {
    if (!Context) return null;
    if (!shared) shared = new Context();
    if (shared.state === "suspended") shared.resume().catch(() => {});
    return shared;
  }

  function noiseOf(ctx) {
    if (ctx.__dtNoise) return ctx.__dtNoise;
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // A fixed seed: the same noise on every play and in every export.
    let seed = 7;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    ctx.__dtNoise = buffer;
    return buffer;
  }

  // Small building blocks: a gain envelope, an oscillator, a noise source.
  function envelope(ctx, out, when, peak, attack, release) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + attack + release);
    gain.connect(out);
    return gain;
  }
  function tone(ctx, out, type, when, length, from, to) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, when);
    if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(to, when + length);
    osc.connect(out);
    osc.start(when);
    osc.stop(when + length + 0.05);
    return osc;
  }
  function noise(ctx, out, when, length, offset = 0) {
    const source = ctx.createBufferSource();
    source.buffer = noiseOf(ctx);
    source.loop = true;
    source.connect(out);
    source.start(when, offset % 0.9);
    source.stop(when + length + 0.05);
    return source;
  }
  function filter(ctx, out, type, frequency, q = 0.8) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(out);
    return node;
  }
  // A little variation from the cue's time, the same on every play.
  const vary = (cue, spread) => 1 + (((Math.sin(cue.t * 91.7 + (cue.i || 0) * 12.3) + 1) / 2) - 0.5) * spread;

  // Technical (the default): crisp clicks, electronic tones and noise.
  const technical = {
    pop(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.32 * level, 0.004, 0.14);
      tone(ctx, gain, "sine", when, 0.16, 520 * vary(cue, 0.15), 240);
    },
    tick(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.22 * level, 0.001, 0.028);
      noise(ctx, filter(ctx, gain, "bandpass", 3600 * vary(cue, 0.4), 2.5), when, 0.04, cue.t * 13);
      const click = envelope(ctx, out, when, 0.05 * level, 0.001, 0.015);
      tone(ctx, click, "square", when, 0.02, 1900 * vary(cue, 0.3));
    },
    soft(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.12 * level, 0.006, 0.09);
      tone(ctx, gain, "sine", when, 0.1, 980 * vary(cue, 0.2), 860);
    },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.2 * level, when + length * 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      const band = filter(ctx, gain, "bandpass", 300, 0.9);
      band.frequency.setValueAtTime(300, when);
      band.frequency.exponentialRampToValueAtTime(2600, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.45 * level, 0.006, 0.24);
      tone(ctx, gain, "sine", when, 0.26, 110, 52);
      const body = envelope(ctx, out, when, 0.06 * level, 0.004, 0.12);
      tone(ctx, body, "triangle", when, 0.14, 220, 160);
    },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.6, Math.max(0.2, cue.d || 0.6));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.08 * level, when + Math.min(0.08, length / 3));
      gain.gain.setValueAtTime(0.08 * level, when + length * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      tone(ctx, filter(ctx, gain, "lowpass", 2400, 0.7), "triangle", when, length, 280, 1150);
    },
    zip(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.06 * level, 0.004, 0.13);
      tone(ctx, filter(ctx, gain, "lowpass", 2200, 1), "square", when, 0.14, 620, 1900);
    },
    hum(ctx, out, when, cue, level) {
      const length = 0.55;
      const gain = envelope(ctx, out, when, 0.07 * level, 0.03, length);
      const trem = ctx.createGain();
      trem.gain.value = 0.7;
      trem.connect(gain);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 26;
      depth.gain.value = 0.3;
      lfo.connect(depth);
      depth.connect(trem.gain);
      lfo.start(when);
      lfo.stop(when + length + 0.1);
      const low = filter(ctx, trem, "lowpass", 900, 1.2);
      tone(ctx, low, "sawtooth", when, length + 0.05, 98);
      tone(ctx, low, "sawtooth", when, length + 0.05, 196.5);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.07 * level, when + 0.06);
      gain.gain.setValueAtTime(0.07 * level, when + length - 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      // The pen's strokes: a slow wobble on the scratch.
      const strokes = ctx.createGain();
      strokes.gain.value = 0.6;
      strokes.connect(gain);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 7.5;
      depth.gain.value = 0.4;
      lfo.connect(depth);
      depth.connect(strokes.gain);
      lfo.start(when);
      lfo.stop(when + length + 0.1);
      noise(ctx, filter(ctx, strokes, "bandpass", 2600, 1.6), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.1 * level, 0.003, 0.32);
      tone(ctx, gain, "sine", when, 0.34, 1320);
      tone(ctx, gain, "sine", when + 0.05, 0.3, 1980);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.11]) {
        const gain = envelope(ctx, out, when + offset, 0.05 * level, 0.003, 0.05);
        tone(ctx, filter(ctx, gain, "lowpass", 4000, 0.7), "square", when + offset, 0.06, 1760);
      }
    },
    whirr(ctx, out, when, cue, level) {
      const length = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.08 * level, when + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      const low = filter(ctx, gain, "lowpass", 400, 2);
      low.frequency.setValueAtTime(400, when);
      low.frequency.exponentialRampToValueAtTime(1400, when + length);
      tone(ctx, low, "sawtooth", when, length, 60, 150);
    },
  };

  // ── Styles: the same moments, another character ─────────────────────────
  // Pitched sounds use notes (Hz): C4 261.63 … C7 2093.
  const NOTE = { G3: 196, C4: 261.63, E4: 329.63, G4: 392, C5: 523.25, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.51, G6: 1567.98, C7: 2093 };
  const PENTATONIC = [0, 2, 4, 7, 9];
  /** Note `step` of the major pentatonic from `base`, climbing two octaves and starting again. */
  const climb = (base, step) => base * 2 ** ((PENTATONIC[step % 5] + 12 * (Math.floor(step / 5) % 2)) / 12);
  /** A struck bar: a fundamental and a quick bright partial (marimba, glockenspiel). */
  function bar(ctx, out, when, freq, peak, length = 0.3, partial = 3.9) {
    const gain = envelope(ctx, out, when, peak, 0.003, length);
    tone(ctx, gain, "sine", when, length, freq);
    const shine = envelope(ctx, out, when, peak * 0.35, 0.002, length * 0.3);
    tone(ctx, shine, "sine", when, length * 0.3, freq * partial);
  }
  /** A pitch that wobbles (\`rate\` Hz, \`depth\` Hz) while it glides. */
  function wobble(ctx, out, type, when, length, from, to, rate, depth) {
    const osc = tone(ctx, out, type, when, length, from, to);
    const lfo = ctx.createOscillator();
    const amount = ctx.createGain();
    lfo.frequency.value = rate;
    amount.gain.value = depth;
    lfo.connect(amount);
    amount.connect(osc.frequency);
    lfo.start(when);
    lfo.stop(when + length + 0.05);
    return osc;
  }
  function swell(ctx, out, when, length, peak, attack = 0.4) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + length * attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    gain.connect(out);
    return gain;
  }

  // Serious: low, muted and restrained.
  const serious = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.3 * level, 0.006, 0.2), "sine", when, 0.22, 200, 105);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.002, 0.05), "lowpass", 420, 0.7), when, 0.07, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) {
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.13 * level, 0.001, 0.022), "bandpass", 1300 * vary(cue, 0.2), 1.4), when, 0.035, cue.t * 11);
    },
    soft(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.07 * level, 0.01, 0.12), "sine", when, 0.14, 440, 400);
    },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(1, Math.max(0.3, cue.d || 0.6));
      const band = filter(ctx, swell(ctx, out, when, length, 0.14 * level), "bandpass", 180, 0.8);
      band.frequency.setValueAtTime(180, when);
      band.frequency.exponentialRampToValueAtTime(900, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.5 * level, 0.01, 0.34), "sine", when, 0.36, 82, 42);
    },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.8, Math.max(0.25, cue.d || 0.6));
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.07 * level, 0.25), "lowpass", 900, 0.7), "triangle", when, length, 110, 260);
    },
    zip(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.01, 0.16), "sine", when, 0.18, 220, 440);
    },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.08, 0.7), "lowpass", 400, 1);
      tone(ctx, low, "sawtooth", when, 0.8, 55);
      tone(ctx, low, "sawtooth", when, 0.8, 110.4);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.1), "bandpass", 900, 1.2), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.G4, 0.09 * level, 0.7, 2.76);
    },
    beep(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.008, 0.12), "sine", when, 0.14, 660);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.8, 0.07 * level, 0.35), "lowpass", 300, 1.5);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(700, when + 0.8);
      tone(ctx, low, "sawtooth", when, 0.8, 40, 90);
    },
  };

  // Corporate: clean and rounded, like a marimba in a quiet office.
  const corporate = {
    pop(ctx, out, when, cue, level) { bar(ctx, out, when, NOTE.C5, 0.22 * level, 0.28); },
    tick(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.001, 0.018), "sine", when, 0.03, 1800 * vary(cue, 0.1));
    },
    soft(ctx, out, when, cue, level) { bar(ctx, out, when, NOTE.G5, 0.08 * level, 0.2); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.8, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.1 * level), "bandpass", 400, 0.7);
      band.frequency.setValueAtTime(400, when);
      band.frequency.exponentialRampToValueAtTime(1600, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { bar(ctx, out, when, NOTE.G3, 0.3 * level, 0.36, 4); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.6, Math.max(0.25, cue.d || 0.6));
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.045 * level, 0.3), "lowpass", 1500, 0.7), "sine", when, length, NOTE.G4, NOTE.G5);
      bar(ctx, out, when + length, NOTE.G5, 0.08 * level, 0.25);
    },
    zip(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.006, 0.12), "sine", when, 0.14, NOTE.C5, NOTE.C6);
    },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.05 * level, 0.1, 0.6);
      tone(ctx, pad, "sine", when, 0.75, 220);
      tone(ctx, pad, "sine", when, 0.75, 330);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.035 * level, 0.1), "bandpass", 2000, 1), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.C6, 0.08 * level, 0.5, 2.76);
      bar(ctx, out, when + 0.07, NOTE.E6, 0.07 * level, 0.5, 2.76);
    },
    beep(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.C6, 0.06 * level, 0.12);
      bar(ctx, out, when + 0.13, NOTE.C6, 0.05 * level, 0.12);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.7, 0.05 * level, 0.4), "lowpass", 300, 0.8);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(1000, when + 0.7);
      noise(ctx, low, when, 0.7, cue.t * 9);
    },
  };

  // Cheerful: bright and playful, on the notes of a major pentatonic scale.
  const cheerful = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.24 * level, 0.003, 0.09), "sine", when, 0.1, 300, 1000);
      tone(ctx, envelope(ctx, out, when + 0.05, 0.08 * level, 0.002, 0.06), "sine", when + 0.05, 0.07, 1250);
    },
    tick(ctx, out, when, cue, level, step) {
      tone(ctx, envelope(ctx, out, when, 0.09 * level, 0.002, 0.07), "triangle", when, 0.08, climb(NOTE.C5, step));
    },
    soft(ctx, out, when, cue, level, step) { bar(ctx, out, when, climb(NOTE.C6, step), 0.08 * level, 0.18, 2.76); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.12 * level), "bandpass", 800, 1);
      band.frequency.setValueAtTime(800, when);
      band.frequency.exponentialRampToValueAtTime(4000, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
      [NOTE.E6, NOTE.G6, NOTE.C7].forEach((freq, index) => bar(ctx, out, when + (length * (index + 1)) / 4, freq, 0.035 * level, 0.15, 2));
    },
    pulse(ctx, out, when, cue, level) {
      wobble(ctx, envelope(ctx, out, when, 0.28 * level, 0.004, 0.3), "sine", when, 0.32, 240, 120, 18, 28);
    },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.24, cue.d || 0.6));
      [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((freq, index) => {
        const at = when + (length * index) / 4;
        tone(ctx, envelope(ctx, out, at, 0.07 * level, 0.003, 0.12), "triangle", at, 0.14, freq);
      });
    },
    zip(ctx, out, when, cue, level) {
      wobble(ctx, envelope(ctx, out, when, 0.07 * level, 0.01, 0.2), "sine", when, 0.22, 600, 1800, 9, 40);
    },
    hum(ctx, out, when, cue, level) {
      const chord = envelope(ctx, out, when, 0.05 * level, 0.03, 0.5);
      for (const freq of [NOTE.C4, NOTE.E4, NOTE.G4]) tone(ctx, chord, "triangle", when, 0.55, freq);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.04 * level, 0.1), "bandpass", 3500, 1.4), when, length, cue.t * 5);
      for (let i = 0; i < Math.floor(length / 0.35); i += 1) bar(ctx, out, when + 0.2 + i * 0.35, climb(NOTE.C6, i), 0.03 * level, 0.1, 2);
    },
    spark(ctx, out, when, cue, level) {
      [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7].forEach((freq, index) => bar(ctx, out, when + index * 0.07, freq, 0.06 * level, 0.4, 2.76));
    },
    beep(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.003, 0.07), "sine", when, 0.08, NOTE.A5);
      tone(ctx, envelope(ctx, out, when + 0.1, 0.06 * level, 0.003, 0.07), "sine", when + 0.1, 0.08, NOTE.E6);
    },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, swell(ctx, out, when, 0.6, 0.06 * level), "triangle", when, 0.6, 200, 600, 12, 25);
    },
  };

  /** A bell: a fundamental with an octave and a twelfth that fade first (elegant, calm). */
  function chime(ctx, out, when, freq, peak, length = 0.6) {
    tone(ctx, envelope(ctx, out, when, peak, 0.004, length), "sine", when, length, freq);
    tone(ctx, envelope(ctx, out, when, peak * 0.3, 0.003, length * 0.5), "sine", when, length * 0.5, freq * 2);
    tone(ctx, envelope(ctx, out, when, peak * 0.12, 0.002, length * 0.25), "sine", when, length * 0.25, freq * 3);
  }
  /** A square-wave blip through a gentle low-pass, so 8-bit tones are not harsh. */
  function chip(ctx, out, when, length, from, to, peak) {
    return tone(ctx, filter(ctx, envelope(ctx, out, when, peak, 0.002, length), "lowpass", 3200, 0.5), "square", when, length + 0.02, from, to);
  }
  /** Notes spread over `length`, one after another (arpeggios). */
  const spread = (when, length, notes, each) => notes.forEach((freq, index) => each(when + (length * index) / notes.length, freq, index));

  // Minimal: barely there; short, quiet sine taps. No typing by default.
  const minimal = {
    pop(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.12 * level, 0.003, 0.08), "sine", when, 0.1, 880 * vary(cue, 0.08), 660); },
    tick(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.025 * level, 0.001, 0.012), "sine", when, 0.02, 2400 * vary(cue, 0.1)); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.004, 0.06), "sine", when, 0.08, 1200); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.7, Math.max(0.2, cue.d || 0.4));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level), "highpass", 1800, 0.5), when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.18 * level, 0.004, 0.14), "sine", when, 0.16, 140, 90); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.2, cue.d || 0.5));
      tone(ctx, swell(ctx, out, when, length, 0.03 * level, 0.3), "sine", when, length, 600, 900);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.003, 0.06), "sine", when, 0.08, 900, 1300); },
    hum(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.06, 0.4), "sine", when, 0.5, 220); },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.02 * level, 0.1), "bandpass", 3000, 1), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.003, 0.25), "sine", when, 0.28, 1760); },
    beep(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.035 * level, 0.002, 0.05), "sine", when, 0.06, 1320); },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.6, 0.03 * level), "lowpass", 500, 0.7);
      low.frequency.setValueAtTime(500, when);
      low.frequency.exponentialRampToValueAtTime(900, when + 0.6);
      noise(ctx, low, when, 0.6, cue.t * 9);
    },
  };

  // Calm: slow, airy and warm, on a major seventh chord. No typing by default.
  const calm = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.1 * level, 0.03, 0.5), "sine", when, 0.55, NOTE.C5);
      tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.05, 0.45), "sine", when, 0.5, NOTE.G5);
    },
    tick(ctx, out, when, cue, level, step) { tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.006, 0.12), "sine", when, 0.14, climb(NOTE.C5, step)); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.04, 0.4), "sine", when, 0.45, NOTE.E5); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.4, cue.d || 0.8));
      const low = filter(ctx, swell(ctx, out, when, length, 0.08 * level, 0.5), "lowpass", 600, 0.5);
      low.frequency.setValueAtTime(600, when);
      low.frequency.exponentialRampToValueAtTime(1500, when + length * 0.6);
      noise(ctx, low, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.18 * level, 0.05, 0.6), "sine", when, 0.65, NOTE.C4); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(2, Math.max(0.3, cue.d || 0.8));
      const pad = swell(ctx, out, when, length, 0.04 * level, 0.5);
      tone(ctx, pad, "sine", when, length, NOTE.E4, NOTE.E5);
      tone(ctx, pad, "triangle", when, length, NOTE.C4 * 1.5, NOTE.G4 * 1.5);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.02, 0.3), "sine", when, 0.34, NOTE.A5); },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.03 * level, 0.2, 1);
      for (const freq of [NOTE.C4, NOTE.E4, NOTE.G4, 493.88]) tone(ctx, pad, "sine", when, 1.2, freq);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.4, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.025 * level, 0.2), "bandpass", 1200, 0.5), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) { chime(ctx, out, when, NOTE.E6, 0.05 * level, 1); },
    beep(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.035 * level, 0.02, 0.2), "sine", when, 0.24, NOTE.G5);
      tone(ctx, envelope(ctx, out, when + 0.16, 0.035 * level, 0.02, 0.2), "sine", when + 0.16, 0.24, NOTE.C6);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 1, 0.04 * level, 0.5), "lowpass", 300, 0.6);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(700, when + 1);
      noise(ctx, low, when, 1, cue.t * 9);
    },
  };

  // Cinematic: impacts, risers and low booms, like a trailer. No typing by default.
  const cinematic = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.5 * level, 0.004, 0.4), "sine", when, 0.42, 90, 40);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.15 * level, 0.002, 0.12), "lowpass", 800, 0.7), when, 0.15, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) { noise(ctx, filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.001, 0.02), "lowpass", 1800, 0.9), when, 0.03, cue.t * 11); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.15 * level, 0.004, 0.25), "sine", when, 0.28, 180, 120); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.3, cue.d || 0.7));
      const band = filter(ctx, swell(ctx, out, when, length, 0.25 * level, 0.6), "bandpass", 150, 0.7);
      band.frequency.setValueAtTime(150, when);
      band.frequency.exponentialRampToValueAtTime(3000, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
      tone(ctx, swell(ctx, out, when, length, 0.12 * level, 0.6), "sine", when, length, 60, 45);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.6 * level, 0.006, 0.8), "sine", when, 0.85, 60, 30); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(2, Math.max(0.3, cue.d || 0.8));
      const low = filter(ctx, swell(ctx, out, when, length, 0.06 * level, 0.92), "lowpass", 200, 1);
      low.frequency.setValueAtTime(200, when);
      low.frequency.exponentialRampToValueAtTime(2000, when + length);
      tone(ctx, low, "sawtooth", when, length, 110, 440);
    },
    zip(ctx, out, when, cue, level) {
      noise(ctx, filter(ctx, swell(ctx, out, when, 0.3, 0.1 * level, 0.9), "highpass", 1500, 0.6), when, 0.3, cue.t * 13);
    },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.2, 1.2), "lowpass", 300, 1);
      tone(ctx, low, "sawtooth", when, 1.4, 55);
      tone(ctx, low, "sawtooth", when, 1.4, 82.5);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.3), "bandpass", 700, 1), when, length, cue.t * 5);
      tone(ctx, swell(ctx, out, when, length, 0.04 * level, 0.5), "sine", when, length, 73.4);
    },
    spark(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.G6, 0.04 * level, 1.2, 2);
      bar(ctx, out, when + 0.04, NOTE.C7, 0.04 * level, 1.2, 2);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.14]) tone(ctx, envelope(ctx, out, when + offset, 0.05 * level, 0.004, 0.1), "sine", when + offset, 0.12, 440);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 1, 0.09 * level, 0.6), "lowpass", 200, 1.5);
      low.frequency.setValueAtTime(200, when);
      low.frequency.exponentialRampToValueAtTime(900, when + 1);
      tone(ctx, low, "sawtooth", when, 1, 30, 120);
    },
  };

  // Elegant: bells and soft piano-like notes on a major seventh. No typing by default.
  const elegant = {
    pop(ctx, out, when, cue, level) { chime(ctx, out, when, NOTE.E5, 0.14 * level, 0.6); },
    tick(ctx, out, when, cue, level, step) { chime(ctx, out, when, climb(NOTE.C6, step), 0.025 * level, 0.08); },
    soft(ctx, out, when, cue, level) { chime(ctx, out, when, 987.77, 0.05 * level, 0.4); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.06 * level), "bandpass", 600, 0.8);
      band.frequency.setValueAtTime(600, when);
      band.frequency.exponentialRampToValueAtTime(2400, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
      chime(ctx, out, when + length * 0.8, NOTE.G6, 0.025 * level, 0.5);
    },
    pulse(ctx, out, when, cue, level) { chime(ctx, out, when, NOTE.C4, 0.2 * level, 0.8); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.4, Math.max(0.24, cue.d || 0.6));
      spread(when, length, [NOTE.C5, NOTE.E5, NOTE.G5, 987.77], (at, freq) => chime(ctx, out, at, freq, 0.05 * level, 0.5));
    },
    zip(ctx, out, when, cue, level) {
      chime(ctx, out, when, NOTE.A5, 0.04 * level, 0.25);
      chime(ctx, out, when + 0.07, NOTE.E6, 0.04 * level, 0.3);
    },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.03 * level, 0.12, 0.9);
      for (const freq of [NOTE.C4, NOTE.G4, 493.88]) tone(ctx, pad, "sine", when, 1, freq);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.02 * level, 0.1), "bandpass", 2200, 0.7), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      chime(ctx, out, when, NOTE.E6, 0.04 * level, 1);
      chime(ctx, out, when + 0.09, NOTE.C7, 0.04 * level, 1.2);
    },
    beep(ctx, out, when, cue, level) {
      chime(ctx, out, when, NOTE.G6, 0.03 * level, 0.2);
      chime(ctx, out, when + 0.14, NOTE.G6, 0.025 * level, 0.2);
    },
    whirr(ctx, out, when, cue, level) { tone(ctx, swell(ctx, out, when, 0.8, 0.03 * level), "triangle", when, 0.8, 220, 440); },
  };

  // Retro: square-wave blips like an old 8-bit console, typing included.
  const retro = {
    pop(ctx, out, when, cue, level) { chip(ctx, out, when, 0.08, 440, 880, 0.06 * level); },
    tick(ctx, out, when, cue, level) { chip(ctx, out, when, 0.02, 1200 * vary(cue, 0.15), null, 0.035 * level); },
    soft(ctx, out, when, cue, level) { chip(ctx, out, when, 0.05, 660, null, 0.03 * level); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.8, Math.max(0.2, cue.d || 0.4));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.06 * level), "lowpass", 3000, 0.5), when, length, cue.t * 7);
      chip(ctx, out, when, length, 200, 800, 0.025 * level);
    },
    pulse(ctx, out, when, cue, level) { chip(ctx, out, when, 0.2, 110, 55, 0.08 * level); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.2, cue.d || 0.5));
      spread(when, length, [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], (at, freq) => chip(ctx, out, at, 0.07, freq, null, 0.04 * level));
    },
    zip(ctx, out, when, cue, level) { chip(ctx, out, when, 0.1, 400, 1600, 0.04 * level); },
    hum(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, envelope(ctx, out, when, 0.035 * level, 0.02, 0.5), "lowpass", 1200, 0.5), "square", when, 0.55, 110, 110, 6, 3);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      for (let i = 0; i < Math.floor(length / 0.12); i += 1) chip(ctx, out, when + i * 0.12, 0.03, climb(NOTE.C5, i), null, 0.015 * level);
    },
    spark(ctx, out, when, cue, level) {
      chip(ctx, out, when, 0.07, NOTE.C6, null, 0.04 * level);
      chip(ctx, out, when + 0.07, 0.25, NOTE.G6, null, 0.04 * level);
    },
    beep(ctx, out, when, cue, level) {
      chip(ctx, out, when, 0.05, 880, null, 0.035 * level);
      chip(ctx, out, when + 0.1, 0.05, 880, null, 0.035 * level);
    },
    whirr(ctx, out, when, cue, level) {
      tone(ctx, filter(ctx, swell(ctx, out, when, 0.6, 0.05 * level), "lowpass", 800, 1), "square", when, 0.6, 80, 240);
    },
  };

  // Futuristic: chirps, laser glides and warbling drones, typing included.
  const futuristic = {
    pop(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.16 * level, 0.003, 0.12), "sine", when, 0.14, 1600 * vary(cue, 0.1), 400); },
    tick(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.001, 0.012), "sine", when, 0.02, 3000 * vary(cue, 0.3)); },
    soft(ctx, out, when, cue, level) { wobble(ctx, envelope(ctx, out, when, 0.05 * level, 0.006, 0.1), "sine", when, 0.12, 1500, 1800, 30, 60); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.12 * level), "bandpass", 2000, 1.2);
      band.frequency.setValueAtTime(2000, when);
      band.frequency.exponentialRampToValueAtTime(500, when + length * 0.8);
      noise(ctx, band, when, length, cue.t * 7);
      tone(ctx, swell(ctx, out, when, length, 0.03 * level), "sine", when, length, 800, 200);
    },
    pulse(ctx, out, when, cue, level) { wobble(ctx, envelope(ctx, out, when, 0.3 * level, 0.005, 0.3), "sine", when, 0.32, 100, 60, 30, 20); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.6, Math.max(0.2, cue.d || 0.6));
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.4), "lowpass", 2500, 2), "sawtooth", when, length, 200, 1600);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.002, 0.08), "sine", when, 0.1, 2000, 400); },
    hum(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.05, 0.6), "lowpass", 700, 1.5), "sawtooth", when, 0.7, 70, 70, 6, 3);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.03 * level, 0.1), "bandpass", 4000, 3), when, length, cue.t * 5);
      wobble(ctx, swell(ctx, out, when, length, 0.015 * level, 0.1), "sine", when, length, 2400, 2400, 20, 300);
    },
    spark(ctx, out, when, cue, level) {
      wobble(ctx, envelope(ctx, out, when, 0.05 * level, 0.003, 0.3), "sine", when, 0.32, 2637, 2637, 12, 40);
      tone(ctx, envelope(ctx, out, when + 0.06, 0.04 * level, 0.003, 0.25), "sine", when + 0.06, 0.28, 3520);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.07, 0.14]) tone(ctx, envelope(ctx, out, when + offset, 0.04 * level, 0.002, 0.04), "sine", when + offset, 0.05, 2000);
    },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, swell(ctx, out, when, 0.8, 0.06 * level), "lowpass", 900, 1), "sawtooth", when, 0.8, 50, 200, 8, 10);
    },
  };

  const styles = { technical, serious, corporate, cheerful, minimal, calm, cinematic, elegant, retro, futuristic };

  // Loudness balance, from measuring every sound (its loudest 50 ms, rendered
  // offline): the gain brings each style near the technical one (minimal stays
  // a little quieter), and the trims lift the sounds that came out far below
  // the rest of their style.
  const balance = {
    technical: { gain: 1, trim: {} },
    serious: { gain: 1.27, trim: { tick: 2.3, trace: 1.4 } },
    corporate: { gain: 1.33, trim: { whirr: 1.4, trace: 1.2 } },
    cheerful: { gain: 1.12, trim: {} },
    minimal: { gain: 1.84, trim: { tick: 1.2 } },
    calm: { gain: 1.46, trim: { whirr: 1.7, trace: 1.3 } },
    cinematic: { gain: 0.71, trim: { tick: 4.7 } },
    elegant: { gain: 1.36, trim: { trace: 1.6 } },
    retro: { gain: 1.78, trim: { trace: 1.2 } },
    futuristic: { gain: 1.58, trim: { tick: 1.3 } },
  };

  /**
   * Plays a timeline (`{ cues }`). `from` skips that many seconds, `at` is the
   * context time of second 0 (default: now), `destination` another output (a
   * MediaStreamDestination to record). `ahead` is how far ahead sounds are
   * scheduled (Infinity for an OfflineAudioContext, which renders in one go).
   * Returns `{ stop }`.
   */
  function play(timeline, { volume = 0.7, style = null, from = 0, at = null, context: ctx = null, destination = null, ahead = 1.5 } = {}) {
    const audio = ctx || context();
    if (!audio || !timeline || !timeline.cues || !timeline.cues.length || volume <= 0) return { stop() {} };
    // The timeline's style (or the one asked for); a missing sound falls back to the technical one.
    const name = styles[style || timeline.style] ? style || timeline.style : "technical";
    const kit = styles[name];
    const { gain, trim } = balance[name];
    const bus = audio.createGain();
    bus.gain.value = Math.min(1, Math.max(0, volume)) * gain;
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 8;
    bus.connect(limiter);
    limiter.connect(destination || audio.destination);
    const zero = (at === null ? audio.currentTime + 0.05 : at) - from;
    const timers = [];
    // Sounds are scheduled a little ahead in batches, so a long timeline does
    // not build thousands of nodes at once.
    let next = 0;
    const voiceOf = (kind) => kit[kind] || technical[kind];
    const cues = timeline.cues.filter((cue) => cue.t + (cue.d || 0) >= from - 0.02 && technical[cue.k]);
    // Each kind counts its own sounds, so a style can walk up a scale (letter by letter).
    const steps = {};
    function pump() {
      const horizon = audio.currentTime + ahead;
      while (next < cues.length && zero + cues[next].t <= horizon) {
        const cue = cues[next];
        const count = Math.max(1, Math.min(64, cue.n || 1));
        for (let i = 0; i < count; i += 1) {
          const when = zero + cue.t + (count > 1 ? (i * (cue.d || 0)) / count : 0);
          if (when < audio.currentTime - 0.01) continue;
          const step = steps[cue.k] || 0;
          steps[cue.k] = step + 1;
          const level = (cue.g === undefined ? 1 : cue.g) * (trim[cue.k] || 1);
          voiceOf(cue.k)(audio, bus, Math.max(audio.currentTime, when), count > 1 ? { ...cue, i } : cue, level, step);
        }
        next += 1;
      }
      if (next < cues.length) timers.push(setTimeout(pump, 500));
    }
    pump();
    return {
      stop() {
        timers.forEach(clearTimeout);
        next = cues.length;
        try {
          bus.gain.setTargetAtTime(0, audio.currentTime, 0.02);
          setTimeout(() => limiter.disconnect(), 200);
        } catch (error) {
          limiter.disconnect();
        }
      },
    };
  }

  return { available: Boolean(Context), context, play, kinds: Object.keys(technical), styles: Object.keys(styles), voices: (style) => Object.keys(styles[style] || {}) };
}
