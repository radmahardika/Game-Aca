// Efek suara WebAudio sederhana (tanpa narasi)
let ctx = null, master = null, muted = false, hum = null;
export function mulai() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : .9; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (mz.mau !== mz.nama) mulaiLagu();
}
export function setMute(m) { muted = m; if (master) master.gain.value = m ? 0 : .9; }
function nada(f, dur, { type = 'sine', vol = .18, ke = 0, tunda = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + tunda, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (ke) o.frequency.exponentialRampToValueAtTime(ke, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
}
function desis(dur, { vol = .2, f = 1200, q = .8, tunda = 0, ke = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + tunda, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b;
  const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (ke) fl.frequency.exponentialRampToValueAtTime(ke, t + dur); fl.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t);
}
export const sfx = {
  klik() { nada(660, .08, { type: 'triangle', vol: .12 }); },
  lempar() { desis(.45, { f: 2500, ke: 600, vol: .18, q: 1.5 }); },
  plung() { nada(420, .25, { ke: 140, vol: .22 }); desis(.25, { f: 900, vol: .15, tunda: .02 }); },
  colek() { nada(520, .07, { vol: .1 }); },
  gigit() { nada(300, .18, { ke: 90, vol: .25 }); desis(.4, { f: 700, vol: .25 }); nada(880, .12, { type: 'square', vol: .06, tunda: .05 }); },
  gulung() { nada(1400 + Math.random() * 200, .025, { type: 'square', vol: .035 }); },
  percik() { desis(.35, { f: 1100, vol: .22 }); },
  putus() { nada(900, .4, { type: 'sawtooth', ke: 120, vol: .12 }); },
  lepas() { nada(500, .2, { ke: 300, vol: .12 }); nada(380, .3, { ke: 200, vol: .12, tunda: .18 }); },
  tangkap() { [523, 659, 784, 1046].forEach((f, i) => nada(f, .35, { type: 'triangle', vol: .16, tunda: i * .1 })); nada(1318, .6, { type: 'triangle', vol: .12, tunda: .42 }); },
  hadiah() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => nada(f, .4, { type: 'triangle', vol: .14, tunda: i * .09 })); },
  halaman() { desis(.18, { f: 3000, vol: .08 }); },
};
// dengung mesin perahu
export function mesin(on, laju = 0) {
  if (!ctx) return;
  if (!hum) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 55; o2.frequency.value = 27.5; f.type = 'lowpass'; f.frequency.value = 300;
    g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start();
    hum = { o, o2, g };
  }
  const t = ctx.currentTime;
  hum.g.gain.setTargetAtTime(on ? .025 + laju * .035 : 0, t, .15);
  hum.o.frequency.setTargetAtTime(55 + laju * 30, t, .2); hum.o2.frequency.setTargetAtTime(27.5 + laju * 15, t, .2);
}

// ===== Musik latar (lagu buatan sendiri, dimainkan langsung dengan WebAudio) =====
// Not ditulis per ketukan 1/8: angka = urutan nada di tangga nada (5 = satu oktaf di atas), -1 = diam.
const _ = -1;
const LAGU = {
  // Siang di danau: petikan seperti hasapi, gendang kecil, gong lembut
  danau: { bpm: 96, akar: 293.66, skala: [0, 2, 4, 7, 9], alat: 'petik', vol: .1,
    mel: [0,_,1,2, 4,_,2,1, 2,_,_,1, 0,_,_,_,  2,_,4,5, 6,_,5,4, 5,_,4,2, 4,_,_,_,
          5,_,6,5, 4,_,2,4, 5,_,4,2, 1,_,_,_,  2,_,1,0, 1,_,2,4, 2,_,1,1, 0,_,_,_],
    bass: [0, 7, 5, 0, 5, 0, 7, 0], gendang: [1,0,0,1, 0,0,1,0], kocok: true, gong: true },
  // Malam: bunyi lonceng pelan, jangkrik
  malam: { bpm: 64, akar: 220, skala: [0, 2, 4, 7, 9], alat: 'lonceng', vol: .09,
    mel: [4,_,_,2, 1,_,_,_, 2,_,1,0, _,_,_,_,  0,_,1,2, 4,_,_,_, 2,_,_,_, _,_,_,_,
          5,_,_,4, 2,_,_,_, 4,_,2,1, _,_,_,_,  1,_,2,1, 0,_,_,_, _,_,_,_, _,_,_,_],
    bass: [0, 5, 9, 7, 0, 5, 7, 0], panjang: true, jangkrik: true, gong: true },
  // Duel: cepat dan bersemangat
  duel: { bpm: 150, akar: 329.63, skala: [0, 3, 5, 7, 10], alat: 'petik', vol: .085,
    mel: [0,0,2,0, 3,_,2,_, 0,0,2,3, 4,_,3,_,  5,_,4,3, 2,_,3,_, 2,0,_,0, 1,_,0,_],
    bass: [0, 0, 3, -2], denyut: true, gendang: [1,0,1,1, 1,0,1,0], tepuk: [0,0,1,0, 0,0,1,0] },
};
let mz = { nama: null, mau: null, g: null, step: 0, next: 0, timer: null };
const hz = (L, i, okt = 0) => { const s = L.skala, o = Math.floor(i / s.length); return L.akar * Math.pow(2, (s[((i % s.length) + s.length) % s.length] + 12 * (o + okt)) / 12); };
function bunyi(out, f, t, dur, { type = 'triangle', vol = .1, lp = 0, att = .008 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  let n = o; if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
}
let _derau = null;
function derau(out, t, dur, { vol = .05, f = 6000, type = 'highpass' } = {}) {
  if (!_derau) { const n = ctx.sampleRate; _derau = ctx.createBuffer(1, n, n); const d = _derau.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(); s.buffer = _derau; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
function mainkanStep(L, out, k, t) {
  const sp = 60 / L.bpm / 2, n = L.mel[k % L.mel.length], bar = Math.floor(k / 8), b8 = k % 8;
  if (n !== _) {
    const f = hz(L, n);
    if (L.alat === 'petik') { bunyi(out, f, t, .55, { vol: L.vol, lp: 2600 }); bunyi(out, f * 2, t, .12, { type: 'square', vol: L.vol * .12, lp: 3000 }); }
    else { bunyi(out, f, t, 2.2, { type: 'sine', vol: L.vol, att: .01 }); bunyi(out, f * 3.01, t, .6, { type: 'sine', vol: L.vol * .18 }); }
  }
  const r = L.akar / 2 * Math.pow(2, L.bass[bar % L.bass.length] / 12);
  if (L.panjang) { if (b8 === 0) bunyi(out, r / 2, t, sp * 8.5, { type: 'sine', vol: .11, att: .5 }); if (b8 === 4) bunyi(out, r * 1.5 / 2, t, sp * 4.5, { type: 'sine', vol: .05, att: .4 }); }
  else if (L.denyut) bunyi(out, b8 % 2 ? r : r / 2, t, sp * .9, { type: 'square', vol: .045, lp: 700 });
  else { if (b8 === 0) bunyi(out, r / 2, t, sp * 3.5, { vol: .13, lp: 900 }); if (b8 === 4) bunyi(out, r * 1.5 / 2, t, sp * 3.5, { vol: .1, lp: 900 }); }
  if (L.gong && b8 === 0 && bar % 4 === 0) bunyi(out, L.akar / 4, t, 3, { type: 'sine', vol: .09, att: .02 });
  if (L.gendang && L.gendang[b8]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(L.denyut ? 120 : 210, t); o.frequency.exponentialRampToValueAtTime(60, t + .15);
    g.gain.setValueAtTime(L.denyut ? .2 : .1, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g); g.connect(out); o.start(t); o.stop(t + .2); }
  if (L.tepuk && L.tepuk[b8]) derau(out, t, .12, { vol: .07, f: 1800, type: 'bandpass' });
  if (L.kocok && b8 % 2) derau(out, t, .05, { vol: .022 });
  if (L.jangkrik && b8 === 2 && bar % 2 === 1) for (let j = 0; j < 4; j++) bunyi(out, 4300, t + j * .06, .035, { type: 'square', vol: .006, att: .003 });
}
function jadwal() {
  if (!ctx || !mz.nama) return;
  const L = LAGU[mz.nama], sp = 60 / L.bpm / 2;
  while (mz.next < ctx.currentTime + .25) { mainkanStep(L, mz.g, mz.step, mz.next); mz.step++; mz.next += sp; }
}
function mulaiLagu() {
  const nama = mz.mau; if (!ctx || nama === mz.nama) return;
  const t = ctx.currentTime;
  if (mz.g) { const lama = mz.g; lama.gain.setTargetAtTime(0, t, .35); setTimeout(() => lama.disconnect(), 2500); }
  mz.nama = nama; mz.g = null;
  if (!nama) return;
  mz.g = ctx.createGain(); mz.g.gain.setValueAtTime(0, t); mz.g.gain.linearRampToValueAtTime(.55, t + 1.2); mz.g.connect(master);
  mz.step = 0; mz.next = t + .15;
  if (!mz.timer) mz.timer = setInterval(jadwal, 60);
}
// nama: 'danau' | 'malam' | 'duel' | null (diam)
export function musik(nama) { if (mz.mau === nama && mz.nama === nama) return; mz.mau = nama; mulaiLagu(); }
export const _musik = { LAGU, mz, mainkanStep, pakaiCtx(c, m) { ctx = c; master = m; _derau = null; } };
