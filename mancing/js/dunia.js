// Dunia 3D Danau Toba — gaya cel-shaded (toon + garis tinta)
import * as THREE from 'three';

export const GRAD = (() => { const d = new Uint8Array([95, 95, 95, 255, 170, 170, 170, 255, 235, 235, 235, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const M = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, ...o });
const KM = (c) => M(c, { emissive: c, emissiveIntensity: .22 }); // kulit: tidak terlalu gelap
const TINTA = 0x1e1828;

let seed = 42; const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const add = (m, x = 0, y = 0, z = 0, p) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
const Mesh = (g, m) => new THREE.Mesh(g, m);

export function rbox(w, h, d, r, s = 4) {
  const g = new THREE.BoxGeometry(w, h, d, s * 2, s * 2, s * 2);
  const p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    inner.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    const dir = v.clone().sub(inner);
    if (dir.lengthSq() > 0) v.copy(inner.clone().add(dir.normalize().multiplyScalar(r)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- garis tinta ----------
function inkMat(th) {
  const mat = new THREE.MeshBasicMaterial({ color: TINTA, side: THREE.BackSide });
  mat.onBeforeCompile = sh => { sh.uniforms.inkT = { value: th }; sh.vertexShader = 'uniform float inkT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * inkT;'); };
  mat.customProgramCacheKey = () => 'ink';
  return mat;
}
export function beriTinta(root) {
  const list = [];
  root.traverse(o => { if (o.isMesh && o.material && o.material.isMeshToonMaterial && !o.userData.noInk && !o.userData.inked) list.push(o); });
  for (const o of list) {
    o.geometry.computeBoundingSphere();
    const th = THREE.MathUtils.clamp(o.geometry.boundingSphere.radius * .03, .012, .3) * (o.userData.ink || 1);
    const m = new THREE.Mesh(o.geometry, inkMat(th)); m.userData.noInk = 1; o.userData.inked = 1; o.add(m);
  }
}
// gabungkan semua mesh toon statis jadi satu (warna → vertex color, tebal tinta per vertex)
function gabungStatis(root, scene) {
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse(o => { if (o.isMesh && o.material && o.material.isMeshToonMaterial && !o.material.map && !o.material.transparent) parts.push(o); });
  let nv = 0, ni = 0;
  for (const o of parts) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), T = new Float32Array(nv), I = new Uint32Array(ni);
  let ov = 0, oi = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  for (const o of parts) {
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, vc = o.material.vertexColors && g.attributes.color;
    g.computeBoundingSphere();
    const th = o.userData.noInk ? 0 : THREE.MathUtils.clamp(g.boundingSphere.radius * .03 * Math.max(o.matrixWorld.getMaxScaleOnAxis(), .2), .012, .3) * (o.userData.ink || 1);
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.set([v.x, v.y, v.z], (ov + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], (ov + i) * 3);
      col.copy(o.material.color); if (vc) col.multiply(new THREE.Color(vc.getX(i), vc.getY(i), vc.getZ(i)));
      C.set([col.r, col.g, col.b], (ov + i) * 3); T[ov + i] = th;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[oi + i] = g.index.getX(i) + ov; else for (let i = 0; i < p.count; i++) I[oi + i] = i + ov;
    ov += p.count; oi += g.index ? g.index.count : p.count;
    o.parent.remove(o);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('tinta', new THREE.BufferAttribute(T, 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.Mesh(g, M(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; m.userData.noInk = 1; scene.add(m);
  const im = new THREE.MeshBasicMaterial({ color: TINTA, side: THREE.BackSide });
  im.onBeforeCompile = sh => { sh.vertexShader = 'attribute float tinta;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * tinta;'); };
  im.customProgramCacheKey = () => 'inkattr';
  const ink = new THREE.Mesh(g, im); ink.userData.noInk = 1; scene.add(ink);
  return m;
}

// ---------- tokoh (gaya anime JRPG, mengikuti gambar Caka & Ayah) ----------
function kepala(g, { hr, hy, kulit, ayah }) {
  const head = add(Mesh(new THREE.SphereGeometry(hr, 40, 28), KM(kulit)), 0, hy, 0, g);
  head.scale.set(1, 1.03, .97);
  // dagu sedikit lancip
  add(Mesh(new THREE.SphereGeometry(hr * .62, 24, 16), KM(kulit)), 0, hy - hr * .42, hr * .22, g).scale.set(1.05, .7, .8);
  const onFace = (x, y, out = 0) => { const z = Math.sqrt(Math.max(0, hr * hr - x * x - y * y)) * .97 + out; return [x, hy + y, z]; };
  const putih = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-1, 1]) {
    const ex = sx * hr * .37, ey = ayah ? hr * .04 : 0, es = ayah ? .8 : 1;
    const w = add(Mesh(new THREE.SphereGeometry(hr * .2 * es, 20, 14), putih), ...onFace(ex, ey, -hr * .01), g); w.scale.set(.85, 1.2, .42);
    const ir = add(Mesh(new THREE.SphereGeometry(hr * .155 * es, 20, 14), new THREE.MeshBasicMaterial({ color: 0x6a3a16 })), ...onFace(ex, ey - hr * .02, hr * .035), g); ir.scale.set(.82, 1.15, .4);
    const pu = add(Mesh(new THREE.SphereGeometry(hr * .085 * es, 14, 10), new THREE.MeshBasicMaterial({ color: 0x1a0e08 })), ...onFace(ex, ey - hr * .02, hr * .06), g); pu.scale.set(.85, 1.1, .4);
    add(Mesh(new THREE.SphereGeometry(hr * .05 * es, 10, 8), putih), ...onFace(ex - sx * hr * .04, ey + hr * .06, hr * .09), g);
    const al = add(Mesh(new THREE.CapsuleGeometry(hr * (ayah ? .045 : .04), hr * .24, 4, 8), M(0x1a1210)), ...onFace(ex, ey + hr * (ayah ? .24 : .3), hr * .02), g);
    al.rotation.z = Math.PI / 2 + sx * (ayah ? .08 : -.22);
    if (!ayah) { const pp = add(Mesh(new THREE.SphereGeometry(hr * .1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff8a7a, transparent: true, opacity: .55 })), ...onFace(sx * hr * .52, -hr * .2, -hr * .05), g); pp.scale.z = .3; pp.castShadow = false; }
    const tl = add(Mesh(new THREE.SphereGeometry(hr * .18, 14, 10), KM(kulit)), sx * hr * .97, hy - hr * .05, -hr * .02, g); tl.scale.set(.55, 1, .8);
  }
  add(Mesh(new THREE.SphereGeometry(hr * .07, 10, 8), KM(new THREE.Color(kulit).multiplyScalar(.9).getHex())), ...onFace(0, -hr * .14, 0), g).userData.noInk = 1;
  if (ayah) {
    const mul = new THREE.Mesh(new THREE.TorusGeometry(hr * .16, hr * .03, 8, 20, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5a1a10 }));
    mul.position.set(...onFace(0, -hr * .34, hr * .01)); mul.rotation.z = Math.PI; g.add(mul);
    for (const sx of [-1, 1]) { const k = add(Mesh(new THREE.CapsuleGeometry(hr * .07, hr * .18, 6, 12), M(0x1a1210)), ...onFace(sx * hr * .13, -hr * .25, hr * .02), g); k.rotation.z = Math.PI / 2 + sx * .35; }
  } else {
    // mulut terbuka tersenyum
    const mul = new THREE.Mesh(new THREE.CircleGeometry(hr * .15, 20, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7a1e1a }));
    mul.position.set(...onFace(0, -hr * .3, hr * .015)); mul.scale.y = .85; g.add(mul);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(hr * .09, 16, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8a8a }));
    lid.position.set(...onFace(0, -hr * .38, hr * .02)); lid.scale.y = .6; g.add(lid);
    const gigi = new THREE.Mesh(new THREE.PlaneGeometry(hr * .26, hr * .05), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    gigi.position.set(...onFace(0, -hr * .32, hr * .02)); g.add(gigi);
  }
  return onFace;
}
function rambutRuncing(g, hr, hy) {
  const RB = M(0x1c1614);
  add(Mesh(new THREE.SphereGeometry(hr * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * .52), RB), 0, hy + hr * .05, -hr * .06, g);
  add(Mesh(new THREE.SphereGeometry(hr * 1.02, 24, 12), RB), 0, hy + hr * .02, -hr * .2, g).scale.set(1, .95, .9);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const duri = [];
  for (let i = 0; i < 26; i++) {
    const th = i / 26 * Math.PI * 2, ph = .25 + (i % 3) * .28;
    const d = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(ph), Math.cos(th) * Math.sin(ph));
    if (d.z > .45 && d.y < .8) continue; // jangan menutupi wajah
    duri.push([d, .6 + (i % 4) * .08]);
  }
  duri.push([new THREE.Vector3(0, 1, .1), .7]);
  // poni runcing ke bawah di dahi
  for (const x of [-.55, -.28, 0, .28, .55]) duri.push([new THREE.Vector3(x, .25, 1).normalize(), .5, true]);
  for (const [d, l, poni] of duri) {
    const c = Mesh(new THREE.ConeGeometry(hr * (poni ? .17 : .24), hr * l, 14), RB);
    const base = d.clone().multiplyScalar(hr * (poni ? .92 : .9));
    let dir = d.clone();
    if (poni) { dir = new THREE.Vector3(d.x * .5, -1, .55).normalize(); base.y += hr * .42; base.z -= hr * .05; }
    q.setFromUnitVectors(up, dir); c.quaternion.copy(q);
    add(c, base.x + dir.x * hr * l * .4, hy + hr * .05 + base.y + dir.y * hr * l * .4, base.z - hr * .06 + dir.z * hr * l * .4, g);
  }
}
const topiTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#e9c77e'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 64; i += 4) { x.strokeStyle = i % 8 ? 'rgba(150,100,30,.25)' : 'rgba(255,240,190,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  for (let i = 0; i < 256; i += 6) { x.strokeStyle = 'rgba(150,100,30,.18)'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 3, 64); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

// Caka duduk, menghadap +z, titik 0 = permukaan bangku
export function buatCaka() {
  const g = new THREE.Group();
  const KULIT = 0xe2a272, BAJU = 0x2f80e0, ROMPI = 0xff7a1a, CELANA = 0xd9bf88;
  add(Mesh(rbox(.46, .2, .4, .08), M(CELANA)), 0, .1, 0, g);
  for (const sx of [-1, 1]) {
    add(Mesh(new THREE.CapsuleGeometry(.1, .24, 6, 12), M(CELANA)), sx * .12, .12, .2, g).rotation.x = Math.PI / 2;
    add(Mesh(new THREE.CapsuleGeometry(.07, .26, 6, 12), KM(KULIT)), sx * .12, -.1, .38, g);
    add(Mesh(rbox(.15, .07, .26, .03, 2), M(0x2a5ab8)), sx * .12, -.32, .44, g);
  }
  add(Mesh(new THREE.CapsuleGeometry(.21, .26, 8, 20), M(BAJU)), 0, .44, 0, g);
  const v = add(Mesh(new THREE.CapsuleGeometry(.245, .2, 8, 20), M(ROMPI)), 0, .47, -.01, g); v.scale.set(1, 1, .9);
  for (const y of [.39, .54]) {
    const t = new THREE.TorusGeometry(.248, .026, 8, 32); t.rotateX(Math.PI / 2); t.scale(1, 1, .92);
    add(Mesh(t, M(0x2a2420)), 0, y, -.01, g).userData.noInk = 1;
    add(Mesh(rbox(.1, .055, .04, .015, 2), M(0xcfd6dc)), 0, y, .225, g);
  }
  add(Mesh(rbox(.06, .34, .03, .015, 2), M(0x2a2420)), 0, .47, .222, g).userData.noInk = 1; // resleting rompi
  add(Mesh(new THREE.CylinderGeometry(.075, .085, .12, 14), KM(KULIT)), 0, .72, 0, g);
  const hr = .33, hy = .98;
  kepala(g, { hr, hy, kulit: KULIT });
  rambutRuncing(g, hr, hy);
  // lengan memegang joran di depan
  for (const sx of [-1, 1]) {
    const lu = add(Mesh(new THREE.CapsuleGeometry(.08, .1, 6, 12), M(BAJU)), sx * .27, .56, .04, g); lu.rotation.set(-.5, 0, sx * .25);
    const la = add(Mesh(new THREE.CapsuleGeometry(.058, .2, 6, 12), KM(KULIT)), sx * .2, .45, .2, g); la.rotation.set(-1.25, 0, -sx * .7);
    add(Mesh(new THREE.SphereGeometry(.07, 12, 10), KM(KULIT)), sx * .07, .43, .32, g);
  }
  const tangan = new THREE.Object3D(); tangan.position.set(0, .43, .32); g.add(tangan);
  g.userData.tangan = tangan;
  return g;
}
// Ayah duduk, topi jerami berpita merah, kemeja hijau zaitun, kumis
export function buatAyah() {
  const g = new THREE.Group(); const T = 1.22;
  const KULIT = 0xcf9060, BAJU = 0x86a05a, CELANA = 0x5f6b3a;
  add(Mesh(rbox(.5 * T, .22, .44 * T, .08), M(CELANA)), 0, .11, 0, g);
  for (const sx of [-1, 1]) {
    add(Mesh(new THREE.CapsuleGeometry(.12, .3, 6, 12), M(CELANA)), sx * .14 * T, .13, .25, g).rotation.x = Math.PI / 2;
    add(Mesh(new THREE.CapsuleGeometry(.1, .3, 6, 12), M(CELANA)), sx * .14 * T, -.12, .48, g);
    add(Mesh(rbox(.17, .08, .3, .03, 2), M(0x6a4428)), sx * .14 * T, -.36, .54, g);
  }
  add(Mesh(new THREE.CapsuleGeometry(.27, .36, 8, 20), M(BAJU)), 0, .55, 0, g).scale.z = .9;
  add(Mesh(new THREE.TorusGeometry(.27, .035, 8, 32).rotateX(Math.PI / 2).scale(1, 1, .9), M(0x5a3a20)), 0, .27, 0, g).userData.noInk = 1; // ikat pinggang
  for (const y of [.42, .55, .68]) add(Mesh(new THREE.SphereGeometry(.022, 8, 6), M(0xe8e0c8)), 0, y, .245, g).userData.noInk = 1;
  // saku & kerah
  add(Mesh(rbox(.12, .1, .02, .01, 2), M(0x7a9450)), -.12, .64, .23, g).userData.noInk = 1;
  for (const sx of [-1, 1]) { const k = add(Mesh(rbox(.12, .08, .03, .01, 2), M(0x7a9450)), sx * .08, .84, .16, g); k.rotation.set(-.4, 0, sx * .6); }
  add(Mesh(new THREE.CylinderGeometry(.09, .1, .14, 14), KM(KULIT)), 0, .9, 0, g);
  const hr = .36, hy = 1.18;
  kepala(g, { hr, hy, kulit: KULIT, ayah: 1 });
  add(Mesh(new THREE.SphereGeometry(hr * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * .48), M(0x1a1412)), 0, hy + hr * .02, -hr * .07, g);
  // topi jerami
  const prof = [[0, .3], [.4, .29], [.45, .05], [.86, -.02], [.9, -.07], [0, -.06]].map(([r, y]) => new THREE.Vector2(r * T, y * T));
  const topi = add(Mesh(new THREE.LatheGeometry(prof, 40), M(0xffffff, { map: topiTex, side: THREE.DoubleSide })), 0, hy + hr * .7, -.06, g); topi.rotation.x = -.28;
  topi.castShadow = false;
  const pita = add(Mesh(new THREE.CylinderGeometry(.475 * T, .5 * T, .1 * T, 32, 1, true), M(0xb02838, { side: THREE.DoubleSide })), 0, hy + hr * .8, -.07, g); pita.rotation.x = -.28; pita.castShadow = false;
  // lengan memegang dayung
  for (const sx of [-1, 1]) {
    const lu = add(Mesh(new THREE.CapsuleGeometry(.095, .18, 6, 12), M(BAJU)), sx * .33, .66, .04, g); lu.rotation.set(-.6, 0, sx * .3);
    const la = add(Mesh(new THREE.CapsuleGeometry(.07, .24, 6, 12), KM(KULIT)), sx * .26, .52, .26, g); la.rotation.set(-1.2, 0, -sx * .5);
    add(Mesh(new THREE.SphereGeometry(.085, 12, 10), KM(KULIT)), sx * .14, .5, .4, g);
  }
  // dayung
  const dayung = new THREE.Group(); dayung.position.set(0, .5, .42); g.add(dayung);
  add(Mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 10), M(0xb07a40)), 0, 0, 0, dayung);
  add(Mesh(rbox(.32, .8, .06, .05, 2), M(0xc08a4a)), 0, -1.45, 0, dayung);
  dayung.rotation.set(.2, 0, -1.1);
  g.userData.dayung = dayung;
  return g;
}

// joran: rantai ruas supaya bisa melengkung
export function buatJoran() {
  const root = new THREE.Group();
  add(Mesh(new THREE.CylinderGeometry(.045, .055, .5, 10), M(0x8a5a32)), 0, 0, 0, root);
  const reel = add(Mesh(new THREE.CylinderGeometry(.12, .12, .1, 18), M(0xc8d0d8)), .1, .12, 0, root); reel.rotation.z = Math.PI / 2;
  const ruas = []; let p = new THREE.Group(); p.position.y = .25; root.add(p);
  const n = 6, L = .55;
  for (let i = 0; i < n; i++) {
    const r0 = .036 - i * .004, r1 = .036 - (i + 1) * .004;
    add(Mesh(new THREE.CylinderGeometry(r1, r0, L, 8), M(0x2a6ad0)), 0, L / 2, 0, p).userData.ink = 2;
    ruas.push(p);
    const q = new THREE.Group(); q.position.y = L; p.add(q); p = q;
  }
  const ujung = new THREE.Object3D(); p.add(ujung);
  root.userData = { ruas, ujung, tekuk(b) { for (const r of ruas) r.rotation.x = b / n; } };
  return root;
}

export function buatPerahu() {
  const g = new THREE.Group();
  const hullG = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  hullG.scale(3.3, 1.0, 1.25);
  const hp = hullG.attributes.position;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i); hp.setY(i, hp.getY(i) + Math.pow(Math.abs(x) / 3.3, 3) * .45); }
  hullG.computeVertexNormals();
  add(Mesh(hullG, M(0xc0562e, { side: THREE.DoubleSide })), 0, .45, 0, g);
  const rim = new THREE.TorusGeometry(1, .12, 12, 64); rim.rotateX(Math.PI / 2); rim.scale(3.28, 1, 1.24);
  add(Mesh(rim, M(0xfff4dc)), 0, .47, 0, g);
  const s2 = new THREE.TorusGeometry(1, .07, 10, 64); s2.rotateX(Math.PI / 2); s2.scale(3.05, 1, 1.12);
  add(Mesh(s2, M(0x2f7fd8)), 0, .18, 0, g);
  const deck = new THREE.CircleGeometry(1, 48); deck.rotateX(-Math.PI / 2); deck.scale(3.1, 1, 1.15);
  add(Mesh(deck, M(0x8a5a32)), 0, .3, 0, g);
  add(Mesh(rbox(.5, .14, 2.2, .06, 2), M(0xe8c890)), 1.0, .7, 0, g);
  add(Mesh(rbox(.5, .14, 2.2, .06, 2), M(0xe8c890)), -1.6, .7, 0, g);
  const motor = new THREE.Group(); motor.position.set(-3.25, .95, 0); g.add(motor);
  add(Mesh(new THREE.CapsuleGeometry(.24, .35, 8, 16), M(0xf0f0f0)), 0, 0, 0, motor);
  add(Mesh(new THREE.CylinderGeometry(.05, .05, .9, 8), M(0x5a5a60)), -.05, -.6, 0, motor);
  add(Mesh(new THREE.CylinderGeometry(.3, .24, .5, 20), M(0x3aa0f0)), -.4, .58, .62, g); // ember
  add(Mesh(rbox(.7, .4, .5, .1), M(0xffc23a)), 2.1, .55, -.35, g); // kotak umpan
  g.userData.motor = motor;
  return g;
}

export function buatPelampung() {
  const g = new THREE.Group();
  add(Mesh(new THREE.SphereGeometry(.22, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xff3a2a)), 0, 0, 0, g);
  add(Mesh(new THREE.SphereGeometry(.22, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xffffff)), 0, 0, 0, g);
  add(Mesh(new THREE.CylinderGeometry(.03, .03, .35, 6), M(0xffe040)), 0, .3, 0, g);
  return g;
}

// ====================================================================
export function buatDunia(renderer, tempat = 'toba') {
  const MUSI = tempat === 'musi';
  seed = MUSI ? 77 : 42;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcdeaf2, 90, 320);
  const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 900);
  const statis = new THREE.Group(); scene.add(statis);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8aa0b0, 1.1); scene.add(hemi);
  const amb = new THREE.AmbientLight(0xffffff, .35); scene.add(amb);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
  sun.shadow.bias = -.0005;
  scene.add(sun, sun.target);

  // langit (gradasi via shader, bisa berganti siang/malam)
  const skyU = { top: { value: new THREE.Color(0x1f7ae8) }, hz: { value: new THREE.Color(0xc8ecff) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hz; varying float vy; void main(){ float t = pow(max(vy,0.),.55); gl_FragColor = vec4(mix(hz,top,t),1.); \n#include <colorspace_fragment>\n }',
  }));
  sky.renderOrder = -10; scene.add(sky);
  // bintang
  const sp = [];
  for (let i = 0; i < 700; i++) { const a = R() * Math.PI * 2, y = .08 + R() * .9, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 560, y * 560, Math.sin(a) * r * 560); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const bintang = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(bintang);
  // bulan & matahari (sprite)
  const bulanTex = (penuh) => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,210,.6)'); gr.addColorStop(1, 'rgba(255,250,210,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#fff8d8'; x.beginPath(); x.arc(64, 64, 30, 0, 7); x.fill();
    if (!penuh) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(80, 58, 28, 0, 7); x.fill(); }
    else { x.fillStyle = 'rgba(200,190,150,.5)'; for (const [a, b, r] of [[54, 56, 6], [72, 70, 8], [66, 50, 4]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const texPenuh = bulanTex(true), texSabit = bulanTex(false);
  const bulan = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPenuh, fog: false, transparent: true, depthWrite: false }));
  bulan.scale.setScalar(70); scene.add(bulan);
  const matahari = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 18, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,200,1)'); gr.addColorStop(.45, 'rgba(255,230,150,.55)'); gr.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), fog: false, transparent: true, depthWrite: false }));
  matahari.scale.setScalar(90); scene.add(matahari);

  const rumputTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { const px = R() * 512, py = R() * 512, l = 6 + R() * 10; x.strokeStyle = `rgba(${R() < .5 ? '40,90,20' : '255,250,200'},${.08 + R() * .12})`; x.lineWidth = 2 + R() * 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 4, py - l); x.stroke(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = ['#fff8f0', '#ffe060', '#ff8aa8'][i % 3]; x.beginPath(); x.arc(R() * 512, R() * 512, 2.5, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const LAND = [];
  const kilauMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6 });
  function bukit(x, z, rx, rz, h, c1, c2, sd, batu) {
    const g = new THREE.SphereGeometry(1, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = g.attributes.position, cols = [];
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X);
      const n = 1 + .08 * Math.sin(a * 3 + sd) + .05 * Math.sin(a * 5 + sd * 2);
      const yy = Math.pow(Y, batu ? .6 : 1.25) * (1 + .12 * Math.sin(a * 2 + sd));
      p.setXYZ(i, X * rx * n, yy * h, Z * rz * n);
      const c = Y < .05 ? new THREE.Color(batu ? 0xc8c0a8 : 0xf0dca8) : Y < .1 ? new THREE.Color(batu ? 0xa8a498 : 0xb8d070) : new THREE.Color(c1).lerp(new THREE.Color(c2), Math.min(1, Y * 1.2 + .1 * Math.sin(a * 6 + sd)));
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    add(Mesh(g, M(0xffffff, { vertexColors: true, map: batu ? null : rumputTex })), x, -.6, z, scene);
    LAND.push({ x, z, rx, rz, h, batu });
    const fg = new THREE.TorusGeometry(1, .012, 6, 128); fg.rotateX(Math.PI / 2); fg.scale(rx * 1.03, 1, rz * 1.03);
    const f = Mesh(fg, kilauMat); f.position.set(x, .22, z); scene.add(f);
  }
  if (MUSI) musiDarat(); else {
  bukit(-38, -70, 34, 20, 15, 0x7ed24a, 0x3f9a3a, 2);
  bukit(-16, -88, 22, 14, 22, 0x86d650, 0x3c9038, 5);
  bukit(70, -120, 40, 22, 26, 0x80cc4e, 0x3a8a40, 8);
  bukit(-110, -110, 30, 16, 18, 0x78b05a, 0x50905a, 11);
  bukit(34, -64, 12, 8, 6, 0x86c05e, 0x60a050, 14);
  bukit(-75, -47, 10, 11, 16, 0x9a988c, 0x7a786e, 3, true); // tebing Batu Gantung
  bukit(-100, 30, 26, 22, 12, 0x7ed24a, 0x4a9a40, 6);
  bukit(110, -20, 30, 30, 16, 0x80cc4e, 0x3a8a40, 9);
  }

  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M(new THREE.Color(0x6aa8c0).lerp(new THREE.Color(0x8ac0d8), R())));
    m.scale.set(50 + R() * 40, 34 + R() * 26, 30); m.position.set(-270 + i * 66, -2, -250 - R() * 30); m.userData.noInk = 1; statis.add(m);
  }

  // air
  const wg = new THREE.PlaneGeometry(800, 800, 200, 200);
  wg.rotateX(-Math.PI / 2);
  {
    const p = wg.attributes.position, cols = [];
    const deep = new THREE.Color(MUSI ? 0x7a5a30 : 0x1268c8), mid = new THREE.Color(MUSI ? 0x9a7440 : 0x1f9ce0), shal = new THREE.Color(MUSI ? 0xb8955a : 0x5ae0e0);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, Math.sin(x * .18 + z * .1) * .14 + Math.sin(z * .23 - x * .07) * .1);
      let near = 99;
      for (const l of LAND) near = Math.min(near, Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz) - 1);
      const t = THREE.MathUtils.clamp(near / .3, 0, 1);
      const far = MUSI ? .25 : THREE.MathUtils.clamp(Math.hypot(x, z + 10) / 240, 0, 1);
      const c = shal.clone().lerp(mid, t).lerp(deep, far * .7);
      cols.push(c.r, c.g, c.b);
    }
    wg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    wg.computeVertexNormals();
  }
  const airMat = M(0xffffff, { vertexColors: true });
  const water = new THREE.Mesh(wg, airMat);
  water.userData.noInk = 1; water.receiveShadow = true; scene.add(water);
  // kilau air (digabung jadi satu mesh); di Musi ikut hanyut terbawa arus
  let kilau; const ketekL = [];
  {
    const pos = [], idx = []; let o = 0;
    for (let i = 0; i < 260; i++) {
      const len = 1 + R() * 2.5, cg = new THREE.TorusGeometry(len, .05 + R() * .04, 3, 12, .9); cg.rotateX(Math.PI / 2); cg.rotateY(MUSI ? Math.PI / 2 + (R() - .5) * .3 : (R() - .5) * 1.2);
      if (MUSI) cg.translate((R() - .5) * 44, .26, 100 - R() * 220); else cg.translate((R() - .5) * 200, .26, 40 - R() * 110);
      const p = cg.attributes.position; for (let k = 0; k < p.count; k++) pos.push(p.getX(k), p.getY(k), p.getZ(k));
      for (let k = 0; k < cg.index.count; k++) idx.push(cg.index.getX(k) + o); o += p.count;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    kilau = new THREE.Mesh(g, kilauMat); scene.add(kilau);
  }

  // pohon
  const pinusG = (() => {
    const tiers = [[0, 0], [1.35, .05], [.5, 1.1], [1.05, 1.0], [.38, 2.0], [.78, 1.9], [.25, 2.8], [.5, 2.75], [0, 3.6]];
    const c = new THREE.SplineCurve(tiers.map(([r, y]) => new THREE.Vector2(r, y)));
    return new THREE.LatheGeometry(c.getPoints(36).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), 14);
  })();
  const batangG = new THREE.CylinderGeometry(.16, .22, 1, 8);
  function pinus(x, y, z, s = 1) {
    const g = new THREE.Group();
    add(Mesh(batangG, M(0x7a5232)), 0, .3, 0, g);
    add(Mesh(pinusG, M(new THREE.Color(0x3f8a4a).lerp(new THREE.Color(0x5aa456), R()))), 0, .55, 0, g);
    g.position.set(x, y, z); g.scale.setScalar(s); statis.add(g);
  }
  function pohonBulat(x, y, z, s = 1) {
    const g = new THREE.Group();
    add(Mesh(new THREE.CylinderGeometry(.18, .26, 1.6, 8), M(0x8a6040)), 0, .8, 0, g);
    const c = new THREE.Color(0x6ab850).lerp(new THREE.Color(0x8acc5a), R());
    for (let k = 0; k < 4; k++) add(Mesh(new THREE.SphereGeometry(.8 + R() * .3, 16, 12), M(c)), (R() - .5) * 1.1, 2.1 + R() * .6, (R() - .5) * 1.1, g);
    g.position.set(x, y, z); g.scale.setScalar(s); statis.add(g);
  }
  const hAt = (l, x, z) => { const d = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz); return d >= 1 ? 0 : Math.pow(Math.sqrt(1 - d * d), l.batu ? .6 : 1.25) * l.h - .9; };
  function hutan(li, n, s0, s1, back = false) {
    const l = LAND[li];
    for (let i = 0; i < n; i++) {
      const a = back ? Math.PI * (1.05 + R() * .9) : R() * Math.PI * 2, d = .15 + R() * .6;
      const x = l.x + Math.cos(a) * l.rx * d, z = l.z + Math.sin(a) * l.rz * d;
      pinus(x, hAt(l, x, z), z, s0 + R() * (s1 - s0));
    }
  }
  if (!MUSI) {
  hutan(0, 60, .9, 1.6, true); hutan(1, 30, 1.1, 1.8, true); hutan(2, 44, 1.4, 2.4); hutan(3, 26, 1.2, 2);
  hutan(5, 10, .9, 1.4, true); hutan(6, 26, 1.2, 2); hutan(7, 34, 1.3, 2.2);
  for (let i = 0; i < 6; i++) pohonBulat(28 + R() * 12, 1.5 + R(), -63 - R() * 4, .9 + R() * .4);
  }

  // rumah bolon
  const gorgaTex = (() => {
    const tex = document.createElement('canvas'); tex.width = 512; tex.height = 128;
    const cx = tex.getContext('2d');
    cx.fillStyle = '#2a1610'; cx.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 12; i++) {
      const x0 = i * 44;
      cx.fillStyle = i % 2 ? '#d8342a' : '#f6f0e2';
      cx.beginPath(); cx.moveTo(x0, 118); cx.quadraticCurveTo(x0 + 22, 10, x0 + 44, 118); cx.fill();
      cx.strokeStyle = '#2a1610'; cx.lineWidth = 5; cx.beginPath(); cx.arc(x0 + 22, 76, 12, 0, 7); cx.stroke();
    }
    const t = new THREE.CanvasTexture(tex); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const gorgaMat = M(0xffffff, { map: gorgaTex });
  const jendela = [];
  function rumahBolon(x, y, z, rot = 0, s = 1) {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) add(Mesh(new THREE.CylinderGeometry(.2, .22, 1.6, 10), M(0x6a3e24)), -2.1 + i * 1.4, .8, -1 + j * 2, g);
    add(Mesh(rbox(5.4, 1.5, 2.9, .25), M(0x4a2a1a)), 0, 2.3, 0, g);
    for (const sx of [1, -1]) {
      const gm = Mesh(new THREE.PlaneGeometry(2.9, 1), gorgaMat); gm.userData.noInk = 1;
      gm.position.set(sx * 2.72, 2.35, 0); gm.rotation.y = sx * Math.PI / 2; g.add(gm);
    }
    const lampu = Mesh(new THREE.PlaneGeometry(.7, .5), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0 }));
    lampu.position.set(0, 2.3, 1.47); g.add(lampu); jendela.push(lampu);
    const NX = 30, NZ = 12, pos = [], idx = [];
    for (let i = 0; i <= NX; i++) {
      const u = i / NX * 2 - 1, X = u * 4.5, ridge = 5.6 + 2.7 * Math.pow(u, 4);
      for (let j = 0; j <= NZ; j++) { const v = j / NZ * 2 - 1; pos.push(X, ridge - Math.abs(v) * (2.2 + .4 * u * u) + Math.sin(Math.abs(v) * Math.PI) * .25, v * 2.3 * (1 - .28 * u * u)); }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
    add(Mesh(rg, M(0x4a4640, { side: THREE.DoubleSide })), 0, 0, 0, g);
    for (const sx of [1, -1]) {
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.Float32BufferAttribute([sx * 2.9, 3.05, -1.7, sx * 2.9, 3.05, 1.7, sx * 3.7, 6.6, 0], 3)); tg.computeVertexNormals();
      add(Mesh(tg, M(0x8a2a1c, { side: THREE.DoubleSide })), 0, 0, 0, g);
    }
    g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(s); statis.add(g);
  }
  if (MUSI) musiBenda(); else {
  { // pantai kampung
    const g = new THREE.CylinderGeometry(1, 1.04, .8, 64); g.scale(20, 1, 6);
    add(Mesh(g, M(0xf0dca8)), -40, .05, -47, statis);
    const g2 = new THREE.CylinderGeometry(1, 1, .8, 64); g2.scale(18.5, 1, 4.6);
    add(Mesh(g2, M(0x9ccc62)), -40, .25, -48, statis);
    LAND.push({ x: -40, z: -47, rx: 20, rz: 6, h: 0 });
  }
  rumahBolon(-40, .6, -48.5, .05, 1); rumahBolon(-30, .6, -49, .12, .95); rumahBolon(-50, .6, -49, -.05, .9);

  // keramba
  {
    const g = new THREE.Group(), kayu = M(0xb08a58), drum = M(0x2f7fd8);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const n = Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: 0x14506a, transparent: true, opacity: .5 }));
      n.rotation.x = -Math.PI / 2; n.position.set(i * 3.4, .26, j * 3.4); g.add(n);
    }
    for (let i = 0; i < 4; i++) add(Mesh(rbox(.35, .25, 7.2, .1, 2), kayu), -1.7 + i * 3.4, .4, 1.7, g);
    for (let j = 0; j < 3; j++) add(Mesh(rbox(10.6, .25, .35, .1, 2), kayu), 3.4, .4, -1.7 + j * 3.4, g);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(Mesh(new THREE.CapsuleGeometry(.28, .5, 4, 10), drum), -1.7 + i * 3.4, .25, -1.7 + j * 3.4, g).rotation.z = Math.PI / 2;
    add(Mesh(rbox(2, 1.4, 1.8, .15), M(0xf0e0b8)), 8.2, 1.2, 3.4, g);
    add(Mesh(new THREE.ConeGeometry(1.7, 1, 4, 1), M(0x3a7ab8)), 8.2, 2.4, 3.4, g).rotation.y = Math.PI / 4;
    g.position.set(4, 0, -32); statis.add(g);
  }
  // eceng gondok
  function eceng(x, z, n, r) {
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * r;
      const l = add(Mesh(new THREE.SphereGeometry(.55 + R() * .3, 12, 8), M(new THREE.Color(0x4aa040).lerp(new THREE.Color(0x7ac850), R()))), x + Math.cos(a) * d, .3, z + Math.sin(a) * d * .7, statis);
      l.scale.y = .45;
      if (R() < .25) add(Mesh(new THREE.SphereGeometry(.22, 10, 8), M(0xb47ae0)), x + Math.cos(a) * d, .7, z + Math.sin(a) * d * .7, statis);
    }
  }
  eceng(-28, -27, 70, 7);
  // muara sungai
  {
    const pts = [new THREE.Vector3(-6, 13, -96), new THREE.Vector3(-3, 8, -86), new THREE.Vector3(0, 3.5, -79), new THREE.Vector3(3, .7, -74), new THREE.Vector3(4, .24, -66)];
    const c = new THREE.CatmullRomCurve3(pts);
    const N = 60, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const p = c.getPoint(i / N), t = c.getTangent(i / N), side = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(1 + i / N * 2.4);
      pos.push(p.x - side.x, p.y + .3, p.z - side.z, p.x + side.x, p.y + .3, p.z + side.z);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x9ae8f4, shininess: 100, side: THREE.DoubleSide })));
    for (let i = 0; i < 16; i++) { const p = c.getPoint(.35 + R() * .65); add(Mesh(new THREE.SphereGeometry(.5 + R() * .7, 12, 10), M(0xa8a8a0)), p.x + (R() - .5) * 7, p.y, p.z + (R() - .5) * 3, statis).scale.y = .6; }
  }
  // dermaga batu
  for (let i = 0; i < 7; i++) add(Mesh(rbox(2, .25, 1.15, .1, 2), M(0xb88a58)), -22, .65, -44 + i * 1.3, statis);
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) add(Mesh(new THREE.CylinderGeometry(.12, .12, 1.4, 8), M(0x7a5232)), -22 + sx * .9, .1, -43.5 + i * 2.6, statis);
  for (let i = 0; i < 10; i++) add(Mesh(new THREE.SphereGeometry(.6 + R() * .6, 12, 10), M(0x9a9a92)), -19 + (R() - .5) * 8, .2, -37 - R() * 4, statis).scale.y = .6;
  // sawah berundak di bukit kecil
  {
    const L = LAND[4];
    for (let k = 0; k < 5; k++) {
      const fr = .97 - k * .17, yb = hAt(L, L.x + L.rx * fr, L.z) - .5 + .6;
      const g = new THREE.CylinderGeometry(1, 1, .5, 48, 1, false, Math.PI * 1.25, Math.PI * .95); g.scale(L.rx * fr, 1, L.rz * fr);
      add(Mesh(g, M(k % 2 ? 0xd8e070 : 0x9ad04a)), L.x, Math.max(.15, yb), L.z, statis);
      // tanaman padi berbaris di tepi undakan
      for (let i = 0; i < 14; i++) { const a = Math.PI * (1.3 + i / 14 * .85); add(Mesh(new THREE.ConeGeometry(.12, .5, 5), M(0x6ab83a)), L.x + Math.sin(a) * L.rx * (fr - .04), Math.max(.15, yb) + .45, L.z + Math.cos(a) * L.rz * (fr - .04), statis).userData.noInk = 1; }
    }
    // gubuk sawah
    const gx = 26, gz = -58;
    for (const [a, b] of [[-.8, -.6], [.8, -.6], [-.8, .6], [.8, .6]]) add(Mesh(new THREE.CylinderGeometry(.1, .1, 1.6, 6), M(0x7a5232)), gx + a, 1.4, gz + b, statis);
    add(Mesh(new THREE.ConeGeometry(1.5, 1, 4), M(0xc8a860)), gx, 2.7, gz, statis).rotation.y = Math.PI / 4;
    // lubang lumpur (rumah belut)
    for (let i = 0; i < 6; i++) { const m = Mesh(new THREE.CircleGeometry(.5 + R() * .3, 16), new THREE.MeshBasicMaterial({ color: 0x5a4028, transparent: true, opacity: .75 })); m.rotation.x = -Math.PI / 2; m.position.set(24 + R() * 12, .3, -55 + R() * 2); scene.add(m); }
  }
  // Batu Gantung: tebing + batu menggantung
  {
    const tx = -67, tz = -44;
    for (let i = 0; i < 7; i++) add(Mesh(new THREE.SphereGeometry(2.2 + R() * 1.5, 14, 10), M(new THREE.Color(0x8a887e).lerp(new THREE.Color(0xa8a494), R()))), tx - 2 + R() * 3, 2 + i * 1.8, tz - 5 + R() * 10, statis).scale.set(.8, 1.3, 1);
    for (let i = 0; i < 4; i++) add(Mesh(new THREE.SphereGeometry(1.8 + R(), 14, 10), M(0x8e8a80)), tx + 1 + i * .8, 3 + i * 2.2, tz + 4 + R() * 2, statis).scale.set(.9, 1.2, 1);
    const atap = add(Mesh(rbox(6, 1.6, 4.5, .7), M(0x8e8a80)), tx + 4, 10.8, tz + 5.5, statis); atap.rotation.z = -.18;
    add(Mesh(new THREE.CylinderGeometry(.07, .07, 2, 6), M(0x4a7a2a)), tx + 5.8, 9.2, tz + 6, statis);
    const bt = add(Mesh(new THREE.CapsuleGeometry(.9, 2.2, 8, 14), M(0xa09a8a)), tx + 5.8, 6.2, tz + 6, statis); bt.scale.set(1, 1, .8);
    add(Mesh(new THREE.SphereGeometry(.75, 14, 10), M(0xa09a8a)), tx + 5.8, 8.1, tz + 6, statis);
    for (let i = 0; i < 5; i++) add(Mesh(new THREE.CylinderGeometry(.04, .04, 1.4 + R(), 5), M(0x5a9a3a)), tx + 3 + i * 1.1, 9.6, tz + 7.6, statis).userData.noInk = 1;
    for (let i = 0; i < 8; i++) add(Mesh(new THREE.SphereGeometry(.7 + R() * .6, 10, 8), M(0x9a9a92)), tx + 6 + R() * 4, .2, tz - 6 + R() * 12, statis).scale.y = .6;
  }
  }
  // awan
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) { const s = Mesh(new THREE.SphereGeometry(3 + R() * 3, 16, 12), M(0xffffff, { emissive: 0x9ab8e0, emissiveIntensity: .45 })); s.position.set(k * 4 - 8, R() * 2, R() * 3); s.scale.y = .7; s.userData.noInk = 1; g.add(s); }
    g.position.set(-220 + i * 50, 60 + R() * 20, -260 - R() * 30); scene.add(g);
  }
  const awan = []; scene.traverse(o => { if (o.isMesh && o.material.emissiveIntensity === .45) awan.push(o.material); });

  gabungStatis(statis, scene);

  // pelangi (setelah hujan)
  const pelangi = new THREE.Group();
  ['#ff4a4a', '#ff9a3a', '#ffe04a', '#5ad06a', '#4a9aff', '#8a5ad8'].forEach((c, i) => {
    const m = Mesh(new THREE.TorusGeometry(150 - i * 4, 2.1, 6, 64, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    pelangi.add(m);
  });
  pelangi.position.set(20, -25, -330); scene.add(pelangi);
  // hujan
  const NH = 900, hp = new Float32Array(NH * 6);
  for (let i = 0; i < NH; i++) { const x = (R() - .5) * 80, y = R() * 40, z = (R() - .5) * 80; hp.set([x, y, z, x - .2, y - 1.4, z], i * 6); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
  const hujanM = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: 0xdceaff, transparent: true, opacity: .6 }));
  hujanM.visible = false; hujanM.frustumCulled = false; scene.add(hujanM);

  // ---------- waktu: warna langit & cahaya ----------
  const KF = [
    [0, 0x0a1840, 0x24346a, .5, 0x9ab4ff, .7, .4, 0x16244a, 0x7a98d0],
    [4.2, 0x1a2458, 0x4a4a80, .55, 0x9aa8ff, .72, .4, 0x2a3260, 0x88a0d0],
    [5.6, 0x3a5aa8, 0xffa880, 1.0, 0xffb890, .75, .32, 0xe8b8a0, 0xc0c8e0],
    [7, 0x2a80e0, 0xd8f0ff, 2.3, 0xfff0d8, 1.0, .35, 0xcdeaf2, 0xffffff],
    [12, 0x1f7ae8, 0xc8ecff, 2.6, 0xfff4e0, 1.1, .35, 0xcdeaf2, 0xffffff],
    [16, 0x3478d8, 0xffe8c0, 2.2, 0xffe2b0, 1.0, .35, 0xeee4d0, 0xfff4e8],
    [17.7, 0x4a5aa8, 0xff9a60, 1.2, 0xffa060, .8, .32, 0xf0a880, 0xffd8c0],
    [19.2, 0x18204a, 0x5a4a7a, .5, 0x9ab0ff, .7, .4, 0x2a2850, 0x7a98d0],
    [24, 0x0a1840, 0x24346a, .5, 0x9ab4ff, .7, .4, 0x16244a, 0x7a98d0],
  ];
  const cA = new THREE.Color(), cB = new THREE.Color();
  const mixC = (a, b, t, out) => out.copy(cA.setHex(a)).lerp(cB.setHex(b), t);
  const abu = new THREE.Color(0x8a96a2), abuH = new THREE.Color(0xb4bcc4);
  const W = { malam: 0, hujan: 0 };
  const langit = new THREE.Vector3(0, 200, -480);
  function setWaktu(h, { hujan = false, setelah = false, purnama = false } = {}, fokus) {
    let i = 0; while (h >= KF[i + 1][0]) i++;
    const a = KF[i], b = KF[i + 1], t = (h - a[0]) / (b[0] - a[0]);
    mixC(a[1], b[1], t, skyU.top.value); mixC(a[2], b[2], t, skyU.hz.value);
    const sunI = THREE.MathUtils.lerp(a[3], b[3], t); mixC(a[4], b[4], t, sun.color);
    hemi.intensity = THREE.MathUtils.lerp(a[5], b[5], t); amb.intensity = THREE.MathUtils.lerp(a[6], b[6], t);
    mixC(a[7], b[7], t, scene.fog.color); mixC(a[8], b[8], t, airMat.color);
    W.hujan += ((hujan ? 1 : 0) - W.hujan) * .05;
    const r = W.hujan;
    skyU.top.value.lerp(abu, r * .7); skyU.hz.value.lerp(abuH, r * .6); scene.fog.color.lerp(abuH, r * .5);
    sun.intensity = sunI * (1 - r * .5);
    const siang = h > 5.5 && h < 18.8;
    const malam = THREE.MathUtils.clamp(h < 12 ? (5.6 - h) / 1.2 : (h - 18.4) / 1.2, 0, 1);
    W.malam = malam;
    bintang.material.opacity = malam * (1 - r);
    // arah matahari / bulan
    const fx = fokus ? fokus.x : 0, fz = fokus ? fokus.z : 0;
    const ang = siang ? (h - 6) / 12 * Math.PI : ((h < 12 ? h + 24 : h) - 18) / 12 * Math.PI;
    const dir = new THREE.Vector3(-Math.cos(ang) * .8, Math.max(.35, Math.sin(ang)), -.6).normalize();
    sun.position.set(fx + dir.x * 120, dir.y * 120, fz + dir.z * 120 + 40); sun.target.position.set(fx, 0, fz);
    langit.set(-Math.cos(ang) * .9, Math.max(.12, Math.sin(ang) * .7), -1).normalize().multiplyScalar(520);
    matahari.visible = siang && r < .5;
    bulan.visible = !siang || malam > 0;
    bulan.material.map = purnama ? texPenuh : texSabit; bulan.material.opacity = Math.max(malam, .2) * (1 - r * .8);
    bulan.scale.setScalar(purnama ? 90 : 60);
    for (const m of awan) m.emissiveIntensity = .45 * (1 - malam * .7) * (1 - r * .5);
    for (const j of jendela) j.material.opacity = malam * .95;
    kilauMat.opacity = .6 * (1 - malam * .6);
    hujanM.visible = r > .05; hujanM.material.opacity = .6 * r;
    const pel = setelah && siang ? 1 : 0;
    pelangi.children.forEach(m => { m.material.opacity += (pel * .45 - m.material.opacity) * .03; });
    pelangi.visible = pelangi.children[0].material.opacity > .01;
  }


  // ====================== SUNGAI MUSI ======================
  // Sungai mengalir ke selatan (z+ = hilir), kamera menghadap hulu (z−) sehingga Jembatan Ampera terlihat melintang.
  function musiDarat() {
    for (const sx of [-1, 1]) for (let z = -140; z <= 120; z += 26) {
      if (sx > 0 && z > -110 && z < -40) continue; // celah anak sungai di tepi kanan
      bukit(sx * 56, z, 32, 26, 2.6 + R() * 1, 0x8ccc58, 0x5aa448, z * .1 + sx);
    }
    bukit(56, -112, 32, 18, 2.8, 0x8ccc58, 0x5aa448, 3);        // tepi kanan, utara anak sungai
    bukit(66, -97, 42, 8, 3.4, 0x90c060, 0x5a9a48, 4, true);     // dinding berbatu anak sungai
    bukit(66, -59, 42, 8, 3.2, 0x90c060, 0x5a9a48, 6, true);
    bukit(56, -38, 32, 18, 2.8, 0x8ccc58, 0x5aa448, 7);
    bukit(116, -78, 12, 14, 5, 0x7ab850, 0x4a9040, 8);          // ujung anak sungai
    bukit(4, 60, 10, 6, 2.2, 0x8ad060, 0x5aa850, 9);             // Pulau Kemaro
  }
  function tinggiDarat(x, z) { return LAND.reduce((m, l) => Math.max(m, hAt(l, x, z)), -.4); }
  function rumahLimas(x, z, rot, s = 1, dinding = 0x9a6a40) {
    const g = new THREE.Group(), y = tinggiDarat(x, z);
    for (const [a, b] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) add(Mesh(new THREE.CylinderGeometry(.12, .12, 1.2, 6), M(0x6a4428)), a, .6, b, g);
    add(Mesh(rbox(3.6, 1.8, 3, .15), M(dinding)), 0, 2.1, 0, g);
    add(Mesh(new THREE.ConeGeometry(3, 1.5, 4), M(0xb8502a)), 0, 3.7, 0, g).rotation.y = Math.PI / 4;
    add(Mesh(new THREE.ConeGeometry(1.4, 1, 4), M(0xc86036)), 0, 4.6, 0, g).rotation.y = Math.PI / 4;
    const lampu = Mesh(new THREE.PlaneGeometry(.7, .6), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0 }));
    lampu.position.set(0, 2.1, 1.52); g.add(lampu); jendela.push(lampu);
    g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(s); statis.add(g);
  }
  function palem(x, z, s = 1) {
    const g = new THREE.Group(), y = tinggiDarat(x, z), cond = R() - .5;
    for (let i = 0; i < 6; i++) add(Mesh(new THREE.CylinderGeometry(.14, .17, 1, 6), M(0x8a6a48)), cond * i * .12, .5 + i * .95, 0, g);
    for (let i = 0; i < 6; i++) { const d = add(Mesh(new THREE.ConeGeometry(.5, 3.2, 4), M(0x4aa040)), cond * .7 + Math.cos(i) * 1.2, 5.8, Math.sin(i) * 1.2, g); d.rotation.set(Math.sin(i) * 1.3, 0, -Math.cos(i) * 1.3); d.scale.z = .25; }
    g.position.set(x, y, z); g.scale.setScalar(s); statis.add(g);
  }
  function perahuKetek(warna = 0x3a7ac8) {
    const g = new THREE.Group();
    add(Mesh(rbox(5, .6, 1.3, .25), M(0x8a5a32)), 0, .35, 0, g);
    add(Mesh(rbox(5.1, .18, 1.4, .08), M(warna)), 0, .62, 0, g);
    for (const a of [-.8, .8]) for (const b of [-.5, .5]) add(Mesh(new THREE.CylinderGeometry(.05, .05, 1.2, 5), M(0x6a4428)), a, 1.2, b, g);
    add(Mesh(rbox(2.2, .14, 1.5, .06), M(0x2a7a5a)), 0, 1.85, 0, g);
    add(Mesh(rbox(.5, .5, .5, .1), M(0x3a3a40)), -2.3, .8, 0, g);
    return g;
  }
  function musiBenda() {
    // ---- Jembatan Ampera (merah, dua menara) ----
    const merah = M(0xc8282a), abuBeton = M(0xb8b0a8), z0 = -40, DY = 4.2;
    add(Mesh(rbox(88, .9, 3.2, .2), merah), 0, DY, z0, statis);
    for (const sx of [-1, 1]) add(Mesh(rbox(88, .35, .25, .08), M(0xe8e0d8)), 0, DY + .6, z0 + sx * 1.45, statis);
    for (const px of [-9, 9]) {
      add(Mesh(new THREE.CylinderGeometry(1.7, 2, DY, 12), abuBeton), px, DY / 2 - .3, z0, statis);
      for (const dz of [-1.9, 1.9]) add(Mesh(rbox(.9, 8.6, .9, .15), merah), px, DY + 4, z0 + dz, statis);
      add(Mesh(rbox(1.1, 1, 4.8, .2), merah), px, DY + 8.4, z0, statis);
      add(Mesh(rbox(.9, .7, 4.4, .2), merah), px, DY + 5.6, z0, statis);
      add(Mesh(rbox(.9, .7, 4.4, .2), merah), px, DY + 2.8, z0, statis);
      for (const dx of [-3.5, -7, -10.5, 3.5, 7, 10.5]) {
        for (const dz of [-1.9, 1.9]) {
          const a = new THREE.Vector3(px, DY + 8.1, z0 + dz), b = new THREE.Vector3(px + dx, DY + .5, z0 + dz), L = a.distanceTo(b);
          const c = Mesh(new THREE.CylinderGeometry(.06, .06, L, 5), M(0x8a1a1c)); c.position.copy(a).lerp(b, .5); c.lookAt(b); c.rotateX(Math.PI / 2); c.castShadow = true; c.userData.noInk = 1; statis.add(c);
        }
      }
    }
    for (const px of [-20, 20]) add(Mesh(new THREE.CylinderGeometry(1, 1.2, DY, 10), abuBeton), px, DY / 2 - .3, z0, statis);
    { // lampu jembatan (menyala malam hari)
      const lg = new THREE.SphereGeometry(.22, 8, 6);
      for (let x = -36; x <= 36; x += 4.5) for (const dz of [-1.5, 1.5]) {
        const l = Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0 })); l.position.set(x, DY + 1.1, z0 + dz); statis.add(l); jendela.push(l);
      }
      for (const px of [-9, 9]) for (const dz of [-1.9, 1.9]) { const l = Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xff6a5a, transparent: true, opacity: 0 })); l.position.set(px, DY + 9.1, z0 + dz); l.scale.setScalar(1.6); statis.add(l); jendela.push(l); }
    }
    // ---- Benteng Kuto Besak (tepi kiri) + dermaga ----
    const krem = M(0xeadcb4), bataM = M(0xb85a3a);
    const bx = -34, bz = -8, by = tinggiDarat(bx, bz) - .2;
    add(Mesh(rbox(1.2, 2.6, 20, .2), krem), bx + 5, by + 1.3, bz, statis);
    add(Mesh(rbox(11, 2.6, 1.2, .2), krem), bx - .5, by + 1.3, bz - 10, statis);
    add(Mesh(rbox(11, 2.6, 1.2, .2), krem), bx - .5, by + 1.3, bz + 10, statis);
    for (let i = 0; i < 9; i++) add(Mesh(rbox(1.3, .6, 1.1, .1), krem), bx + 5, by + 2.9, bz - 9 + i * 2.25, statis);
    for (const dz of [-10, 10]) { add(Mesh(rbox(2.8, 3.6, 2.8, .3), krem), bx + 5, by + 1.8, bz + dz, statis); add(Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), bataM), bx + 5, by + 4.2, bz + dz, statis).rotation.y = Math.PI / 4; }
    add(Mesh(rbox(1.4, 3.6, 4, .3), krem), bx + 5.2, by + 1.8, bz, statis);
    add(Mesh(rbox(1.5, 2.1, 1.9, .3), M(0x5a3a26)), bx + 5.4, by + 1.05, bz, statis);
    add(Mesh(new THREE.ConeGeometry(2.8, 1.3, 4), bataM), bx + 5.2, by + 4.2, bz, statis).rotation.y = Math.PI / 4;
    add(Mesh(rbox(7, 2.4, 6, .3), M(0xf2e8cc)), bx - 2, by + 1.2, bz, statis);
    add(Mesh(new THREE.ConeGeometry(5.2, 2, 4), bataM), bx - 2, by + 3.4, bz, statis).rotation.y = Math.PI / 4;
    for (let i = 0; i < 5; i++) add(Mesh(rbox(1.3, .25, 2.2, .08), M(0xb88a58)), -27 + i * 1.35, .7, bz, statis);
    for (let i = 0; i < 3; i++) for (const s2 of [-1, 1]) add(Mesh(new THREE.CylinderGeometry(.12, .12, 1.6, 6), M(0x7a5232)), -26.5 + i * 2.4, .1, bz + s2 * .95, statis);
    // ---- rumah rakit + keramba patin (tepi kanan) ----
    const warnaRakit = [0x4a8ad0, 0x5ab06a, 0xe0b040, 0xd06a4a, 0x8a6ac8];
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(), z = -12 + i * 7;
      for (let k = 0; k < 6; k++) add(Mesh(new THREE.CylinderGeometry(.28, .28, 6.2, 8), M(0x9a7048)), -2.5 + k * 1, .25, 0, g).rotation.x = Math.PI / 2;
      add(Mesh(rbox(5.4, .3, 6, .1), M(0xb08a58)), 0, .55, 0, g);
      add(Mesh(rbox(4, 2.4, 4.2, .2), M(warnaRakit[i])), .4, 1.9, 0, g);
      add(Mesh(rbox(.9, 1.5, .1, .05), M(0x5a3a26)), -1.65, 1.5, 0, g).rotation.y = Math.PI / 2;
      add(Mesh(new THREE.ConeGeometry(3.6, 1.7, 4), M(0xa84a2a)), .4, 3.9, 0, g).rotation.y = Math.PI / 4;
      const lampu = Mesh(new THREE.PlaneGeometry(.8, .6), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0 }));
      lampu.position.set(-1.62, 2.2, 1.1); lampu.rotation.y = -Math.PI / 2; g.add(lampu); jendela.push(lampu);
      g.position.set(21.5, 0, z); g.scale.setScalar(.8); statis.add(g);
    }
    {
      const g = new THREE.Group(), kayu = M(0xb08a58);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const n = Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: 0x3a2a14, transparent: true, opacity: .45 }));
        n.rotation.x = -Math.PI / 2; n.position.set(i * 3.4, .27, j * 3.4); g.add(n);
      }
      for (let i = 0; i < 3; i++) add(Mesh(rbox(.35, .25, 7.2, .1, 2), kayu), -1.7 + i * 3.4, .4, 1.7, g);
      for (let j = 0; j < 3; j++) add(Mesh(rbox(7.2, .25, .35, .1, 2), kayu), 1.7, .4, -1.7 + j * 3.4, g);
      g.position.set(12, 0, 6); statis.add(g);
    }
    // ---- rawa lebak (tepi kiri, hilir) ----
    for (let i = 0; i < 22; i++) {
      const x = -24 + R() * 9, z = 26 + R() * 18, g = new THREE.Group();
      for (let k = 0; k < 7; k++) { const c = add(Mesh(new THREE.ConeGeometry(.12, 1.6 + R(), 4), M(new THREE.Color(0x7ab840).lerp(new THREE.Color(0xc8c860), R()))), (R() - .5) * 1.2, .8, (R() - .5) * 1.2, g); c.rotation.z = (R() - .5) * .5; }
      g.position.set(x, 0, z); statis.add(g);
    }
    for (let i = 0; i < 16; i++) {
      const d = add(Mesh(new THREE.CylinderGeometry(.7 + R() * .4, .7, .08, 14), M(0x5aa848)), -20 + R() * 9, .3, 27 + R() * 15, statis);
      if (R() < .3) add(Mesh(new THREE.SphereGeometry(.28, 10, 8), M(0xff9ac8)), d.position.x, .6, d.position.z, statis);
    }
    {
      const hx = -27, hz = 36;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(Mesh(new THREE.CylinderGeometry(.1, .1, 3, 6), M(0x7a5232)), hx + a, 1, hz + b, statis);
      add(Mesh(rbox(2.6, .2, 2.6, .05), M(0xb08a58)), hx, 2.4, hz, statis);
      add(Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), M(0xc8a860)), hx, 3.3, hz, statis).rotation.y = Math.PI / 4;
    }
    // ---- anak sungai berbatu (jernih) + muara anak sungai ----
    {
      const jg = new THREE.CircleGeometry(1, 48); jg.rotateX(-Math.PI / 2); jg.scale(44, 1, 9.5);
      const jernih = Mesh(jg, new THREE.MeshPhongMaterial({ color: 0x5ac0b8, shininess: 80, transparent: true, opacity: .85 }));
      jernih.position.set(74, .27, -78); jernih.userData.noInk = 1; scene.add(jernih);
      for (let i = 0; i < 26; i++) { const b = add(Mesh(new THREE.SphereGeometry(.5 + R() * .9, 12, 10), M(new THREE.Color(0x9a988c).lerp(new THREE.Color(0xc0b8a0), R()))), 32 + R() * 76, .1, -78 + (R() < .5 ? -1 : 1) * (6 + R() * 4), statis); b.scale.y = .55; }
      for (let i = 0; i < 8; i++) { const b = add(Mesh(new THREE.SphereGeometry(.4 + R() * .5, 12, 10), M(0xa8a498)), 46 + R() * 56, .15, -78 + (R() - .5) * 6, statis); b.scale.y = .5; }
      // pohon tua tumbang di muara (tempat Tapah Raksasa)
      const kayu = add(Mesh(new THREE.CylinderGeometry(.5, .8, 11, 10), M(0x6a4a30)), 26, .4, -66, statis); kayu.rotation.set(Math.PI / 2, 0, .9);
      for (let i = 0; i < 4; i++) { const r = add(Mesh(new THREE.CylinderGeometry(.12, .25, 3, 6), M(0x6a4a30)), 30 + i * .6, 1.2, -62 + i * .4, statis); r.rotation.z = -.6 + i * .4; }
    }
    // ---- Pulau Kemaro: pagoda 9 tingkat + klenteng ----
    {
      const px = 4, pz = 60, y = tinggiDarat(px, pz) - .2;
      let h = y;
      for (let i = 0; i < 9; i++) {
        const r = 1.9 - i * .14;
        add(Mesh(new THREE.CylinderGeometry(r, r, .75, 8), M(0xd83a2a)), px, h + .38, pz, statis);
        add(Mesh(new THREE.CylinderGeometry(r * .7, r + .55, .36, 8), M(0xf0c040)), px, h + .9, pz, statis);
        h += 1.08;
      }
      add(Mesh(new THREE.ConeGeometry(.45, 1.4, 8), M(0xf0c040)), px, h + .7, pz, statis);
      add(Mesh(rbox(4, 1.6, 2.4, .2), M(0xd83a2a)), px - 5, y + .8, pz + 1, statis);
      add(Mesh(rbox(4.8, .4, 3.2, .2), M(0xf0c040)), px - 5, y + 1.8, pz + 1, statis);
      for (let i = 0; i < 6; i++) pohonBulat(px - 7 + R() * 14, tinggiDarat(px, pz) - .4, pz - 4 + R() * 2, .55 + R() * .25);
    }
    // ---- kota Palembang di kedua tepi ----
    const dw = [0x9a6a40, 0xe8d8b0, 0x7aa0c0, 0xd8b070, 0xa8c890];
    for (const sx of [-1, 1]) for (let z = -130; z <= 110; z += 8) {
      if (sx > 0 && z > -106 && z < -52) continue;
      if (sx < 0 && z > -22 && z < 6) continue;
      const x = sx * (32 + R() * 18);
      if (R() < .65) rumahLimas(x, z + R() * 4, sx > 0 ? -Math.PI / 2 : Math.PI / 2, .85 + R() * .3, dw[(R() * dw.length) | 0]);
      if (R() < .6) palem(sx * (27 + R() * 2), z + R() * 6, .7 + R() * .25);
      if (R() < .5) { const x2 = sx * (38 + R() * 20); pohonBulat(x2, tinggiDarat(x2, z) - .2, z + R() * 6, .9 + R() * .4); }
    }
    // perahu ketek: dua tertambat, satu lewat
    for (const [x, z, r, w] of [[-21, -3, .1, 0x3a7ac8], [16, 20, -.2, 0xd85a3a], [-20, -13, -.1, 0x4aa060]]) { const k = perahuKetek(w); k.position.set(x, 0, z); k.rotation.y = Math.PI / 2 + r; statis.add(k); }
    const lewat = perahuKetek(0xe0a030); lewat.position.set(-10, 0, 0); scene.add(lewat); beriTinta(lewat);
    ketekL.push({ g: lewat, z: 0, v: 5 });
  }

  // ---------- benda bergerak ----------
  const boat = buatPerahu(); scene.add(boat);
  const caka = buatCaka(); caka.position.set(1.0, .77, 0); caka.rotation.y = Math.PI / 2; boat.add(caka);
  const ayah = buatAyah(); ayah.position.set(-1.6, .77, 0); ayah.rotation.y = Math.PI / 2; boat.add(ayah);
  const joran = buatJoran(); caka.userData.tangan.add(joran); joran.rotation.x = 1.05;
  const pelampung = buatPelampung(); pelampung.visible = false; scene.add(pelampung);
  beriTinta(boat); beriTinta(pelampung);

  // tali pancing: pita tipis yang diperbarui setiap frame
  const NT = 24, tp = new Float32Array(NT * 2 * 3), ti = [];
  for (let i = 0; i < NT - 1; i++) { const a = i * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setIndex(ti);
  const tali = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: .9 }));
  tali.frustumCulled = false; tali.visible = false; scene.add(tali);
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function aturTali(ke, kendur = .6) {
    scene.updateMatrixWorld(true);
    joran.userData.ujung.getWorldPosition(_a); _b.copy(ke);
    _m.copy(_a).lerp(_b, .5); _m.y -= kendur;
    for (let i = 0; i < NT; i++) {
      const t = i / (NT - 1);
      _p.set(0, 0, 0).addScaledVector(_a, (1 - t) * (1 - t)).addScaledVector(_m, 2 * (1 - t) * t).addScaledVector(_b, t * t);
      _s.copy(cam.position).sub(_p).cross(_b.clone().sub(_a)).normalize().multiplyScalar(.025);
      tp.set([_p.x - _s.x, _p.y - _s.y, _p.z - _s.z, _p.x + _s.x, _p.y + _s.y, _p.z + _s.z], i * 6);
    }
    tg.attributes.position.needsUpdate = true; tali.visible = true;
  }
  const ujungJoran = () => joran.userData.ujung.getWorldPosition(new THREE.Vector3());

  // percikan air
  const percik = [];
  const pg = new THREE.SphereGeometry(1, 8, 6), pm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 60; i++) { const m = Mesh(pg, pm); m.visible = false; scene.add(m); percik.push({ m, v: new THREE.Vector3(), life: 0 }); }
  function cipratan(at, n = 14, kuat = 1) {
    let k = 0;
    for (const p of percik) {
      if (p.life > 0) continue;
      p.life = .6 + R() * .5; p.m.visible = true; p.m.position.set(at.x, .3, at.z);
      const a = R() * Math.PI * 2, s = (1 + R() * 2) * kuat; p.v.set(Math.cos(a) * s, (3 + R() * 4) * kuat, Math.sin(a) * s);
      p.m.scale.setScalar(.05 + R() * .08);
      if (++k >= n) break;
    }
  }
  // gelombang lingkaran
  const cincin = [];
  const cg = new THREE.TorusGeometry(1, .06, 6, 48); cg.rotateX(Math.PI / 2);
  for (let i = 0; i < 12; i++) { const m = Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); scene.add(m); cincin.push({ m, life: 0, max: 1 }); }
  function riakSekali(at, besar = 1) {
    const c = cincin.find(c => c.life <= 0); if (!c) return;
    c.life = c.max = 1.4; c.besar = besar; c.m.position.set(at.x, .28, at.z);
  }
  // titik riak ikan (tempat ramai ikan)
  const riakSpot = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const bayang = Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x0a3a58, transparent: true, opacity: .28, depthWrite: false }));
    bayang.rotation.x = -Math.PI / 2; bayang.position.y = .34; bayang.scale.set(2.2, .9, 1); bayang.visible = !MUSI; g.add(bayang);
    for (let k = 0; k < 6; k++) { const b = Mesh(new THREE.SphereGeometry(.1 + R() * .08, 8, 6), pm); b.position.set((R() - .5) * 2, .32, (R() - .5) * 1.4); g.add(b); }
    riakSpot.push({ g, t: R() * 3 });
  }

  // bayangan ikan di bawah air saat duel
  const bayangIkan = Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x0a2a44, transparent: true, opacity: .4, depthWrite: false }));
  bayangIkan.rotation.x = -Math.PI / 2; bayangIkan.visible = false; bayangIkan.renderOrder = 3; scene.add(bayangIkan);
  // ikan yang melompat (gambar PNG di papan)
  const texIkan = {};
  const loader = new THREE.TextureLoader();
  const ikanMesh = Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .3, side: THREE.DoubleSide, fog: false }));
  ikanMesh.visible = false; ikanMesh.renderOrder = 5; scene.add(ikanMesh);
  function siapkanIkan(k, cm) {
    const go = (tex) => { ikanMesh.material.map = tex; ikanMesh.material.needsUpdate = true; const w = THREE.MathUtils.clamp(cm / 14, 1.4, 6); ikanMesh.scale.set(w, w * tex.image.height / tex.image.width, 1); };
    if (texIkan[k]) go(texIkan[k]); else loader.load(`img/ikan/${k}.png`, t => { t.colorSpace = THREE.SRGBColorSpace; texIkan[k] = t; go(t); });
  }

  function update(dt, t) {
    for (const p of percik) {
      if (p.life <= 0) continue;
      p.life -= dt; p.v.y -= 14 * dt; p.m.position.addScaledVector(p.v, dt);
      if (p.life <= 0 || p.m.position.y < .1) { p.life = 0; p.m.visible = false; }
    }
    for (const c of cincin) {
      if (c.life <= 0) { c.m.material.opacity = 0; continue; }
      c.life -= dt; const k = 1 - c.life / c.max;
      c.m.scale.setScalar((.4 + k * 2.6) * c.besar); c.m.material.opacity = .8 * (1 - k);
    }
    for (const s of riakSpot) {
      if (!s.g.visible) continue;
      s.t += dt; if (s.t > 1.1) { s.t = 0; riakSekali(s.g.position, 1.1); if (MUSI) cipratan(s.g.position, 6, .55); }
      s.g.children.forEach((b, i) => { if (i) b.position.y = .32 + Math.abs(Math.sin(t * 3 + i)) * .2; });
    }
    if (hujanM.visible) {
      const p = hg.attributes.position;
      for (let i = 0; i < NH; i++) { let y = p.getY(i * 2) - 38 * dt; if (y < 0) y += 40; p.setY(i * 2, y); p.setY(i * 2 + 1, y - 1.4); }
      p.needsUpdate = true;
    }
    if (MUSI) {
      kilau.position.z = (t * 1.6) % 20 - 10;
      for (const k of ketekL) {
        k.z += k.v * dt; if (k.z > 95) k.v = -5; if (k.z < -125) k.v = 5;
        k.g.position.set(-8 + (k.v > 0 ? 0 : -5), Math.sin(t * 2) * .05, k.z); k.g.rotation.y = k.v > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    }
    sky.position.copy(cam.position); bintang.position.copy(cam.position);
    matahari.position.copy(cam.position).add(langit); bulan.position.copy(cam.position).add(langit);
    hujanM.position.set(boat.position.x, 0, boat.position.z);
  }

  const rintang = MUSI ? [{ x: -9, z: -40, r: 2.8 }, { x: 9, z: -40, r: 2.8 }, { x: -20, z: -40, r: 1.8 }, { x: 20, z: -40, r: 1.8 }, { x: -25, z: -8, r: 2.2 }, { x: -22, z: -8, r: 2 },
    { x: 21.5, z: -12, r: 3.4 }, { x: 21.5, z: -5, r: 3.4 }, { x: 21.5, z: 2, r: 3.4 }, { x: 21.5, z: 9, r: 3.4 }, { x: 21.5, z: 16, r: 3.4 }, { x: 13.7, z: 7.7, r: 3.4 }, { x: -27, z: 36, r: 2.2 }]
    : [{ x: 9, z: -30.5, r: 6.5 }, { x: -22, z: -41, r: 2.6 }];
  const batas = MUSI ? [-40, 104, -112, 86] : [-95, 100, -78, 46];
  function buang() { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map && x.map !== GRAD) x.map.dispose(); x.dispose(); }); }); }
  return { tempat, buang, rintang, batas, scene, cam, sun, LAND, boat, caka, ayah, joran, pelampung, tali, aturTali, ujungJoran, cipratan, riakSekali, riakSpot, ikanMesh, bayangIkan, siapkanIkan, setWaktu, update, hujanM, W };
}
