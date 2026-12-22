// The simple timeline: works stand in one row, the visitor moves left and right, and the one at the playhead is big.
// Has the same shape as the corridor (items, sections, update, cam), so main.js can swap one for the other.
const COVER = { w: 4.78, h: 2.685, y: .3575 }; // the picture on a card, measured from the middle of the card
function buildStrip() {
  const root = document.documentElement;
  const scene = new THREE.Scene(), BG = '#0b0a0c'; scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 16, 38);
  const items = [], sections = [], D = 4.3; let s = 0;
  const section = (key, name, sub) => { sections.push({ key, name, sub, s }); };
  const put = o => { items.push({ ...o, s, k: 1, side: items.length % 2 ? 1 : -1, sec: sections[sections.length - 1].key }); s += D; };
  section('top', 'Most viewed', 'My top 5 music videos'); CLIPS.slice(0, 5).forEach((c, i) => put({ c: c.c, t: c.t, a: `${c.a} · ${c.v} views`, id: c.id, n: i + 1, top: true }));
  section('films', 'Films', 'Oltin Humo 2025, Best Film Editing'); put({ c: 960, len: 30, t: 'Daydi shamol', a: 'My first film · Editor and colorist', id: 'CiZ2JErUS4Q' }); put({ t: 'Musiqa bu sevgi', a: 'Feature film · Editor · Coming soon' });
  section('clips', 'Music videos', '5 billion+ combined YouTube views'); CLIPS.slice(5).forEach((c, i) => put({ c: c.c, t: c.t, a: `${c.a}${c.v ? ` · ${c.v} views` : ''}`, id: c.id, n: i + 6 }));
  section('concerts', 'Concert films', 'Full live shows'); CONCERTS.forEach(c => put({ c: c.c, t: c.t, a: c.d, id: c.id }));
  section('directed', 'Directed', 'Music videos I directed'); DIRECTED.forEach(c => put({ c: c.c, t: c.t, a: c.d, id: c.id }));
  const END = items[items.length - 1].s;
  const color = { top: '#a8324a', films: '#b08a3c', clips: '#7a1e2e', concerts: '#55555c', directed: '#2f5a61' };
  const basic = (c, more = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...more });

  // Works
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
  // On a phone only the cover itself is shown, in the shape of the video that plays in its place. The title stands right below it anyway.
  const bare = new THREE.PlaneGeometry(COVER.w, COVER.h).translate(0, COVER.y, 0); { const p = bare.attributes.position; for (let i = 0; i < p.count; i++) bare.attributes.uv.setXY(i, p.getX(i) / CARD_W + .5, p.getY(i) / CARD_H + .5); }
  items.forEach(it => {
    const g = it.g = new THREE.Group(); g.position.x = it.s; scene.add(g);
    it.m = new THREE.Mesh(geo, basic('#2a1218')); it.r = new THREE.Mesh(geo, basic('#0a0506', { side: THREE.DoubleSide })); it.r.scale.y = -1; it.m.userData.item = it; it.lit = .4; g.add(it.m, it.r);
  });

  // The edit track in front of them, lying like a desk
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(END + 160, 60).rotateX(-Math.PI / 2), basic('#121114', { transparent: true, opacity: .87, depthWrite: false })); floor.position.set(END / 2, 0, 27); floor.renderOrder = 1; scene.add(floor);
  const flat = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), M = new THREE.Matrix4(), C = new THREE.Color();
  const many = (g, list, mat) => { const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach(([x, z, w, c], i) => { M.makeScale(w, 1, 1); M.setPosition(x, .03, z); m.setMatrixAt(i, M); m.setColorAt(i, C.set(c)); }); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); return m; };
  many(flat(1, 1), items.map(it => [it.s, 2.7, D - .25, color[it.sec]]), basic('#ffffff', { transparent: true, opacity: .95, depthWrite: false }));
  many(flat(1, .16), items.map(it => [it.s, 2.28, D - .25, '#ffffff']), basic('#ffffff', { transparent: true, opacity: .18, depthWrite: false }));
  const ticks = []; for (let x = -30; x < END + 30; x += D / 8) ticks.push([x, 1.75, .04, '#8c8c92']); many(flat(1, .35), ticks, basic('#ffffff', { transparent: true, opacity: .7, depthWrite: false }));

  // Audio under the picture track
  const NB = 170, bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, 1, .12), basic('#ffffff'), NB); bars.frustumCulled = false; scene.add(bars);
  const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }, hot = new THREE.Color('#e0405f'), cold = new THREE.Color('#4d1a27');

  // Playhead: fixed in the middle, the timeline moves under it
  const play = new THREE.Group(), red = basic('#ff4a6a', { fog: false }); scene.add(play);
  const line = new THREE.Mesh(new THREE.BoxGeometry(.06, .05, 5), red); line.position.set(0, .06, 3.9); const head = new THREE.Mesh(new THREE.ConeGeometry(.26, .4, 3).rotateX(Math.PI / 2 * 3), red); head.position.set(0, .1, 1.5); head.rotation.y = Math.PI; play.add(line, head);
  const glow = glowTex(), halo = new THREE.Mesh(new THREE.PlaneGeometry(22, 15), basic('#8a2238', { map: glow, transparent: true, opacity: .5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 2.6, -3); play.add(halo);

  // A phone shows one big cover, wide enough for YouTube's player (356 by 200 at least), with the next ones looking in from the sides.
  const packX = v => 5.85 * v, packK = v => 1.1 + .18 * Math.exp(-2.2 * v * v), BIG = COVER.w * 1.28;
  const coverPx = () => Math.min(Math.max(root.clientWidth * .886, Math.min(356, root.clientWidth - 8)), Math.max(130, root.clientHeight - (root.clientHeight <= 668 ? 438 : 462)) * 16 / 9);
  // At either end of the row the camera stops and only the playhead moves on, so five works stay in view.
  const ease = v => v < -.5 ? 0 : v < .5 ? (v + .5) ** 2 / 2 : Math.min(v, 2), gapL = S => ease(2 - S / D), gapR = S => ease(S / D - (items.length - 3));
  const soft = v => Math.tanh(v * 1.7);

  return {
    scene, items, sections, END, pick: items.map(i => i.m), kind: 'strip', lead: .5, leadItem: 2.1, miniOff: 0,
    toSection: q => q.s, toItem: it => it.s, fov: () => 40,
    nearest: S => items.reduce((a, b) => Math.abs(b.s - S) < Math.abs(a.s - S) ? b : a),
    unitsPerPx: 0, portrait: false, lift: 0, // lift: how many pixels higher the works stand on a phone, so the player fits
    layout(portrait) { this.portrait = portrait; for (const it of items) it.m.geometry = it.r.geometry = portrait ? bare : geo; }, mid() { return [this.x || 0, this.portrait ? 2.52 : 2.5, .6]; }, // the middle of the row as the camera sees it
    cam(S, sel, cam, V, mx, my) {
      const t = Math.tan(cam.fov * Math.PI / 360), px = coverPx(), d = this.portrait ? .8 + BIG * root.clientWidth / px / (2 * t * cam.aspect) : Math.max(12.6 / (t * cam.aspect), 15);
      // A wide screen always fits five works, centred in the space between the menu and the controls.
      const upp = 2 * t * d / root.clientHeight, y = this.portrait ? 2.52 - (root.clientHeight / 2 - (root.clientHeight - (root.clientHeight <= 668 ? 202 : 238)) / 2 + this.lift) * upp : root.clientHeight <= 480 ? 1.9 : 2.4 - 134 * t * d / root.clientHeight; scene.fog.near = d + 2; scene.fog.far = d + 24;
      const x = this.portrait ? S : S + (gapL(S) - gapR(S)) * (D + .02); this.x = x;
      this.unitsPerPx = this.portrait ? D * BIG / packX(1) / px : 2 * t * cam.aspect * (d - 1) / root.clientWidth;
      return [V(x + mx * .5, y + (this.portrait ? .5 : 1.7) - my * .3, d), V(x, y, 0)];
    },
    update(t, S, speed, still, dt) {
      const base = Math.floor(S / .3) - NB / 2;
      for (let i = 0; i < NB; i++) { const n = base + i, x = n * .3, d = x - S, near = Math.exp(-d * d / 6); let h = .08 + .42 * hash(n) * (.35 + .65 * Math.abs(Math.sin(n * .13))); if (!still) h *= 1 + near * (.4 + .4 * Math.sin(t * 7 + n * 1.7)); if (!this.portrait) h *= 1 - .45 * Math.exp(-d * d / 14); /* the names under the cover stay readable */ M.makeScale(1, h, 1); M.setPosition(x, h / 2 + .02, 3.95); bars.setMatrixAt(i, M); bars.setColorAt(i, C.copy(cold).lerp(hot, near)); }
      bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true; play.position.x = S; line.visible = this.portrait || gapL(S) + gapR(S) < .2;
      for (const it of items) {
        const d = it.s - S, a = Math.abs(d); it.g.visible = a < 30; if (a < 34) want(it); else if (a > 60) drop(it); if (!it.g.visible) continue;
        const u = d / D, au = Math.abs(u), f = Math.exp(-(u * u) * 1.9), k = this.portrait ? packK(au) : .92 + f * .36, y = this.portrait ? .8 + (COVER.h / 2 - COVER.y) * k : CARD_H * k / 2 + .3;
        it.m.scale.setScalar(k); it.r.scale.set(k, -k, 1); it.m.position.y = y; it.r.position.y = -y; it.g.position.z = f * 1.1 - .4; it.g.rotation.y = -soft(u) * .6;
        it.g.position.x = it.s + Math.sign(u) * 1.75 * (1 - Math.exp(-1.15 * au)); // room for the big one
        if (this.portrait) { it.g.position.x = S + Math.sign(u) * packX(au); it.g.position.z = .8 - Math.min(au, 1) * .3; it.g.rotation.y = 0; }
        const reach = 2.1 + (u > 0 ? gapL(S) : gapR(S)), lit = Math.max(.62 + .38 * f - Math.max(0, au - reach) * .6, it.hover ? .85 : 0); it.lit += (lit - it.lit) * (1 - Math.exp(-dt * 13)); if (it.tex) { it.m.material.color.setScalar(it.lit); it.r.material.color.setScalar(it.lit * .28); }
      }
    }
  };
}

// "Top": the ten clips doing best right now, on one board. On a computer this is what the monitor in the room shows.
// Same shape as the timelines, but it stands still: there is nowhere to move to.
function buildTop() {
  const root = document.documentElement, scene = new THREE.Scene(); scene.background = new THREE.Color('#0b0a0c');
  const PW = 2800, PH = 1090, BW = 14, U = BW / PW, BH = PH * U, TW = 536, TH = 435, HEAD = 134, ROW = TH + 86;
  const short = n => { const cut = (x, u) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10) + u; return n >= 1e6 ? cut(n / 1e6, 'M') : n >= 1e3 ? cut(n / 1e3, 'K') : String(n); };
  const day = d => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const works = TOP.list.map(q => ({ ...q, c: CLIPS.find(c => c.id === q.id) })), most = works[0].day;
  const tile = i => [i % 5 * (TW + 30), HEAD + Math.floor(i / 5) * ROW];
  const draw = imgs => canvasTex(PW, PH, g => {
    const text = (t, x, y, w, f, size, c) => { g.fillStyle = c; do g.font = `${f} ${size}px ${FONT}`; while (g.measureText(t).width > w && --size > 24); g.fillText(t, x, y, w); return g.measureText(t).width; };
    const x = text('Top right now', 0, 74, 900, 800, 84, '#c4455f');
    text(TOP.from ? `views a day, ${day(TOP.from)} to ${day(TOP.read)}` : `average views a day since release · YouTube, ${day(TOP.read)}`, x + 38, 72, 1400, 600, 34, '#b4aeb0');
    g.fillStyle = '#6a1528'; g.beginPath(); g.roundRect(PW - 330, 8, 330, 84, 42); g.fill(); g.textAlign = 'center'; text('All clips  ›', PW - 165, 63, 280, 600, 38, '#ffffff'); g.textAlign = 'left';
    works.forEach((q, i) => {
      const [x, y] = tile(i), h = 301, img = imgs[i]; g.save(); g.beginPath(); g.roundRect(x, y, TW, h, 16); g.clip(); g.fillStyle = '#2a1218'; g.fillRect(x, y, TW, h); if (img) { const k = Math.max(TW / img.width, h / img.height); g.drawImage(img, x + (TW - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); } g.restore();
      g.fillStyle = '#e0b552'; g.beginPath(); g.roundRect(x + 14, y + 14, i > 8 ? 92 : 70, 76, 12); g.fill(); g.textAlign = 'center'; text(String(i + 1), x + 14 + (i > 8 ? 46 : 35), y + 72, 80, 800, 58, '#1a0c08'); g.textAlign = 'left';
      g.fillStyle = '#2a2a2f'; g.beginPath(); g.roundRect(x, y + h + 18, TW, 10, 5); g.fill(); g.fillStyle = '#d2385a'; g.beginPath(); g.roundRect(x, y + h + 18, Math.max(12, TW * q.day / most), 10, 5); g.fill();
      g.textAlign = 'right'; const w = text(short(q.day), x + TW, y + h + 88, 200, 800, 58, '#ffffff'); text('views a day', x + TW, y + h + 128, 200, 600, 29, '#b4aeb0'); g.textAlign = 'left';
      text(q.c.t.replace(/ \((with|feat).*\)/, ''), x, y + h + 82, TW - Math.max(w, 170) - 20, 800, 42, '#f0ebec'); text(q.c.a, x, y + h + 126, TW - 190, 600, 31, '#df8294');
    });
  });
  const basic = (c, more = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...more });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(34, 20), basic('#8a2238', { map: glowTex(), transparent: true, opacity: .38, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.z = -3; scene.add(halo);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), basic('#ffffff', { map: draw([]), transparent: true })); scene.add(board);
  // Every clip and the "All clips" button light up under the mouse
  const spot = (o, x, y, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * U, h * U), basic('#ffffff', { transparent: true, opacity: 0, depthWrite: false })); m.position.set((x + w / 2) * U - BW / 2, BH / 2 - (y + h / 2) * U, .02); const it = { s: 0, sec: 'hot', m, ...o }; m.userData.item = it; scene.add(m); return it; };
  const items = works.map((q, i) => spot({ id: q.id, t: q.c.t }, tile(i)[0] - 12, tile(i)[1] - 12, TW + 24, TH + 24)); items.push(spot({ t: 'All clips', all: true }, PW - 330, 8, 330, 84));
  Promise.all(works.map(q => loadImg(`thumbs/${q.id}.jpg`).catch(() => null))).then(imgs => { board.material.map.dispose(); board.material.map = draw(imgs); items[0].tex = true; });
  const size = () => { const w = root.clientWidth, h = root.clientHeight; return Math.min((w - 2 * Math.max(16, w * .03)) / BW, (h - 176) / BH); }; // pixels in one unit, between the menu and the buttons
  return {
    scene, items, sections: [{ key: 'hot', name: 'Top', sub: '', s: 0 }], END: 1, pick: items.map(i => i.m), kind: 'top', lead: .5, leadItem: 0, miniOff: 0, lift: 0, unitsPerPx: 0,
    toSection: () => 0, toItem: () => 0, nearest: () => items[0], fov: () => 40, layout() {}, mid: () => [0, 0, 0],
    fit: () => (BH * size() * 1.09 + 40) / root.clientWidth, // how much of the page's width the glass must be high to hold the whole board
    cam(S, sel, cam, V, mx, my) { const d = root.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * size()); return [V(mx * .35, -my * .2, d), V(0, 0, 0)]; },
    update(t, S, speed, still, dt) { for (const it of items) { const o = it.m.material; o.opacity += ((it.hover ? .1 : 0) - o.opacity) * (1 - Math.exp(-dt * 14)); } }
  };
}
