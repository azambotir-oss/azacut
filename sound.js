// All sound is generated here in code: no recordings, no songs. Silent until the visitor turns it on.
const sound = (() => {
  let ctx, master, music, verb, noise, meter, data, on = false, timer = 0, step = 0, at = 0;
  const STEP = 60 / 82 / 4, hz = n => 440 * 2 ** ((n - 69) / 12);
  // Four calm chords, one bar each: bass note, then the pad.
  const chords = [[33, 57, 60, 64, 71], [29, 57, 60, 64, 67], [36, 55, 59, 64, 67], [31, 55, 59, 62, 69]];
  const tune = [76, 0, 0, 74, 0, 0, 72, 0, 69, 0, 0, 0, 0, 0, 71, 0, 72, 0, 0, 69, 0, 0, 67, 0, 64, 0, 0, 0, 0, 0, 0, 0, 67, 0, 0, 71, 0, 0, 74, 0, 76, 0, 0, 0, 0, 0, 74, 0, 71, 0, 0, 69, 0, 0, 67, 0, 69, 0, 0, 0, 0, 0, 0, 0];

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); meter = ctx.createAnalyser(); meter.fftSize = 256; data = new Uint8Array(meter.fftSize);
    master.connect(comp); comp.connect(meter); meter.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 1.25; music.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const len = ctx.sampleRate * 1.8 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .3; verb.connect(wet); wet.connect(music);
  }
  function env(t, peak, attack, len, out) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; }
  function tone(type, f, t, peak, attack, len, out, cut) {
    const o = ctx.createOscillator(), g = env(t, peak, attack, len, out); o.type = type; o.frequency.setValueAtTime(f, t);
    if (cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(g); } else o.connect(g);
    o.start(t); o.stop(t + len + .05); return o;
  }
  function hiss(t, type, f, peak, len, out) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = env(t, peak, .001, len, out); s.buffer = noise; b.type = type; b.frequency.value = f; s.connect(b); b.connect(g); s.start(t, Math.random() * .8, len + .05); }
  function play(i, t) {
    const s = i % 16, c = chords[(i / 16 | 0) % 4];
    if (s === 0) for (const n of c.slice(1)) for (const d of [-.06, .06]) { tone('sawtooth', hz(n + d), t, .028, .5, STEP * 17, music, 750); tone('triangle', hz(n + d), t, .02, .3, STEP * 16, verb); }
    if (s === 0 || s === 7 || s === 10) tone('sine', hz(c[0] + 12), t, .32, .01, s ? .35 : .7, music);
    if (s === 0 || s === 10) tone('sine', 120, t, .6, .002, .28, music).frequency.exponentialRampToValueAtTime(42, t + .12);
    if (s === 4 || s === 12) { hiss(t, 'bandpass', 1700, .22, .16, music); hiss(t, 'bandpass', 1700, .08, .3, verb); }
    if (s % 2 === 0) hiss(t, 'highpass', 7500, s % 4 ? .07 : .035, .05, music);
    const m = tune[i % 64]; if (m) { tone('triangle', hz(m), t, .1, .006, .7, music, 2200); tone('sine', hz(m), t, .07, .006, .9, verb); }
  }
  function tick() { while (at < ctx.currentTime + .3) { play(step, at + (step % 2 ? STEP * .16 : 0)); step++; at += STEP; } }
  function run() { clearInterval(timer); at = ctx.currentTime + .08; tick(); timer = setInterval(tick, 80); }
  document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; if (document.hidden) { clearInterval(timer); ctx.suspend(); } else ctx.resume().then(run); });
  return {
    get on() { return on; },
    toggle() {
      try { if (!ctx) setup(); } catch (e) { return false; }
      on = !on; const g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? .9 : 0, t + (on ? .8 : .3));
      if (on) { ctx.resume(); step = 0; run(); } else clearInterval(timer);
      return on;
    },
    // How loud the music is right now, 0 to about 1
    level() { if (!on) return 0; meter.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 70); },
    key() { if (!on) return; const t = ctx.currentTime; hiss(t, 'bandpass', 2600 + Math.random() * 1400, .5, .03, master); tone('sine', 190 + Math.random() * 50, t, .16, .001, .05, master); hiss(t + .07, 'bandpass', 4200, .16, .02, master); },
    click() { if (!on) return; const t = ctx.currentTime; hiss(t, 'bandpass', 3300, .35, .02, master); tone('sine', 880, t, .06, .001, .06, master); },
    whoosh() { if (!on) return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(200, t); b.frequency.exponentialRampToValueAtTime(2600, t + 1.3); b.frequency.exponentialRampToValueAtTime(300, t + 2.1); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.35, t + 1.2); g.gain.linearRampToValueAtTime(.0001, t + 2.1); s.connect(b); b.connect(g); g.connect(master); s.start(t); s.stop(t + 2.2); }
  };
})();
