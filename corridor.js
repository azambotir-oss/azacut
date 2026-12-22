// The 3D timeline: a long curved edit track. Every work hangs beside it as a film frame.
const PATH = s => ({ x: 7 * Math.sin(s / 70) + 3 * Math.sin(s / 31), y: 1.6 * Math.sin(s / 83), z: -s });
const YAW = s => { const a = PATH(s - .5), b = PATH(s + .5); return Math.atan2(-(b.x - a.x), -(b.z - a.z)); };
const CARD_W = 5, CARD_H = 5 * 500 / 640;

// Who else worked on a clip: [line, tiny note]. With no role named it reads "@azambot1rov with @who".
const credited = new Map([...CLIPS, ...CONCERTS, ...DIRECTED].filter(c => c.with).map(c => [c.id, [c.with[0][0] ? ['edit: @azambot1rov', ...c.with.map(([did, who]) => `${did}: ${who}`)].join('\u2002') : `@azambot1rov with ${c.with.map(w => w[1]).join(' & ')}`, c.with.map(w => w[2]).find(Boolean) || '']]));

// Film-frame pictures, drawn when a work comes near and dropped when it is far
function drawCard(it, img) {
  return canvasTex(640, 500, g => {
    g.fillStyle = '#161618'; g.fillRect(0, 0, 640, 500);
    g.fillStyle = '#3a3a40'; for (let x = 14; x < 640; x += 41) { g.beginPath(); g.roundRect(x, 9, 22, 14, 4); g.fill(); }
    if (img) g.drawImage(img, 14, 32, 612, 344);
    else { const r = g.createLinearGradient(0, 32, 640, 376); r.addColorStop(0, '#6a1528'); r.addColorStop(1, '#141416'); g.fillStyle = r; g.fillRect(14, 32, 612, 344); g.fillStyle = '#e6e1e2'; g.font = `800 54px ${FONT}`; g.textAlign = 'center'; g.fillText(it.id ? it.t : 'Coming soon', 320, 220, 580); g.textAlign = 'left'; }
    // The place in the whole list, gold for the five most viewed
    if (it.n) { g.font = `800 64px ${FONT}`; const w = Math.max(74, g.measureText(it.n).width + 34); g.fillStyle = it.top ? '#e0b552' : '#6a1528'; g.beginPath(); g.roundRect(26, 44, w, 82, 12); g.fill(); g.fillStyle = it.top ? '#1a0c08' : '#ffffff'; g.textAlign = 'center'; g.fillText(it.n, 26 + w / 2, 108); g.textAlign = 'left'; }
    const fit = (t, y, f, size, c) => { g.fillStyle = c; do g.font = `${f} ${size}px ${FONT}`; while (g.measureText(t).width > 608 && --size > 21); g.fillText(t, 16, y, 608); };
    const [line, note] = credited.get(it.id) || [];
    fit(it.t, line ? 419 : 427, 800, line ? 40 : 42, '#f0ebec'); fit(it.a, line ? 458 : 474, 600, line ? 29 : 30, '#df8294');
    if (line) { fit(line, 489, 500, 24, '#cdb27a'); if (note) { const x = 16 + g.measureText(line).width + 9; g.font = `500 14px ${FONT}`; g.fillStyle = '#b4aeb0'; g.fillText(note, x, 489, 624 - x); } }
  });
}
// Pictures wait in a line and one is drawn and sent to the graphics card per frame, so moving along the timeline never stalls.
const cardLine = [];
function want(it) {
  it.far = false; if (it.busy || it.tex) return; it.busy = true;
  (it.id ? loadImg(`thumbs/${it.id}.jpg`) : Promise.resolve(null)).catch(() => null).then(img => { cardLine.push([it, img]); });
}
function nextCard(renderer, S) {
  if (!cardLine.length) return; let n = 0; cardLine.forEach(([it], i) => { if (Math.abs(it.s - S) < Math.abs(cardLine[n][0].s - S)) n = i; });
  const [it, img] = cardLine.splice(n, 1)[0]; it.busy = false; if (it.far) return;
  it.tex = drawCard(it, img); renderer.initTexture(it.tex); it.lit = Math.min(it.lit, .2); it.m.material.map = it.r.material.map = it.tex; it.m.material.needsUpdate = it.r.material.needsUpdate = true;
}
function drop(it) { it.far = true; if (!it.tex) return; it.tex.dispose(); it.tex = null; it.m.material.map = it.r.material.map = null; it.m.material.needsUpdate = it.r.material.needsUpdate = true; }

function buildCorridor() {
  const scene = new THREE.Scene(), BG = '#09090a';
  scene.background = new THREE.Color(BG); scene.fog = new THREE.FogExp2(BG, .015);
  const items = [], sections = [];
  let s = 12;
  const section = (key, name, sub, gap = 12) => { sections.push({ key, name, sub, s }); s += gap; };
  const put = (o, step, k = 1) => { items.push({ ...o, s, k, side: items.length % 2 ? 1 : -1, sec: sections[sections.length - 1].key }); s += step; };
  section('top', 'Most viewed', 'My top 5 music videos', 13);
  CLIPS.slice(0, 5).forEach((c, i) => put({ t: c.t, a: `${c.a} · ${c.v} views`, id: c.id, n: i + 1, top: true }, 10, 1.9)); s += 6;
  section('films', 'Films', 'Oltin Humo 2025, Best Film Editing', 13);
  put({ t: 'Daydi shamol', a: 'My first film · Editor and colorist', id: 'CiZ2JErUS4Q' }, 9, 1.5);
  put({ t: 'Musiqa bu sevgi', a: 'Feature film · Editor · Coming soon' }, 16, 1.5);
  section('clips', 'Music videos', '5 billion+ combined YouTube views');
  CLIPS.slice(5).forEach((c, i) => put({ t: c.t, a: `${c.a}${c.v ? ` · ${c.v} views` : ''}`, id: c.id, n: i + 6 }, i < 10 ? 6.6 : 4.6, i < 10 ? 1.25 : 1)); s += 8;
  section('concerts', 'Concert films', 'Full live shows');
  CONCERTS.forEach(c => put({ t: c.t, a: c.d, id: c.id }, 7, 1.25)); s += 8;
  section('directed', 'Directed', 'Music videos I directed');
  DIRECTED.forEach(c => put({ t: c.t, a: c.d, id: c.id }, 9, 1.4)); s += 8;
  section('contact', "Let's work together", 'Telegram @azamonopol', 0);
  const END = s - 13;

  // Ribbons that follow the path
  const ribbon = (list) => { // [s0, s1, x0, x1, y, color]
    const pos = [], col = [], idx = [], c = new THREE.Color();
    for (const [a, b, x0, x1, y, color] of list) {
      const n = Math.max(1, Math.ceil((b - a) / 1.5)); c.set(color);
      for (let i = 0; i <= n; i++) {
        const S = a + (b - a) * i / n, p = PATH(S), w = YAW(S), cx = Math.cos(w), cz = -Math.sin(w);
        for (const x of [x0, x1]) { pos.push(p.x + cx * x, p.y + y, p.z + cz * x); col.push(c.r, c.g, c.b); }
        if (i) { const k = pos.length / 3; idx.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  };
  const deco = new THREE.Group(); scene.add(deco);
  const mesh = (list, more = {}, order = 0) => { const m = new THREE.Mesh(ribbon(list), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, ...more })); m.frustumCulled = false; m.renderOrder = order; deco.add(m); return m; };

  let laneK = 0;
  const cards = items.map(it => {
    const g = new THREE.Group(), geo = buildCorridor.geo ||= new THREE.PlaneGeometry(CARD_W, CARD_H);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#2a1218' })); m.scale.setScalar(it.k); m.userData.item = it;
    const r = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#0a0506', side: THREE.DoubleSide })); r.scale.set(it.k, -it.k, 1);
    const back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#1d1d20' })); back.scale.setScalar(it.k); back.rotation.y = Math.PI; back.position.z = -.03;
    const y = CARD_H * it.k / 2 + .55; m.position.y = back.position.y = y; r.position.y = -y;
    g.add(m, back, r); scene.add(g); return Object.assign(it, { g, m, r, lit: .5 });
  });
  const pick = cards.map(c => c.m);

  // Section titles over the track
  const titles = sections.map(q => {
    const t = canvasTex(1024, 320, g => { g.textAlign = 'center'; g.fillStyle = '#e6e1e2'; let f = 150; do g.font = `800 ${f -= 6}px ${FONT}`; while (g.measureText(q.name).width > 980); g.fillText(q.name, 512, 170); g.fillStyle = '#d8586f'; g.font = `600 50px ${FONT}`; g.fillText(q.sub, 512, 262); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.81), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); const p = PATH(q.s); m.position.set(p.x, p.y + 6.3, p.z); m.rotation.y = YAW(q.s); scene.add(m); q.m = m; return m;
  });

  // Audio waveform along both edges, moved with the camera
  const NB = 150, bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, 1, .2), new THREE.MeshBasicMaterial(), NB * 2); bars.frustumCulled = false; scene.add(bars);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(), hot = new THREE.Color('#d2385a'), cold = new THREE.Color('#5c1d2c');
  const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

  // Playhead
  const play = new THREE.Group(), red = new THREE.MeshBasicMaterial({ color: '#ff4a6a', fog: false }); scene.add(play);
  const line = new THREE.Mesh(new THREE.BoxGeometry(1, .03, .07), red), posts = [-1, 1].map(() => new THREE.Mesh(new THREE.BoxGeometry(.05, 1.5, .05), red)), heads = [-1, 1].map(() => new THREE.Mesh(new THREE.ConeGeometry(.2, .32, 3).rotateX(Math.PI), red)); play.add(line, ...posts, ...heads);

  // Dust
  const ND = 220, dp = new Float32Array(ND * 3), seed = Array.from({ length: ND }, () => [(Math.random() - .5) * 26, Math.random() * 10 - .5, Math.random() * 60]);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowTex(), color: '#ffb9c6', size: .13, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);

  scene.traverse(o => { if (o.material) o.material.toneMapped = false; });
  return {
    scene, items: cards, sections, END, pick, kind: 'corridor', lead: 14, leadItem: 11, miniOff: 10,
    toSection: q => q.s - 13, toItem: it => it.s - 7, fov: portrait => portrait ? 74 : 58,
    layout(portrait) {
      const k = portrait ? .56 : 1; if (k === laneK) return; laneK = k;
      deco.children.slice().forEach(m => { m.geometry.dispose(); m.material.dispose(); deco.remove(m); });
      const A = -14, B = END + 70, list = [], pal = ['#6a1528', '#8a2238', '#3f3f45', '#a8324a', '#2b2b30', '#22393d'];
      mesh([[A, B, -9 * k - 4, 9 * k + 4, 0, '#121114']], { transparent: true, opacity: .86, depthWrite: false }, 1);
      let h = 1; [[-2.3, -.85], [-.72, .72], [.85, 2.3]].forEach(([x0, x1], r) => { let q = A + r * 3; while (q < B) { const w = 3 + hash(h++) * 11; if (hash(h + 50) < .82) list.push([q, q + w - .25, x0 * k, x1 * k, .03, pal[hash(h + 9) * 6 | 0]]); q += w; } });
      mesh(list, { transparent: true, opacity: .8, depthWrite: false }, 2);
      const tick = []; for (let q = A; q < B; q += 1) { const L = Math.round(q) % 5 ? .22 : .5; for (const d of [-1, 1]) tick.push([q, q + .05, d * 2.55 * k, d * (2.55 * k + L), .04, '#8c8c92']); }
      mesh(tick, { transparent: true, opacity: .7, depthWrite: false }, 2);
      mesh([[A, B, -4.6 * k, -4.55 * k, 8.2, '#a8324a'], [A, B, 4.55 * k, 4.6 * k, 8.2, '#a8324a'], [A, B, -6.4 * k, -6.35 * k, .05, '#7a1e2e'], [A, B, 6.35 * k, 6.4 * k, .05, '#7a1e2e']]);
      cards.forEach(c => { const p = PATH(c.s), w = YAW(c.s), x = c.side * ((c.k > 1 ? 5.9 + (c.k - 1.25) * 2 : 5.5) * (portrait ? .62 : 1)); c.g.position.set(p.x + Math.cos(w) * x, p.y, p.z - Math.sin(w) * x); c.g.rotation.y = w - c.side * (portrait ? .62 : .8); c.g.scale.setScalar(portrait ? .8 : 1); });
      titles.forEach(m => { m.scale.setScalar(portrait ? .62 : 1); });
      line.scale.x = 6.4 * k; posts.forEach((p, i) => { p.position.set((i ? 3.2 : -3.2) * k, .75, 0); heads[i].position.set((i ? 3.2 : -3.2) * k, 1.6, 0); });
      this.laneK = k;
    },
    update(t, S, speed, still, dt) {
      const ph = S + 10, base = Math.floor((S - 8) / .55);
      for (let i = 0; i < NB; i++) {
        const n = base + i, q = n * .55, p = PATH(q), w = YAW(q), d = Math.abs(q - ph), near = Math.exp(-d * d / 26);
        let h = .1 + .75 * hash(n) * (.35 + .65 * Math.abs(Math.sin(n * .13))); if (!still) h *= 1 + near * (.5 + .5 * Math.sin(t * 7 + n * 1.7)) * .8;
        Q.setFromAxisAngle(UP, w); C.copy(cold).lerp(hot, near);
        for (const d2 of [0, 1]) { const x = (d2 ? 3.75 : -3.75) * laneK; P.set(p.x + Math.cos(w) * x, p.y + h / 2, p.z - Math.sin(w) * x); Z.set(1, h, 1); M.compose(P, Q, Z); bars.setMatrixAt(i * 2 + d2, M); bars.setColorAt(i * 2 + d2, C); }
      }
      bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true;
      const pp = PATH(ph); play.position.set(pp.x, pp.y + .06, pp.z); play.rotation.y = YAW(ph);
      const c = PATH(S); for (let i = 0; i < ND; i++) { const [x, y, z] = seed[i], zz = ((z - S) % 60 + 60) % 60; dp[i * 3] = c.x + x; dp[i * 3 + 1] = c.y + y + (still ? 0 : Math.sin(t * .4 + i) * .3); dp[i * 3 + 2] = c.z + 4 - zz; } dg.attributes.position.needsUpdate = true;
      for (const it of cards) {
        const d = it.s - S; it.g.visible = d > -14 && d < 95; if (d > -16 && d < 75) want(it); else if (d < -50 || d > 110) drop(it);
        if (!it.g.visible) continue;
        const goal = it.sel ? 1 : it.hover ? 1 : .68 + .32 * Math.exp(-((d - 10) ** 2) / 70); it.lit += (goal - it.lit) * (1 - Math.exp(-dt * 7.5));
        if (it.tex) { it.m.material.color.setScalar(it.lit); it.r.material.color.setScalar(it.lit * .3); }
      }
      sections.forEach(q => { const d = q.s - S; q.m.visible = d > -4 && d < 90; q.m.material.opacity = Math.max(0, Math.min(1, (d - 3) / 6)); });
    }
  };
}
