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

  const voices = {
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

  /**
   * Plays a timeline (`{ cues }`). `from` skips that many seconds, `at` is the
   * context time of second 0 (default: now), `destination` another output (a
   * MediaStreamDestination to record). Returns `{ stop }`.
   */
  function play(timeline, { volume = 0.7, from = 0, at = null, context: ctx = null, destination = null } = {}) {
    const audio = ctx || context();
    if (!audio || !timeline || !timeline.cues || !timeline.cues.length || volume <= 0) return { stop() {} };
    const bus = audio.createGain();
    bus.gain.value = Math.min(1, Math.max(0, volume));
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
    const cues = timeline.cues.filter((cue) => cue.t + (cue.d || 0) >= from - 0.02 && voices[cue.k]);
    function pump() {
      const horizon = audio.currentTime + 1.5;
      while (next < cues.length && zero + cues[next].t <= horizon) {
        const cue = cues[next];
        const count = Math.max(1, Math.min(64, cue.n || 1));
        for (let i = 0; i < count; i += 1) {
          const when = zero + cue.t + (count > 1 ? (i * (cue.d || 0)) / count : 0);
          if (when < audio.currentTime - 0.01) continue;
          voices[cue.k](audio, bus, Math.max(audio.currentTime, when), count > 1 ? { ...cue, i } : cue, cue.g === undefined ? 1 : cue.g);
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

  return { available: Boolean(Context), context, play, kinds: Object.keys(voices) };
}
