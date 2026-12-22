{
const $ = id => document.getElementById(id), B = document.body, cv = $('gl');
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The page is one fixed screen, so a stray pinch or double tap must not enlarge it.
// An iPhone also reports a smaller innerWidth and innerHeight while enlarged: always measure the page itself.
const root = document.documentElement, view = document.querySelector('meta[name=viewport]');
if (view) view.content = 'width=device-width, initial-scale=1, maximum-scale=1';
for (const e of ['gesturestart', 'gesturechange']) document.addEventListener(e, x => x.preventDefault(), { passive: false });

// Buttons carry a picture only: the words are read out by screen readers and shown as a hint under a mouse
const line = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  youtube: '<svg viewBox="0 0 28 20" width="31" height="22" aria-hidden="true"><rect width="28" height="20" rx="5.5" fill="currentColor"/><path d="M11 5.6v8.8l7.8-4.4z" fill="#6a1528"/></svg>',
  home: line('<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-6h4v6"/>'),
  list: line('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>'),
  fly: line('<path d="M3 4h18v16H3zM9 9.5h6v5H9zM3 4l6 5.5M21 4l-6 5.5M3 20l6-5.5M21 20l-6-5.5"/>'),
  row: line('<path d="M7.5 6h9v12h-9zM3 8.5v7M21 8.5v7"/>'),
  retro: line('<path d="M3 8h18v12H3zM8 3l4 5 4-5M16.5 12v4"/>'),
  real: line('<path d="M2.5 5h19v11h-19zM12 16v4M8 20h8"/>'),
  telegram: $('write').querySelector('svg').outerHTML,
  mail: line('<path d="M3 5.5h18v13H3zM3.5 6.5 12 13l8.5-6.5"/>'),
  instagram: line('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>')
};
const hint = (b, says) => { b.setAttribute('aria-label', says); b.dataset.tip = says; };
const icon = (b, pic, says) => { b.innerHTML = ICON[pic]; b.classList.add('pict'); hint(b, says); };
icon($('write'), 'telegram', 'Telegram'); icon($('nw'), 'youtube', 'Watch on YouTube'); icon($('cy'), 'youtube', 'Watch on YouTube'); icon($('back'), 'home', 'Back to the room'); icon($('all'), 'list', 'All videos');
icon(document.querySelector('#p-award .btn'), 'youtube', 'Watch Daydi shamol on YouTube');
{ const aw = document.querySelector('#intro .aw'); aw.textContent = aw.textContent.replace('5 billion+', '5\u00a0billion+').replace('YouTube views', 'YouTube\u00a0views').replace(' ·', '\u00a0·'); }
document.querySelectorAll('#p-contact .line').forEach(a => { const b = a.querySelector('b'), n = b.textContent; b.innerHTML = ICON[{ Telegram: 'telegram', Email: 'mail', Instagram: 'instagram' }[n]]; a.setAttribute('aria-label', `${n}: ${a.textContent.trim()}`); });

// Works made together with someone: "with" in data.js lists [what they did, their name, a small note if any]. The other works show no such line.
const credited = new Map([...CLIPS, ...CONCERTS, ...DIRECTED].filter(c => c.with).map(c => [c.id, !c.with[0][0] ? `@azambot1rov with ${c.with.map(w => esc(w[1])).join(' & ')}` : ['edit: @azambot1rov', ...c.with.map(([did, who, note]) => `${did}: ${esc(who)}${note ? ` <i>${esc(note)}</i>` : ''}`.replace('&', '&amp;'))].join('&ensp;')]));
const credits = {}; for (const id of ['na', 'ca']) { const e = credits[id] = document.createElement('small'); e.className = 'credit'; $(id).after(e); }
const showCredit = (id, it) => { credits[id].innerHTML = credited.get(it.id) || ''; };

// Lists in the panels work even without 3D
const works = [...CLIPS.map(c => ({ t: c.t, d: `${c.a}${c.v ? ` · ${c.v} views` : ''}`, id: c.id })), { t: 'Daydi shamol', d: 'My first film · Editor and colorist', id: 'CiZ2JErUS4Q' }, ...CONCERTS, ...DIRECTED.map(c => ({ ...c, d: `Directed · ${c.d}` }))];
$('list').innerHTML = works.map((w, i) => `<a href="https://youtu.be/${w.id}" target="_blank" rel="noopener"><img src="thumbs/${w.id}.jpg" alt="" loading="lazy" width="96" height="54"><span><b>${i < CLIPS.length ? `<i>${i + 1}</i> ` : ''}${esc(w.t)}</b><small>${esc(w.d)}</small></span></a>`).join('');
$('artists').innerHTML = ARTISTS.map(a => `<a href="https://www.youtube.com/@${a.h}" target="_blank" rel="noopener">${esc(a.n)}</a>`).join(' · ');
const norm = t => t.toLowerCase().replace(/[’'ʻ`]/g, '');
$('q').addEventListener('input', e => { const q = norm(e.target.value.trim()); [...$('list').children].forEach((a, i) => { a.hidden = !norm(works[i].t + ' ' + works[i].d).includes(q); }); });

// "Top": the clips doing best right now, with the numbers of the last reading
const short = n => { const cut = (x, u) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10) + u; return n >= 1e6 ? cut(n / 1e6, 'M') : n >= 1e3 ? cut(n / 1e3, 'K') : String(n); };
const dated = (d, y) => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: y ? 'numeric' : undefined, timeZone: 'UTC' }).replace(/ /g, '\u00a0');
{
  const b = document.createElement('button'); b.dataset.go = 'hot'; b.textContent = 'Top'; document.querySelector('[data-go=clips]').before(b);
  const s = document.createElement('section'), most = TOP.list[0].day; s.id = 'p-hot';
  s.innerHTML = `<h2>Top right now</h2><p>${TOP.from ? `Views gained a day from ${dated(TOP.from)} to ${dated(TOP.read, true)}.` : `Average views a day since release, clips of the last 12 months. YouTube counts, ${dated(TOP.read, true)}.`}</p><ol>` + TOP.list.map((q, i) => {
    const c = CLIPS.find(x => x.id === q.id);
    return `<li><a href="https://youtu.be/${c.id}" data-work="${c.id}" target="_blank" rel="noopener"><em>${i + 1}</em><img src="thumbs/${c.id}.jpg" alt="" loading="lazy" width="96" height="54"><span><b>${esc(c.t)}</b><small>${esc(c.a)}</small></span><strong>${short(q.day)}<small>views a day</small></strong><i style="width:${Math.max(1.5, q.day / most * 100).toFixed(1)}%"></i><small class="all">${c.v} views in total, out since ${dated(q.out, true)}</small></a></li>`;
  }).join('') + '</ol>';
  $('p-list').before(s);
}

let openPanel = null, lastFocus = null;
function panel(name) {
  openPanel = name; B.classList.toggle('panel', !!name); $('panel').hidden = !name;
  document.querySelectorAll('#panel section').forEach(s => s.classList.toggle('on', s.id === 'p-' + name)); $('panel').scrollTop = 0;
  if (name) { lastFocus = document.activeElement; $('px').focus({ preventScroll: true }); } else lastFocus?.focus?.({ preventScroll: true });
  mark();
}
let mark = () => {};
$('px').addEventListener('click', () => panel(null));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) {
  B.classList.add('flat'); const go = n => panel(n === 'hot' || n === 'award' || n === 'about' || n === 'contact' ? n : 'list');
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go))); go('list');
}
if (renderer) Promise.race([Promise.all([document.fonts.load(`800 40px Archivo`), document.fonts.load(`600 40px Archivo`)]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start);

function start() {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; 
  const rooms = {}, halls = {}; let room, kind, hall;
  const camR = new THREE.PerspectiveCamera(35, 1, .1, 120), camH = new THREE.PerspectiveCamera(58, 1, .1, 160);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }); // rt: the page during the way in; pic: the page on the monitor
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = p => p * p * (3 - 2 * p);
  let W = 1, H = 1, portrait = false, ratio = Math.min(devicePixelRatio || 1, 2, Math.max(.8, Math.sqrt(6.5e6 / (root.clientWidth * root.clientHeight))));

  function sharpness() { renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(s.x, s.y); }
  function resize() {
    W = root.clientWidth; H = root.clientHeight; portrait = W / H < .85;
    camR.aspect = camH.aspect = W / H; camH.fov = hall.fov(portrait); camR.updateProjectionMatrix(); camH.updateProjectionMatrix();
    sharpness(); room.layout(portrait); renderer.shadowMap.needsUpdate = true; hall.layout(portrait); if (open) rest = Math.min(rest, 0); showSound(); mini(); if (mode === 'room' && !swap && hall.kind !== home()) change(home()); else if (mode === 'hall' && hall.kind === 'top' && home() !== 'top') dive('top');
  }

  // --- state
  let mode = 'room', p = 0, dir = 0;                       // p: 0 in the room, 1 through the screen
  let yaw = 0, pitch = 0, yawT = 0, pitchT = 0, zoom = 1, mx = 0, my = 0;
  let miniBase = null, miniAt = -1, lastSec = '';
  let S = 0, ST = 0, SV = 0, sel = null, look = 0, lookT = 0;
  const posR = V(0, 4.5, 14), tgtR = V(0, 2.4, 0), posH = V(), tgtH = V(); let snapH = true;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

  // On a computer the monitor shows Top, on a phone the clips. The other one takes its place on the screen after a short blink.
  let clipsKind = location.hash === '#fly' ? 'corridor' : 'strip', swap = null;
  const home = () => portrait || W < 761 || H < 481 ? clipsKind : 'top';
  function change(k, then) { if (hall.kind === k && !swap) return then?.(); if (swap?.k === k) { swap.then = then || swap.then; return; } if (still) { setHall(k); return then?.(); } swap = { k, then, t: 0 }; }
  function blink(dt) {
    const u = room.screenM.uniforms.dim; if (!swap) { u.value = 1; return; }
    const was = swap.t; swap.t += dt; if (was < .18 && swap.t >= .18) { const { k, then } = swap; setHall(k); then?.(); }
    u.value = Math.min(1, Math.abs(1 - swap.t / .18)); if (swap.t >= .36) { swap = null; u.value = 1; }
  }
  function dive(sec, id) {
    const k = sec === 'hot' ? 'top' : clipsKind; panel(null); select(null);
    if (hall.kind !== k) { if (mode === 'room') return change(k, () => dive(sec, id)); setHall(k); S = ST = -1; }
    const work = id && hall.items.find(x => x.id === id), at = clamp(work ? hall.toItem(work) : hall.toSection(hall.sections.find(x => x.key === sec) || hall.sections[0]), 0, hall.END);
    if (mode === 'hall') { ST = at; if (still || S < 0) { S = at; SV = 0; snapH = true; } mark(); return; }
    S = ST = at; SV = 0; snapH = true; mode = 'move'; dir = 1; B.classList.add('busy'); $('hall').hidden = false; if (still) p = .999; mark();
  }
  function leave() { if (mode !== 'hall') return; panel(null); select(null); mode = 'move'; dir = -1; showSound(); B.classList.add('busy'); if (still) p = .001; mark(); }
  function go(n) {
    if (mode === 'move') return;
    if (n === 'room') { mode === 'hall' ? leave() : panel(null); }
    else if (n === 'award' || n === 'about' || n === 'contact') { select(null); panel(n); }
    else if (n === 'screen') dive(home() === 'top' ? 'hot' : 'top');
    else if (n === 'clips') dive('top');
    else if (n === 'keys') room.tap();
    else if (n === 'list') { panel('list'); }
    else if (n === 'light') { room.toggleLight(); renderer.shadowMap.needsUpdate = true; }
    else dive(n);
  }
  // The first time inside the timeline, say how to move.
  let told = false; function tip() { if (told) return; told = true; $('tip').hidden = false; setTimeout(untip, 6000); }
  const untip = () => { $('tip').hidden = true; };
  mark = () => {
    const cur = openPanel && openPanel !== 'list' ? openPanel : mode === 'room' ? 'room' : secNow();
    document.querySelectorAll('[data-go]').forEach(b => { const on = b.dataset.go === cur || (cur === 'top' && b.dataset.go === 'clips'); b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
  };
  const secNow = () => { let k = hall.sections[0].key; for (const q of hall.sections) if (q.s <= S + hall.lead) k = q.key; return k; };

  function select(it) {
    if (sel) sel.sel = false; sel = it || null; B.classList.toggle('clip', !!sel); $('clip').hidden = !sel; if (!sel) return; untip();
    sel.sel = true; ST = clamp(hall.toItem(it), 0, hall.END); $('ct').textContent = it.t; $('ca').textContent = it.a; showCredit('ca', it); $('cy').hidden = !it.id; if (it.id) $('cy').href = 'https://youtu.be/' + it.id;
  }
  const step = d => { const i = hall.items.indexOf(sel); select(hall.items[(i + d + hall.items.length) % hall.items.length]); };

  // --- the simple timeline: always resting on one work, shown with its link
  const slide = it => { untip(); ST = it.s; settle = 0; };
  const shift = d => { const l = hall.items, i = l.indexOf(hall.nearest(ST)); slide(l[clamp(i + d, 0, l.length - 1)]); };
  let nowAt = null;
  function showNow() { const it = hall.nearest(S); if (it === nowAt) return; nowAt = it; $('nt').textContent = it.t; $('na').textContent = it.a; showCredit('na', it); $('na').classList.remove('ask'); showPlay(); $('nw').hidden = !it.id; if (it.id) $('nw').href = 'https://youtu.be/' + it.id; markFolks(); }
  // --- previews: stopping on a clip plays a piece of its chorus right where its cover stands
  const yt = document.createElement('div'), snd = document.createElement('button'); yt.id = 'yt'; $('hall').before(yt); snd.id = 'snd'; $('write').before(snd);
  const pp = document.createElement('button'); pp.id = 'pp'; pp.className = 'ico'; pp.hidden = true; pp.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path class="go" d="M7 4.5v15l12.5-7.5z"/><path class="stop" d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>'; $('nw').before(pp);
  const showPlay = () => { pp.hidden = !open || !nowAt || !nowAt.c; const on = chorus.playing && chorus.item === nowAt; pp.classList.toggle('on', on); pp.setAttribute('aria-label', on ? 'Pause the preview' : 'Play the preview'); };
  const toggle = it => { rest = .4; chorus.toggle(it); }; pp.addEventListener('click', () => toggle(nowAt));
  snd.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="yes" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="no" d="M17 9.5l5 5M22 9.5l-5 5"/></svg>';
  let sound = true, open = false, rest = 0, corner = V(); try { sound = localStorage.getItem('sound') !== 'off'; } catch (e) {}
  const roomy = () => portrait ? H >= 634 : H > 480, quiet = () => { chorus.hush(); if (rest >= .4) rest = -1; };
  chorus.init(yt, () => { if (chorus.dead) showSound(); if (nowAt) $('na').textContent = chorus.needs ? 'Tap the video to play it' : nowAt.a; $('na').classList.toggle('ask', chorus.needs); showPlay(); }); chorus.mute(!sound);
  function showSound() {
    snd.classList.toggle('on', sound); snd.setAttribute('aria-pressed', sound); snd.setAttribute('aria-label', 'Sound of the clips'); snd.title = sound ? 'Turn the sound off' : 'Turn the sound on'; const able = !chorus.dead && roomy(); B.classList.toggle('nosound', !able);
    const now = able && hall.kind === 'strip' && mode === 'hall'; if (now === open) return; open = now; rest = 0; if (!now) { chorus.hush(); yt.className = ''; } showPlay();
  }
  snd.addEventListener('click', () => { sound = !sound; try { localStorage.setItem('sound', sound ? 'on' : 'off'); } catch (e) {} chorus.mute(!sound); showSound(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); }); $('nw').addEventListener('click', quiet);
  // The player covers the picture of the work in the middle, but is never smaller than 200 by 200, the least YouTube allows.
  function place(it) {
    corner.set(-2.39, 1.7, 0); it.m.localToWorld(corner).project(camH); const x = (corner.x + 1) / 2 * W, y = (1 - corner.y) / 2 * H; corner.set(2.39, -.985, 0); it.m.localToWorld(corner).project(camH); const x2 = (corner.x + 1) / 2 * W, y2 = (1 - corner.y) / 2 * H;
    const w = Math.min(W, Math.max(200, Math.round(x2 - x) + 4)), h = Math.max(200, Math.round(y2 - y) + 2); if (yt.w !== w || yt.h !== h) { yt.w = w; yt.h = h; yt.style.width = w + 'px'; yt.style.height = h + 'px'; }
    yt.style.transform = `translate(${clamp((x + x2 - w) / 2, 4, Math.max(4, W - w - 4)).toFixed(1)}px,${((y + y2 - h) / 2).toFixed(1)}px)`;
    // On a phone the works stand so that the player fits between the menu and the controls
    if (portrait) hall.lift += clamp((y + y2) / 2 - (room4.top + room4.end) / 2, -3, 3) * (still ? 1 : .2);
  }
  const room4 = { top: 0, end: 0 };
  function listen(dt) {
    if (!open) return; const moving = drag && drag.moved || Math.abs(ST - S) > .06, far = Math.abs(S - nowAt.s) > .8 || Math.abs(ST - nowAt.s) > .8;
    if (openPanel || moving) { if (rest && (openPanel || far)) { chorus.hush(); rest = 0; } }
    else if (rest >= 0 && rest < .4) { rest += dt; if (rest >= .4) { chorus.play(nowAt); room4.top = $('style').getBoundingClientRect().bottom; room4.end = $('now').getBoundingClientRect().top; } }
    const seen = !openPanel && !moving && chorus.item === nowAt && (chorus.on || chorus.needs); yt.classList.toggle('show', seen); yt.classList.toggle('tap', seen && chorus.needs); if (seen) untip(); if (rest >= .4) place(nowAt);
  }
  $('nl').addEventListener('click', () => shift(-1)); $('nr').addEventListener('click', () => shift(1));
  // --- a small row under the works: by artist, by year or by billions of views. A tap brings up the works of a group and moves the timeline to the first of them.
  const folks = document.createElement('div'); folks.id = 'folks'; folks.setAttribute('role', 'group'); folks.setAttribute('aria-label', 'Find a work'); $('now').after(folks);
  let allGroups = null, groups = null, group = null, by = 'Artists';
  function findGroups() {
    const word = t => ` ${norm(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `, names = [...new Set(CLIPS.map(c => c.a.split(' ft. ')[0]))];
    // Duets count for both artists, so the title and the line under it are searched as well.
    const artists = names.map(name => ({ name, list: hall.items.filter(it => word(it.t + ' ' + it.a).includes(word(name))) })).sort((a, b) => b.list.length - a.list.length);
    const clips = CLIPS.map(c => hall.items.find(it => it.id === c.id)), split = f => { const m = new Map(); CLIPS.forEach((c, i) => { const k = f(c); m.has(k) || m.set(k, []); m.get(k).push(clips[i]); }); return [...m].map(([name, list]) => ({ name, list })); };
    // The clips stand in the order of their views. The views are added up, and the clip that passes a full billion closes its group.
    let sum = 0; const views = v => parseFloat(v) * ({ K: 1e3, M: 1e6, B: 1e9 }[v.slice(-1)] || 1) || 0, th = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
    return { Artists: artists, Years: split(c => c.y).sort((a, b) => b.name - a.name), Billions: split(c => { const n = Math.floor(sum / 1e9) + 1; sum += views(c.v); return `${th(n)} billion`; }) };
  }
  function showFolks() {
    folks.classList.toggle('open', !!group); folks.innerHTML = group ? `<button class="who" aria-label="Back to ${by}"><span aria-hidden="true">‹</span>${esc(group.name)}</button>` + group.list.map((it, i) => `<button class="pic" data-i="${i}" aria-label="${esc(it.t)}" title="${esc(it.t)}"><img src="thumbs/${it.id}.jpg" alt="" width="80" height="45"></button>`).join('')
      : `<span class="by" role="group" aria-label="Group by">${Object.keys(allGroups).map(k => `<button data-by="${k}" aria-pressed="${k === by}">${k}</button>`).join('')}</span>` + groups.map((g, i) => `<button data-g="${i}">${esc(g.name)} <i>${g.list.length}</i></button>`).join('');
    markFolks();
  }
  function markFolks() { if (!groups || !nowAt) return; [...folks.children].forEach(b => { if (b.className === 'by') return; const on = group ? group.list[b.dataset.i] === nowAt : groups[b.dataset.g].list.includes(nowAt); b.classList.toggle('on', on); if (on && group) { const w = folks.firstChild.offsetWidth + 24, x = b.offsetLeft - folks.scrollLeft; if (x < w || x > folks.clientWidth - 110) folks.scrollTo({ left: b.offsetLeft - w, behavior: still ? 'auto' : 'smooth' }); } }); }
  let folksAt = 0, pull = null;
  folks.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || pull?.moved) return;
    if (b.dataset.by) { by = b.dataset.by; groups = allGroups[by]; showFolks(); folks.scrollLeft = 0; folks.querySelector(`[data-by=${by}]`).focus({ preventScroll: true }); }
    else if (b.dataset.g) { folksAt = folks.scrollLeft; group = groups[b.dataset.g]; showFolks(); folks.scrollLeft = 0; slide(group.list[0]); folks.firstChild.focus({ preventScroll: true }); }
    else if (b.dataset.i) slide(group.list[b.dataset.i]);
    else { const i = groups.indexOf(group); group = null; showFolks(); folks.scrollLeft = folksAt; folks.querySelector(`[data-g="${i}"]`).focus({ preventScroll: true }); }
  });
  // With a mouse the row moves by wheel or by dragging it
  folks.addEventListener('wheel', e => { e.preventDefault(); folks.scrollLeft += (e.deltaY + e.deltaX) * (e.deltaMode ? 30 : 1); }, { passive: false });
  folks.addEventListener('pointerdown', e => { pull = e.pointerType === 'mouse' ? { x: e.clientX, left: folks.scrollLeft, moved: false } : null; });
  addEventListener('pointermove', e => { if (!pull || !e.buttons) return; const d = e.clientX - pull.x; if (Math.abs(d) > 5) pull.moved = true; if (pull.moved) folks.scrollLeft = pull.left - d; });
  folks.addEventListener('dragstart', e => e.preventDefault());

  function setHall(k) {
    const sec = hall && mode === 'hall' ? secNow() : null; select(null); hall = halls[k] ||= { strip: buildStrip, corridor: buildCorridor, top: buildTop }[k]();
    B.classList.toggle('strip', k === 'strip'); B.classList.toggle('board', k === 'top'); if (k !== 'top') { clipsKind = k; icon($('style'), k === 'strip' ? 'fly' : 'row', k === 'strip' ? 'Fly-through view' : 'Simple view'); } $('now').hidden = k !== 'strip'; nowAt = null; hovered = null; hall.items.forEach(i => { i.hover = false; }); miniAt = -1; look = lookT = 0; snapH = true; lastSec = '';
    $('tip').textContent = k === 'strip' ? 'Swipe left and right, or tap a cover.' : 'Swipe or scroll to move along the timeline. Tap a frame to open it.';
    SV = 0; if (k === 'top') S = ST = 0; else if (sec) S = ST = clamp(hall.toSection(hall.sections.find(q => q.key === sec) || hall.sections[hall.sections.length - 1]), 0, hall.END);
    if (k === 'strip') { if (!groups) { allGroups = findGroups(); groups = allGroups[by]; showFolks(); } } if (room) resize(); showSound();
  }
  $('style').addEventListener('click', () => { if (mode === 'hall') { panel(null); setHall(hall.kind === 'strip' ? 'corridor' : 'strip'); } });
  // A clip on the board, or in the Top list, opens at its place on the timeline, where its preview plays
  const openTop = it => { dive('top', it.id); };

  // --- dots over things in the room
  let dots = {};
  function setRoom(k) {
    kind = k; if (!rooms[k]) { rooms[k] = (k === 'retro' ? buildRoom : buildStudio)(renderer); rooms[k].start(); } room = rooms[k]; room.scene.add(veil); picKey = '';
    dots = {}; $('dots').textContent = ''; for (const [n, q] of Object.entries(room.spots)) { const b = document.createElement('button'); b.innerHTML = `<i></i><span>${esc(q.label)}</span>`; b.setAttribute('aria-label', q.label); b.addEventListener('click', () => go(n)); $('dots').append(b); dots[n] = b; }
    dots.screen.className = 'see'; icon($('swap'), k === 'retro' ? 'real' : 'retro', k === 'retro' ? 'Real room' : 'Retro room'); yawT = pitchT = 0; zoom = 1; resize();
  }
  $('swap').addEventListener('click', () => { if (mode === 'room') { panel(null); setRoom(kind === 'retro' ? 'studio' : 'retro'); } });
  const tmp = V();
  function placeDots() {
    for (const [n, q] of Object.entries(room.spots)) { const seen = q.obj.visible; tmp.copy(q.off); q.obj.localToWorld(tmp).project(camR); const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H, ok = seen && x > 8 && x < W - 8 && y > 64 && y < H - 64; dots[n].style.transform = `translate(${x}px,${y}px)`; dots[n].style.visibility = ok ? '' : 'hidden'; if (n !== 'screen') dots[n].classList.toggle('l', x > W * .7); }
  }

  // --- pointer
  let drag = null, flick = 0, settle = 0, hoverAt = null, hovered = null; const pts = new Map(); let pinch = 0;
  const hit = e => {
    ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2);
    if (mode === 'room') { ray.setFromCamera(ptr, camR); const h = ray.intersectObjects(room.pickable, true)[0]; return h && h.object.userData.act; }
    if (mode === 'hall') { ray.setFromCamera(ptr, camH); const h = ray.intersectObjects(hall.pick.filter(m => m.parent.visible), false)[0]; return h && h.object.userData.item; }
  };
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: pts.size > 1, from: hall.nearest?.(ST) }; cv.classList.add('drag'); });
  cv.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch && mode === 'room') zoom = clamp(zoom * pinch / d, .6, 1.15); pinch = d; if (drag) drag.moved = true; return; }
    if (e.pointerType === 'mouse') { mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true; if (!drag.moved) return;
      if (mode === 'room') { yawT = clamp(yawT - dx / W * 2.2, -.75, .75); pitchT = clamp(pitchT + dy / H * 1.2, -.12, .5); }
      else if (mode === 'hall' && hall.kind === 'strip') { untip(); ST = clamp(ST - dx * hall.unitsPerPx, 0, hall.END); const ms = Math.max(4, e.timeStamp - (drag.at || e.timeStamp - 16)); drag.at = e.timeStamp; flick += (-dx * hall.unitsPerPx / ms * 1000 - flick) * Math.min(1, ms / 40); }
      else if (mode === 'hall' && hall.kind !== 'top') { if (sel) select(null); if (Math.abs(e.clientX - drag.x0) > 1.3 * Math.abs(e.clientY - drag.y0) && e.pointerType === 'mouse') lookT = clamp(lookT + dx / W * 1.6, -.7, .7); else { untip(); ST = clamp(ST + (dy - (e.pointerType === 'mouse' ? 0 : dx)) * (portrait ? .075 : .06), 0, hall.END); } }
      return;
    }
    hoverAt = e;
  });
  // What is under the mouse is looked up at most once per frame.
  function hover() { const h = hit(hoverAt); hoverAt = null; if (h === hovered) return; hovered = h; cv.classList.toggle('hit', !!h); if (mode === 'room') for (const n in dots) dots[n].classList.toggle('hot', n === h); else hall.items.forEach(i => { i.hover = i === h; }); }
  const up = e => { if (hall.kind === 'strip' && mode === 'hall' && drag && drag.moved) { if (e.timeStamp - drag.at > 90) flick = 0; let to = hall.nearest(clamp(ST + clamp(flick * .22, -26, 26), 0, hall.END)); const dx = e.clientX - drag.x0; if (portrait && to === drag.from && Math.abs(dx) > 36) to = hall.items[clamp(hall.items.indexOf(to) - Math.sign(dx), 0, hall.items.length - 1)]; ST = to.s; flick = 0; settle = 0; } pts.delete(e.pointerId); pinch = 0; cv.classList.remove('drag'); if (drag && !drag.moved && e.type === 'pointerup') { if (openPanel) panel(null); else { const h = hit(e); if (mode === 'room' && h) go(h); else if (mode === 'hall') { if (hall.kind === 'top') { if (h) openTop(h); } else if (hall.kind !== 'strip') select(h && h !== sel ? h : null); else if (h) { if (open && h === nowAt && Math.abs(ST - h.s) < .1) toggle(h); slide(h); } } } } if (!pts.size) drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode ? 30 : 1); if (mode === 'room') { zoom = clamp(zoom + d * .0006, .5, 1.15); if (zoom <= .51) go('screen'); } else if (mode === 'hall' && hall.kind !== 'top') { if (sel) select(null); untip(); ST = clamp(ST + (d + e.deltaX) * (hall.kind === 'strip' ? .018 : .03), 0, hall.END); settle = .35; } }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.matches('input')) { if (e.key === 'Escape') panel(null); return; }
    if (e.key === 'Escape') { openPanel ? panel(null) : sel ? select(null) : leave(); return; }
    if (openPanel) return;
    if (mode === 'room' && e.key.length === 1 && !e.repeat) room.tap();
    const f = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (f && mode === 'hall') { e.preventDefault(); hall.kind === 'top' ? f > 0 && dive('top') : hall.kind === 'strip' ? shift(f) : sel ? step(f) : (ST = clamp(ST + f * 7, 0, hall.END)); }
    if (f && mode === 'room' && /Left|Right/.test(e.key)) yawT = clamp(yawT + f * .15, -.75, .75);
    if (e.key === 'Enter' && document.activeElement === cv) { if (mode === 'room') go('screen'); else if (mode === 'hall' && hall.kind === 'corridor' && !sel) select(hall.items.reduce((a, b) => Math.abs(b.s - S - 10) < Math.abs(a.s - S - 10) ? b : a)); }
  });
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  $('home').addEventListener('click', () => go('room')); $('enter').addEventListener('click', () => go('screen')); $('back').addEventListener('click', leave); $('all').addEventListener('click', () => panel('list'));
  $('prev').addEventListener('click', () => step(-1)); $('next').addEventListener('click', () => step(1)); $('cx').addEventListener('click', () => select(null));
  $('range').addEventListener('input', e => { untip(); ST = e.target.value / 1000 * hall.END; settle = .6; });

  // --- small timeline used as the scrubber
  function mini() {
    const c = $('mini'), r = $('scrub').getBoundingClientRect(); if (!r.width) { miniBase = null; return; }
    const d = Math.min(devicePixelRatio || 1, 2); c.width = r.width * d; c.height = r.height * d;
    miniBase = document.createElement('canvas'); miniBase.width = c.width; miniBase.height = c.height; const g = miniBase.getContext('2d'), X = s => clamp(s - hall.miniOff, 0, hall.END) / hall.END * c.width, col = { top: '#d2385a', films: '#c9a24a', clips: '#8a2238', concerts: '#5a5a60', directed: '#2f5a61' };
    hall.items.forEach((it, i) => { g.fillStyle = col[it.sec]; g.globalAlpha = i % 2 ? .75 : 1; const x = X(it.s), n = hall.items[i + 1]; g.fillRect(x, (it.side > 0 ? .5 : .16) * c.height, Math.max(2, Math.min(n ? X(n.s) * 1 - x : 9, 9 / hall.END * c.width) * 1.5), c.height * .3); });
  }
  let hudSays = '';
  function hud() {
    if (!miniBase || $('mini').width < 5) { mini(); miniAt = -1; } if (!miniBase || Math.abs(S - miniAt) < .02) return; miniAt = S;
    const c = $('mini'), g = c.getContext('2d'), x = 2 + S / hall.END * (c.width - 4); g.clearRect(0, 0, c.width, c.height); g.drawImage(miniBase, 0, 0); g.fillStyle = '#ff4a6a'; g.fillRect(x - 1.5, 0, 3, c.height); g.beginPath(); g.moveTo(x - 9, 0); g.lineTo(x + 9, 0); g.lineTo(x, 13); g.fill();
    if (document.activeElement !== $('range')) $('range').value = S / hall.END * 1000;
    const k = secNow(), q = hall.sections.find(a => a.key === k), n = hall.items.filter(i => i.sec === k && i.s < S + hall.leadItem).pop()?.n;
    const says = q.name + (n || ''); if (says !== hudSays) { hudSays = says; $('sec').textContent = q.name; $('pos').classList.toggle('n', !!n); $('pos').textContent = n ? `${n} of ${CLIPS.length}` : q.sub; } if (k !== lastSec) { lastSec = k; if (mode === 'hall') mark(); }
  }

  // --- cameras
  // A spring that never overshoots: it starts and stops softly and gives the same motion at 60 and 120 frames a second.
  const spring = (o, v, goal, w, dt) => { const e = Math.exp(-w * dt); for (const c of ['x', 'y', 'z']) { const x = o[c] - goal[c], q = (v[c] + w * x) * dt; o[c] = goal[c] + (x + q) * e; v[c] = (v[c] - w * q) * e; } };
  const posV = V(), tgtV = V(); let mxS = 0, myS = 0;
  function roomCam(dt) {
    const t = Math.tan(camR.fov * Math.PI / 360), a = camR.aspect; const w = room.view(portrait); let look = w.look, d = Math.max(w.hh / t, w.hw / (t * a)) * zoom + .3, y = yaw, x = pitch + .13;
    let f = mode === 'room' && room.focus[openPanel]; if (f && f.wide && portrait) f = null;
    if (f) { look = f.at(); d = f.d * (portrait ? 1.7 : 1); const sh = d * t; portrait ? look.y -= sh * ({ award: .36, contact: .5 }[openPanel] || .6) : look.x += sh * a * Math.min(.45, 220 / W); y = f.y; x = f.x; }
    const goal = V(look.x + Math.sin(y) * Math.cos(x) * d, look.y + Math.sin(x) * d, look.z + Math.cos(y) * Math.cos(x) * d), w2 = drag ? 26 : 7; if (still) { posR.copy(goal); tgtR.copy(look); } else { spring(posR, posV, goal, w2, dt); spring(tgtR, tgtV, look, w2, dt); }
    camR.position.copy(posR); const tg = tgtR.clone();
    const u = room.screenM.uniforms; if (p > 0) { const e = ease(p); aim(); camR.position.lerp(camE.position, e); tg.lerp(V(camE.position.x, camE.position.y, room.glass.z - .8), Math.min(1, e * 1.6)); u.mixv.value = ease(clamp((p - .4) / .52, 0, 1)); } else u.mixv.value = 0; veil.visible = u.mixv.value > 0 || veil.warm; veil.warm = false;
    camR.lookAt(tg);
  }

  // --- the page on the monitor
  // camE is where the way in ends. There the works on the monitor stand exactly where they stand on the page.
  const camE = new THREE.PerspectiveCamera(35, 1, .1, 120), END = new THREE.Matrix4(), part = new THREE.Vector4(0, 0, 1, 1), q1 = V(); let picKey = '';
  const veilU = { hall: { value: null }, rect: { value: part }, end: { value: END }, mixv: { value: 0 } };
  // Around the monitor the room gives way to the rest of the page.
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShaderMaterial({ uniforms: veilU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'uniform mat4 end;varying vec4 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=end*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D hall;uniform vec4 rect;uniform float mixv;varying vec4 at;void main(){ vec2 s=at.xy/at.w*.5+.5,q=(s-rect.xy)/rect.zw; vec3 h=texture2D(hall,clamp(q,0.,1.)).rgb; h=mix(h,vec3(.0033,.003,.0037),max(smoothstep(0.,.25,length(max(abs(s-.5)-.5,0.))),smoothstep(0.,.05,length(max(abs(q-.5)-.5,0.))))); gl_FragColor=vec4(h,mixv);
      #include <colorspace_fragment>
    }` })); veil.renderOrder = 10; veil.frustumCulled = false; veil.visible = false;
  function aim() {
    const g = room.glass, t = Math.tan(camR.fov * Math.PI / 360), a = camR.aspect, wide = Math.max(1.1, portrait ? .6 * g.w / g.h : hall.fit ? hall.fit() * g.w / g.h : 0), dz = g.edge + g.w / (t * a * wide); // wide: the glass against the width of the page
    let y = 0; if (hall.mid) { hallCam(0); camH.updateMatrixWorld(); y = q1.set(...hall.mid()).project(camH).y; }
    camE.fov = camR.fov; camE.aspect = a; camE.updateProjectionMatrix(); camE.position.set(g.x, g.y - y * t * dz, g.z + dz); camE.updateMatrixWorld(); END.multiplyMatrices(camE.projectionMatrix, camE.matrixWorldInverse);
    room.screenM.uniforms.end.value = END; room.screenM.uniforms.rect.value = part;
  }
  // The part of the page that is needed: all of the glass and the page around it, or only what `cam` sees of them.
  function crop(cam) {
    const g = room.glass; let x0 = 0, x1 = 1, y0 = 0, y1 = 1; const at = (x, y, z) => { q1.set(x, y, z).applyMatrix4(END); return [q1.x * .5 + .5, q1.y * .5 + .5]; };
    for (const i of [-1, 1]) for (const z of [g.z, g.z + g.edge]) { const [x, y] = at(g.x + i * g.w, g.y + i * g.h, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); if (!cam) { y0 = i < 0 ? Math.min(z === g.z ? 1 : y0, y) : y0; y1 = i > 0 ? Math.max(z === g.z ? 0 : y1, y) : y1; } else { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (cam) {
      cam.updateMatrixWorld(); let a0 = 9, a1 = -9, b0 = 9, b1 = -9, ok = true; for (const i of [-1, 1]) for (const j of [-1, 1]) { const d = V(i, j, .5).unproject(cam).sub(cam.position); if (d.z > -.01) { ok = false; break; } d.multiplyScalar((g.z - cam.position.z) / d.z).add(cam.position); const [x, y] = at(d.x, d.y, g.z); a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
      if (ok) { const m = .05 * (1 - ease(p)); x0 = Math.max(x0, a0 - m); x1 = Math.min(x1, a1 + m); y0 = Math.max(y0, b0 - m); y1 = Math.min(y1, b1 + m); }
    }
    part.set(x0, y0, x1 - x0, y1 - y0);
  }
  function page(to) {
    camH.setViewOffset(W, H, part.x * W, (1 - part.y - part.w) * H, part.z * W, part.w * H); renderer.setRenderTarget(to); renderer.render(hall.scene, camH); renderer.setRenderTarget(null); camH.clearViewOffset();
    room.screenM.uniforms.hall.value = veilU.hall.value = to.texture;
  }
  function hallCam(dt) {
    let pos, tg; const t = Math.tan(camH.fov * Math.PI / 360);
    if (hall.cam) [pos, tg] = hall.cam(S, sel, camH, V, still ? 0 : mxS, still ? 0 : myS);
    else if (sel) {
      const g = sel.g, k = sel.k * g.scale.x, w = CARD_W * k, h = CARD_H * k, n = V(0, 0, 1).applyQuaternion(g.quaternion), d = Math.max(w / 2 / (t * camH.aspect) * 1.12, h / 2 / t * (portrait ? 1.2 : 1.6)), c = V(0, (CARD_H * sel.k / 2 + .55), 0).multiplyScalar(g.scale.x).add(g.position);
      const down = portrait ? .12 : .16; tg = c.clone().add(V(0, -d * t * down, 0)); pos = tg.clone().addScaledVector(n, d); pos.y += .05;
    } else {
      const a = PATH(S), b = PATH(S + 14), hgt = portrait ? 3 : 2.7; pos = V(a.x, a.y + hgt, a.z); tg = V(b.x, b.y + (portrait ? 2.1 : 2.5), b.z);
      const o = look - (still ? 0 : mx * .12); if (o) tg.sub(pos).applyAxisAngle(V(0, 1, 0), o).add(pos); if (!still) pos.y -= my * .25;
    }
    const k = snapH || still || hall.cam ? 1 : 1 - Math.exp(-dt * (sel ? 4.5 : 9)); posH.lerp(pos, k); tgtH.lerp(tg, k); snapH = false; camH.position.copy(posH); camH.lookAt(tgtH);
  }

  // --- loop
  let prev = 0, T = 0, step1 = 1 / 60, n = 0, sum = 0, before = 0, tries = 0;
  // If a device can't keep up, the picture gets a little less sharp until it moves freely. If that doesn't help, it goes back.
  function pace(raw) {
    if (raw > .15 || T < 2.5 || tries > 5 || document.hidden) { n = sum = 0; return; } sum += raw; if (++n < 50) return; const avg = sum / n; n = sum = 0;
    if (before && avg > before * .93) { ratio /= .82; tries = 9; sharpness(); return; }
    const low = (devicePixelRatio || 1) >= 2 ? 1 : .7; if (avg > .0195 && ratio > low) { before = avg; ratio = Math.max(low, ratio * .82); tries++; sharpness(); } else before = 0;
  }
  // The page on the monitor is drawn once, and again only when a cover arrives or the window changes. The way in then has nothing left to load.
  function ready() {
    if (mode !== 'room') return; const key = [W, H, kind, hall.kind, hall.lift, S.toFixed(2), hall.items.reduce((n, i) => n + (i.tex ? 1 : 0), 0)].join(); if (key === picKey) return; picKey = key;
    hall.update(0, S, 0, true, 1); snapH = true; hallCam(0); aim(); crop();
    const px = Math.min(2048, W * ratio * 1.5); pic.setSize(Math.round(px), Math.round(px * part.w * H / (part.z * W))); page(pic);
    if (!hall.warm && hall.items.some(i => i.tex)) { hall.warm = true; renderer.render(hall.scene, camH); veil.warm = true; if (hall.kind === 'top') { const next = halls[clipsKind]; next.update(0, 0, 0, true, 1); renderer.compile(next.scene, camH); } } // everything the way in and the page need is made ready now; the room is drawn over it in the same frame
  }
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; step1 += (clamp(raw, .001, .05) - step1) * (raw > .04 ? 1 : .25); const dt = step1; T += dt; pace(raw); // small timer jitter is smoothed out
    if (mode === 'move') {
      p = clamp(p + dir * dt / 2.1, 0, 1);
      if (dir > 0 && p >= 1) { mode = 'hall'; B.classList.remove('in-room', 'busy'); tip(); mark(); showSound(); }
      if (dir < 0 && p <= 0) { mode = 'room'; B.classList.add('in-room'); B.classList.remove('busy'); $('hall').hidden = true; mark(); change(home()); }
    }
    const f = 1 - Math.exp(-dt * (drag ? 24 : 7)), fm = 1 - Math.exp(-dt * 6); mxS += (mx - mxS) * fm; myS += (my - myS) * fm; if (hoverAt && !drag) hover(); yaw += (yawT + (still ? 0 : mx * .07) - yaw) * f; pitch += (pitchT + (still ? 0 : my * .03) - pitch) * f; look += (lookT - look) * f; if (!drag) lookT *= 1 - dt * .8;
    if (settle > 0 && !drag) { settle -= dt; if (settle <= 0 && hall.kind === 'strip') ST = hall.nearest(ST).s; }
    const v = ST - S; if (still) S = ST; else { const w = hall.kind === 'strip' ? drag ? 40 : 11 : 6, e = Math.exp(-w * dt), x = -v, q = (SV + w * x) * dt; S = ST + (x + q) * e; SV = (SV - w * q) * e; }
    nextCard(renderer, S); blink(dt); ready();
    if (mode !== 'room') { hallCam(dt); hall.update(T, S, v, still, dt); }
    if (mode !== 'hall') { roomCam(dt); room.update(T, dt, still); if (mode === 'room') placeDots(); }
    if (mode !== 'room' && hall.kind === 'strip') { showNow(); listen(dt); }
    if (mode === 'hall') { hud(); renderer.setRenderTarget(null); renderer.render(hall.scene, camH); }
    else { if (mode === 'move') { hud(); crop(camR); veilU.mixv.value = room.screenM.uniforms.mixv.value; page(rt); } renderer.render(room.scene, camR); }
  }
  addEventListener('resize', resize); if (location.hash === '#fly') { setHall('strip'); setHall('corridor'); } else setHall('strip'); setRoom(location.hash === '#retro' ? 'retro' : 'studio'); if (home() === 'top') setHall('top'); swap = null; mark(); cv.classList.add('on'); requestAnimationFrame(frame);
}
}
