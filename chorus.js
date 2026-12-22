// A short piece of each clip, played by YouTube's own player in the place of its cover once the visitor stops on it. Nothing is copied: picture and sound come from the video itself.
// One player is kept for the whole visit. Phones may allow sound only in a player that has been tapped once, and that permission stays with it.
const chorus = (() => {
  const HOST = 'https://www.youtube.com', LEN = 22; // seconds of each clip, unless the work says otherwise
  let box, frame = null, live = false, dead = false, item = null, loaded = null, start = 0, state = -1, on = false, needs = false, paused = false, muted = false, done = true, volume = 100, timer = 0, says = () => {};
  const send = o => frame && frame.contentWindow && frame.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), HOST);
  const tell = (func, ...args) => send({ event: 'command', func, args });
  const loud = v => { if (v !== volume) { volume = v; tell('setVolume', v); } };
  // If nothing plays after a while, the phone wants a tap on the player itself
  const wait = ms => { clearTimeout(timer); timer = setTimeout(() => { if (state !== 1 && state !== 3 && !done) { needs = true; says(); } }, ms); };
  const calm = () => { clearTimeout(timer); on = needs = paused = false; says(); };

  function build() {
    const q = new URLSearchParams({ enablejsapi: 1, origin: location.origin, playsinline: 1, controls: 0, rel: 0, autoplay: 1, mute: muted ? 1 : 0, start });
    frame = document.createElement('iframe'); frame.title = 'Preview of the video'; frame.allow = 'autoplay; encrypted-media; picture-in-picture'; frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `${HOST}/embed/${item.id}?${q}`; box.append(frame); loaded = item;
    // The player answers only after it has been greeted, and it may need a moment to load
    let n = 0; const ask = setInterval(() => { if (live) return clearInterval(ask); if (++n > 60) { clearInterval(ask); dead = true; frame.remove(); frame = null; calm(); } else send({ event: 'listening' }); }, 250);
  }
  function load() { loaded = item; state = -1; loud(100); tell('loadVideoById', { videoId: item.id, startSeconds: start }); wait(3500); }
  addEventListener('message', e => {
    if (!frame || e.origin !== HOST || e.source !== frame.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch (_) { return; }
    if (!live) { live = true; tell(muted ? 'mute' : 'unMute'); if (done) tell('pauseVideo'); else if (loaded !== item) load(); }
    if (m.event === 'onError') { done = true; calm(); }
    const i = m.info; if (!i || typeof i !== 'object') return;
    if (i.playerState !== undefined) { state = i.playerState; if (state === 1 && !done && loaded === item) { clearTimeout(timer); needs = paused = false; on = true; says(); } else if (state === 2 && on && !paused) { paused = true; says(); } }
    if (i.currentTime !== undefined && state === 1 && on) {
      const left = start + (item.len || LEN) - i.currentTime; if (left <= 0) { done = true; tell('pauseVideo'); calm(); } else if (i.currentTime >= start - 1) loud(Math.round(100 * Math.min(1, left / 2)));
    }
  });
  return {
    get dead() { return dead; }, get on() { return on; }, get needs() { return needs; }, get playing() { return on && !paused; }, get item() { return item; },
    init(el, cb) { box = el; says = cb; },
    // The visitor has stopped on this work, or tapped its cover. A piece that is already playing just goes on.
    play(it) {
      if (dead || (item === it && !done && (on || needs))) return; item = it; done = !(it.id && it.c); if (done) return calm(); start = it.c;
      if (!frame) { build(); wait(5000); } else if (!live) wait(5000); else if (loaded !== it) load(); else { loud(100); tell('seekTo', start, true); tell('playVideo'); wait(3500); }
    },
    // Play and pause, by the button or a tap on the picture. After the end the piece starts again.
    toggle(it) {
      if (item !== it || done) return this.play(it); if (needs) return tell('playVideo'); if (!on) return;
      paused = !paused; tell(paused ? 'pauseVideo' : 'playVideo'); says();
    },
    hush() { if (done) return; done = true; calm(); if (live) tell('pauseVideo'); },
    mute(v) { muted = v; if (!live) return; tell(v ? 'mute' : 'unMute'); if (!v && on && !paused) setTimeout(() => { if (!done && !muted && !paused && state !== 1) { on = false; needs = true; says(); } }, 900); } // a phone may stop the video when sound is switched on from outside
  };
})();
