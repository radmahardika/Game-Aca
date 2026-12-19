// Caka dan Kailnya — permainan memancing di Danau Toba
import * as THREE from 'three';
import { IKAN, fotoIkan } from './ikan.js?v=3';
import * as D from './data.js?v=3';
import { buatDunia } from './dunia.js?v=3';
import { sfx, mulai as mulaiSuara, setMute, mesin as dengungMesin, musik } from './suara.js?v=3';

const Q = new URLSearchParams(location.search);
const LITE = Q.has('lite');
const KUNCI = 'caka-kail-v1';
const AYAH_IMG = 'img/tokoh/ayah-wajah.png';

// ---------- simpanan ----------
const BARU = () => ({ hari: 1, jam: 6.2, tangkap: {}, lepas: 0, senar: false, dongeng: false, umpan: 'pelet', mesin: true, intro: false, zonaKenal: {}, muted: false, x: -12, z: -14, tamat: false });
let S;
try { S = Object.assign(BARU(), JSON.parse(localStorage.getItem(KUNCI) || 'null') || {}); } catch (e) { S = BARU(); }
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(S)); } catch (e) { } };
setMute(S.muted);

// ---------- renderer & dunia ----------
const renderer = new THREE.WebGLRenderer({ antialias: !LITE, powerPreference: 'high-performance' });
renderer.setPixelRatio(LITE ? 1 : Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !LITE;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const W = buatDunia(renderer);
const { scene, cam, boat } = W;

function ukur() {
  renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  document.documentElement.style.setProperty('--s', Math.min(innerWidth / 1180, innerHeight / 820, 1.25).toFixed(3));
}
addEventListener('resize', ukur); ukur();

// ---------- keadaan permainan ----------
const G = {
  mode: 'judul', jeda: true, t: 0,
  kapal: { x: S.x, z: S.z, ang: Math.PI / 2, vx: 0, vz: 0 },
  joy: { on: false, id: null, x0: 0, y0: 0, x: 0, y: 0 },
  tahan: false, ff: null, pesan: [], pesanT: 0, jedaHint: 0, zonaKini: null,
};
const jenisDitangkap = () => Object.keys(S.tangkap).filter(k => k !== 'masemas').length;
const bagian = () => D.bagianDari(S.jam);
function keadaan(x, z) {
  const cu = D.cuaca(S.hari, S.jam);
  return { zona: D.zonaDi(x, z).id, bagian: bagian(), umpan: S.umpan, hujan: cu.hujan, setelah: cu.setelah, mesin: S.mesin, purnama: D.purnama(S.hari, S.jam), senar: S.senar };
}
const hh = (h) => { const j = Math.floor(h), m = Math.floor((h - j) * 60 / 10) * 10; return `${String(j).padStart(2, '0')}.${String(m).padStart(2, '0')}`; };

// ---------- HUD ----------
const hud = document.getElementById('hud');
hud.innerHTML = `
<div id="zonaL"></div>
<div class="pill win k" id="jam"><div class="ic" id="jamIc">☀️</div><div><b>Danau Toba <span class="cuaca" id="cuacaIc"></span></b><small id="jamTx">06.00 · Pagi</small><div class="jam" id="jamBar"><span></span><span></span><span></span><span></span></div><small id="zonaTx">📍</small></div></div>
<div class="kanan">
  <div class="rbtn win k" id="bMesin">🔊<i>Mesin</i></div>
  <div class="rbtn win k" id="bTas">🎒<i>Tas</i></div>
  <div class="rbtn win k" id="bBuku">📖<em id="jumlah">0/14</em><i>Buku Ikan</i></div>
</div>
<div class="bubble hilang k" id="bubble"><div class="av win"><img src="${AYAH_IMG}" alt=""></div><div class="tx win"><b>Ayah</b><span id="bubTx"></span></div></div>
<div class="stick sembunyi" id="stick"><div></div></div>
<div class="petunjukStik sembunyi" id="petStik">👆 Geser di sini untuk menjalankan perahu</div>
<div class="rbtn win k umpanBtn" id="bUmpan">🟤<i>Umpan</i></div>
<div class="big k" id="bAksi"><span>🎣</span>Lempar!</div>
<div class="hold k sembunyi" id="bTahan"><span>✊</span>Tahan</div>
<div id="duelUI" class="sembunyi">
  <div class="ten"><div class="t" id="duelTx">Strike!</div><div class="m"><div class="n" id="muka">😊</div><em style="left:12px">😊</em><em style="right:12px">😱</em></div></div>
  <div class="fishbar win">🐟 Tarik ke perahu <div class="b"><div id="tarikBar"></div></div></div>
</div>
<div id="toast"></div>
<div id="layar"></div>`;
const $ = (id) => document.getElementById(id);
const tap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); mulaiSuara(); fn(e); });

// zona: label melayang
const zonaEl = {};
for (const zn of D.ZONA) {
  const d = document.createElement('div'); d.className = 'zone win'; $('zonaL').appendChild(d); zonaEl[zn.id] = d;
}
const POS_LABEL = { tengah: [14, 2, 6] };
function isiZona() {
  for (const zn of D.ZONA) {
    const ikan = D.TOBA.filter(f => f.zona.includes(zn.id) && (!f.kunci || S.dongeng));
    const chip = ikan.map(f => S.tangkap[f.k] ? '<span class="ok">🐟</span>' : `<span class="${f.bin >= 4 ? 'r' : ''}">?</span>`).join('');
    zonaEl[zn.id].innerHTML = `${zn.ic} ${zn.nama}<span class="q">${chip}</span>`;
    zonaEl[zn.id].dataset.kunci = zn.kunci && !S.dongeng ? 1 : '';
  }
}
const _v = new THREE.Vector3();
function aturZona() {
  const tampil = G.mode !== 'judul' && G.mode !== 'duel';
  for (const zn of D.ZONA) {
    const el = zonaEl[zn.id];
    const [x, y, z] = POS_LABEL[zn.id] || [zn.x, zn.id === 'batu' ? 6 : zn.id === 'sawah' ? 5 : 3.2, zn.z];
    const jauh = Math.hypot(x - G.kapal.x, z - G.kapal.z);
    _v.set(x, y, z).project(cam);
    const ok = tampil && !el.dataset.kunci && _v.z < 1 && jauh < 70 && Math.abs(_v.x) < 1.1 && _v.y < 1;
    el.style.display = ok ? '' : 'none';
    if (!ok) continue;
    const sx = (_v.x + 1) / 2 * innerWidth, sy = (1 - _v.y) / 2 * innerHeight;
    if ((sy < 130 && sx > innerWidth - 360) || (sy < 230 && sx < 640 && G.pesan.length) || (sy < 130 && sx < 330)) { el.style.display = 'none'; continue; }
    el.style.left = sx.toFixed(0) + 'px'; el.style.top = sy.toFixed(0) + 'px';
    el.style.opacity = jauh < 12 && G.zonaKini === zn.id ? .55 : 1;
    el.classList.toggle('di', G.zonaKini === zn.id);
  }
}

// ---------- pesan Ayah ----------
function ayah(teks, lama) {
  if (G.pesan.length && G.pesan[G.pesan.length - 1].teks === teks) return;
  G.pesan.push({ teks, lama: lama || Math.max(3.5, teks.length / 14) });
  if (G.pesan.length === 1) tampilPesan();
}
function tampilPesan() {
  const p = G.pesan[0];
  if (!p) { $('bubble').classList.add('hilang'); return; }
  $('bubTx').textContent = p.teks; $('bubble').classList.remove('hilang'); G.pesanT = p.lama;
}
function lewatPesan() { G.pesan.shift(); tampilPesan(); }
tap($('bubble'), lewatPesan);
function toast(teks, lama = 1.3) {
  const t = $('toast'); t.innerHTML = `<div class="toast">${teks}</div>`;
  clearTimeout(toast.h); toast.h = setTimeout(() => t.innerHTML = '', lama * 1000);
}

// ---------- tombol ----------
function aturTombol() {
  const m = G.mode;
  const aksi = $('bAksi');
  aksi.classList.toggle('sembunyi', !['jelajah', 'tunggu', 'gigit', 'lempar'].includes(m));
  aksi.className = 'big k' + (m === 'tunggu' || m === 'lempar' ? ' biru' : m === 'gigit' ? ' sentak' : '') + (['jelajah', 'tunggu', 'gigit', 'lempar'].includes(m) ? '' : ' sembunyi');
  aksi.innerHTML = m === 'jelajah' ? '<span>🎣</span>Lempar!' : m === 'gigit' ? '<span>❗</span>Sentak!' : '<span>🔄</span>Gulung';
  $('bTahan').classList.toggle('sembunyi', m !== 'duel');
  $('duelUI').classList.toggle('sembunyi', m !== 'duel');
  $('bUmpan').classList.toggle('sembunyi', m !== 'jelajah');
  $('bUmpan').innerHTML = `${D.umpanById[S.umpan].ic}<i>${D.umpanById[S.umpan].nama}</i>`;
  $('bMesin').innerHTML = S.mesin ? '🔊<i>Mesin</i>' : '🛶<i>Dayung</i>';
  $('bMesin').classList.toggle('mati', !S.mesin);
  $('jumlah').textContent = `${Object.keys(S.tangkap).length}/14`;
  const main = m !== 'judul';
  for (const id of ['jam', 'bMesin', 'bTas', 'bBuku']) $(id).classList.toggle('sembunyi', !main);
  $('petStik').classList.toggle('sembunyi', !(m === 'jelajah' && !G.pernahGerak));
}
tap($('bAksi'), () => {
  if (G.ff) return;
  if (G.mode === 'jelajah') lempar();
  else if (G.mode === 'tunggu' || G.mode === 'lempar') { if (G.ikan && G.ikan.colek > 0 && G.ikan.colek < 9) ayah('Belum! Tunggu sampai pelampungnya tenggelam.'); gulung(); }
  else if (G.mode === 'gigit') mulaiDuel();
});
tap($('bTahan'), () => { G.tahan = true; $('bTahan').classList.add('tekan'); });
addEventListener('pointerup', (e) => { if (G.joy.id === e.pointerId) lepasJoy(); G.tahan = false; $('bTahan').classList.remove('tekan'); });
addEventListener('pointercancel', (e) => { if (G.joy.id === e.pointerId) lepasJoy(); G.tahan = false; $('bTahan').classList.remove('tekan'); });
tap($('bMesin'), () => {
  if (G.mode !== 'jelajah' && G.mode !== 'tunggu') return;
  S.mesin = !S.mesin; sfx.klik(); aturTombol(); simpan();
  ayah(S.mesin ? 'Mesin menyala. Perahu jadi cepat, tapi berisik!' : 'Mesin mati. Ayah mendayung pelan-pelan… sstt, ikan tidak kaget.');
});
tap($('bTas'), () => { if (G.mode === 'jelajah' || G.mode === 'tunggu') bukaTas(); });
tap($('bUmpan'), () => bukaTas());
tap($('bBuku'), () => { if (!['duel', 'gigit'].includes(G.mode)) bukaBuku(); });
tap($('jam'), () => { if (G.mode === 'jelajah') bukaTunggu(); });

// ---------- analog stik melayang ----------
addEventListener('pointerdown', (e) => {
  mulaiSuara();
  if (G.mode !== 'jelajah' || G.jeda || G.ff || G.joy.on) return;
  if (e.target.closest && e.target.closest('.k, .layar')) return;
  if (e.clientX > innerWidth * .6) return;
  Object.assign(G.joy, { on: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
  const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.remove('sembunyi');
  s.firstElementChild.style.transform = '';
});
addEventListener('pointermove', (e) => {
  if (!G.joy.on || e.pointerId !== G.joy.id) return;
  let dx = e.clientX - G.joy.x0, dy = e.clientY - G.joy.y0; const d = Math.hypot(dx, dy), R = 70;
  if (d > R) { dx *= R / d; dy *= R / d; }
  G.joy.x = dx / R; G.joy.y = dy / R;
  $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
function lepasJoy() { G.joy.on = false; G.joy.id = null; G.joy.x = G.joy.y = 0; $('stick').classList.add('sembunyi'); }
// papan ketik (uji di komputer)
const tombol = {};
addEventListener('keydown', (e) => { tombol[e.key] = true; if (e.key === ' ') { if (G.mode === 'duel') G.tahan = true; else $('bAksi').dispatchEvent(new PointerEvent('pointerdown')); } });
addEventListener('keyup', (e) => { tombol[e.key] = false; if (e.key === ' ') G.tahan = false; });

// ---------- gerak perahu ----------
const RINTANG = [{ x: 9, z: -30.5, r: 6.5 }, { x: -22, z: -41, r: 2.6 }];
function gerakPerahu(dt) {
  const K = G.kapal;
  let jx = G.joy.x, jy = G.joy.y;
  if (tombol.ArrowLeft) jx = -1; if (tombol.ArrowRight) jx = 1; if (tombol.ArrowUp) jy = -1; if (tombol.ArrowDown) jy = 1;
  const aktif = G.mode === 'jelajah' && !G.jeda && !G.ff;
  if (!aktif) { jx = jy = 0; }
  if (Math.hypot(jx, jy) > .2 && !G.pernahGerak) { G.pernahGerak = true; aturTombol(); }
  const maks = S.mesin ? 11 : 5;
  const k = 1 - Math.exp(-dt * 1.6);
  K.vx += (jx * maks - K.vx) * k; K.vz += (jy * maks - K.vz) * k;
  const laju = Math.hypot(K.vx, K.vz);
  if (laju > .4) {
    const tuju = Math.atan2(-K.vz, K.vx);
    let d = tuju - K.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
    K.ang += d * Math.min(1, dt * 3);
  }
  let nx = K.x + K.vx * dt, nz = K.z + K.vz * dt;
  for (const l of W.LAND) {
    const rx = l.rx + 3, rz = l.rz + 3, ex = (nx - l.x) / rx, ez = (nz - l.z) / rz, d = Math.hypot(ex, ez);
    if (d < 1) { nx = l.x + ex / d * rx; nz = l.z + ez / d * rz; }
  }
  for (const r of RINTANG) { const dx = nx - r.x, dz = nz - r.z, d = Math.hypot(dx, dz); if (d < r.r) { nx = r.x + dx / d * r.r; nz = r.z + dz / d * r.r; } }
  K.x = THREE.MathUtils.clamp(nx, -95, 100); K.z = THREE.MathUtils.clamp(nz, -78, 46);
  boat.position.set(K.x, Math.sin(G.t * 1.7) * .06, K.z);
  boat.rotation.set(Math.sin(G.t * 1.3) * .025, K.ang, Math.sin(G.t * 1.1) * .03 - Math.min(laju, 10) * .004);
  // mesin & dayung
  const motor = boat.userData.motor;
  dengungMesin(S.mesin && G.mode !== 'judul', laju / 11);
  if (S.mesin && laju > 2) { G.ombakT = (G.ombakT || 0) - dt; if (G.ombakT < 0) { G.ombakT = .12; const b = new THREE.Vector3(-3.6, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), K.ang).add(boat.position); W.cipratan(b, 2, .5); if (Math.random() < .3) W.riakSekali(b, .7); } }
  motor.rotation.z = S.mesin ? Math.sin(G.t * 40) * .02 : 0;
  const dy = W.ayah.userData.dayung; dy.visible = !S.mesin;
  if (!S.mesin && laju > .5) { dy.rotation.x = .2 + Math.sin(G.t * 4) * .5; dy.rotation.z = -1.1 + Math.cos(G.t * 4) * .15; } else { dy.rotation.x += (.2 - dy.rotation.x) * k; }
  const zn = D.zonaDi(K.x, K.z);
  if (zn.id !== G.zonaKini && G.mode === 'jelajah') { G.zonaKini = zn.id; masukZona(zn); }
}
const SAPA_ZONA = {
  keramba: 'Ini keramba apung, tempat orang memelihara ikan. Banyak ikan berkumpul di sini!',
  eceng: 'Eceng gondok! Ikan suka berteduh di bawah daunnya yang bulat.',
  dermaga: 'Dermaga batu. Ikan kecil suka sembunyi di sela-sela batu.',
  pasir: 'Tepi pasir yang dangkal. Airnya hangat kena matahari.',
  muara: 'Muara sungai: air sungai yang dingin masuk ke danau. Ikan langka suka di sini!',
  sawah: 'Pinggir sawah. Airnya keruh, tempat ikan berkumis dan belut.',
  batu: 'Itu Batu Gantung! Lihat batu yang menggantung di tebing itu.',
  tengah: 'Tengah danau. Airnya dalam dan luas sekali.',
};
function masukZona(zn) {
  $('zonaTx').textContent = `📍 ${zn.nama}`;
  if (zn.kunci && !S.dongeng) return;
  if (!S.zonaKenal[zn.id]) { S.zonaKenal[zn.id] = 1; ayah(SAPA_ZONA[zn.id]); simpan(); }
}

// ---------- melempar & menunggu ----------
const fwd = () => new THREE.Vector3(Math.cos(G.kapal.ang), 0, -Math.sin(G.kapal.ang));
function lempar() {
  const f = fwd(); let jarak = 7.5;
  const tgt = new THREE.Vector3(G.kapal.x, 0, G.kapal.z).addScaledVector(f, jarak);
  for (let i = 0; i < 6; i++) { // jangan jatuh di darat
    let darat = W.LAND.some(l => Math.hypot((tgt.x - l.x) / (l.rx + .5), (tgt.z - l.z) / (l.rz + .5)) < 1);
    if (!darat) break; jarak -= 1; tgt.set(G.kapal.x, 0, G.kapal.z).addScaledVector(f, jarak);
  }
  G.kapal.vx = G.kapal.vz = 0; lepasJoy();
  G.mode = 'lempar'; G.lempar = { t: 0, dari: W.ujungJoran(), ke: tgt };
  sfx.lempar(); aturTombol();
}
function pilihIkan(st, riak) {
  const boleh = f => !f.kunci || S.dongeng;
  const cocok = D.TOBA.filter(f => boleh(f) && D.syarat(f, st).every(s => s.ok || s.label === 'Senar'));
  const BOBOT = [0, 4, 3, 3, 3, 3, 6];
  const acak = (L) => { const w = L.map(f => BOBOT[f.bin] * (S.tangkap[f.k] ? 1 : 2.5)); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i]; } return L[0]; };
  if (cocok.length) return acak(cocok);
  const umum = D.TOBA.filter(f => f.bin === 1 && f.zona.includes(st.zona));
  if (umum.length && Math.random() < (riak ? .6 : .4)) return acak(umum);
  return null;
}
// petunjuk "hampir": ikan di zona ini yang kurang satu syarat
function petunjukHampir(st, f0) {
  const L = D.TOBA.filter(f => f.zona.includes(st.zona) && (!f.kunci || S.dongeng) && f !== f0)
    .sort((a, b) => (S.tangkap[a.k] ? 1 : 0) - (S.tangkap[b.k] ? 1 : 0) || b.bin - a.bin);
  for (const f of L) {
    const kurang = D.syarat(f, st).filter(s => !s.ok && s.label !== 'Senar');
    if (kurang.length !== 1) continue;
    const s = kurang[0];
    if (f0 && f.bin < 3) continue;
    if (s.label === 'Waktu') return `Hmm… ada ikan di sini yang suka umpan ini, tapi ia baru keluar waktu ${s.nilai.replace(/[^\wA-Za-z /]/g, '').trim()}. Ketuk jam untuk menunggu!`;
    if (s.label === 'Umpan') return `Ada ikan di sini yang sedang lapar… tapi ia mau ${s.nilai}. Ganti umpan di 🎒 Tas!`;
    if (s.label === 'Cuaca' && f.cuaca === 'hujan') return 'Ada ikan di sini yang hanya keluar kalau hujan turun…';
    if (s.label === 'Cuaca') return 'Ada ikan langka yang keluar pagi hari, setelah hujan reda…';
    if (s.label === 'Perahu') return 'Ada bayangan besar kabur! Sepertinya takut suara mesin. Matikan mesin, pakai dayung!';
    if (s.label === 'Bulan') return 'Kata dongeng, ikan istimewa muncul waktu bulan purnama…';
  }
  return null;
}
function mendarat() {
  const p = G.lempar.ke;
  W.pelampung.position.set(p.x, .25, p.z); W.pelampung.visible = true;
  W.cipratan(p, 10, .6); W.riakSekali(p, 1); sfx.plung();
  const st = keadaan(p.x, p.z);
  if (st.zona === 'tengah') st.zona = D.zonaDi(G.kapal.x, G.kapal.z).id;
  const riak = W.riakSpot.find(s => s.g.visible && s.g.position.distanceTo(p) < 4);
  const f = pilihIkan(st, riak);
  G.mode = 'tunggu'; G.st = st;
  $('zonaTx').textContent = `📍 ${D.ZONA.find(z => z.id === st.zona).nama}`;
  G.ikan = f ? { f, tunggu: riak ? 1.2 + Math.random() : 2.5 + Math.random() * 3, colek: 0 } : null;
  G.tungguT = 0; G.hintDone = false;
  if (riak) { riak.g.visible = false; riak.habis = G.t; }
  const h = petunjukHampir(st, f);
  G.hintNanti = h && (!f || f.bin === 1) && G.t > G.jedaHint ? h : null;
  if (!S.intro2) { S.intro2 = 1; ayah('Sekarang tunggu… lihat pelampung merah itu. Kalau tenggelam, tekan Sentak!'); }
  aturTombol();
}
function gulung() {
  W.pelampung.visible = false; W.tali.visible = false; G.ikan = null;
  G.mode = 'jelajah'; aturTombol();
}
function langkahPancing(dt) {
  if (G.mode === 'lempar') {
    const L = G.lempar; L.t += dt / .7;
    W.joran.userData.tekuk(Math.sin(Math.min(L.t, 1) * Math.PI) * -.6);
    const t = Math.min(L.t, 1), p = L.dari.clone().lerp(L.ke, t); p.y = THREE.MathUtils.lerp(L.dari.y, .25, t) + Math.sin(t * Math.PI) * 3;
    W.pelampung.visible = true; W.pelampung.position.copy(p); W.aturTali(p, .2);
    if (L.t >= 1) mendarat();
    return;
  }
  if (G.mode === 'tunggu' || G.mode === 'gigit') {
    G.tungguT += dt;
    const pl = W.pelampung, base = new THREE.Vector3(G.lempar.ke.x, .25, G.lempar.ke.z);
    let dip = Math.sin(G.t * 2.2) * .04;
    const I = G.ikan;
    if (I && G.mode === 'tunggu') {
      const tt = G.tungguT - I.tunggu;
      if (tt > 0) {
        const c = Math.floor(tt / .6);
        if (c > I.colek && c <= 2) { I.colek = c; sfx.colek(); W.riakSekali(base, .5); }
        if (tt % .6 < .2 && c < 2) dip -= .18;
        if (tt > 1.8) { G.mode = 'gigit'; G.gigitT = 0; sfx.gigit(); W.cipratan(base, 12, .7); W.riakSekali(base, 1.4); toast('❗', .8); aturTombol(); }
      }
    }
    if (G.mode === 'gigit') {
      G.gigitT += dt; dip = -.45 - Math.sin(G.t * 18) * .05;
      const batas = G.ikan.f.k === 'belut' ? 2.2 : 1.8;
      if (G.gigitT > batas) { sfx.lepas(); ayah('Yah, ikannya lepas! Kalau pelampung tenggelam, cepat tekan Sentak.'); gulung(); return; }
    }
    if (!I && G.tungguT > 9 && !G.hintDone) {
      G.hintDone = true; G.jedaHint = G.t + 15;
      ayah(G.hintNanti || 'Sepi sekali di sini… Coba tempat lain, atau lihat petunjuk di 📖 Buku Ikan!');
    }
    if (I && G.hintNanti && G.tungguT > 1 && !G.hintDone) { G.hintDone = true; G.jedaHint = G.t + 20; if (Math.random() < .6) ayah(G.hintNanti); }
    pl.position.set(base.x, base.y + dip, base.z);
    W.aturTali(pl.position, .5);
    W.joran.userData.tekuk(G.mode === 'gigit' ? .5 : .05);
  }
}

// ---------- duel ----------
function mulaiDuel() {
  const f = G.ikan.f;
  G.mode = 'duel';
  G.duel = { f, tarik: 8, tegang: 0, merah: 0, lawan: 0, lawanCd: 1.5, pos: new THREE.Vector3(G.lempar.ke.x, 0, G.lempar.ke.z), lompat: -1, kuning: false, putus: f.k === 'jurung' && !S.senar };
  W.pelampung.visible = false;
  const cm = Math.round(f.cm[0] + Math.pow(Math.random(), 1.6) * (f.cm[1] - f.cm[0]));
  G.duel.cm = cm; W.siapkanIkan(f.k, cm);
  $('duelTx').textContent = 'Strike! Tahan untuk menarik!';
  sfx.percik(); toast('Strike! 🎣', 1);
  if (!S.introDuel) { S.introDuel = 1; ayah('Tahan tombol hijau untuk menggulung. Kalau wajahnya kuning, lepas sebentar!'); }
  aturTombol();
}
function langkahDuel(dt) {
  const d = G.duel, f = d.f;
  const melawan = d.lawan > 0;
  if (G.tahan) {
    d.tarik += (20 - 10 * f.kuat) * dt * (melawan ? .25 : 1);
    d.tegang += (24 + 38 * f.kuat) * dt * (melawan ? 2.4 : 1);
    G.gulungT = (G.gulungT || 0) - dt; if (G.gulungT < 0) { G.gulungT = .07; sfx.gulung(); }
  } else {
    d.tarik -= (2.5 + 4 * f.kuat) * dt * (melawan ? 2 : 1);
    d.tegang -= 48 * dt;
  }
  d.tarik = Math.max(0, d.tarik); d.tegang = THREE.MathUtils.clamp(d.tegang, 0, 100);
  d.lawanCd -= dt;
  if (d.lawan > 0) d.lawan -= dt;
  else if (d.lawanCd < 0 && Math.random() < f.lincah * dt * 1.2) { d.lawan = .9 + Math.random() * .6; d.lawanCd = 2.2; $('duelTx').textContent = 'Ikan melawan! Lepas dulu!'; W.cipratan(d.pos, 14, .9); sfx.percik(); if (Math.random() < .6) d.lompat = 0; }
  if (d.lawan <= 0 && d.lawanCd < 1.6) $('duelTx').textContent = d.tegang > 60 ? 'Hati-hati… lepas sebentar!' : 'Tahan untuk menarik!';
  if (d.tegang > 60 && !d.kuning) { d.kuning = true; if (!S.introKuning) { S.introKuning = 1; ayah('Kuning! Lepas tombolnya sebentar, biar ikannya capek.'); } }
  if (d.tegang > 85) d.merah += dt; else d.merah = Math.max(0, d.merah - dt * .7);
  if (d.putus && d.tarik > 55) return selesaiDuel('putus');
  if (d.merah > 1.3) return selesaiDuel('putus');
  if (d.tarik >= 100) return selesaiDuel('dapat');
  // posisi ikan di air
  const f0 = fwd(), kap = new THREE.Vector3(G.kapal.x, 0, G.kapal.z);
  const jarak = 7.5 - d.tarik / 100 * 4.5;
  const samping = new THREE.Vector3(-f0.z, 0, f0.x);
  const goy = Math.sin(G.t * (1.3 + f.lincah)) * (2.2 - d.tarik / 60) + (melawan ? Math.sin(G.t * 9) * .8 : 0);
  d.pos.copy(kap).addScaledVector(f0, jarak).addScaledVector(samping, goy);
  G.riakT = (G.riakT || 0) - dt; if (G.riakT < 0) { G.riakT = melawan ? .15 : .35; W.riakSekali(d.pos, .6 + f.kuat * .5); if (melawan) W.cipratan(d.pos, 3, .6); }
  // lompatan
  const ik = W.ikanMesh;
  if (d.lompat >= 0) {
    d.lompat += dt / 1;
    const k = d.lompat;
    ik.visible = true; ik.position.set(d.pos.x, .2 + Math.sin(Math.min(k, 1) * Math.PI) * 2.6, d.pos.z);
    ik.quaternion.copy(cam.quaternion); ik.rotateZ((.5 - k) * 1.4);
    if (k >= 1) { d.lompat = -1; ik.visible = false; W.cipratan(d.pos, 12, .8); sfx.percik(); }
  }
  const bi = W.bayangIkan; bi.visible = !ik.visible; bi.position.set(d.pos.x, .33, d.pos.z);
  const panjang = THREE.MathUtils.clamp(d.cm / 22, .9, 3.2); bi.scale.set(panjang, panjang * .38, 1);
  bi.rotation.z = Math.atan2(-(f0.z), f0.x) + Math.sin(G.t * 3) * .4;
  const tujuan = ik.visible ? ik.position : new THREE.Vector3(d.pos.x, .15, d.pos.z);
  W.aturTali(tujuan, Math.max(0, .9 - d.tegang / 80));
  W.joran.userData.tekuk(.25 + d.tegang / 100 * 1.3 + (melawan ? .2 : 0));
  // HUD
  $('muka').style.left = d.tegang + '%';
  $('muka').textContent = d.tegang > 85 ? '😱' : d.tegang > 60 ? '😮' : '😊';
  $('tarikBar').style.width = d.tarik + '%';
}
function selesaiDuel(hasil) {
  const d = G.duel; G.tahan = false; $('bTahan').classList.remove('tekan'); W.bayangIkan.visible = false;
  W.joran.userData.tekuk(0);
  if (hasil === 'putus') {
    sfx.putus(); W.tali.visible = false; W.ikanMesh.visible = false; toast('Tes! Senar putus…', 1.6);
    if (d.putus) ayah(S.senar ? 'Ikan ini kuat sekali!' : 'Ikan raksasa! Senar biasa tidak kuat. Kita butuh Senar Kuat… Ayah beri kalau kamu sudah kenal 6 jenis ikan.');
    else ayah('Senarnya putus karena terlalu tegang. Kalau wajahnya kuning, lepas tombolnya sebentar ya.');
    G.mode = 'jelajah'; G.ikan = null; aturTombol(); return;
  }
  // ikan diangkat ke perahu
  G.mode = 'angkat'; aturTombol(); sfx.tangkap();
  const ik = W.ikanMesh; ik.visible = true; G.angkatT = 0;
  W.cipratan(d.pos, 20, 1);
}
function langkahAngkat(dt) {
  const d = G.duel, ik = W.ikanMesh; G.angkatT += dt;
  const k = Math.min(G.angkatT / .9, 1);
  const kap = new THREE.Vector3(G.kapal.x, 2.5, G.kapal.z);
  ik.position.copy(d.pos).lerp(kap, k); ik.position.y = .3 + Math.sin(k * Math.PI) * 3 + k * 2;
  ik.quaternion.copy(cam.quaternion); ik.rotateZ(Math.sin(G.t * 12) * .25);
  W.aturTali(ik.position, 0);
  if (G.angkatT > 1.3) { ik.visible = false; W.tali.visible = false; kartuTangkap(d.f, d.cm); }
}

// ---------- layar: kartu tangkapan ----------
const layar = $('layar');
function tutupLayar() { layar.innerHTML = ''; G.jeda = false; }
const avAyah = `<div class="av"><img src="${AYAH_IMG}" alt=""></div>`;
const formatBerat = (g) => g < 1000 ? `${Math.max(10, Math.round(g / 10) * 10)} g` : `${(g / 1000).toFixed(1).replace('.', ',')} kg`;
function kartuTangkap(f, cm) {
  G.mode = 'kartu'; G.jeda = true; aturTombol();
  const I = IKAN[f.k], rec = S.tangkap[f.k];
  const baru = !rec, rekor = rec && cm > rec.max;
  const n = f.rombongan || 1;
  S.tangkap[f.k] = { n: (rec ? rec.n : 0) + n, max: Math.max(rec ? rec.max : 0, cm) };
  simpan(); isiZona();
  const berat = f.kg * 1e-2 * cm * cm * cm;
  const waktu = `${D.BAGIAN[bagian()].ic} ${D.BAGIAN[bagian()].nama}, ${D.ZONA.find(z => z.id === G.st.zona).nama}`;
  const ucap = f.legenda ? 'Ikan Mas Emas dari dongeng… sungguh ada! Kita lepaskan kembali ya. Ingat pesan dongengnya: selalu tepati janji.'
    : f.lindung ? `Wah, ${I.lokal}! Ayah saja jarang sekali melihatnya. Ikan ini hampir habis — kita foto, lalu kembalikan ke danau ya, Caka.`
      : (n > 1 ? `Wah, sekali tarik dapat ${n} ekor! ` : '') + (baru ? `Hebat, Caka! Ini ${I.nama} pertamamu. Baca keterangannya, yuk!` : rekor ? 'Wah, ini yang paling besar sejauh ini!' : ['Tarikanmu makin jago!', 'Bagus! Ayah bangga sama kamu.', 'Sudah tahu belum fakta yang ini?'][S.tangkap[f.k].n % 3]);
  const tombol = f.legenda ? `<div class="btn b3" data-a="lepas">✨ Lepaskan kembali</div>`
    : f.lindung ? `<div class="btn b1" data-a="lepas">📸 Foto, lalu 🌊 Lepaskan <small>Sahabat Air</small></div>`
      : `<div class="btn b1" data-a="simpan">🪣 Simpan di ember</div><div class="btn b2" data-a="lepas">🌊 Lepaskan <small>Sahabat Air</small></div>`;
  layar.innerHTML = `<div class="layar tangkap"><div class="card ${f.legenda ? 'legenda' : ''}">
    <div class="top"><div class="rays"></div><img class="ikan" src="${fotoIkan(f.k)}" alt="">
      ${baru ? '<div class="rekor">⭐ Tangkapan pertama!</div>' : rekor ? '<div class="rekor">🏆 Rekor baru!</div>' : ''}
      ${f.lindung ? '<div class="lindung">🌱 Ikan Langka</div>' : f.legenda ? '<div class="lindung leg">👑 Legenda</div>' : ''}
      <div class="stars">${D.BIN[f.bin]}<small>${D.BIN_NAMA[f.bin]}</small></div>
      <div class="ukur"><div>Panjang<b>${cm} cm</b></div><div>Berat<b>${formatBerat(berat)}</b></div>${n > 1 ? `<div>Jumlah<b>×${n}</b></div>` : ''}</div>
    </div>
    <div class="bot">
      <div><h2>${I.nama}</h2><div class="lat">${I.latin} · ${I.lokal}</div><div class="lok">📍 ${I.tempat}</div>
        <div class="tahu"><b>💡 Tahukah kamu?</b>${(D.FAKTA[f.k] || [I.fakta])[(S.tangkap[f.k].n - 1) % (D.FAKTA[f.k] || [I.fakta]).length]}</div>
        <div class="rows"><div><span>💧</span>${I.air}</div><div><span>🎣</span>Umpan: ${D.umpanById[S.umpan].ic} ${D.umpanById[S.umpan].nama}</div><div><span>🕐</span>${waktu}</div></div>
      </div>
      <div><div class="ayahbox">${avAyah}<div><b>Ayah:</b> "${ucap}"</div></div><div class="btns">${tombol}</div></div>
    </div></div></div>`;
  layar.querySelectorAll('[data-a]').forEach(b => tap(b, () => {
    if (b.dataset.a === 'lepas') { S.lepas++; sfx.lepas(); } else sfx.klik();
    simpan(); tutupLayar(); G.mode = 'jelajah'; aturTombol(); cekHadiah();
  }));
}
function cekHadiah() {
  const n = jenisDitangkap();
  if (n >= D.SENAR_KUAT_SETELAH && !S.senar) {
    S.senar = true; simpan();
    return hadiah('🧵', 'Senar Kuat!', `Kamu sudah kenal ${n} jenis ikan. Ayah beri Senar Kuat — sekarang ikan besar seperti jurung tidak akan memutuskannya!`);
  }
  if (n >= D.DONGENG_SETELAH && !S.dongeng) return dongeng();
  if (Object.keys(S.tangkap).length >= 14 && !S.tamat) { S.tamat = true; simpan(); return hadiah('🏆', 'Semua ikan Danau Toba!', 'Hebat, Caka! Kamu sudah bertemu 14 ikan Danau Toba, termasuk Ikan Mas Emas dari dongeng. Ayah bangga sekali!'); }
}
function hadiah(ic, judul, teks, lanjut) {
  G.jeda = true; sfx.hadiah();
  layar.innerHTML = `<div class="layar gelap hadiah"><div class="panel win"><div class="ic">${ic}</div><h2>${judul}</h2><p>${teks}</p><div class="btn b3" id="hOk" style="margin-top:20px">Oke 👍</div></div></div>`;
  tap($('hOk'), () => { tutupLayar(); if (lanjut) lanjut(); else cekHadiah(); });
}

// ---------- dongeng Danau Toba ----------
const DONGENG = [
  ['👨🏽🎣', 'Dahulu kala, ada seorang pemuda bernama Toba. Setiap hari ia memancing di sungai.'],
  [`<img src="${fotoIkan('masemas')}" style="height:220px">`, 'Suatu hari kailnya mendapat ikan mas berwarna emas. Ikan itu bisa berbicara, lalu berubah menjadi seorang putri yang cantik!'],
  ['👨🏽👩🏽👦🏽', 'Toba dan sang putri menikah dan punya anak bernama Samosir. Tapi Toba sudah berjanji: tidak boleh bercerita bahwa istrinya berasal dari ikan.'],
  ['⛈️🌊', 'Suatu hari Toba marah dan lupa janjinya. Langit gelap, hujan turun deras sekali… air menggenang menjadi danau yang luas: Danau Toba! Pulau di tengahnya diberi nama Samosir.'],
  [`<img src="img/tokoh/ayah.png" style="height:290px;filter:none">`, '"Pesannya: tepati janji, dan jangan berkata kasar saat marah ya, Caka. Kata orang, Ikan Mas Emas masih suka muncul dekat Batu Gantung waktu bulan purnama…"'],
];
function dongeng() {
  G.jeda = true; let i = 0;
  const hal = () => {
    const [g, t] = DONGENG[i];
    layar.innerHTML = `<div class="layar dongeng"><div class="hal"><div class="gbr">${g}</div><div class="teks win">${t}</div>
      <div class="titik">${DONGENG.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
      <div class="btn b3 lanjut" id="dLanjut">${i < DONGENG.length - 1 ? 'Lanjut ▶' : 'Oke 👍'}</div></div></div>`;
    tap($('dLanjut'), () => { sfx.halaman(); if (++i < DONGENG.length) hal(); else { S.dongeng = true; simpan(); isiZona(); hadiah('🍙', 'Nasi daun pisang', 'Ayah membawakan nasi yang dibungkus daun pisang. Umpan ini ada di 🎒 Tas. Batu Gantung sekarang muncul di danau!'); } });
  };
  sfx.halaman(); hal();
}

// ---------- Tas ----------
function bukaTas() {
  G.jeda = true; sfx.klik();
  const isi = () => {
    layar.innerHTML = `<div class="layar gelap tas"><div class="tutup" id="tTutup">✕</div><div class="panel win">
      <h2>🎒 Tas Pancing</h2><p>Pilih umpan. Tiap ikan suka umpan yang berbeda — lihat petunjuknya di 📖 Buku Ikan.</p>
      <div class="umpanGrid">${D.UMPAN.map(u => { const k = u.kunci && !S.dongeng; return `<div class="ub ${u.id === S.umpan ? 'on' : ''} ${k ? 'kunci' : ''}" data-u="${u.id}"><span>${k ? '🔒' : u.ic}</span><b>${k ? '???' : u.nama}</b></div>`; }).join('')}</div>
      <div class="alat"><div><span>🧵</span><div><b>${S.senar ? 'Senar Kuat' : 'Senar biasa'}</b><br>${S.senar ? 'Kuat untuk ikan besar!' : `Senar Kuat dari Ayah setelah kenal ${D.SENAR_KUAT_SETELAH} ikan (${Math.min(jenisDitangkap(), 6)}/${D.SENAR_KUAT_SETELAH})`}</div></div>
      <div><span>${S.mesin ? '🔊' : '🛶'}</span><div><b>${S.mesin ? 'Mesin menyala' : 'Mendayung'}</b><br>Ganti dengan tombol di kanan atas.</div></div></div>
    </div></div>`;
    tap($('tTutup'), () => { tutupLayar(); aturTombol(); });
    layar.querySelectorAll('[data-u]').forEach(b => tap(b, () => { const u = D.umpanById[b.dataset.u]; if (u.kunci && !S.dongeng) return; S.umpan = u.id; sfx.klik(); simpan(); isi(); }));
  };
  isi();
}

// ---------- Tunggu (lompat waktu) ----------
function bukaTunggu() {
  G.jeda = true; sfx.klik();
  const P = [['subuh', 4], ['pagi', 6], ['siang', 10], ['sore', 15], ['malam', 18]];
  layar.innerHTML = `<div class="layar gelap tunggu"><div class="tutup" id="wTutup">✕</div><div class="panel win">
    <h2>🕐 Tunggu sampai…</h2><p>Sekarang hari ke-${S.hari}, jam ${hh(S.jam)} (${D.BAGIAN[bagian()].nama}). Ada ikan yang hanya keluar di waktu tertentu.</p>
    <div class="pilih umpanGrid">${P.map(([b, h]) => `<div class="ub" data-h="${h}"><span>${D.BAGIAN[b].ic}</span><b>${D.BAGIAN[b].nama}</b><br><small>${String(h).padStart(2, '0')}.00</small></div>`).join('')}</div>
  </div></div>`;
  tap($('wTutup'), tutupLayar);
  layar.querySelectorAll('[data-h]').forEach(b => tap(b, () => {
    const h = +b.dataset.h; let sisa = h - S.jam; if (sisa <= .05) sisa += 24;
    tutupLayar(); G.ff = { sisa }; sfx.klik(); toast('⏩', sisa / 10 + .3);
  }));
}

// ---------- Buku Ikan ----------
function bukaBuku(pilih) {
  G.jeda = true; sfx.halaman();
  const st = keadaan(G.kapal.x, G.kapal.z);
  let sel = pilih || D.TOBA.find(f => !S.tangkap[f.k] && (!f.kunci || S.dongeng))?.k || 'nila';
  const isi = () => {
    const cells = D.TOBA.map(f => {
      const ok = S.tangkap[f.k], k = f.k;
      return `<div class="cell ${k === sel ? 'sel' : ''} ${ok ? '' : 'lock'}" data-k="${k}" style="${ok ? '' : `background:${D.BIN_WARNA[f.bin]}`}">
        <img class="ikan ${ok ? '' : 'siluet'}" src="${fotoIkan(k)}" alt=""><b>${ok ? IKAN[k].nama : (f.bin === 6 ? '👑 ???' : '???')}</b>
        <i style="color:${f.bin >= 4 ? '#c0541a' : '#7a6a50'}">${D.BIN[f.bin]}</i>${ok ? '<span class="st">✔</span>' : ''}</div>`;
    }).join('');
    const f = D.tobaByK[sel], I = IKAN[sel], ok = S.tangkap[sel], kunci = f.kunci && !S.dongeng;
    const sy = kunci ? '' : `<div class="syarat">${D.syarat(f, st).map(s => `<div class="${s.ok ? 'ok' : ''}"><b>${s.label}</b>${s.nilai}<em>${s.ok ? '✔' : '✘'}</em></div>`).join('')}</div>`;
    const det = ok ? `
      <h3>${I.nama} <small style="font-size:18px;color:#c0541a">${D.BIN[f.bin]}</small></h3><div style="color:#6a6a6a;font-size:15px;font-style:italic">${I.latin} · ${I.lokal}</div>
      <div class="big2"><img class="ikan" src="${fotoIkan(sel)}" alt=""></div>
      <div class="info"><div><b>Ditangkap</b>${ok.n} ekor</div><div><b>Terbesar</b>${ok.max} cm</div><div><b>Status</b>${f.lindung ? '🌱 Langka, lepaskan' : f.legenda ? '👑 Legenda' : I.asing ? '🌍 Ikan pendatang' : '🏞️ Ikan asli'}</div><div><b>Panjang</b>${I.panjang}</div></div>
      <div class="fakta"><b>💡 Tahukah kamu?</b><ul>${(D.FAKTA[sel] || [I.fakta]).map(t => `<li>${t}</li>`).join('')}</ul></div>${sy}`
      : `<h3>??? <small style="font-size:18px;color:#c0541a">${D.BIN[f.bin]} ${D.BIN_NAMA[f.bin]}</small></h3><div style="color:#6a6a6a;font-size:15px">Belum pernah ditangkap</div>
      <div class="big2"><img class="ikan siluet" src="${fotoIkan(sel)}" alt=""><div class="tanya">?</div></div>
      <div class="ayahbox">${avAyah}<div><b>Ayah:</b> "${kunci ? `Ayah punya dongeng tentang ikan ini… Ayah ceritakan kalau kamu sudah kenal ${D.DONGENG_SETELAH} ikan (${jenisDitangkap()}/${D.DONGENG_SETELAH}).` : f.hint}"</div></div>
      ${sy}${!kunci && f.senar && !S.senar ? '<div class="fakta">💪 Tarikannya sangat kuat — perlu <b>Senar Kuat</b> dari Ayah.</div>' : ''}`;
    layar.innerHTML = `<div class="layar buku"><div class="tutup" id="kTutup">✕</div><div class="pages">
      <div><div class="tabs"><div class="on">🏞️ Danau Toba · ${Object.keys(S.tangkap).length}/14</div><div>🔒 Sungai Musi</div><div>🔒 Laut</div></div>
        <div class="grid">${cells}</div>
        <div class="legend">${[1, 2, 3, 4, 5, 6].map(i => `<span style="background:${D.BIN_WARNA[i]}">${D.BIN[i]} ${D.BIN_NAMA[i]}</span>`).join('')}</div>
        <div style="margin-top:10px;font-size:14px;color:#6a5a40;font-weight:800">✔ = cocok dengan keadaanmu sekarang · ✘ = belum. 🌊 Sahabat Air: ${S.lepas} ikan dilepas</div></div>
      <div class="det">${det}</div></div></div>`;
    tap($('kTutup'), () => { tutupLayar(); aturTombol(); });
    layar.querySelectorAll('[data-k]').forEach(c => tap(c, () => { sel = c.dataset.k; sfx.klik(); isi(); }));
  };
  isi();
}

// ---------- layar judul ----------
function judul() {
  G.mode = 'judul'; G.jeda = true; aturTombol();
  boat.visible = false;
  const hook = `<path d="M0,0 v54 a20,20 0 1 1 -40,0" stroke="#5a6a78" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-40,54 l-9,-16 l15,3z" fill="#5a6a78"/>`;
  layar.innerHTML = `<div class="layar judul">
    <div class="logo"><svg viewBox="0 0 720 300">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ff9a2a"/></linearGradient></defs>
      <path d="M470,6 Q580,-6 600,30" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="6 6"/><g transform="translate(600,30)">${hook}</g>
      <text x="360" y="150" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="140" fill="url(#lg)" stroke="#7a3000" stroke-width="14" paint-order="stroke" letter-spacing="4">Caka</text>
      <text x="360" y="240" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="70" fill="#fff" stroke="#16445e" stroke-width="12" paint-order="stroke">dan Kailnya</text>
    </svg></div>
    <img class="ikanlompat" src="${fotoIkan('masemas')}" alt="">
    <img class="tokoh2d" src="img/tokoh/ayah.png" style="right:2%;height:74vh" alt="">
    <img class="tokoh2d" src="img/tokoh/caka.png" style="right:18%;height:61vh" alt="">
    <div class="mulai" id="jMulai">▶ ${S.intro ? 'Lanjut' : 'Main'}</div>
    <div class="suara win" id="jSuara">${S.muted ? '🔇' : '🔊'}</div>
    <div class="ver">versi ${D.VERSION}</div>
  </div>`;
  tap($('jSuara'), () => { S.muted = !S.muted; setMute(S.muted); simpan(); $('jSuara').textContent = S.muted ? '🔇' : '🔊'; });
  tap($('jMulai'), () => { sfx.klik(); mulaiMain(); });
}
function mulaiMain() {
  tutupLayar(); boat.visible = true;
  G.mode = 'jelajah'; G.jeda = false; G.zonaKini = null; isiZona(); aturTombol();
  if (!S.intro) {
    S.intro = true; simpan();
    ayah('Selamat pagi, Caka! Hari ini kita memancing di Danau Toba.');
    ayah('Geser jarimu di sisi kiri layar untuk menjalankan perahu.');
    ayah('Ayo ke keramba apung di depan itu, lalu tekan 🎣 Lempar! Ikan nila suka pelet.');
  } else ayah(`Ayo lanjut memancing! Kamu sudah kenal ${Object.keys(S.tangkap).length} dari 14 ikan Danau Toba.`);
}

// ---------- jam & cuaca ----------
let bagLama = bagian();
function majukanWaktu(dt) {
  let jam = 0;
  if (G.ff) { jam = Math.min(G.ff.sisa, dt * 10); G.ff.sisa -= jam; if (G.ff.sisa <= 0) { G.ff = null; } }
  else if (!G.jeda && G.mode !== 'judul' && G.mode !== 'kartu' && G.mode !== 'angkat') jam = dt / D.DETIK_PER_JAM;
  if (!jam) return;
  S.jam += jam;
  if (S.jam >= 24) { S.jam -= 24; S.hari++; }
  const b = bagian();
  if (b !== bagLama) { bagLama = b; gantiBagian(b); }
}
function gantiBagian(b) {
  const cu = D.cuaca(S.hari, S.jam);
  if (b === 'pagi') ayah(cu.setelah ? `Hari ke-${S.hari}. Hujan baru reda… udara segar sekali! Lihat, ada pelangi!` : cu.nanti ? `Hari ke-${S.hari}. Ayah lihat awan gelap di gunung. Sore nanti sepertinya hujan.` : `Selamat pagi! Hari ke-${S.hari}. Langit cerah!`);
  if (b === 'siang') ayah('Sudah siang. Matahari tinggi, ikan-ikan kecil suka berenang dekat permukaan.');
  if (b === 'sore') ayah(cu.hujan ? 'Hujan turun! Ikan betok suka keluar waktu hujan.' : 'Sudah sore. Sebentar lagi matahari terbenam.');
  if (b === 'malam') ayah(D.purnama(S.hari, S.jam) ? 'Malam tiba… lihat, bulan purnama! Bulat dan terang sekali.' : 'Malam tiba. Ikan berkumis dan belut mulai keluar mencari makan.');
  if (b === 'subuh') ayah(cu.hujan ? 'Subuh… hujan turun rintik-rintik. Nanti pagi setelah hujan reda, ikan langka keluar!' : 'Sudah subuh. Langit mulai terang. Ikan jurung suka makan lumut waktu subuh.');
  simpan();
}
function aturJam() {
  const b = bagian(), cu = D.cuaca(S.hari, S.jam), pur = D.purnama(S.hari, S.jam);
  $('jamIc').textContent = b === 'malam' ? (pur ? '🌕' : '🌙') : D.BAGIAN[b].ic;
  $('jamTx').textContent = `🕐 ${hh(S.jam)} · ${D.BAGIAN[b].nama} · Hari ${S.hari}`;
  $('cuacaIc').textContent = cu.hujan ? '🌧️' : cu.setelah && b !== 'malam' ? '🌈' : '';
  const seg = b === 'subuh' || b === 'pagi' ? 0 : b === 'siang' ? 1 : b === 'sore' ? 2 : 3;
  [...$('jamBar').children].forEach((s, i) => s.classList.toggle('on', i <= seg));
}

// ---------- titik riak ikan ----------
function aturRiak(dt) {
  G.riakSpawn = (G.riakSpawn || 0) - dt;
  if (G.riakSpawn > 0) return;
  G.riakSpawn = 20;
  const zn = D.ZONA.filter(z => z.id !== 'tengah' && (!z.kunci || S.dongeng));
  W.riakSpot.forEach((s, i) => {
    if (s.g.visible && Math.random() < .5) return;
    const z = zn[(Math.random() * zn.length) | 0], a = Math.random() * Math.PI * 2, r = Math.random() * z.r * .6;
    let x = z.x + Math.cos(a) * r, zz = z.z + Math.sin(a) * r;
    if (W.LAND.some(l => Math.hypot((x - l.x) / (l.rx + 1), (zz - l.z) / (l.rz + 1)) < 1)) return;
    s.g.position.set(x, 0, zz); s.g.visible = true;
  });
}

// ---------- kamera ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function aturKamera(dt, segera) {
  const K = G.kapal; let px, pz, off;
  if (G.mode === 'judul') { camPos.set(0, 7, 22).add(new THREE.Vector3(K.x + 8, 0, K.z + 2)); camLook.set(K.x - 2, 6, K.z - 40); }
  else {
    if (['tunggu', 'gigit', 'duel', 'lempar', 'angkat'].includes(G.mode)) {
      const tgt = G.mode === 'duel' || G.mode === 'angkat' ? G.duel.pos : G.lempar.ke;
      px = (K.x + tgt.x) / 2; pz = (K.z + tgt.z) / 2;
      const f = fwd(); let sx = -f.z, sz = f.x; if (sz < 0) { sx = -sx; sz = -sz; }
      // dari samping perahu supaya wajah Caka & ikan terlihat
      camPos.set(px + sx * 11 + f.x * 3, 6, pz + sz * 11 + f.z * 3); camLook.set(px, 1.4, pz);
      const k0 = segera ? 1 : 1 - Math.exp(-dt * 2);
      cam.position.lerp(camPos, k0); cam.userData.look = (cam.userData.look || camLook.clone()).lerp(camLook, k0); cam.lookAt(cam.userData.look); return;
    } else { px = K.x; pz = K.z; off = [0, 10.5, 17]; }
    camPos.set(px + off[0], off[1], pz + off[2]); camLook.set(px, 1.5, pz - 4);
  }
  const k = segera ? 1 : 1 - Math.exp(-dt * 2.5);
  cam.position.lerp(camPos, k);
  cam.userData.look = (cam.userData.look || camLook.clone()).lerp(camLook, k);
  cam.lookAt(cam.userData.look);
}

// ---------- putaran utama ----------
let last = performance.now(), jamT = 0, simpanT = 0;
function pilihMusik() {
  if (G.mode === 'duel') return 'duel';
  const b = bagian();
  return b === 'malam' || b === 'subuh' ? 'malam' : 'danau';
}
function loop(now) {
  musik(pilihMusik());
  const dt = Math.min(.05, (now - last) / 1000); last = now; G.t += dt;
  majukanWaktu(dt);
  gerakPerahu(dt);
  if (!G.jeda) {
    if (G.mode === 'duel') langkahDuel(dt);
    else if (G.mode === 'angkat') langkahAngkat(dt);
    else langkahPancing(dt);
  }
  if (G.mode === 'jelajah') { W.joran.userData.tekuk(Math.sin(G.t * 2) * .03); W.tali.visible = false; }
  aturRiak(dt);
  const cu = D.cuaca(S.hari, S.jam);
  W.setWaktu(S.jam, { hujan: cu.hujan, setelah: cu.setelah, purnama: D.purnama(S.hari, S.jam) }, boat.position);
  W.update(dt, G.t);
  aturKamera(dt);
  if (G.pesan.length && !G.jeda) { G.pesanT -= dt; if (G.pesanT <= 0) lewatPesan(); }
  jamT -= dt; if (jamT < 0) { jamT = .25; aturJam(); }
  simpanT -= dt; if (simpanT < 0) { simpanT = 8; S.x = G.kapal.x; S.z = G.kapal.z; if (G.mode !== 'judul') simpan(); }
  aturZona();
  renderer.render(scene, cam);
  requestAnimationFrame(loop);
}

// ---------- mulai ----------
G.kapal.ang = Math.PI / 2;
boat.position.set(G.kapal.x, 0, G.kapal.z);
isiZona(); aturTombol(); aturJam();
judul();
aturKamera(0, true);
requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if (document.hidden) { simpan(); dengungMesin(false); } });

// ---------- untuk pengujian ----------
window.CK = {
  S, G, D, W, THREE,
  debug: {
    mulai: mulaiMain, jam(h) { S.jam = h; bagLama = bagian(); }, hari(n) { S.hari = n; },
    ke(x, z, ang) { G.kapal.x = x; G.kapal.z = z; if (ang != null) G.kapal.ang = ang; G.zonaKini = null; },
    umpan(u) { S.umpan = u; aturTombol(); }, mesin(on) { S.mesin = on; aturTombol(); },
    lempar, sentak: () => mulaiDuel(), kartu: (k, cm = 30) => { G.st = keadaan(G.kapal.x, G.kapal.z); kartuTangkap(D.tobaByK[k], cm); },
    buku: bukaBuku, tas: bukaTas, tunggu: bukaTunggu, dongeng, judul, tutup: tutupLayar,
    dapat(list) { for (const k of list) S.tangkap[k] = { n: 1, max: 20 }; isiZona(); aturTombol(); },
    reset() { localStorage.removeItem(KUNCI); location.reload(); },
  },
};
