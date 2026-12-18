// Efek suara WebAudio sederhana (tanpa narasi)
let ctx = null, master = null, muted = false, hum = null;
export function mulai() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : .9; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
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
