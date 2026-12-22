// The editing room: desk, retro computer, trophy, posters. Units are roughly decimetres; the desk top is y = 0.
const FONT = 'Archivo, Inter, sans-serif';

// Images are read through fetch so the canvases stay usable in WebGL even inside a sandboxed frame.
const imgCache = {};
function loadImg(src) {
  return imgCache[src] ||= fetch(src).then(r => r.blob()).then(b => new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b);
  }));
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.g = g;
  return t;
}
function glowTex() {
  return canvasTex(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
}
function rrect(w, h, r, S = THREE.Shape) {
  const s = new S(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// Rounded block centred on the origin, d deep along z.
function block(w, h, d, r = .1, bevel = .05) {
  const g = new THREE.ExtrudeGeometry(rrect(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 });
  return g.translate(0, 0, -d / 2 + bevel);
}

function buildRoom(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070607');
  const spots = {};           // name -> {obj, label, at}
  const pickable = [];
  const std = (color, roughness = .6, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m;
  };
  const spot = (name, obj, label, dx, dy, dz) => {
    obj.traverse(o => { o.userData.act = name; }); pickable.push(obj);
    spots[name] = { obj, label, off: new THREE.Vector3(dx, dy, dz) };
  };

  // Reflections: a tiny studio with a cool softbox and burgundy strips.
  {
    const s = new THREE.Scene(), b = (c, k, w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m);
    };
    s.background = new THREE.Color('#0c090a');
    b('#ffe6cf', 9, 5, .2, 3, -4, 7, 3); b('#c22848', 5, .3, 5, 6, 8, 2, 0); b('#b7c9d8', 2.5, 4, 3, .2, 4, 4, 9); b('#7a1e2e', 3, 14, 1, .2, 0, 0, -8);
    const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .04).texture; p.dispose();
  }

  // Wall, desk
  const wallTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6b6467'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v},.10)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 4);
  add(new THREE.PlaneGeometry(70, 46), std('#6e6c70', .95, 0, { map: wallTex, bumpMap: wallTex, bumpScale: 2, envMapIntensity: .12 }), 0, 9, -4.2).castShadow = false;
  const wood = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#3a2520'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const y = Math.random() * h, a = 3 + Math.random() * 6; g.strokeStyle = `rgba(${Math.random() < .5 ? '14,8,7' : '110,70,56'},${.05 + Math.random() * .16})`; g.lineWidth = .6 + Math.random() * 2;
      g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 150 + i) * a); g.stroke();
    }
  });
  const woodM = std('#ffffff', .42, 0, { map: wood, envMapIntensity: .55 });
  add(new THREE.BoxGeometry(24, .45, 10.4), woodM, 0, -.225, 1);
  const front = std('#1a1214', .7, 0, { envMapIntensity: .3 });
  add(new THREE.BoxGeometry(22, 12, .3), front, 0, -6.4, 5.2);
  for (const x of [-7, 0, 7]) { add(block(6.6, 2.1, .3, .08), std('#241a1c', .55, 0, { envMapIntensity: .4 }), x, -1.75, 5.45); add(new THREE.CapsuleGeometry(.07, 1.3, 4, 10).rotateZ(Math.PI / 2), std('#c9a24a', .3, 1), x, -1.7, 5.75); }
  // Skirting LED behind the desk
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3358').multiplyScalar(2.2) });
  add(new THREE.BoxGeometry(22, .08, .08), led, 0, .1, -4.05, scene, false);
  const glow = glowTex();
  const sprite = (color, w, h, x, y, z, o, parent = scene) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); parent.add(s); return s;
  };
  sprite('#7a1e2e', 30, 9, 0, .5, -4.1, .5);

  // Retro computer
  const beige = std('#a39a8e', .55), beigeD = std('#7b736a', .6), dark = std('#121213', .4);
  const crt = new THREE.Group(); scene.add(crt);
  const face = rrect(4.7, 4.2, .28); { const h = rrect(3.72, 2.82, .3, THREE.Path); h.curves.forEach(c => { for (const k of ['v0', 'v1', 'v2']) if (c[k]) c[k].y += .3; }); face.holes.push(h); }
  add(new THREE.ExtrudeGeometry(face, { depth: .55, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 8 }), beige, 0, 2.65, .4, crt);
  const hull = new THREE.BoxGeometry(4.55, 4.05, 3.1, 1, 1, 1); { const p = hull.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) { p.setX(i, p.getX(i) * .66); p.setY(i, p.getY(i) * .66 + .1); } hull.computeVertexNormals(); }
  add(hull, beigeD, 0, 2.65, -1.12, crt);
  add(new THREE.CylinderGeometry(1.25, 1.5, .3, 40), beigeD, 0, .15, -.3, crt); add(new THREE.CylinderGeometry(.8, .95, .35, 32), beige, 0, .42, -.3, crt);
  for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(.05, .035, .1), dark, -1.7 + i * .1, .92, 1.01, crt, false);
  add(new THREE.BoxGeometry(.75, .2, .03), std('#6a1528', .4, .2), -1.55, 1.12, 1.01, crt, false);
  const label = canvasTex(256, 64, g => { g.fillStyle = '#f1dfa8'; g.font = `800 40px ${FONT}`; g.textAlign = 'center'; g.fillText('AZACUTS', 128, 46); });
  add(new THREE.PlaneGeometry(.68, .17), new THREE.MeshBasicMaterial({ map: label, transparent: true }), -1.55, 1.12, 1.03, crt, false);
  for (const x of [.5, .82, 1.14]) add(new THREE.CylinderGeometry(.09, .09, .1, 20).rotateX(Math.PI / 2), beigeD, x, 1.08, 1.05, crt);
  const power = new THREE.Group(); power.position.set(1.72, 1.08, 1.05); crt.add(power);
  const btn = add(new THREE.CylinderGeometry(.17, .17, .14, 28).rotateX(Math.PI / 2), beigeD, 0, 0, 0, power);
  const ledM = new THREE.MeshBasicMaterial({ color: '#ff5a2a' });
  add(new THREE.CircleGeometry(.045, 16), ledM, -.3, 0, -.015, power, false);
  const ledGlow = sprite('#ff5a2a', .3, .3, -.3, 0, .02, .5, power);

  const glass = new THREE.PlaneGeometry(3.9, 3, 28, 22); { const p = glass.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .2 - .16 * (p.getX(i) / 1.95) ** 2 - .16 * (p.getY(i) / 1.5) ** 2); glass.computeVertexNormals(); }
  const ui = makeScreen();
  const screenM = new THREE.ShaderMaterial({
    uniforms: { ui: { value: ui.tex }, hall: { value: null }, mixv: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, on: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform sampler2D ui,hall;uniform float mixv,on,time;uniform vec2 res;varying vec2 u;varying vec3 n;varying vec3 v;
      void main(){
        vec2 c=u-.5; vec2 q=.5+c*(1.10+.10*dot(c,c));
        // power-on: a bright line opens to the full picture
        float open=smoothstep(.15,1.,on); float hh=max(.004,open*.62); float inside=step(abs(c.y),hh)*step(abs(c.x),smoothstep(0.,.3,on)*.62);
        vec3 a=texture2D(ui,q).rgb; a*=.86+.14*sin(q.y*1100.); a*=1.-1.1*dot(c,c); a+=vec3(1.,.8,.8)*(1.-open)*1.6*step(.001,on); a*=inside;
        vec3 tube=vec3(.012,.013,.014);
        vec3 nn=normalize(n),vv=normalize(v); float f=pow(1.-max(dot(nn,vv),0.),2.5);
        vec3 r=reflect(-vv,nn); float win=smoothstep(.30,.42,r.x+.5)*smoothstep(.72,.60,r.x+.5)*smoothstep(.12,.3,r.y);
        vec3 g=tube+a*1.25+f*vec3(.10,.03,.04)+win*vec3(.045,.05,.055)*(1.-.5*on);
        vec3 h=texture2D(hall,gl_FragCoord.xy/res).rgb;
        gl_FragColor=vec4(g,1.);
        #include <tonemapping_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,h,mixv);
        #include <colorspace_fragment>
      }`
  });
  const screen = add(glass, screenM, 0, 2.95, .62, crt, false);
  const screenGlow = sprite('#c86a78', 11, 8.5, 0, 2.95, -3.9, 0);
  crt.traverse(o => { o.userData.act = 'screen'; }); pickable.push(crt);
  spots.screen = { obj: screen, label: 'See my work', off: new THREE.Vector3(0, 0, .2) };

  // Keyboard
  const kb = new THREE.Group(); kb.position.set(-.25, .16, 3.55); kb.rotation.x = .09; scene.add(kb);
  add(block(4.5, 1.72, .22, .12).rotateX(-Math.PI / 2), beige, 0, 0, 0, kb);
  const keyG = new THREE.BoxGeometry(1, .16, .21); { const p = keyG.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .8); p.setZ(i, p.getZ(i) * .78); } keyG.computeVertexNormals(); }
  const keyList = [];
  [[1, .4, 1, 1, 1, 1, .3, 1, 1, 1, 1, .3, 1, 1, 1, 1], Array(15).fill(1), [1.5, ...Array(12).fill(1), 1.5], [1.8, ...Array(11).fill(1), 2.2], [2.3, ...Array(10).fill(1), 2.7], [1.4, 1, 1.4, 6.4, 1.4, 1, 1.4]].forEach((row, r) => {
    let x = -2.08; row.forEach(w => { const W = w * .277; if (!(r === 0 && w < 1)) keyList.push({ x: x + W / 2, z: -.66 + r * .262, w: W - .035, r, d: 0 }); x += W; });
  });
  const keys = new THREE.InstancedMesh(keyG, std('#ffffff', .5), keyList.length); keys.castShadow = keys.receiveShadow = true; kb.add(keys);
  const M = new THREE.Matrix4();
  keyList.forEach((k, i) => keys.setColorAt(i, new THREE.Color(i === 0 || i === 30 ? '#8a2238' : (k.r === 2 && i % 3 === 0) ? '#6d2736' : k.w > .32 ? '#8a8279' : '#c9c0b4')));
  const setKeys = () => { keyList.forEach((k, i) => { M.makeScale(k.w, 1, 1); M.setPosition(k.x, .17 - k.d * .07, k.z); keys.setMatrixAt(i, M); }); keys.instanceMatrix.needsUpdate = true; };
  setKeys();

  kb.traverse(o => { o.userData.act = 'keys'; }); pickable.push(kb);

  // Mouse and cables
  add(new THREE.SphereGeometry(.42, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(.78, .75, 1.15), beige, 2.72, 0, 3.6);
  add(new THREE.BoxGeometry(.015, .3, .42), dark, 2.72, .2, 3.3, scene, false);
  const cable = pts => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, .035, 6), beigeD);
  cable([[2.72, .06, 3.15], [2.6, .05, 2.6], [2.2, .05, 2.1], [1.9, .05, 1], [1.4, .05, -1]]);
  cable([[-.4, .1, 2.75], [-.6, .05, 2.3], [-1.6, .05, 1.9], [-1.9, .05, .6], [-1.4, .05, -1]]);

  // Mug
  const mug = new THREE.Group(); mug.position.set(-3.25, 0, 3.5); mug.rotation.y = .5; scene.add(mug);
  const mugM = std('#6a1528', .3);
  add(new THREE.LatheGeometry([[0, 0], [.4, 0], [.43, .05], [.43, .95], [.4, .97], [.37, .93], [.37, .1], [0, .1]].map(p => new THREE.Vector2(...p)), 36), mugM, 0, 0, 0, mug);
  add(new THREE.TorusGeometry(.26, .06, 10, 24, Math.PI).rotateZ(Math.PI / 2).rotateY(0), mugM, -.42, .5, 0, mug);
  add(new THREE.CircleGeometry(.37, 28).rotateX(-Math.PI / 2), std('#1a0c08', .15), 0, .82, 0, mug, false);

  // Studio speakers
  const speakers = [];
  for (const sx of [-1, 1]) {
    const s = new THREE.Group(); speakers.push(s); s.position.set(sx * 4.15, 1.55, -.9); s.rotation.y = -sx * .28; scene.add(s);
    add(block(1.8, 3.1, 1.8, .1), std('#1b1b1e', .5), 0, 0, 0, s);
    const cone = (r, y) => {
      add(new THREE.TorusGeometry(r, .06, 10, 40), dark, 0, y, .92, s);
      add(new THREE.LatheGeometry([[0, .0], [r * .3, .03], [r * .34, -.1], [r * .95, .1]].map(p => new THREE.Vector2(...p)), 36).rotateX(Math.PI / 2), std('#8a2238', .55, .1, { side: THREE.DoubleSide }), 0, y, .84, s);
      add(new THREE.SphereGeometry(r * .32, 20, 12), std('#3a0d18', .35), 0, y, .82, s);
    };
    cone(.66, -.45); cone(.3, .85); add(new THREE.CircleGeometry(.04, 12), new THREE.MeshBasicMaterial({ color: '#ff3358' }), .65, -1.3, .91, s, false);
  }

  spot('music', speakers[1], 'Music', 0, .3, 1); speakers[0].traverse(o => { o.userData.act = 'music'; }); pickable.push(speakers[0]);

  // Award: the Oltin Humo statue (built in studio.js)
  const tro = new THREE.Group(); tro.position.set(-4.15, 3.1, -.75); tro.rotation.y = .2; scene.add(tro);
  tro.add(buildHumo(new THREE.MeshStandardMaterial({ color: '#e3b04b', roughness: .28, metalness: 1, envMapIntensity: 1.5, side: THREE.DoubleSide }), std('#17130d', .35, .3)));
  spot('award', tro, 'Oltin Humo 2025', 0, 1.9, .2);

  // Clapperboard
  const clap = new THREE.Group(); clap.position.set(-3.05, .72, 1.75); clap.rotation.set(-.22, .38, 0); scene.add(clap);
  const stripes = g => { g.fillStyle = '#e8e2dc'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#121213'; for (let x = -40; x < 560; x += 96) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 48, 64); g.lineTo(x + 88, 0); g.lineTo(x + 40, 0); g.fill(); } };
  const board = canvasTex(512, 360, g => {
    g.fillStyle = '#161618'; g.fillRect(0, 0, 512, 360); g.strokeStyle = '#d8d2cc'; g.lineWidth = 3; g.fillStyle = '#e8e2dc';
    g.font = `600 24px ${FONT}`; g.fillText('DIRECTOR', 28, 54); g.font = `800 52px ${FONT}`; g.fillText('A. Botirov', 28, 112);
    for (const y of [140, 236]) { g.beginPath(); g.moveTo(20, y); g.lineTo(492, y); g.stroke(); }
    g.font = `600 24px ${FONT}`; g.fillText('SCENE', 28, 174); g.fillText('TAKE', 200, 174); g.fillText('ROLL', 370, 174); g.font = `800 44px ${FONT}`; g.fillText('07', 28, 222); g.fillText('1', 200, 222); g.fillText('A2', 370, 222); g.font = `800 40px ${FONT}`; g.fillText('Me love me', 28, 300);
  });
  add(new THREE.BoxGeometry(1.75, 1.2, .08), [dark, dark, dark, dark, std('#fff', .5, 0, { map: board }), dark], 0, 0, 0, clap);
  const st = std('#fff', .5, 0, { map: canvasTex(512, 64, stripes) });
  add(new THREE.BoxGeometry(1.75, .2, .1), [dark, dark, dark, dark, st, dark], 0, .7, 0, clap);
  { const a = new THREE.Group(); a.position.set(-.87, .82, 0); a.rotation.z = .3; clap.add(a); add(new THREE.BoxGeometry(1.75, .2, .1), [dark, dark, dark, dark, st, dark], .875, .1, 0, a); }
  spot('directed', clap, 'Directed by me', 0, .1, .15);

  // Film reel leaning on the wall
  const reel = new THREE.Group(); reel.position.set(-6.1, 1.45, -1.2); reel.rotation.set(-.16, .35, 0); scene.add(reel);
  { const s = new THREE.Shape(); s.absarc(0, 0, 1.45, 0, Math.PI * 2); for (let i = 0; i < 5; i++) { const h = new THREE.Path(), a = i * Math.PI * 2 / 5; h.absarc(Math.cos(a) * .83, Math.sin(a) * .83, .37, 0, Math.PI * 2); s.holes.push(h); }
    const m = std('#9a9a9e', .32, .9); for (const z of [-.2, .2]) add(new THREE.ExtrudeGeometry(s, { depth: .04, bevelSize: .015, bevelThickness: .015, curveSegments: 32 }), m, 0, 0, z, reel);
    add(new THREE.CylinderGeometry(1.2, 1.2, .34, 40).rotateX(Math.PI / 2), std('#2a0d14', .35), 0, 0, .02, reel); add(new THREE.CylinderGeometry(.2, .2, .6, 24).rotateX(Math.PI / 2), m, 0, 0, .05, reel); }
  spot('films', reel, 'Films', 0, 0, .4);

  // Phone (built in studio.js)
  const ph = buildPhone(); ph.scale.setScalar(1.25); ph.position.set(-2.5, .06, 1.55); ph.rotation.set(-Math.PI / 2, 0, .22); scene.add(ph);
  spot('contact', ph, 'Contact', 0, 0, .1);

  // Lamp
  const lamp = new THREE.Group(); lamp.position.set(-6.9, 0, .9); scene.add(lamp);
  const metal = std('#26262a', .35, .7), rod = (a, b, r = .07) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = add(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 12), metal, 0, 0, 0, lamp); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  add(new THREE.CylinderGeometry(.8, .88, .16, 40), metal, 0, .08, 0, lamp); rod([0, .1, 0], [-.5, 3.3, -.3]); rod([-.5, 3.3, -.3], [1.7, 5.5, .2]); add(new THREE.SphereGeometry(.15, 16, 12), metal, -.5, 3.3, -.3, lamp);
  const head = new THREE.Group(); head.position.set(1.8, 5.45, .2); head.rotation.z = .5; lamp.add(head);
  add(new THREE.CylinderGeometry(.26, .85, .95, 36, 1, true), std('#6a1528', .35, .3, { side: THREE.DoubleSide }), 0, -.35, 0, head).castShadow = false;
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a8').multiplyScalar(2.5) }); add(new THREE.SphereGeometry(.26, 20, 14), bulbM, 0, -.55, 0, head, false);
  const lampGlow = sprite('#ffb27a', 5, 5, -5, 5, .3, .35);
  spot('light', lamp, 'Lamp', 1.8, 5.2, .6);

  // Framed pictures
  const frameGroup = (w, h, src, crop) => {
    const g = new THREE.Group(); add(block(w + .28, h + .28, .16, .02, .03), std('#0f0f11', .4), 0, 0, 0, g);
    const m = std('#2a1218', .55, 0, { envMapIntensity: .3 }); add(new THREE.PlaneGeometry(w, h), m, 0, 0, .1, g, false);
    loadImg(src).then(i => {
      m.map = canvasTex(Math.round(320 * w / Math.max(w, h)) * 2, Math.round(320 * h / Math.max(w, h)) * 2, (c, W, H) => { const k = Math.max(W / i.width, H / i.height); c.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k); if (crop) crop(c, W, H); });
      m.color.set('#fff'); m.needsUpdate = true;
    }).catch(() => {});
    scene.add(g); return g;
  };
  const photo = frameGroup(2.5, 2.5, 'photo.jpg');
  const film = frameGroup(2.1, 2.9, 'thumbs/CiZ2JErUS4Q.jpg', (c, W, H) => { const r = c.createLinearGradient(0, H * .5, 0, H); r.addColorStop(0, '#0000'); r.addColorStop(1, '#000e'); c.fillStyle = r; c.fillRect(0, 0, W, H); c.fillStyle = '#f1dfa8'; c.textAlign = 'center'; c.font = `800 ${W * .13}px ${FONT}`; c.fillText('Daydi shamol', W / 2, H * .9); });
  spot('about', photo, 'About me', 0, -.9, .2);
  film.traverse(o => { o.userData.act = 'films'; }); pickable.push(film);
  const wallClips = CLIPS.slice(0, 6).map(c => frameGroup(2.5, 1.4, `thumbs/${c.id}.jpg`));
  wallClips.forEach(g => { g.traverse(o => { o.userData.act = 'clips'; }); pickable.push(g); });

  // Light
  scene.add(new THREE.HemisphereLight('#6d5a66', '#140a0c', .55));
  const key = new THREE.SpotLight('#ffcfa0', 250, 40, .85, .7, 1.7); key.position.set(-4.6, 7.4, 4.2); key.target.position.set(.4, .6, .6); scene.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5; key.shadow.camera.near = 1; key.shadow.camera.far = 24;
  const wallL = new THREE.PointLight('#d0304f', 26, 20, 1.7); wallL.position.set(4.5, 1.2, -2.9); scene.add(wallL);
  const wallR = wallL.clone(); wallR.position.x = -4.5; scene.add(wallR);
  const rim = new THREE.PointLight('#8fb4c6', 55, 30, 1.8); rim.position.set(7, 7, 6); scene.add(rim);
  const scrL = new THREE.PointLight('#ff9aa6', 0, 12, 1.8); scrL.position.set(0, 2.8, 2.6); scene.add(scrL);
  const up = new THREE.PointLight('#ffd9c0', 34, 9, 1.6); up.position.set(0, 8.3, .2); scene.add(up);
  // Dust
  const N = 170, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) dp.set([(Math.random() - .5) * 16, Math.random() * 9, -3 + Math.random() * 10], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, color: '#ffd8c4', size: .09, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);

  let lampOn = true, on = 0, target = 0, typing = 0;
  const room = {
    scene, spots, pickable, screenM, eye: new THREE.Vector3(0, 2.95, .78), fill: [1.36, 1.8],
    view: portrait => portrait ? { look: new THREE.Vector3(0, 2.55, .3), hh: 3.95, hw: 4.9 } : { look: new THREE.Vector3(0, 2.65, .3), hh: 3.95, hw: 3.75 },
    focus: { award: { at: () => tro.position.clone().add(new THREE.Vector3(0, 1.05, 0)), d: 5.2, y: .2, x: .06 }, about: { at: () => photo.position.clone(), d: 7, y: 0, x: 0 }, contact: { at: () => ph.position.clone(), d: 4.2, y: .1, x: .95 } },
    get powered() { return target === 1; },
    start() { on = target = 1; ui.start(); typing = 1.6; ledM.color.set('#46ff8a'); ledGlow.material.color.set('#46ff8a'); btn.position.z = -.05; },
    tap() { keyList[Math.random() * keyList.length | 0].d = 1; typing = Math.max(typing, .25); },
    toggleLight() { lampOn = !lampOn; key.intensity = lampOn ? 250 : 0; rim.intensity = lampOn ? 55 : 28; bulbM.color.set(lampOn ? '#ffd9a8' : '#3a2f28').multiplyScalar(lampOn ? 2.5 : 1); lampGlow.visible = lampOn; },
    layout(portrait) {
      // On a phone the pictures hang above the computer, on a wide screen beside it.
      photo.position.set(portrait ? -1.75 : 6.6, portrait ? 7.1 : 4.75, -4.05); photo.rotation.z = .015;
      film.position.set(portrait ? 1.75 : 3.95, portrait ? 7.1 : 5.3, -4.05); film.rotation.z = -.015;
      // The desk corner under the page title stays clear on a wide screen.
      clap.position.set(portrait ? 3.5 : 3.45, .72, portrait ? 1.9 : 1.75); clap.rotation.y = -.35; mug.position.x = portrait ? -3.75 : 5.3; mug.position.z = portrait ? 3.5 : 2.3;
      up.intensity = portrait ? 46 : 16;
      const spots2 = portrait ? [[-3.05, 10.1], [0, 10.1], [3.05, 10.1], [6, 10.1], [9, 10.1], [12, 10.1]] : [[-4.25, 6.75], [6.4, 7.35], [-7.6, 6.75], [9.8, 5.05], [9.8, 7.1], [-10.6, 5.05]];
      wallClips.forEach((g, i) => g.position.set(...spots2[i], -4.05));
    },
    update(t, dt, still) {
      on += Math.min(1, dt * 3.2) * (target - on); if (target && on > .995) on = 1;
      screenM.uniforms.on.value = on; screenM.uniforms.time.value = t;
      screenGlow.material.opacity = on * .32; scrL.intensity = on * (17 + Math.sin(t * 9) * .8);
      if (target) ui.update(t, dt);
      const beat = 1 + sound.level() * .06; speakers.forEach(s => s.scale.set(1, 1, beat));
      if (typing > 0) { typing -= dt; keyList.forEach(k => { k.d = typing > .3 && Math.random() < .035 ? 1 : k.d * .8; }); setKeys(); }
      if (!still) { for (let i = 0; i < N; i++) { dp[i * 3] += Math.sin(t * .3 + i) * .0016; dp[i * 3 + 1] += .0022 + Math.sin(i) * .0012; if (dp[i * 3 + 1] > 9) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; }
    }
  };
  return room;
}

// What the computer shows: an editing program with a running timeline.
function makeScreen() {
  const W = 1024, H = 768, tex = canvasTex(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }), g = tex.g;
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const pal = ['#7a1e2e', '#8a2238', '#5a5a60', '#a8324a', '#46464c', '#27454a'];
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const tracks = [0, 1, 2].map(r => { const a = []; let x = r * 60; while (x < 1900) { const w = 50 + rnd() * 150; if (r === 0 || rnd() < .55) a.push([x, w - 4, pal[rnd() * 6 | 0]]); x += w; } return a; });
  const wave = Array.from({ length: 480 }, (_, i) => (.25 + .75 * Math.abs(Math.sin(i * .11))) * (.4 + rnd() * .6));
  const shots = []; CLIPS.slice(0, 8).forEach((c, i) => loadImg(`thumbs/${c.id}.jpg`).then(im => { shots[i] = im; }).catch(() => {}));
  let clock = 0, last = -1, phase = 'off';
  const text = (t, x, y, f, c, al = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(t, x, y); };
  function editor() {
    g.fillStyle = '#17171a'; g.fillRect(0, 0, W, H); g.fillStyle = '#222226'; g.fillRect(0, 0, W, 54); g.fillRect(0, H - 48, W, 48);
    text('AZACUTS', 26, 37, `800 28px ${FONT}`, '#e6e1e2'); text('Portfolio timeline', W / 2, 36, `600 22px ${FONT}`, '#a9a3a5', 'center');
    const T = clock * 24 | 0, p2 = n => String(n).padStart(2, '0'), tc = `00:${p2((T / 1440 | 0) % 60)}:${p2((T / 24 | 0) % 60)}:${p2(T % 24)}`;
    text(tc, W - 26, 37, '600 24px ui-monospace, Menlo, Consolas, monospace', '#e0657e', 'right');
    // media pool
    for (let i = 0; i < 8; i++) { const x = 22 + (i % 2) * 146, y = 72 + (i / 2 | 0) * 84; g.fillStyle = pal[i % 6]; g.fillRect(x, y, 136, 76); if (shots[i]) g.drawImage(shots[i], x, y, 136, 76); }
    // viewer
    const cur = shots[(clock / 1.6 | 0) % 8]; g.fillStyle = '#000'; g.fillRect(330, 72, 672, 330); if (cur) { const k = 1 + (clock / 1.6 % 1) * .05, w = 586 * k, h = 330 * k; g.save(); g.beginPath(); g.rect(373, 72, 586, 330); g.clip(); g.drawImage(cur, 666 - w / 2, 237 - h / 2, w, h); g.restore(); }
    // timeline
    const y0 = 436, off = (clock * 46) % 900; g.fillStyle = '#0f0f11'; g.fillRect(0, y0 - 14, W, H - y0 - 34);
    g.fillStyle = '#5a5a60'; for (let x = -(off % 23); x < W; x += 23) g.fillRect(x, y0 - 12, 2, 8);
    tracks.forEach((a, r) => a.forEach(([x, w, c]) => { const X = x - off; if (X > W || X + w < 0) return; g.fillStyle = c; g.beginPath(); g.roundRect(X, y0 + 6 + (2 - r) * 52, w, 46, 6); g.fill(); g.fillStyle = '#ffffff1c'; g.fillRect(X, y0 + 6 + (2 - r) * 52, w, 10); }));
    g.fillStyle = '#24474c'; g.fillRect(0, y0 + 168, W, 92); g.fillStyle = '#79a9ae'; for (let i = 0; i < 256; i++) { const h = wave[(i + (off / 4 | 0)) % 480] * 78; g.fillRect(i * 4, y0 + 214 - h / 2, 2.4, h); }
    g.fillStyle = '#ff4a6a'; g.fillRect(W / 2 - 1.5, y0 - 14, 3, 276); g.beginPath(); g.moveTo(W / 2 - 13, y0 - 16); g.lineTo(W / 2 + 13, y0 - 16); g.lineTo(W / 2, y0 + 4); g.fill();
  }
  return {
    tex, start() { phase = 'edit'; clock = 0; last = -1; },
    update(t, dt) {
      clock += dt; if (clock - last < 1 / 20) return; last = clock;
      if (phase === 'edit') editor();
      tex.needsUpdate = true;
    }
  };
}
