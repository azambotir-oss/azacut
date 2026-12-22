// Music: "Midnight Istanbul", loaded only when the visitor turns the sound on. The small room sounds are made here in code. Silent at the start.
const sound = (() => {
  let ctx, master, music, fx, noise, meter, data, on = false, song = null, busy = false, next = 0, rest = 0;
  const TURN = 12; // seconds for one circle around the listener
  const LAP = 2.6; // the last seconds fade out by themselves, so the next round starts under them

  function setup() {
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) {} // an iPhone on silent would stay mute otherwise
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); meter = ctx.createAnalyser(); meter.fftSize = 256; data = new Uint8Array(meter.fftSize);
    master.connect(comp); comp.connect(meter); meter.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = .24; around(music, master); fx = ctx.createGain(); fx.gain.value = .55; fx.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }
  // "8D" sound: the left and right side of the song circle the head slowly. The bass stays in the middle, so a phone speaker still plays the song evenly.
  function around(from, to) {
    const low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), two = ctx.createChannelSplitter(2); low.type = 'lowpass'; high.type = 'highpass'; low.frequency.value = high.frequency.value = 170; low.Q.value = high.Q.value = -3;
    from.connect(low); low.connect(to); from.connect(high); high.connect(two);
    [-.7, .7].forEach((a, i) => {
      const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.rolloffFactor = 0; two.connect(p, i); p.connect(to);
      if (!p.positionX) { p.setPosition(Math.sin(a), 0, -Math.cos(a)); return; }
      const turn = (param, re, im) => { const o = ctx.createOscillator(); o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, re]), new Float32Array([0, im]), { disableNormalization: true })); o.frequency.value = 1 / TURN; param.value = 0; o.connect(param); o.start(); };
      turn(p.positionX, Math.sin(a), Math.cos(a)); turn(p.positionZ, -Math.cos(a), Math.sin(a)); // x = sin(wt + a), z = -cos(wt + a): starts in front
    });
  }
  // If the file can't be loaded, the next press tries again.
  function load() {
    if (song || busy) return; busy = true;
    fetch('music.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => { song = b; next = ctx.currentTime + .05; round(); setInterval(round, 1000); }).catch(() => {}).then(() => { busy = false; });
  }
  function round() { if (ctx.currentTime < next - 3) return; const s = ctx.createBufferSource(); s.buffer = song; s.connect(music); s.start(next); next += song.duration - LAP; }
  function env(t, peak, attack, len, out) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; }
  function tone(type, f, t, peak, attack, len, out, cut) {
    const o = ctx.createOscillator(), g = env(t, peak, attack, len, out); o.type = type; o.frequency.setValueAtTime(f, t);
    if (cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(g); } else o.connect(g);
    o.start(t); o.stop(t + len + .05); return o;
  }
  function hiss(t, type, f, peak, len, out) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = env(t, peak, .001, len, out); s.buffer = noise; b.type = type; b.frequency.value = f; s.connect(b); b.connect(g); s.start(t, Math.random() * .8, len + .05); }
  document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
  return {
    get on() { return on; },
    toggle() {
      try { if (!ctx) setup(); } catch (e) { return false; }
      on = !on; clearTimeout(rest); const g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? .9 : 0, t + (on ? .8 : .3));
      if (on) { ctx.resume(); load(); } else rest = setTimeout(() => ctx.suspend(), 400); // pausing keeps the place in the song
      return on;
    },
    // How loud the music is right now, 0 to about 1
    level() { if (!on) return 0; meter.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 18); },
    key() { if (!on) return; const t = ctx.currentTime; hiss(t, 'bandpass', 2600 + Math.random() * 1400, .5, .03, fx); tone('sine', 190 + Math.random() * 50, t, .16, .001, .05, fx); hiss(t + .07, 'bandpass', 4200, .16, .02, fx); },
    click() { if (!on) return; const t = ctx.currentTime; hiss(t, 'bandpass', 3300, .35, .02, fx); tone('sine', 880, t, .06, .001, .06, fx); },
    whoosh() { if (!on) return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(200, t); b.frequency.exponentialRampToValueAtTime(2600, t + 1.3); b.frequency.exponentialRampToValueAtTime(300, t + 2.1); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.35, t + 1.2); g.gain.linearRampToValueAtTime(.0001, t + 2.1); s.connect(b); b.connect(g); g.connect(fx); s.start(t); s.stop(t + 2.2); }
  };
})();
