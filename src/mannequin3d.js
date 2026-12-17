// Mannequin 3D léger pour Cardio Maison.
// Construit un personnage en capsules (Three.js), anime chaque exercice à partir
// de quelques poses clés, colore la zone travaillée et pose le corps au sol.
// Source : ce fichier + anims.js. Build : `npm run build` -> ../mannequin3d.js
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Object3D, Mesh,
  CapsuleGeometry, SphereGeometry, BoxGeometry, PlaneGeometry, CircleGeometry,
  MeshStandardMaterial, MeshLambertMaterial, ShadowMaterial, MeshBasicMaterial, CanvasTexture,
  HemisphereLight, DirectionalLight, Vector3, PCFSoftShadowMap, SRGBColorSpace, ACESFilmicToneMapping,
} from 'three';
import { ANIMS, DEFAULT_POSE, M } from './anims.js';

const D = Math.PI / 180;
const ASPECT = 1.75;
// tenue : peau claire, t-shirt ardoise, short sombre, chaussures
const SKIN = 0xe4e7ef, SHIRT = 0x6b7596, SHORTS = 0x3c4359, SHOES = 0x2a2f40;
const std = (color, rough = 0.62) => new MeshStandardMaterial({ color, roughness: rough, metalness: 0.04 });

function capsule(r, len, mat) {
  const m = new Mesh(new CapsuleGeometry(r, len, 6, 12), mat);
  m.position.y = -len / 2;
  m.castShadow = true;
  return m;
}
// repère de contact ; `side` ajoute aussi le nom latéralisé (ex. 'lheel')
function marker(parent, x, y, z, r, name, list, side) {
  const o = new Object3D();
  o.position.set(x, y, z);
  parent.add(o);
  list.push({ o, r, name, side: side ? side + name : name });
  return o;
}

class Mannequin {
  constructor() {
    this.bodyMat = std(SKIN);
    const shirt = std(SHIRT, 0.8), shorts = std(SHORTS, 0.85), shoes = std(SHOES, 0.5);
    this.hiMat = new MeshStandardMaterial({ color: 0xff5a3c, roughness: 0.45, metalness: 0.05, emissive: 0xff5a3c, emissiveIntensity: 0.12 });
    this.pts = [];
    this.parts = { core: [], arms: [], legs: [], hips: [] };
    this.base = new Map(); // matière d'origine de chaque pièce
    const P = this.pts, mat = this.bodyMat;

    const root = (this.root = new Group());
    root.rotation.order = 'YXZ';

    const pelvis = new Mesh(new CapsuleGeometry(0.105, 0.13, 6, 12), shorts);
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(1, 1, 0.9);
    pelvis.castShadow = true;
    root.add(pelvis);
    this.parts.core.push(pelvis);
    this.parts.hips.push(pelvis);
    marker(root, 0, 0, 0, 0.11, 'pelvis', P);
    marker(root, 0, -0.02, -0.07, 0.09, 'pelvis', P);

    const spine = (this.spine = new Group());
    spine.rotation.order = 'XYZ';
    spine.position.y = 0.03;
    root.add(spine);
    const torso = new Mesh(new CapsuleGeometry(0.13, 0.28, 6, 14), shirt);
    torso.position.y = 0.24;
    torso.scale.set(1.22, 1, 0.82);
    torso.castShadow = true;
    spine.add(torso);
    this.parts.core.push(torso);
    marker(spine, 0, 0.2, 0, 0.11, 'back', P);
    marker(spine, 0, 0.4, 0, 0.11, 'chest', P);

    const neck = (this.neck = new Group());
    neck.position.y = 0.5;
    spine.add(neck);
    const neckM = capsule(0.045, 0.06, mat);
    neckM.position.y = 0.04;
    neck.add(neckM);
    const head = new Mesh(new SphereGeometry(0.115, 20, 14), mat);
    head.position.y = 0.17;
    head.castShadow = true;
    neck.add(head);
    const nose = new Mesh(new SphereGeometry(0.035, 10, 8), mat);
    nose.position.set(0, 0.16, 0.11);
    neck.add(nose);
    marker(neck, 0, 0.17, 0, 0.115, 'head', P);

    this.side = {};
    for (const [c, sg] of [['l', 1], ['r', -1]]) {
      const S = (this.side[c] = { sg });
      // bras
      S.sh = new Group(); S.sh.rotation.order = 'YXZ';
      S.sh.position.set(sg * 0.2, 0.44, 0);
      spine.add(S.sh);
      const shBall = new Mesh(new SphereGeometry(0.062, 12, 10), shirt);
      shBall.castShadow = true; S.sh.add(shBall);
      S.tw = new Group(); S.sh.add(S.tw);
      const up = capsule(0.05, 0.27, mat); S.tw.add(up);
      S.el = new Group(); S.el.position.y = -0.29; S.tw.add(S.el);
      const fo = capsule(0.044, 0.25, mat); S.el.add(fo);
      const hand = new Mesh(new SphereGeometry(0.052, 12, 10), mat);
      hand.position.y = -0.29; hand.castShadow = true; S.el.add(hand);
      this.parts.arms.push(up, fo, hand, shBall);
      marker(S.sh, 0, 0, 0, 0.07, 'shoulder', P, c);
      marker(S.el, 0, 0, 0, 0.05, 'elbow', P, c);
      marker(S.el, 0, -0.29, 0, 0.05, 'hand', P, c);
      // jambes
      S.hip = new Group(); S.hip.rotation.order = 'YXZ';
      S.hip.position.set(sg * 0.1, -0.03, 0);
      root.add(S.hip);
      const th = capsule(0.072, 0.42, mat); S.hip.add(th);
      // jambe de short
      const leg = capsule(0.082, 0.12, shorts); leg.position.y = -0.1; S.hip.add(leg);
      S.kn = new Group(); S.kn.position.y = -0.44; S.hip.add(S.kn);
      const sh = capsule(0.058, 0.41, mat); S.kn.add(sh);
      S.an = new Group(); S.an.position.y = -0.43; S.kn.add(S.an);
      const foot = new Mesh(new CapsuleGeometry(0.048, 0.12, 6, 10), shoes);
      foot.rotation.x = Math.PI / 2; foot.position.set(0, -0.035, 0.06);
      foot.castShadow = true; S.an.add(foot);
      this.parts.legs.push(th, sh, foot, leg);
      marker(S.kn, 0, 0, 0, 0.06, 'knee', P, c);
      marker(S.an, 0, -0.035, -0.02, 0.05, 'heel', P, c);
      marker(S.an, 0, -0.035, 0.13, 0.045, 'toe', P, c);
    }
    this.allMeshes = [pelvis, torso, ...this.parts.arms, ...this.parts.legs];
    this.allMeshes.forEach(m => this.base.set(m, m.material));
  }

  setHighlight(zones, color) {
    this.hiMat.color.setHex(color);
    this.hiMat.emissive.setHex(color);
    const on = new Set();
    const z = zones === 'full' ? ['arms', 'legs', 'core'] : [].concat(zones || []);
    z.forEach(k => (this.parts[k] || []).forEach(m => on.add(m)));
    this.allMeshes.forEach(m => (m.material = on.has(m) ? this.hiMat : this.base.get(m)));
  }

  apply(p) {
    this.root.rotation.set(p.rx * D, p.ry * D, p.rz * D);
    this.spine.rotation.set(p.sf * D, p.st * D, p.ss * D);
    this.neck.rotation.x = p.nk * D;
    for (const c of ['l', 'r']) {
      const S = this.side[c], sg = S.sg;
      S.sh.rotation.set(-p[c + 'sf'] * D, -sg * p[c + 'sh'] * D, sg * p[c + 'sa'] * D);
      S.tw.rotation.y = sg * p[c + 'st'] * D;
      S.el.rotation.x = -p[c + 'e'] * D;
      S.hip.rotation.set(-p[c + 'hf'] * D, 0, sg * p[c + 'ha'] * D);
      S.kn.rotation.x = p[c + 'k'] * D;
      S.an.rotation.x = (p[c + 'hf'] - p[c + 'k'] + p[c + 'a']) * D;
    }
  }

  // plus bas point (y - rayon) parmi une catégorie de repères
  low(names) {
    let m = Infinity;
    const v = new Vector3();
    for (const q of this.pts) {
      if (names && !names.includes(q.name) && !names.includes(q.side)) continue;
      q.o.getWorldPosition(v);
      m = Math.min(m, v.y - q.r);
    }
    return m;
  }
  avg(names) {
    const v = new Vector3(), s = new Vector3();
    let n = 0;
    for (const q of this.pts) if (names.includes(q.name) || names.includes(q.side)) { q.o.getWorldPosition(v); s.add(v); n++; }
    return s.divideScalar(n || 1);
  }
}

const GROUPS = {
  hand: ['hand'], elbow: ['elbow'], toe: ['toe'], heel: ['heel'], foot: ['toe', 'heel'],
  arm: ['hand', 'elbow'], knee: ['knee'], pelvis: ['pelvis'], chest: ['chest'],
};
// groupe d'appuis : nom connu ou repère latéralisé ('lheel', 'rhand'…)
const grp = g => GROUPS[g] || [g];
const swapSide = g => (typeof g === 'string' && /^[lr](hand|elbow|knee|heel|toe|shoulder)$/.test(g) ? (g[0] === 'l' ? 'r' : 'l') + g.slice(1) : g);

function lerpPose(a, b, t) {
  const o = {};
  for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}
// lissage « smootherstep » : départs et arrivées plus doux qu'un simple ease
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);

class Clip {
  // mirror : joue l'exercice de l'autre côté (gauche <-> droite)
  constructor(def, mirror) {
    if (mirror) {
      const lv = def.level && { ...def.level, a: swapSide(def.level.a), b: swapSide(def.level.b) };
      def = { ...def, level: lv, anchor: swapSide(def.anchor), pin: swapSide(def.pin),
        view: def.view && { ...def.view, az: -def.view.az } };
    }
    this.def = def;
    this.keys = def.keys.map(k => ({ ...DEFAULT_POSE, ...(mirror ? M(k) : k) }));
    this.cycle = def.cycle || 1.6;
  }
  pose(u) {
    const K = this.keys.length;
    if (K === 1) return this.keys[0];
    const s = (((u % 1) + 1) % 1) * K, i = Math.floor(s) % K, t = s - Math.floor(s);
    return lerpPose(this.keys[i], this.keys[(i + 1) % K], this.def.linear ? t : ease(t));
  }
}

class Stage {
  constructor() {
    const canvas = document.createElement('canvas');
    canvas.className = 'ex3d';
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!window.__EX3D_TEST__ }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFSoftShadowMap;
    this.canvas = canvas;
    this.scene = new Scene();
    this.cam = new PerspectiveCamera(32, ASPECT, 0.1, 50);

    this.scene.add(new HemisphereLight(0xf4f6ff, 0x2a2f42, 1.6));
    const sun = (this.sun = new DirectionalLight(0xfff6ec, 2.2));
    sun.position.set(1.5, 4, 2.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 10 });
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun, sun.target);
    // contre-jour coloré (couleur de la phase) qui détache la silhouette du fond
    const rim = (this.rim = new DirectionalLight(0xff5a3c, 1.6));
    rim.position.set(-2, 2.2, -3);
    this.scene.add(rim);

    const floor = new Mesh(new PlaneGeometry(8, 8), new ShadowMaterial({ opacity: 0.32 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    // tapis de sol discret
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.08)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const spot = (this.spot = new Mesh(new CircleGeometry(1.3, 40), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false })));
    spot.rotation.x = -Math.PI / 2; spot.position.y = 0.001;
    this.scene.add(spot);

    // tapis de sol (dimensionné à chaque exercice)
    const mc = document.createElement('canvas'); mc.width = 256; mc.height = 128;
    const mg = mc.getContext('2d');
    mg.fillStyle = '#2b3043'; mg.beginPath(); mg.roundRect(4, 4, 248, 120, 22); mg.fill();
    mg.strokeStyle = 'rgba(255,255,255,0.07)'; mg.lineWidth = 3;
    for (let x = 30; x < 240; x += 28) { mg.beginPath(); mg.moveTo(x, 14); mg.lineTo(x, 114); mg.stroke(); }
    mg.strokeStyle = 'rgba(255,255,255,0.12)'; mg.lineWidth = 4; mg.beginPath(); mg.roundRect(8, 8, 240, 112, 18); mg.stroke();
    const matTex = new CanvasTexture(mc); matTex.colorSpace = SRGBColorSpace;
    const mat = (this.mat = new Mesh(new PlaneGeometry(1, 1), new MeshLambertMaterial({ map: matTex, transparent: true })));
    mat.rotation.x = -Math.PI / 2; mat.position.y = 0.002; mat.receiveShadow = true;
    this.scene.add(mat);

    this.man = new Mannequin();
    this.scene.add(this.man.root);
    this.bench = new Mesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial({ color: 0x4a5168 }));
    this.bench.castShadow = this.bench.receiveShadow = true;
    this.bench.visible = false;
    this.scene.add(this.bench);
    this.wall = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0x3a4157, roughness: 0.9 }));
    this.wall.receiveShadow = true;
    this.wall.visible = false;
    this.scene.add(this.wall);

    this.t = 0; this.paused = false; this.clip = null; this.raf = 0; this.last = 0;
  }

  // Place le corps : contrainte d'appui, contact au sol, point fixe.
  place(p) {
    const man = this.man, d = this.clip.def, root = man.root;
    man.apply(p);
    root.position.set(0, 0, 0);
    if (d.level) this.solveLevel(p, d.level);
    root.updateMatrixWorld(true);
    if (d.pin && this.pinRef) {
      const a = man.avg(grp(d.pin));
      root.position.add(this.pinRef.clone().sub(a));
      root.position.y += p.lift;
      return;
    }
    root.position.y = -man.low(d.contacts ? d.contacts.flatMap(grp) : null) + p.lift;
    root.updateMatrixWorld(true);
    if (this.anchorRef) {
      const a = man.avg(grp(d.anchor));
      root.position.x += this.anchorRef.x - a.x;
      root.position.z += this.anchorRef.z - a.z;
    } else {
      root.position.x = p.x + this.off.x;
      root.position.z = p.z + this.off.z;
    }
  }

  // Ajuste l'inclinaison du corps pour que deux appuis touchent le sol ensemble.
  solveLevel(p, lv) {
    const man = this.man, root = man.root, ax = lv.axis || 'rx';
    const base = p[ax] * D, A = grp(lv.a), B = grp(lv.b), dy = lv.dy || 0;
    const f = ang => {
      root.rotation[ax.slice(1)] = ang;
      root.updateMatrixWorld(true);
      return man.low(A) - man.low(B) - dy;
    };
    let lo = base - 45 * D, hi = base + 45 * D, flo = f(lo), fhi = f(hi);
    if (flo * fhi > 0) { f(base); return; }
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if (fm * flo > 0) { lo = mid; flo = fm; } else { hi = mid; }
    }
    f((lo + hi) / 2);
  }

  load(key, color, mirror) {
    if (!ANIMS[key]) return false;
    this.clip = new Clip(ANIMS[key], mirror);
    const def = this.clip.def;
    this.t = 0;
    this.man.setHighlight(def.hl, color);
    this.rim.color.setHex(color);
    this.off = new Vector3(); this.anchorRef = null; this.pinRef = null;
    const man = this.man;

    // 1) références (point fixe) calculées sur la première pose
    this.place(this.clip.pose(0));
    if (def.pin) this.pinRef = man.avg(grp(def.pin));
    if (def.anchor) this.anchorRef = man.avg(grp(def.anchor));

    // 2) cadrage : boîte englobante sur tout le cycle
    const mn = new Vector3(Infinity, Infinity, Infinity), mx = mn.clone().negate(), v = new Vector3();
    for (let i = 0; i < 16; i++) {
      this.place(this.clip.pose(i / 16));
      man.root.updateMatrixWorld(true);
      for (const q of man.pts) { q.o.getWorldPosition(v); mn.min(v.clone().subScalar(q.r)); mx.max(v.clone().addScalar(q.r)); }
    }
    const c = mn.clone().add(mx).multiplyScalar(0.5);
    const shift = new Vector3(-c.x, 0, -c.z);
    this.off.add(shift);
    if (this.anchorRef) this.anchorRef.add(shift);
    if (this.pinRef) this.pinRef.add(shift);
    mn.add(shift); mx.add(shift);

    // banc / chaise
    this.bench.visible = !!def.bench;
    if (def.bench) {
      this.place(this.clip.pose(0));
      const h = man.avg(['hand']), top = man.low(['hand']);
      this.bench.scale.set(0.95, top, def.bench.depth || 0.38);
      this.bench.position.set(h.x, top / 2, h.z + (def.bench.dz || 0));
      mn.min(new Vector3(-0.5, 0, h.z - 0.2)); mx.max(new Vector3(0.5, top, h.z + 0.2));
    }

    // mur (chaise contre le mur) : juste derrière le dos
    this.wall.visible = !!def.wall;
    if (def.wall) {
      this.place(this.clip.pose(0));
      man.root.updateMatrixWorld(true);
      const b = man.avg(['back', 'pelvis']);
      let zb = Infinity;
      for (const q of man.pts) if (['back', 'pelvis', 'chest', 'head'].includes(q.name)) { q.o.getWorldPosition(v); zb = Math.min(zb, v.z - q.r); }
      this.wall.scale.set(1.3, 1.5, 0.08);
      this.wall.position.set(b.x, 0.75, zb - 0.04);
      mn.min(new Vector3(-0.4, 0, zb - 0.08)); mx.max(new Vector3(0.4, 1.2, zb));
    }

    // tapis : couvre l'empreinte au sol du mouvement
    const fx = mx.x - mn.x, fz = mx.z - mn.z;
    this.mat.scale.set(Math.max(fx + 0.45, 0.8), Math.max(fz + 0.4, 0.62), 1);
    this.mat.position.set((mn.x + mx.x) / 2, 0.002, (mn.z + mx.z) / 2);

    // caméra (légère oscillation autour de l'angle choisi pour donner du relief)
    const view = def.view || { az: 30, el: 12 };
    const size = mx.clone().sub(mn);
    this.center = new Vector3(0, (mn.y + mx.y) / 2, 0);
    const rad = Math.max(size.x, size.y * 1.15, size.z) * 0.5 + 0.12;
    this.dist = rad / Math.tan(16 * D) * (view.zoom || 0.84);
    this.az = view.az * D; this.el = view.el * D;
    this.spot.position.set(0, 0.001, 0);
    this.frame();
    return true;
  }

  camera() {
    const sway = Math.sin(this.t * 0.55) * 7 * D, az = this.az + sway, el = this.el, c = this.center, d = this.dist;
    this.cam.position.set(c.x + d * Math.sin(az) * Math.cos(el), c.y + d * Math.sin(el), c.z + d * Math.cos(az) * Math.cos(el));
    this.cam.lookAt(c);
  }

  frame() {
    if (!this.clip) return;
    this.place(this.clip.pose(this.t / this.clip.cycle));
    this.camera();
    // zone travaillée qui « respire » doucement
    this.man.hiMat.emissiveIntensity = 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(this.t * 3));
    this.renderer.render(this.scene, this.cam);
  }

  resize() {
    const w = this.canvas.parentElement ? this.canvas.parentElement.clientWidth : 320;
    const cw = Math.min(w, 340), h = Math.round(cw / ASPECT);
    this.renderer.setSize(cw, h, true);
    this.cam.aspect = ASPECT;
    this.cam.updateProjectionMatrix();
  }

  loop = ts => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.last ? Math.min((ts - this.last) / 1000, 0.1) : 0;
    this.last = ts;
    if (!this.paused) this.t += dt;
    this.frame();
  };
  start() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.loop); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
}

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

let stage = null;
const api = {
  ok: false,
  has: key => !!ANIMS[key],
  // Affiche l'exercice `key` dans `el`, zone travaillée en `color` (mirror : autre côté).
  show(el, key, color, mirror) {
    if (!stage || !ANIMS[key]) return false;
    if (stage.canvas.parentElement !== el) { el.innerHTML = ''; el.appendChild(stage.canvas); }
    stage.resize();
    stage.load(key, color, mirror);
    stage.start();
    return true;
  },
  setColor(color) { if (stage) { stage.man.hiMat.color.setHex(color); stage.man.hiMat.emissive.setHex(color); stage.rim.color.setHex(color); } },
  pause(b) { if (stage) stage.paused = !!b; },
  stop() { if (stage) stage.stop(); },
  // pour les tests : image fixe à une phase donnée du cycle
  still(key, u, color = 0xff5a3c, mirror = false) {
    stage.load(key, color, mirror);
    stage.t = u * stage.clip.cycle;
    stage.frame();
    return stage.canvas.toDataURL('image/png');
  },
  keys: () => Object.keys(ANIMS),
  define: (k, def) => { ANIMS[k] = def; },
  _stage: () => stage,
};
if (webglOk()) {
  try { stage = new Stage(); api.ok = true; } catch (e) { api.ok = false; }
}
window.Ex3D = api;
window.dispatchEvent(new Event('ex3d-ready'));
