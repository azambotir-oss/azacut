{
const $ = id => document.getElementById(id), B = document.body, cv = $('gl');
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Lists in the panels work even without 3D
const works = [...CLIPS.map(c => ({ t: c.t, d: `${c.a}${c.v ? ` · ${c.v} views` : ''}`, id: c.id })), { t: 'Daydi shamol', d: 'Feature film · Editor and colorist', id: 'CiZ2JErUS4Q' }, ...CONCERTS, ...DIRECTED.map(c => ({ ...c, d: `Directed · ${c.d}` }))];
$('list').innerHTML = works.map(w => `<a href="https://youtu.be/${w.id}" target="_blank" rel="noopener"><img src="thumbs/${w.id}.jpg" alt="" loading="lazy" width="96" height="54"><span><b>${esc(w.t)}</b><small>${esc(w.d)}</small></span></a>`).join('');
$('artists').innerHTML = ARTISTS.map(a => `<a href="https://www.youtube.com/@${a.h}" target="_blank" rel="noopener">${esc(a.n)}</a>`).join(' · ');
const norm = t => t.toLowerCase().replace(/[’'ʻ`]/g, '');
$('q').addEventListener('input', e => { const q = norm(e.target.value.trim()); [...$('list').children].forEach((a, i) => { a.hidden = !norm(works[i].t + ' ' + works[i].d).includes(q); }); });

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
  B.classList.add('flat'); const go = n => panel(n === 'award' || n === 'about' || n === 'contact' ? n : 'list');
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go))); go('list');
}
if (renderer) Promise.race([Promise.all([document.fonts.load(`800 40px Archivo`), document.fonts.load(`600 40px Archivo`)]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start);

function start() {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; 
  const rooms = {}, halls = {}; let room, kind, hall;
  const camR = new THREE.PerspectiveCamera(35, 1, .1, 120), camH = new THREE.PerspectiveCamera(58, 1, .1, 160);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = p => p * p * (3 - 2 * p);
  let W = 1, H = 1, portrait = false, ratio = Math.min(devicePixelRatio || 1, 2);

  function resize() {
    W = innerWidth; H = innerHeight; portrait = W / H < .85; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camR.aspect = camH.aspect = W / H; camH.fov = hall.fov(portrait); camR.updateProjectionMatrix(); camH.updateProjectionMatrix();
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(s.x, s.y); room.screenM.uniforms.res.value.copy(s);
    room.layout(portrait); renderer.shadowMap.needsUpdate = true; hall.layout(portrait); mini();
  }

  // --- state
  let mode = 'room', p = 0, dir = 0;                       // p: 0 in the room, 1 through the screen
  let yaw = 0, pitch = 0, yawT = 0, pitchT = 0, zoom = 1, mx = 0, my = 0;
  let miniBase = null, miniAt = -1, lastSec = '';
  let S = 0, ST = 0, sel = null, look = 0, lookT = 0;
  const posR = V(0, 4.5, 14), tgtR = V(0, 2.4, 0), posH = V(), tgtH = V(); let snapH = true;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

  function music() { const on = sound.toggle(); $('snd').classList.toggle('on', on); $('snd').setAttribute('aria-pressed', on); }
  $('snd').addEventListener('click', music);
  document.addEventListener('click', e => { if (e.target.closest('button,a') && !e.target.closest('#snd')) sound.click(); });

  function dive(sec) {
    const q = hall.sections.find(x => x.key === sec) || hall.sections[0]; panel(null); select(null);
    const at = clamp(hall.toSection(q), 0, hall.END);
    if (mode === 'hall') { ST = at; if (still) S = at; return; }
    S = ST = at; snapH = true; mode = 'move'; dir = 1; sound.whoosh(); B.classList.add('busy'); $('hall').hidden = false; if (still) p = .999; mark();
  }
  function leave() { if (mode !== 'hall') return; panel(null); select(null); mode = 'move'; dir = -1; sound.whoosh(); B.classList.add('busy'); if (still) p = .001; mark(); }
  function go(n) {
    if (mode === 'move') return;
    if (n === 'room') { mode === 'hall' ? leave() : panel(null); }
    else if (n === 'award' || n === 'about' || n === 'contact') { select(null); panel(n); }
    else if (n === 'screen') dive('top');
    else if (n === 'clips') dive('top');
    else if (n === 'music') music();
    else if (n === 'keys') { sound.key(); room.tap(); }
    else if (n === 'list') { panel('list'); }
    else if (n === 'light') { room.toggleLight(); renderer.shadowMap.needsUpdate = true; }
    else dive(n);
  }
  // The first time inside the timeline, say how to move.
  let told = false; function tip() { if (told) return; told = true; $('tip').hidden = false; }
  const untip = () => { $('tip').hidden = true; };
  mark = () => {
    const cur = openPanel && openPanel !== 'list' ? openPanel : mode === 'room' ? 'room' : secNow();
    document.querySelectorAll('[data-go]').forEach(b => { const on = b.dataset.go === cur || (cur === 'top' && b.dataset.go === 'clips'); b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
  };
  const secNow = () => { let k = hall.sections[0].key; for (const q of hall.sections) if (q.s <= S + hall.lead) k = q.key; return k; };

  function select(it) {
    if (sel) sel.sel = false; sel = it || null; B.classList.toggle('clip', !!sel); $('clip').hidden = !sel; if (!sel) return; untip();
    sel.sel = true; ST = clamp(hall.toItem(it), 0, hall.END); $('ct').textContent = it.t; $('ca').textContent = it.a; $('cy').hidden = !it.id; if (it.id) $('cy').href = 'https://youtu.be/' + it.id;
  }
  const step = d => { const i = hall.items.indexOf(sel); select(hall.items[(i + d + hall.items.length) % hall.items.length]); };

  // --- the simple timeline: always resting on one work, shown with its link
  const slide = it => { untip(); ST = it.s; settle = 0; };
  const shift = d => { const l = hall.items, i = l.indexOf(hall.nearest(ST)); slide(l[clamp(i + d, 0, l.length - 1)]); };
  let nowAt = null;
  function showNow() { const it = hall.nearest(S); if (it === nowAt) return; nowAt = it; $('nt').textContent = it.t; $('na').textContent = it.a; $('nw').hidden = !it.id; if (it.id) $('nw').href = 'https://youtu.be/' + it.id; }
  $('nl').addEventListener('click', () => shift(-1)); $('nr').addEventListener('click', () => shift(1));
  function setHall(k) {
    const sec = hall && mode === 'hall' ? secNow() : null; select(null); hall = halls[k] ||= (k === 'strip' ? buildStrip : buildCorridor)();
    B.classList.toggle('strip', k === 'strip'); $('style').textContent = k === 'strip' ? 'Fly-through view' : 'Simple view'; $('now').hidden = k !== 'strip'; nowAt = null; miniAt = -1; look = lookT = 0; snapH = true; lastSec = '';
    $('tip').textContent = k === 'strip' ? 'Swipe or scroll left and right.' : 'Swipe or scroll to move along the timeline. Tap a frame to open it.';
    if (sec) S = ST = clamp(hall.toSection(hall.sections.find(q => q.key === sec) || hall.sections[hall.sections.length - 1]), 0, hall.END);
    if (room) resize();
  }
  $('style').addEventListener('click', () => { if (mode === 'hall') { panel(null); setHall(hall.kind === 'strip' ? 'corridor' : 'strip'); } });

  // --- dots over things in the room
  let dots = {};
  function setRoom(k) {
    kind = k; if (!rooms[k]) { rooms[k] = (k === 'retro' ? buildRoom : buildStudio)(renderer); rooms[k].start(); } room = rooms[k]; room.screenM.uniforms.hall.value = rt.texture;
    dots = {}; $('dots').textContent = ''; for (const [n, q] of Object.entries(room.spots)) { const b = document.createElement('button'); b.innerHTML = `<i></i><span>${esc(q.label)}</span>`; b.setAttribute('aria-label', q.label); b.addEventListener('click', () => go(n)); $('dots').append(b); dots[n] = b; }
    dots.screen.className = 'see'; $('swap').textContent = k === 'retro' ? 'Real room' : 'Retro room'; yawT = pitchT = 0; zoom = 1; resize();
  }
  $('swap').addEventListener('click', () => { if (mode === 'room') { panel(null); setRoom(kind === 'retro' ? 'studio' : 'retro'); } });
  const tmp = V();
  function placeDots() {
    for (const [n, q] of Object.entries(room.spots)) { const seen = q.obj.visible; tmp.copy(q.off); q.obj.localToWorld(tmp).project(camR); const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H, ok = seen && x > 8 && x < W - 8 && y > 64 && y < H - 64; dots[n].style.transform = `translate(${x}px,${y}px)`; dots[n].style.visibility = ok ? '' : 'hidden'; if (n !== 'screen') dots[n].classList.toggle('l', x > W * .7); }
  }

  // --- pointer
  let drag = null, flick = 0, settle = 0; const pts = new Map(); let pinch = 0;
  const hit = e => {
    ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2);
    if (mode === 'room') { ray.setFromCamera(ptr, camR); const h = ray.intersectObjects(room.pickable, true)[0]; return h && h.object.userData.act; }
    if (mode === 'hall') { ray.setFromCamera(ptr, camH); const h = ray.intersectObjects(hall.pick.filter(m => m.parent.visible), false)[0]; return h && h.object.userData.item; }
  };
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: pts.size > 1 }; cv.classList.add('drag'); });
  cv.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch && mode === 'room') zoom = clamp(zoom * pinch / d, .6, 1.15); pinch = d; if (drag) drag.moved = true; return; }
    if (e.pointerType === 'mouse') { mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true; if (!drag.moved) return;
      if (mode === 'room') { yawT = clamp(yawT - dx / W * 2.2, -.75, .75); pitchT = clamp(pitchT + dy / H * 1.2, -.12, .5); }
      else if (mode === 'hall' && hall.kind === 'strip') { untip(); ST = clamp(ST - dx * hall.unitsPerPx, 0, hall.END); flick = -dx * hall.unitsPerPx; }
      else if (mode === 'hall') { if (sel) select(null); if (Math.abs(e.clientX - drag.x0) > 1.3 * Math.abs(e.clientY - drag.y0) && e.pointerType === 'mouse') lookT = clamp(lookT + dx / W * 1.6, -.7, .7); else { untip(); ST = clamp(ST + (dy - (e.pointerType === 'mouse' ? 0 : dx)) * (portrait ? .075 : .06), 0, hall.END); } }
      return;
    }
    const h = hit(e); cv.classList.toggle('hit', !!h);
    if (mode === 'room') for (const n in dots) dots[n].classList.toggle('hot', n === h); else hall.items.forEach(i => { i.hover = i === h; });
  });
  const up = e => { if (hall.kind === 'strip' && mode === 'hall' && drag && drag.moved) { ST = clamp(ST + flick * 5, 0, hall.END); flick = 0; settle = .05; } pts.delete(e.pointerId); pinch = 0; cv.classList.remove('drag'); if (drag && !drag.moved && e.type === 'pointerup') { if (openPanel) panel(null); else { const h = hit(e); if (mode === 'room' && h) go(h); else if (mode === 'hall') hall.kind === 'strip' ? h && slide(h) : select(h && h !== sel ? h : null); } } if (!pts.size) drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode ? 30 : 1); if (mode === 'room') { zoom = clamp(zoom + d * .0006, .5, 1.15); if (zoom <= .51) dive('top'); } else if (mode === 'hall') { if (sel) select(null); untip(); ST = clamp(ST + (d + e.deltaX) * (hall.kind === 'strip' ? .018 : .03), 0, hall.END); settle = .35; } }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.matches('input')) { if (e.key === 'Escape') panel(null); return; }
    if (e.key === 'Escape') { openPanel ? panel(null) : sel ? select(null) : leave(); return; }
    if (openPanel) return;
    if (mode === 'room' && e.key.length === 1 && !e.repeat) { sound.key(); room.tap(); }
    const f = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (f && mode === 'hall') { e.preventDefault(); hall.kind === 'strip' ? shift(f) : sel ? step(f) : (ST = clamp(ST + f * 7, 0, hall.END)); }
    if (f && mode === 'room' && /Left|Right/.test(e.key)) yawT = clamp(yawT + f * .15, -.75, .75);
    if (e.key === 'Enter' && document.activeElement === cv) { if (mode === 'room') go('screen'); else if (mode === 'hall' && hall.kind !== 'strip' && !sel) select(hall.items.reduce((a, b) => Math.abs(b.s - S - 10) < Math.abs(a.s - S - 10) ? b : a)); }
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
  function hud() {
    if (!miniBase || $('mini').width < 5) { mini(); miniAt = -1; } if (!miniBase || Math.abs(S - miniAt) < .02) return; miniAt = S;
    const c = $('mini'), g = c.getContext('2d'), x = 2 + S / hall.END * (c.width - 4); g.clearRect(0, 0, c.width, c.height); g.drawImage(miniBase, 0, 0); g.fillStyle = '#ff4a6a'; g.fillRect(x - 1.5, 0, 3, c.height); g.beginPath(); g.moveTo(x - 9, 0); g.lineTo(x + 9, 0); g.lineTo(x, 13); g.fill();
    if (document.activeElement !== $('range')) $('range').value = S / hall.END * 1000;
    const k = secNow(), q = hall.sections.find(a => a.key === k), n = k === 'clips' ? hall.items.filter(i => i.sec === 'clips' && i.s < S + hall.leadItem).pop()?.n : 0;
    $('sec').textContent = q.name; $('pos').textContent = n ? `${n} of ${CLIPS.length}` : q.sub; if (k !== lastSec) { lastSec = k; if (mode === 'hall') mark(); }
  }

  // --- cameras
  function roomCam(dt) {
    const t = Math.tan(camR.fov * Math.PI / 360), a = camR.aspect; const w = room.view(portrait); let look = w.look, d = Math.max(w.hh / t, w.hw / (t * a)) * zoom + .3, y = yaw, x = pitch + .13;
    let f = mode === 'room' && room.focus[openPanel]; if (f && f.wide && portrait) f = null;
    if (f) { look = f.at(); d = f.d * (portrait ? 1.7 : 1); const sh = d * t; portrait ? look.y -= sh * ({ award: .36, contact: .5 }[openPanel] || .6) : look.x += sh * a * Math.min(.45, 220 / W); y = f.y; x = f.x; }
    const goal = V(look.x + Math.sin(y) * Math.cos(x) * d, look.y + Math.sin(x) * d, look.z + Math.cos(y) * Math.cos(x) * d), k = still ? 1 : 1 - Math.exp(-dt * 5); posR.lerp(goal, k); tgtR.lerp(look, k);
    camR.position.copy(posR); const tg = tgtR.clone();
    if (p > 0) { const e = ease(p), E = room.eye, dz = Math.min(room.fill[0] / t, room.fill[1] / (t * a)) * .82; camR.position.lerp(V(E.x, E.y, E.z + dz), e); tg.lerp(V(E.x, E.y, E.z - .8), Math.min(1, e * 1.6)); room.screenM.uniforms.mixv.value = ease(clamp((p - .3) / .45, 0, 1)); } else room.screenM.uniforms.mixv.value = 0;
    camR.lookAt(tg);
  }
  function hallCam(dt) {
    let pos, tg; const t = Math.tan(camH.fov * Math.PI / 360);
    if (hall.kind === 'strip') [pos, tg] = hall.cam(S, sel, camH, V, still ? 0 : mx, still ? 0 : my);
    else if (sel) {
      const g = sel.g, k = sel.k * g.scale.x, w = CARD_W * k, h = CARD_H * k, n = V(0, 0, 1).applyQuaternion(g.quaternion), d = Math.max(w / 2 / (t * camH.aspect) * 1.12, h / 2 / t * (portrait ? 1.2 : 1.6)), c = V(0, (CARD_H * sel.k / 2 + .55), 0).multiplyScalar(g.scale.x).add(g.position);
      const down = portrait ? .12 : .16; tg = c.clone().add(V(0, -d * t * down, 0)); pos = tg.clone().addScaledVector(n, d); pos.y += .05;
    } else {
      const a = PATH(S), b = PATH(S + 14), hgt = portrait ? 3 : 2.7; pos = V(a.x, a.y + hgt, a.z); tg = V(b.x, b.y + (portrait ? 2.1 : 2.5), b.z);
      const o = look - (still ? 0 : mx * .12); if (o) tg.sub(pos).applyAxisAngle(V(0, 1, 0), o).add(pos); if (!still) pos.y -= my * .25;
    }
    const k = snapH || still ? 1 : 1 - Math.exp(-dt * (hall.kind === 'strip' ? 16 : sel ? 4.5 : 9)); posH.lerp(pos, k); tgtH.lerp(tg, k); snapH = false; camH.position.copy(posH); camH.lookAt(tgtH);
  }

  // --- loop
  let prev = 0, T = 0, slow = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; const dt = clamp(raw, .001, .05); T += dt;
    if (raw < .2 && T > 3) { slow = slow * .95 + raw * .05; if (slow > .034 && ratio > 1) { ratio = Math.max(1, ratio * .8); slow = .016; resize(); } }
    if (mode === 'move') {
      p = clamp(p + dir * dt / 2.1, 0, 1);
      if (dir > 0 && p >= 1) { mode = 'hall'; B.classList.remove('in-room', 'busy'); tip(); mark(); }
      if (dir < 0 && p <= 0) { mode = 'room'; B.classList.add('in-room'); B.classList.remove('busy'); $('hall').hidden = true; mark(); }
    }
    const f = 1 - Math.exp(-dt * 6); yaw += (yawT + (still ? 0 : mx * .07) - yaw) * f; pitch += (pitchT + (still ? 0 : my * .03) - pitch) * f; look += (lookT - look) * f; if (!drag) lookT *= 1 - dt * .8;
    if (settle > 0 && !drag) { settle -= dt; if (settle <= 0 && hall.kind === 'strip') ST = hall.nearest(ST).s; }
    const v = ST - S; S = still ? ST : S + v * (1 - Math.exp(-dt * (hall.kind === 'strip' ? 8 : 4)));
    if (mode !== 'room') { hallCam(dt); hall.update(T, S, v, still); }
    if (mode !== 'hall') { roomCam(dt); room.update(T, dt, still); if (mode === 'room') placeDots(); }
    if (mode !== 'room' && hall.kind === 'strip') showNow();
    if (mode === 'hall') { hud(); renderer.setRenderTarget(null); renderer.render(hall.scene, camH); }
    else { if (mode === 'move') { hud(); renderer.setRenderTarget(rt); renderer.render(hall.scene, camH); renderer.setRenderTarget(null); } renderer.render(room.scene, camR); }
  }
  addEventListener('resize', resize); setHall(location.hash === '#fly' ? 'corridor' : 'strip'); setRoom(location.hash === '#retro' ? 'retro' : 'studio'); mark(); cv.classList.add('on'); requestAnimationFrame(frame);
}
}
