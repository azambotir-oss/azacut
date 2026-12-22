// A short piece of each clip, played by YouTube's own player once the visitor stops on the clip. Nothing is copied: the sound comes from the video itself.
// One player is kept for the whole visit. Phones allow sound only in a player that has been tapped once, and that permission stays with it.
const chorus = (() => {
  const HOST = 'https://www.youtube.com', LEN = 22; // seconds of each clip
  let box, frame = null, live = false, dead = false, item = null, start = 0, state = -1, done = true, volume = 100, timer = 0, ask = 0, says = () => {};
  const send = o => frame && frame.contentWindow && frame.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), HOST);
  const tell = (func, ...args) => send({ event: 'command', func, args });
  const loud = v => { if (v !== volume) { volume = v; tell('setVolume', v); } };

  function build(it, auto) {
    const q = new URLSearchParams({ enablejsapi: 1, origin: location.origin, playsinline: 1, rel: 0, autoplay: auto ? 1 : 0, start });
    frame = document.createElement('iframe'); frame.title = 'YouTube player'; frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `${HOST}/embed/${it.id}?${q}`; box.append(frame);
    // The player answers only after it has been greeted, and it may need a moment to load
    let n = 0; ask = setInterval(() => { if (live) return clearInterval(ask); if (++n > 60) { clearInterval(ask); dead = true; frame.remove(); frame = null; says('dead'); } else send({ event: 'listening' }); }, 250);
  }
  addEventListener('message', e => {
    if (!frame || e.origin !== HOST || e.source !== frame.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch (_) { return; }
    if (!live) { live = true; if (item) load(); }
    if (m.event === 'onError') { done = true; says('error'); }
    const i = m.info; if (!i || typeof i !== 'object') return;
    if (i.playerState !== undefined) { state = i.playerState; if (state === 1) { clearTimeout(timer); says('playing'); } }
    if (i.currentTime !== undefined && state === 1 && !done) {
      const left = start + LEN - i.currentTime; if (left <= 0) { done = true; tell('pauseVideo'); } else if (i.currentTime >= start - 1) loud(Math.round(100 * Math.min(1, left / 2)));
    }
  });
  let loaded = null;
  function load() {
    if (loaded === item) return; loaded = item; state = -1; clearTimeout(timer); says('load'); loud(100);
    if (item.c) { tell('loadVideoById', { videoId: item.id, startSeconds: start }); wait(); } else tell('cueVideoById', { videoId: item.id });
  }
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => { if (state !== 1 && state !== 3) says('tap'); }, 3500); };
  return {
    get dead() { return dead; },
    init(el, cb) { box = el; says = cb; },
    // The visitor has stopped on this work
    play(it) {
      if (dead) return; if (item === it) { if (it.c && !done && live && state === 2) tell('playVideo'); return; }
      item = it; box.classList.toggle('none', !it.id); if (!it.id) return; start = it.c || 0; done = !it.c;
      if (!frame) { loaded = it; build(it, !!it.c); if (it.c) wait(); } else if (live) load();
    },
    hush() { clearTimeout(timer); if (live && (state === 1 || state === 3 || state === -1)) tell('pauseVideo'); },
    leave() { this.hush(); item = null; loaded = null; }
  };
})();
