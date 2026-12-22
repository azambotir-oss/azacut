// Azam's real workroom: curved ultrawide monitor, black speakers, zebra blinds, the Oltin Humo statue on the left speaker.
// Uses the helpers from room.js. The desk top is y = 0.
function buildStudio(renderer) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0a0b');
  const spots = {}, pickable = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (color, roughness = .6, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m; };
  const spot = (name, obj, label, off, act = name) => { obj.traverse(o => { o.userData.act = act; }); pickable.push(obj); spots[name] = { obj, label, off }; };
  const glow = glowTex();
  const sprite = (color, w, h, x, y, z, o) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); scene.add(s); return s; };

  // Reflections: a bright window behind, a soft dim room in front
  {
    const s = new THREE.Scene(), b = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
    s.background = new THREE.Color('#0d0d0f');
    for (let i = 0; i < 6; i++) b('#ffe9c8', 3.4, 13, .75, .1, 3, 2 + i * 1.5, -8);
    b('#fff0dc', 3, 5, .2, 3, -3, 9, 5); b('#a9b4c8', 1.6, .2, 5, 4, -9, 3, 3); b('#8a2238', 2.2, .2, 3, 5, 9, 2, 4);
    const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .03).texture; p.dispose();
  }

  // Walls and window
  const WX = -3.9;                                   // left edge of the window
  add(new THREE.PlaneGeometry(40, 40), std('#4b4b4c', .95, 0, { envMapIntensity: .25 }), WX - 20.4, 6, -3.2);
  add(new THREE.PlaneGeometry(40, 12), std('#5a5a5c', .95, 0, { envMapIntensity: .25 }), WX + 20, -5.35, -3.2);
  const white = std('#d9d6d0', .55, 0, { envMapIntensity: .5 });
  add(new THREE.BoxGeometry(.52, 24, .5), white, WX - .2, 12.6, -3.1); add(new THREE.BoxGeometry(.14, 24, .7), white, WX + .13, 12.6, -3.05);
  add(new THREE.BoxGeometry(34, .22, .9), white, WX + 17, .78, -3);
  for (let i = 0; i < 16; i++) add(new THREE.CapsuleGeometry(.17, 4.4, 4, 10), white, WX + 1 + i * .52, -3.1, -2.9);

  // Zebra blinds, lit by the day outside
  const BW = 22, BH = 17, bands = 36;
  const blindT = canvasTex(1536, 2048, (g, w, h) => {
    const bh = h / bands, sag = (x, i) => Math.sin(x / 210 + i * .55) * 3 + Math.sin(x / 83 + i * 1.7);
    g.fillStyle = '#5b5248'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < bands; i++) {
      const y = i * bh, light = i % 2 === 0;
      const r = g.createLinearGradient(0, y, 0, y + bh);
      if (light) { r.addColorStop(0, '#fff8ea'); r.addColorStop(.55, '#e6dccb'); r.addColorStop(1, '#ada392'); } else { r.addColorStop(0, '#857c70'); r.addColorStop(.6, '#6f675d'); r.addColorStop(1, '#453f38'); }
      g.fillStyle = r; g.beginPath(); g.moveTo(0, y + sag(0, i)); for (let x = 0; x <= w; x += 24) g.lineTo(x, y + sag(x, i)); for (let x = w; x >= 0; x -= 24) g.lineTo(x, y + bh + 2 + sag(x, i + 1)); g.fill();
      g.strokeStyle = light ? 'rgba(40,32,24,.35)' : 'rgba(20,15,10,.6)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 24) g.lineTo(x, y + bh + sag(x, i + 1)); g.stroke();
    }
    // the window behind: frames as soft shadows, sun as patches
    g.globalCompositeOperation = 'multiply';
    for (const [x, ww, a] of [[0, 60, .5], [400, 110, .4], [900, 70, .3], [1230, 120, .42]]) { const r = g.createLinearGradient(x - ww, 0, x + ww, 0); r.addColorStop(0, 'rgba(60,62,74,0)'); r.addColorStop(.5, `rgba(60,62,74,${a})`); r.addColorStop(1, 'rgba(60,62,74,0)'); g.fillStyle = r; g.fillRect(x - ww, 0, ww * 2, h); }
    g.globalCompositeOperation = 'overlay';
    for (const [x, y, rr, a] of [[620, 1080, 420, .75], [1180, 700, 460, .7], [230, 600, 330, .5], [760, 300, 420, .4]]) { const r = g.createRadialGradient(x, y, 0, x, y, rr); r.addColorStop(0, `rgba(255,222,160,${a})`); r.addColorStop(1, 'rgba(255,222,160,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,245,220,.07)' : 'rgba(30,20,10,.07)'; g.fillRect(Math.random() * w, Math.random() * h, 5 + Math.random() * 26, 1); }
  });
  const blindM = new THREE.MeshBasicMaterial({ map: blindT, color: '#c4bbaf' });
  const blinds = new THREE.Group(); scene.add(blinds);
  add(new THREE.PlaneGeometry(BW, BH), blindM, WX + .3 + BW / 2, .95 + BH / 2, -3.02, blinds, false);
  add(new THREE.CylinderGeometry(.09, .09, BW, 12).rotateZ(Math.PI / 2), white, WX + .3 + BW / 2, .97, -2.95, blinds, false);
  spot('light', blinds, 'Day / night', V(6.3, 6.1, -2.9)); pickable.pop(); // only its dot is clickable, so a stray tap changes nothing
  const halo = sprite('#ffdca6', 20, 15, 4.5, 5.5, -2.9, .16), led = sprite('#a01c3a', 24, 8, 0, 1.2, -2.85, 0);

  // Desk and mat
  const deskT = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#2b2a2b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '120,115,112'},${Math.random() * .09})`; g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 120, 1); }
    // the light pixel pattern printed on the desk, in loose clusters
    for (let k = 0; k < 26; k++) { const cx = Math.random() * w, cy = Math.random() * h; for (let i = 0; i < 34; i++) { const x = cx + (Math.random() + Math.random() - 1) * 85 | 0, y = cy + (Math.random() + Math.random() - 1) * 70 | 0; g.fillStyle = `rgba(190,190,192,${.12 + Math.random() * .3})`; if (Math.random() < .35) { g.fillRect(x, y, 5, 2); g.fillRect(x, y, 2, 5); } else g.fillRect(x, y, 2, 2); } } });
  add(block(18, 8.2, .42, .15, .06).rotateX(-Math.PI / 2), std('#1d1c1d', .55, 0, { envMapIntensity: .4 }), 0, -.21, 1.3);
  add(new THREE.PlaneGeometry(17.8, 8).rotateX(-Math.PI / 2), std('#a8a6a8', .62, 0, { map: deskT, envMapIntensity: .28 }), 0, .003, 1.3).castShadow = false;
  add(block(8.8, 3.7, .07, .16, .02).rotateX(-Math.PI / 2), std('#0e0e0f', .8, 0, { envMapIntensity: .22 }), .75, .035, 2.75);
  for (const x of [-7.4, 7.4]) add(new THREE.BoxGeometry(.6, 12, 1), std('#141415', .5, .4), x, -6.4, 1.3);

  // Curved monitor
  const mon = new THREE.Group(), SW = 8.5, SH = 2.39, CY = 2.12; mon.position.set(0, CY, -.35); mon.rotation.x = -.015; scene.add(mon);
  const bend = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 / 25); g.computeVertexNormals(); return g; };
  const black = std('#0c0c0d', .38, .2);
  // Samsung Odyssey G9: slim metal shell, thin black bezel, 32:9 with a gentle curve
  const metal = std('#8e9095', .32, .85, { envMapIntensity: 1.2 });
  add(bend(new THREE.BoxGeometry(SW + .15, SH + .19, .07, 48, 1, 1)), metal, 0, -.02, -.085, mon);
  add(bend(new THREE.BoxGeometry(SW + .11, SH + .15, .06, 48, 1, 1)), black, 0, -.02, -.046, mon);
  add(bend(new THREE.BoxGeometry(SW * .3, SH * .5, .22, 20, 1, 1)), metal, 0, 0, -.22, mon);
  const ui = makeWide();
  const screenM = new THREE.ShaderMaterial({
    uniforms: { ui: { value: ui.tex }, hall: { value: null }, mixv: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, on: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform sampler2D ui,hall;uniform float mixv,on;uniform vec2 res;varying vec2 u;varying vec3 n;varying vec3 v;
      void main(){ float f=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.); vec3 off=vec3(.010,.010,.012)+vec3(.05,.045,.04)*smoothstep(.2,1.,u.y)*.35+f*.12;
        gl_FragColor=vec4(off+texture2D(ui,u).rgb*1.3*on,1.);
        #include <tonemapping_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(hall,gl_FragCoord.xy/res).rgb,mixv);
        #include <colorspace_fragment>
      }` });
  const screen = add(bend(new THREE.PlaneGeometry(SW, SH, 64, 1)), screenM, 0, 0, -.012, mon, false);
  const powerM = new THREE.MeshBasicMaterial({ color: '#ff5a2a' }), power = new THREE.Group(); power.position.set(0, -SH / 2 - .07, 0); mon.add(power);
  add(new THREE.BoxGeometry(.16, .025, .02), powerM, 0, 0, 0, power, false); add(new THREE.BoxGeometry(.7, .4, .05), new THREE.MeshBasicMaterial({ visible: false }), 0, 0, .05, power, false);
  mon.traverse(o => { o.userData.act = 'screen'; }); pickable.push(mon); spots.screen = { obj: mon, label: 'See my work', off: V(0, 0, .1) };
  add(block(.52, 1.9, .2, .04, .015), std('#26272b', .3, .8), 0, .95, -.8); { const s = new THREE.Shape(); s.moveTo(-1.35, -.55); s.lineTo(1.35, -.55); s.lineTo(1.05, .5); s.lineTo(-1.05, .5); add(new THREE.ExtrudeGeometry(s, { depth: .05, bevelSize: .02, bevelThickness: .02 }).rotateX(-Math.PI / 2), std('#3a3d44', .3, .85), 0, .02, -.75); }
  const tube = (pts, r, mat, n = 60) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7), mat);
  tube([[-.7, 1.2, -.7], [-.5, .5, -.6], [-.1, .3, -.4], [.1, .06, .3], [.2, .05, 1.4]], .03, black); tube([[.2, 1.2, -.7], [.5, .5, -.9], [.65, .02, -1.2]], .03, black); tube([[4.3, 1.1, -1], [4, .55, -1.2], [3.2, .35, -1.3], [2.7, .03, -1.6]], .03, black);

  // Speakers
  const cloth = canvasTex(256, 256, g => { g.fillStyle = '#19191a'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { g.fillStyle = (x + y) % 8 ? '#101011' : '#29292b'; g.fillRect(x, y, 2, 2); } }); cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(3, 4);
  const brand = canvasTex(512, 128, g => { g.fillStyle = '#d6d3cb'; g.font = '500 92px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('microlab', 256, 90, 480); });
  const badge = canvasTex(256, 256, g => {
    const l = g.createLinearGradient(0, 0, 256, 256); l.addColorStop(0, '#b99a52'); l.addColorStop(.5, '#8d7238'); l.addColorStop(1, '#a98b48'); g.fillStyle = l; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#e6d59c'; g.lineWidth = 9; g.strokeRect(9, 9, 238, 238); g.fillStyle = '#f0ead6'; g.textAlign = 'center'; g.font = '700 178px Georgia, "Times New Roman", serif'; g.fillText('T', 108, 176); g.font = '500 80px Georgia, "Times New Roman", serif'; g.fillText('9', 200, 178); g.fillRect(48, 206, 160, 7);
  });
  // Microlab T9: a plain cloth front over the whole face, rounded front edges with a groove behind them
  const cab = std('#1c1c1d', .42, .1, { envMapIntensity: 1 });
  const speakers = [-1, 1].map(sx => {
    const s = new THREE.Group(); s.position.set(sx * 5.35, 1.28, -.55); s.rotation.y = -sx * .2; scene.add(s);
    add(block(1.8, 2.55, 1.9, .03, .03), cab, 0, 0, -.1, s); add(block(1.72, 2.47, .1, .03, .01), std('#070707', .8), 0, 0, .87, s, false); add(block(1.8, 2.55, .24, .05, .075), cab, 0, 0, 1.01, s);
    add(block(1.68, 2.43, .05, .05, .02), std('#d8d4d4', .95, 0, { map: cloth, envMapIntensity: .3 }), 0, 0, 1.125, s);
    add(new THREE.PlaneGeometry(.4, .1), new THREE.MeshBasicMaterial({ map: brand, transparent: true, color: '#d4d4d8' }), -sx * .56, -.84, 1.153, s, false);
    if (sx < 0) add(block(.235, .235, .02, .01, .004), std('#8d7238', .35, .8), -.7, -1.05, 1.155, s, false), add(new THREE.PlaneGeometry(.225, .225), std('#ffffff', .4, .25, { map: badge, emissive: '#ffffff', emissiveMap: badge, emissiveIntensity: .22 }), -.7, -1.05, 1.167, s, false);
    return s;
  });
  spot('music', speakers[1], 'Music', V(0, .3, 1.15)); speakers[0].traverse(o => { o.userData.act = 'music'; }); pickable.push(speakers[0]);

  // Keyboard with coloured light under the keys
  const kb = new THREE.Group(); kb.position.set(.75, .13, 2.35); kb.rotation.x = .07; scene.add(kb);
  add(block(3.62, 1.28, .13, .05, .025).rotateX(-Math.PI / 2), std('#1a1a1c', .35, .6), 0, 0, 0, kb);
  const rgbT = canvasTex(512, 16, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); [['#18c8d8', 0], ['#22d0c0', .3], ['#28e070', .5], ['#c838e8', .66], ['#e8d020', .8], ['#f04a28', .92], ['#18c8d8', 1]].forEach(([c, a]) => r.addColorStop(a, c)); g.fillStyle = r; g.fillRect(0, 0, w, h); }); rgbT.wrapS = THREE.RepeatWrapping;
  add(new THREE.PlaneGeometry(3.52, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rgbT }), 0, .072, 0, kb, false);
  const keyG = new THREE.BoxGeometry(1, .13, .165); { const p = keyG.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .8); p.setZ(i, p.getZ(i) * .76); } keyG.computeVertexNormals(); }
  const kl = [], U = .151;
  [Array(15).fill(1), [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, ...Array(12).fill(1), 1.5], [1.8, ...Array(11).fill(1), 2.2], [2.3, ...Array(10).fill(1), 2.7], [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]].forEach((row, r) => {
    const z = -.49 + r * .196; let x = -1.72; const k = w => { kl.push({ x: x + w * U / 2, z, w: w * U - .022, d: 0 }); x += w * U; };
    row.forEach(k); x = -1.72 + 15.35 * U; if (r < 3 || r === 5) [1, 1, 1].forEach(k); else if (r === 4) { x += U; k(1); } x = -1.72 + 18.7 * U; [1, 1, 1, 1].forEach(k); });
  const keys = new THREE.InstancedMesh(keyG, std('#2a2a2d', .32, 0, { envMapIntensity: 1.6 }), kl.length); keys.castShadow = keys.receiveShadow = true; kb.add(keys);
  const M = new THREE.Matrix4(), setKeys = () => { kl.forEach((k, i) => { M.makeScale(k.w, 1, 1); M.setPosition(k.x, .155 - k.d * .05, k.z); keys.setMatrixAt(i, M); }); keys.instanceMatrix.needsUpdate = true; }; setKeys();
  kb.traverse(o => { o.userData.act = 'keys'; }); pickable.push(kb);
  const rgbL = new THREE.PointLight('#38d0d8', .35, 3, 1.8); rgbL.position.set(0, .15, 3.2); scene.add(rgbL);

  // Mouse
  const mouse = buildMouse(); mouse.position.set(3.65, .07, 2.5); mouse.rotation.y = .22; scene.add(mouse);

  // Mug
  const mug = new THREE.Group(); scene.add(mug); const cream = std('#cfc0b0', .45);
  add(new THREE.LatheGeometry([[0, 0], [.27, 0], [.31, .05], [.4, .92], [.385, .95], [.36, .92], [.28, .1], [0, .08]].map(p => new THREE.Vector2(...p)), 40), cream, 0, 0, 0, mug); add(new THREE.TorusGeometry(.23, .055, 12, 28, Math.PI * 1.1).rotateZ(-Math.PI / 2 - .15), cream, .33, .5, 0, mug);

  // Headphones with the green cable
  const hp = new THREE.Group(); scene.add(hp); const hs = buildHeadset(); hs.position.y = .4; hs.rotation.set(-1.28, .62, 0, 'YXZ'); hp.add(hs); hs.updateMatrixWorld(true);
  const green = std('#4fae35', .5), cable = new THREE.Group(); hp.add(cable); const plug = hs.userData.plug.clone().applyMatrix4(hs.matrix);
  { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([plug, plug.clone().add(V(.1, -.16, .3)), ...[[.1, .06, 1.15], [.42, .1, 1.35], [.38, .1, 1.62], [-.2, .08, 1.75], [-1, .04, 1.7], [-1.6, .03, 1.45], [-1.35, .03, 1.2], [-.6, .05, 1.42], [.1, .08, 1.95], [.5, .1, 2.1]].map(p => V(...p))]), 120, .026, 7), green); m.castShadow = true; cable.add(m); }
  spot('list', hp, 'All videos', V(0, .75, .2));

  // Phone, lying screen up beside the mouse
  const ph = buildPhone(); scene.add(ph); spot('contact', ph, 'Contact', V(0, .1, .1));

  // Oltin Humo
  const tro = buildHumo(std('#d9a93c', .3, 1, { envMapIntensity: 1.7, side: THREE.DoubleSide }), std('#17130d', .35, .3)); scene.add(tro);
  spot('award', tro, 'Oltin Humo 2025', V(0, 1.2, .3));
  const troL = new THREE.PointLight('#ffd9a0', 9, 6, 1.6); scene.add(troL);

  // Portrait on the grey wall
  const photo = new THREE.Group(); scene.add(photo); add(block(2.5, 2.5, .14, .02, .03), std('#0f0f10', .4), 0, 0, 0, photo);
  const phM = std('#1c2426', .6, 0, { envMapIntensity: .4 }); add(new THREE.PlaneGeometry(2.26, 2.26), phM, 0, 0, .09, photo, false);
  loadImg('photo.jpg').then(i => { phM.map = canvasTex(480, 480, c => c.drawImage(i, 0, 0, 480, 480)); phM.color.set('#fff'); phM.needsUpdate = true; }).catch(() => {});
  photo.scale.setScalar(.84); photo.position.set(-5.7, 6.05, -3.1); spot('about', photo, 'About me', V(0, -.9, .2));

  // Light: daylight through the blinds, a weak fill from the room
  const hemi = new THREE.HemisphereLight('#b9b4b0', '#1a1818', .55); scene.add(hemi);
  const sun = new THREE.SpotLight('#ffe8c8', 300, 40, .95, .8, 1.6); sun.position.set(4.2, 8.6, -2.6); sun.target.position.set(-.4, 0, 3); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 7; sun.shadow.camera.near = 1; sun.shadow.camera.far = 24;
  const fill = new THREE.PointLight('#e8dccd', 70, 40, 1.6); fill.position.set(-3.5, 7, 9); scene.add(fill);
  const bur = [-4.6, 4.6].map(x => { const l = new THREE.PointLight('#d0304f', 0, 16, 1.8); l.position.set(x, 1.4, -2.2); scene.add(l); return l; });
  const scrL = new THREE.PointLight('#b9b2e8', 0, 9, 1.7); scrL.position.set(0, 1.9, 1.6); scene.add(scrL);

  // Dust in the light
  const N = 150, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) dp.set([(Math.random() - .5) * 16, Math.random() * 9, -2.6 + Math.random() * 9], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, color: '#ffe6c4', size: .07, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })));

  let on = 0, target = 0, typing = 0, day = 1, dayT = 1, portraitNow = false;
  const dayC = new THREE.Color('#c4bbaf'), nightC = new THREE.Color('#14161f');
  return {
    scene, spots, pickable, screenM, eye: V(0, CY, -.3), fill: [SH / 2, SW / 2],
    get powered() { return target === 1; },
    view: portrait => portrait ? { look: V(-.25, 1.75, .3), hh: 3.6, hw: 5.5 } : { look: V(0, 2.75, .3), hh: 3.75, hw: 6.4 },
    focus: { award: { at: () => tro.position.clone().add(V(0, 1.05, 0)), d: 5, y: .25, x: .06 }, about: { at: () => photo.position.clone(), d: 7, y: 0, x: 0, wide: true }, contact: { at: () => ph.position.clone(), d: 3.4, y: -.1, x: .95 } },
    start() { on = target = 1; ui.start(); typing = 1.6; powerM.color.set('#e8e8ff'); },
    tap() { kl[Math.random() * kl.length | 0].d = 1; typing = Math.max(typing, .25); },
    toggleLight() { dayT = 1 - dayT; },
    layout(portrait) {
      portraitNow = portrait; photo.visible = !portrait;
      // A phone sees only the middle of the desk, so things move closer together. The statue always stands on the left speaker.
      speakers.forEach((s, i) => s.position.set((i ? 1 : -1) * (portrait ? 4.95 : 5.35), 1.28, portrait ? -.95 : -.55));
      tro.position.set(speakers[0].position.x, 2.56, speakers[0].position.z + .1); tro.rotation.y = .2; tro.scale.setScalar(portrait ? 1.12 : 1.02); troL.position.copy(tro.position).add(V(.9, 1.9, 2.1));
      portrait ? hp.position.set(-2.4, .07, 2.3) : hp.position.set(-1.72, .07, .8); cable.visible = !portrait;
      portrait ? mug.position.set(-3.7, 0, 2.7) : mug.position.set(5.6, 0, 2.5); mug.rotation.y = -.2;
      ph.position.set(portrait ? 4.35 : 3.62, .115, portrait ? 1.75 : 1.3); ph.rotation.set(-Math.PI / 2, 0, -.16); mouse.position.x = portrait ? 3.65 : 3.2;
    },
    update(t, dt, still) {
      on += Math.min(1, dt * 4) * (target - on); screenM.uniforms.on.value = on; if (target) ui.update(t, dt);
      const was = day; day += Math.min(1, dt * 2.2) * (dayT - day); if (Math.abs(day - dayT) < .002) day = dayT;
      if (day !== was || t < 1) { blindM.color.copy(nightC).lerp(dayC, day); sun.intensity = 300 * day; halo.material.opacity = .16 * day; led.material.opacity = .55 * (1 - day); fill.intensity = 26 + 44 * day; hemi.intensity = .22 + .33 * day; scene.environment && kl && (bur[0].intensity = bur[1].intensity = 26 * (1 - day)); }
      scrL.intensity = on * (9 + 6 * (1 - day));
      const beat = 1 + sound.level() * .035; speakers.forEach(s => s.scale.set(1, 1, beat));
      if (!still) rgbT.offset.x = -t * .04;
      if (typing > 0) { typing -= dt; kl.forEach(k => { k.d = typing > .3 && Math.random() < .03 ? 1 : k.d * .8; }); setKeys(); }
      if (!still) { for (let i = 0; i < N; i++) { dp[i * 3] += Math.sin(t * .3 + i) * .0016; dp[i * 3 + 1] += .0018 + Math.sin(i) * .001; if (dp[i * 3 + 1] > 9) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; }
    }
  };
}

// The Oltin Humo statue after the photo: two raised wings closing into a ring, the bird between them, a square plinth with a plaque.
function buildHumo(gold, plate) {
  const g = new THREE.Group(), add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(block(.74, .74, .09, .015, .015).rotateX(-Math.PI / 2), gold, 0, .045, 0); add(block(.66, .66, .07, .015, .02).rotateX(-Math.PI / 2), gold, 0, .12, 0);
  add(new THREE.BoxGeometry(.56, .36, .56), gold, 0, .33, 0);
  const t = canvasTex(512, 320, c => { c.fillStyle = '#17130d'; c.fillRect(0, 0, 512, 320); c.strokeStyle = '#d9a93c'; c.lineWidth = 10; c.strokeRect(8, 8, 496, 304); c.fillStyle = '#e3bb58'; c.textAlign = 'center'; c.font = `800 62px ${FONT}`; c.fillText('OLTIN HUMO', 256, 182, 440); });
  add(new THREE.PlaneGeometry(.52, .33), new THREE.MeshStandardMaterial({ map: t, roughness: .4, metalness: .3 }), 0, .33, .285);
  // rough folded base under the bird
  const rnd = n => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
  const lump = new THREE.SphereGeometry(1, 44, 30); { const p = lump.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x); v.multiplyScalar(1 + .13 * Math.sin(a * 5 + v.y * 4) + .05 * Math.sin(a * 11 - v.y * 9)); p.setXYZ(i, v.x, v.y, v.z); } lump.computeVertexNormals(); }
  add(lump, gold, 0, .68, 0).scale.set(.25, .24, .22); add(lump, gold, .13, .74, .06).scale.set(.13, .2, .13); add(lump, gold, -.15, .66, .05).scale.set(.12, .15, .13);
  // body, neck, head
  const body = new THREE.LatheGeometry([[0, .72], [.07, .76], [.1, .95], [.125, 1.12], [.1, 1.26], [.05, 1.36], [.042, 1.44], [0, 1.46]].map(p => new THREE.Vector2(...p)), 28); add(body, gold, 0, 0, .04);
  add(new THREE.SphereGeometry(.066, 20, 14), gold, -.02, 1.49, .07).scale.set(1.15, 1, 1); const beak = add(new THREE.ConeGeometry(.026, .1, 10), gold, -.1, 1.475, .1); beak.rotation.set(0, .5, Math.PI / 2 + .25);
  for (let i = 0; i < 3; i++) { const c = add(new THREE.ConeGeometry(.012, .1, 6), gold, .02 + i * .02, 1.56 - i * .012, .06); c.rotation.z = -.3 - i * .35; }
  // wings
  const ext = { depth: .035, bevelSize: .014, bevelThickness: .014, bevelSegments: 2, curveSegments: 14 };
  const inner = new THREE.CubicBezierCurve3(new THREE.Vector3(.06, .8, 0), new THREE.Vector3(.5, 1.12, 0), new THREE.Vector3(.66, 1.86, 0), new THREE.Vector3(.03, 2.16, 0));
  const feather = (L, w) => { const s = new THREE.Shape(); s.moveTo(0, -w * .3); s.bezierCurveTo(L * .3, -w, L * .8, -w * .7, L, 0); s.bezierCurveTo(L * .7, w * .35, L * .3, w * .5, 0, w * .3); return new THREE.ExtrudeGeometry(s, ext); };
  for (const sx of [-1, 1]) {
    const W = new THREE.Group(); W.scale.x = sx; W.rotation.y = -sx * .12; g.add(W);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(inner, 40, .042, 8), gold); arm.castShadow = true; W.add(arm);
    for (const [row, n, len, z] of [[0, 19, .4, -.04], [1, 15, .29, .01], [2, 11, .19, .05]]) for (let i = 0; i < n; i++) {
      const q = .06 + i / (n - 1) * (.93 - row * .12), p = inner.getPoint(q), d = inner.getTangent(q), a = Math.atan2(d.y, d.x);
      const L = len * (1.05 - .45 * q) * (1 + .22 * Math.sin(Math.min(1, q * 2.2) * Math.PI)) * (.72 + .5 * rnd(i + row * 31)), f = new THREE.Mesh(feather(L, L * .24), gold);
      f.position.set(p.x, p.y, z); f.rotation.set(.12 * (rnd(i * 3 + row) - .5), -.18, a - .5 + .3 * q * (1 - row * .15) + .1 * (rnd(i + 7 * row) - .5)); f.castShadow = true; W.add(f);
    }
  }
  return g;
}

// iPhone 17 Pro in Deep Blue, standing in the xy plane with the screen towards +z.
function buildPhone() {
  const g = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const alu = new THREE.MeshStandardMaterial({ color: '#2c3b66', roughness: .36, metalness: .55, envMapIntensity: 1.3 }), glass = new THREE.MeshStandardMaterial({ color: '#34467a', roughness: .55, metalness: .15 });
  const dark = new THREE.MeshStandardMaterial({ color: '#07080c', roughness: .08, metalness: .3, envMapIntensity: 1.6 }), rim = new THREE.MeshStandardMaterial({ color: '#465a90', roughness: .22, metalness: .85, envMapIntensity: 1.6 });
  add(block(.62, 1.3, .08, .085, .022), alu, 0, 0, 0); add(block(.55, .78, .012, .06, .004), glass, 0, -.2, .04);
  add(block(.6, .36, .04, .1, .014), alu, 0, .44, .052);
  const disc = (r, d) => new THREE.CylinderGeometry(r, r, d, 32).rotateX(Math.PI / 2);
  for (const [x, y] of [[-.19, .525], [-.19, .355], [-.035, .44]]) { add(disc(.078, .035), rim, x, y, .085); add(disc(.064, .037), dark, x, y, .087); add(disc(.026, .039), new THREE.MeshStandardMaterial({ color: '#1b2c5c', roughness: .1, metalness: .6 }), x, y, .088); }
  add(disc(.03, .012), new THREE.MeshStandardMaterial({ color: '#f4ead2', roughness: .3 }), .2, .53, .073); add(disc(.03, .012), dark, .2, .35, .073); add(disc(.009, .012), dark, .2, .44, .073);
  for (const [y, l] of [[.22, .16], [.02, .16]]) add(new THREE.BoxGeometry(.012, l, .03), rim, -.313, y, 0); add(new THREE.BoxGeometry(.012, .2, .03), rim, .313, .12, 0);
  // the screen: a lock screen with a message card
  const face = new THREE.Mesh(new THREE.ShapeGeometry(rrect(.585, 1.265, .085)), dark); face.position.z = -.0405; face.rotation.y = Math.PI; g.add(face);
  const W = 440, H = 956, now = new Date(), scr = canvasTex(W, H, c => {
    const l = c.createLinearGradient(0, 0, W * .5, H); l.addColorStop(0, '#0c1230'); l.addColorStop(.5, '#4a1330'); l.addColorStop(1, '#a8324a'); c.fillStyle = l; c.fillRect(0, 0, W, H);
    c.fillStyle = '#000'; c.beginPath(); c.roundRect(W / 2 - 62, 22, 124, 36, 18); c.fill(); c.textAlign = 'center'; c.fillStyle = '#fff';
    c.font = '600 27px Inter, sans-serif'; c.fillText(now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), W / 2, 128, 390);
    c.font = '700 124px Inter, sans-serif'; c.fillText(now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0'), W / 2, 244, 390);
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.roundRect(20, 590, W - 40, 150, 34); c.fill(); c.fillStyle = '#2aa1de'; c.beginPath(); c.arc(76, 665, 34, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(56, 666); c.lineTo(96, 649); c.lineTo(88, 684); c.lineTo(75, 674); c.lineTo(70, 682); c.lineTo(68, 671); c.fill();
    c.textAlign = 'left'; c.font = '700 30px Inter, sans-serif'; c.fillText('Write to me', 128, 654); c.font = '500 26px Inter, sans-serif'; c.fillText('Telegram @azamonopol', 128, 694, 280);
    c.beginPath(); c.roundRect(W / 2 - 75, H - 22, 150, 7, 4); c.fill();
  });
  const sg = new THREE.ShapeGeometry(rrect(.555, 1.206, .072)), p = sg.attributes.position; for (let i = 0; i < p.count; i++) sg.attributes.uv.setXY(i, p.getX(i) / .555 + .5, p.getY(i) / 1.206 + .5);
  const glassOn = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: scr, color: '#d8d8d8' })); glassOn.position.z = -.0425; glassOn.rotation.y = Math.PI; g.add(glassOn);
  const out = new THREE.Group(); g.rotation.y = Math.PI; out.add(g); return out; // screen towards +z
}

// Black over-ear headset after aza's photo: padded band, wire arms with slider rods, oval cups, volume knob, green leads.
function buildHeadset() {
  const g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), std = (color, roughness, o) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  const shell = std('#1b1b1d', .48, { envMapIntensity: 1.3 }), pad = std('#151516', .6, { envMapIntensity: 1.1 }), wire = std('#0c0c0d', .35, { metalness: .5 }), rod = std('#2a2a2c', .5), green = std('#4fae35', .5);
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const tube = (pts, r, m, bent) => { const c = bent ? new THREE.CurvePath() : new THREE.CatmullRomCurve3(pts); if (bent) for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); add(new THREE.TubeGeometry(c, 40, r, 8), m); };
  const R = .62, cy = .78, a0 = .1; add(new THREE.TorusGeometry(R, .085, 16, 64, Math.PI - a0 * 2).rotateZ(a0).scale(1, 1, 2.1), pad, 0, cy, 0); add(new THREE.TorusGeometry(R + .035, .07, 14, 64, Math.PI - a0 * 2).rotateZ(a0).scale(1, 1, 2.25), shell, 0, cy, 0);
  for (const s of [-1, 1]) {
    const ex = s * R * Math.cos(a0), ey = cy + R * Math.sin(a0); add(block(.2, .1, .36, .03, .015), rod, ex + s * .015, ey, 0);
    add(new THREE.SphereGeometry(1, 36, 24, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-s * Math.PI / 2).scale(.3, .5, .4), shell, s * .5, 0, 0);       // outer shell
    add(new THREE.CylinderGeometry(1, 1, 1, 40).rotateZ(Math.PI / 2).scale(.05, .47, .37), wire, s * .485, 0, 0);
    add(new THREE.TorusGeometry(.27, .125, 16, 44).rotateY(Math.PI / 2).scale(1, 1.24, 1), pad, s * .37, 0, 0);                                      // ear cushion
    add(new THREE.CylinderGeometry(1, 1, .04, 32).rotateZ(Math.PI / 2).scale(1, .3, .24), wire, s * .36, 0, 0);
    add(new THREE.CylinderGeometry(.036, .036, .6, 14), rod, s * .79, .26, 0); add(new THREE.CylinderGeometry(.06, .075, .07, 18).rotateZ(Math.PI / 2), rod, s * .775, .12, 0);
    for (const z of [-.13, .13]) tube([V(ex, ey, z), V(s * .78, ey - .02, z * 1.1), V(s * .79, .55, z * .12)], .013, wire, true);
    tube([V(ex, ey - .04, 0), V(s * .56, ey - .16, .06), V(s * .5, .6, .06), V(s * .54, .46, .02)], .02, green);
  }
  add(new THREE.CylinderGeometry(.075, .075, .15, 24).rotateX(Math.PI / 2), rod, -.62, -.16, .36); add(new THREE.CylinderGeometry(.025, .025, .03, 14).rotateX(Math.PI / 2), wire, -.62, -.34, .24);
  add(new THREE.CylinderGeometry(.045, .038, .2, 14), wire, -.58, -.54, .06); g.userData.plug = V(-.58, -.64, .06);
  return g;
}

// Matte black wireless mouse after aza's photo. The front points to -z.
function buildMouse() {
  const g = new THREE.Group(), L = 1.04, NU = 48, NV = 32, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const s = -Math.cos(i / NU * Math.PI), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.7)), .46), w = .27 * e * (1 - .09 * Math.exp(-((s + .15) ** 2) / .12)), h = (.2 + .16 * Math.exp(-((s - .28) ** 2) / .42)) * Math.pow(e, s > 0 ? 1.15 : .5);
    for (let j = 0; j <= NV; j++) { const a = j / NV * Math.PI, c = Math.cos(a), x = -w * Math.sign(c) * Math.pow(Math.abs(c), .8), y = h * Math.pow(Math.sin(a), .62); pos.push(x, y, s * L / 2); uv.push(x / .6 + .5, .5 - s / 2); }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const map = canvasTex(600, 1040, (c, W, H) => {
    c.fillStyle = '#242426'; c.fillRect(0, 0, W, H); c.strokeStyle = '#030303'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(300, 0); c.lineTo(300, 400); c.stroke(); c.beginPath(); c.moveTo(70, 330); c.quadraticCurveTo(300, 480, 530, 330); c.stroke(); c.beginPath(); c.moveTo(92, 0); c.lineTo(80, 335); c.moveTo(508, 0); c.lineTo(520, 335); c.stroke();
    c.fillStyle = '#050505'; c.beginPath(); c.roundRect(262, 110, 76, 170, 34); c.fill();
    c.translate(300, 745); c.strokeStyle = c.fillStyle = '#d9d2c2'; c.lineWidth = 26; c.beginPath(); c.arc(0, 0, 44, -1.35, 1.75, true); c.stroke(); c.fillRect(2, -13, 55, 26); c.fillRect(31, -13, 26, 62);
  });
  const add = (o, x, y, z) => { o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
  add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: .5, envMapIntensity: 1.35, side: THREE.DoubleSide })), 0, 0, 0);
  const cyl = (r, w) => new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2), rub = new THREE.MeshStandardMaterial({ color: '#1a1a1b', roughness: .8 }), rim = new THREE.MeshStandardMaterial({ color: '#cfcabc', roughness: .4 });
  add(new THREE.Mesh(cyl(.115, .05), rub), 0, .185, -.325); add(new THREE.Mesh(cyl(.108, .072), rim), 0, .185, -.325); add(new THREE.Mesh(cyl(.088, .076), rub), 0, .185, -.325);
  for (const z of [-.12, .06]) add(new THREE.Mesh(block(.16, .05, .03, .02, .008).rotateY(-Math.PI / 2), rub), -.252, .2, z);
  return g;
}

// The ultrawide picture: media pool, two viewers, inspector and a running timeline.
function makeWide() {
  const W = 2048, H = 588, tex = canvasTex(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }), g = tex.g; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const blue = ['#3f6fb5', '#4b7fc4', '#35609f', '#a8324a', '#5a86c8', '#6a1528'];
  const tracks = [0, 1, 2, 3].map(r => { const a = []; let x = r * 50; while (x < 4200) { const w = 40 + rnd() * 130; if (r === 0 || rnd() < .5 - r * .07) a.push([x, w - 3, blue[rnd() * 6 | 0]]); x += w; } return a; });
  const wave = Array.from({ length: 600 }, (_, i) => (.25 + .75 * Math.abs(Math.sin(i * .11))) * (.35 + rnd() * .65));
  const shots = []; CLIPS.slice(0, 10).forEach((c, i) => loadImg(`thumbs/${c.id}.jpg`).then(im => { shots[i] = im; }).catch(() => {}));
  let clock = 0, last = -1, phase = 'off'; const text = (t, x, y, f, c, al = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(t, x, y); }, I = n => `600 ${n}px Inter, sans-serif`;
  function editor() {
    g.fillStyle = '#26252e'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d1c24'; g.fillRect(0, 0, W, 34); g.fillRect(0, H - 40, W, 40); g.fillRect(0, 318, W, 24);
    text('AZACUTS', 18, 24, `800 19px ${FONT}`, '#e6e1e2'); ['Media', 'Effects', 'Index', 'Sound'].forEach((t, i) => text(t, 146 + i * 84, 23, I(15), '#a19eac')); text('Azam Botirov portfolio', W / 2, 23, I(16), '#d5d2de', 'center');
    // media pool
    ['Clips', 'Films', 'Concerts', 'Directed'].forEach((t, i) => text(t, 18, 70 + i * 30, I(15), i ? '#8e8b9a' : '#fff'));
    for (let i = 0; i < 10; i++) { const x = 118 + (i % 5) * 122, y = 50 + (i / 5 | 0) * 88; g.fillStyle = '#17161c'; g.fillRect(x, y, 112, 63); if (shots[i]) g.drawImage(shots[i], x, y, 112, 63); text(CLIPS[i].t.slice(0, 13), x, y + 78, I(12), '#a19eac'); }
    // two viewers
    const c = clock / 1.7 | 0, view = (i, x, zoom) => { g.fillStyle = '#0c0c0f'; g.fillRect(x, 44, 474, 266); const im = shots[i % 10]; if (im) { const k = 1 + (zoom ? clock / 1.7 % 1 * .05 : 0), w = 473 * k, h = 266 * k; g.save(); g.beginPath(); g.rect(x, 44, 474, 266); g.clip(); g.drawImage(im, x + 237 - w / 2, 177 - h / 2, w, h); g.restore(); } };
    view(c + 1, 748); view(c, 1238, true);
    text('Inspector', 1738, 66, I(16), '#e6e1e2'); ['Transform', 'Cropping', 'Dynamic zoom', 'Composite', 'Speed change', 'Stabilisation'].forEach((t, i) => { g.fillStyle = '#a8324a'; g.beginPath(); g.arc(1744, 95 + i * 36, 4, 0, 7); g.fill(); text(t, 1760, 100 + i * 36, I(14), '#a19eac'); g.fillStyle = '#17161c'; g.fillRect(1890, 85 + i * 36, 140, 20); g.fillStyle = '#5c5872'; g.fillRect(1890, 85 + i * 36, 40 + (i * 37) % 90, 20); });
    // timeline
    const T = clock * 24 | 0, p2 = n => String(n).padStart(2, '0'); text(`00:${p2((T / 1440 | 0) % 60)}:${p2((T / 24 | 0) % 60)}:${p2(T % 24)}`, 18, 336, '600 18px ui-monospace, Menlo, Consolas, monospace', '#fff');
    const x0 = 150, off = clock * 52 % 2000, y0 = 350; ['V4', 'V3', 'V2', 'V1', 'A1'].forEach((t, i) => { g.fillStyle = '#1d1c24'; g.fillRect(0, y0 + i * 31, x0 - 6, 28); text(t, 18, y0 + 20 + i * 31, I(14), '#a19eac'); g.fillStyle = i < 4 ? '#a8324a' : '#3f9a80'; g.fillRect(56, y0 + 7 + i * 31, 14, 14); });
    g.save(); g.beginPath(); g.rect(x0, 318, W - x0, H - 358); g.clip(); g.fillStyle = '#3a3946'; for (let x = x0 - off % 160; x < W; x += 160) g.fillRect(x, 322, 1.5, 230);
    tracks.forEach((a, r) => a.forEach(([x, w, col]) => { const X = x0 + x - off; if (X > W || X + w < x0) return; g.fillStyle = col; g.beginPath(); g.roundRect(X, y0 + (3 - r) * 31, w, 28, 4); g.fill(); g.fillStyle = '#ffffff24'; g.fillRect(X, y0 + (3 - r) * 31, w, 7); }));
    g.fillStyle = '#2f7d68'; g.fillRect(x0, y0 + 124, W - x0, 62); g.fillStyle = '#bff0de'; for (let i = 0; i < 480; i++) { const h = wave[(i + (off / 4 | 0)) % 600] * 54; g.fillRect(x0 + i * 4, y0 + 155 - h / 2, 2.2, h); }
    const px = 1024; g.fillStyle = '#ff4a5a'; g.fillRect(px - 1.5, 318, 3, 236); g.beginPath(); g.moveTo(px - 10, 318); g.lineTo(px + 10, 318); g.lineTo(px, 334); g.fill(); g.restore();
  }
  return { tex, start() { phase = 'edit'; clock = 0; last = -1; }, update(t, dt) {
    clock += dt; if (clock - last < 1 / 20) return; last = clock;
    if (phase === 'edit') editor();
    tex.needsUpdate = true;
  } };
}
