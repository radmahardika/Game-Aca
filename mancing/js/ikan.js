// Ilustrasi ikan lokal Indonesia (mockup) — digambar dari profil tubuh + sirip + pola per spesies.
// Kotak gambar 400×200, moncong di kiri, ekor di kanan, garis tengah y=100.

let UID = 0;

// Catmull-Rom → kurva bezier halus melewati titik-titik
function smooth(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}
function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

// sirip: daftar titik (poligon) + jari-jari sirip
function fin(pts, fill, ray, op = 0.92) {
  const d = smooth(pts) + ' Z';
  let rays = '';
  if (ray) {
    const base0 = pts[0], base1 = pts[pts.length - 1];
    const outer = pts.slice(1, -1);
    const segs = []; let tot = 0;
    for (let i = 0; i < outer.length - 1; i++) { const l = Math.hypot(outer[i + 1][0] - outer[i][0], outer[i + 1][1] - outer[i][1]); segs.push(l); tot += l; }
    const at = (t) => { if (outer.length < 2) return outer[0]; let d = t * tot; for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const u = Math.min(1, d / segs[i]); return [outer[i][0] + (outer[i + 1][0] - outer[i][0]) * u, outer[i][1] + (outer[i + 1][1] - outer[i][1]) * u]; } d -= segs[i]; } };
    const n = Math.max(5, Math.round((tot + Math.hypot(base1[0] - base0[0], base1[1] - base0[1])) / 12));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const bx = base0[0] + (base1[0] - base0[0]) * t, by = base0[1] + (base1[1] - base0[1]) * t;
      const o = at(t);
      rays += `M${bx.toFixed(1)},${by.toFixed(1)} L${(bx + (o[0] - bx) * .96).toFixed(1)},${(by + (o[1] - by) * .96).toFixed(1)} `;
    }
  }
  return `<path d="${d}" fill="${fill}" opacity="${op}"/>` +
    (ray ? `<path d="${rays}" stroke="${ray}" stroke-width="0.9" fill="none" opacity=".55"/>` : '') +
    `<path d="${d}" fill="none" stroke="rgba(20,20,30,.35)" stroke-width="1"/>`;
}

function pattern(p, sp, id) {
  const r = rnd(sp.seed || 7);
  let s = '';
  if (p.type === 'scales') {
    const z = p.size || 9;
    for (let y = 30; y < 175; y += z * 0.8) {
      const off = (Math.round(y / (z * 0.8)) % 2) * z / 2;
      for (let x = (p.from || 70) + off; x < (p.to || 330); x += z) {
        s += `<path d="M${x - z / 2},${y} A${z / 2},${z * 0.55} 0 0 0 ${x + z / 2},${y}" fill="${p.fill || 'none'}" stroke="${p.edge}" stroke-width="${p.w || 1.1}" opacity="${p.op || .6}"/>`;
      }
    }
  } else if (p.type === 'bars') {
    for (const b of p.list) s += `<path d="M${b[0]},0 L${b[0] + (b[2] || 0)},200 L${b[0] + (b[2] || 0) + b[1]},200 L${b[0] + b[1]},0Z" fill="${p.color}" opacity="${p.op || .5}" filter="url(#bl${id})"/>`;
  } else if (p.type === 'chevron') {
    for (const x of p.list) s += `<path d="M${x},20 L${x - 14},100 L${x},185 L${x + 11},185 L${x - 3},100 L${x + 11},20Z" fill="${p.color}" opacity="${p.op || .5}" filter="url(#bl${id})"/>`;
  } else if (p.type === 'spots') {
    for (let i = 0; i < p.n; i++) {
      const x = p.x0 + r() * (p.x1 - p.x0), y = p.y0 + r() * (p.y1 - p.y0), rr = p.r0 + r() * (p.r1 - p.r0);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${p.color}" opacity="${p.op || .8}"/>`;
    }
  } else if (p.type === 'blotch') {
    for (let i = 0; i < p.n; i++) {
      const x = p.x0 + r() * (p.x1 - p.x0), y = p.y0 + r() * (p.y1 - p.y0), rr = p.r0 + r() * (p.r1 - p.r0);
      const pts = [];
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, q = rr * (0.7 + r() * 0.5); pts.push([+(x + Math.cos(a) * q).toFixed(1), +(y + Math.sin(a) * q * 0.8).toFixed(1)]); }
      pts.push(pts[0]);
      s += `<path d="${smooth(pts)}Z" fill="${p.color}" opacity="${p.op || .6}"/>`;
    }
  } else if (p.type === 'stripe') {
    s += `<path d="${smooth(p.pts)}" stroke="${p.color}" stroke-width="${p.w}" fill="none" stroke-linecap="round" opacity="${p.op || .7}" filter="url(#bl${id})"/>`;
  } else if (p.type === 'marble') {
    for (let i = 0; i < p.n; i++) {
      const x = p.x0 + r() * (p.x1 - p.x0), y = 40 + r() * 120;
      s += `<path d="M${x},${y} q${8 + r() * 14},${-10 + r() * 20} ${18 + r() * 20},${-6 + r() * 12} t${14 + r() * 10},${-8 + r() * 16}" stroke="${p.color}" stroke-width="${4 + r() * 6}" fill="none" stroke-linecap="round" opacity="${p.op || .5}"/>`;
    }
  } else if (p.type === 'wave') {
    for (const x of p.list) s += `<path d="M${x},28 q-6,12 2,24 t-2,24 t2,22" stroke="${p.color}" stroke-width="${p.w || 3}" fill="none" opacity="${p.op || .6}"/>`;
  } else if (p.type === 'lines') {
    for (let i = 0; i < p.n; i++) {
      const x = p.x0 + r() * (p.x1 - p.x0), y = p.y0 + r() * (p.y1 - p.y0);
      s += `<path d="M${x},${y} q4,-3 9,${-1 + r() * 2} t9,${-2 + r() * 4}" stroke="${p.color}" stroke-width="1.4" fill="none" opacity="${p.op || .7}"/>`;
    }
  }
  return s;
}

export function fishSVG(sp, opt = {}) {
  const id = ++UID;
  const body = smooth(sp.top) + ' ' + smooth([...sp.bottom].reverse()).replace(/^M[^C]+/, 'L' + sp.bottom[sp.bottom.length - 1].join(',')) + ' Z';
  const c = sp.col;
  const sil = opt.silhouette;
  let behind = '', front = '';
  for (const f of sp.fins || []) {
    const html = fin(f.pts, sil ? '#0b1d2e' : (f.fill || c.fin), sil ? null : (f.ray || c.ray), f.op);
    if (f.front) front += html; else behind += html;
  }
  let tail = fin(sp.tail, sil ? '#0b1d2e' : (sp.tailFill || c.fin), sil ? null : c.ray, 0.95);
  if (!sil && sp.tailBars) {
    const tid = 't' + id;
    tail += `<clipPath id="${tid}"><path d="${smooth(sp.tail)} Z"/></clipPath><g clip-path="url(#${tid})">` + sp.tailBars.x.map(x => `<path d="M${x},40 q-5,60 0,120" stroke="${sp.tailBars.color}" stroke-width="4" fill="none" opacity=".8"/>`).join('') + '</g>';
  }
  if (!sil && sp.finEdge) {
    tail += `<path d="${smooth(sp.tail.slice(1, -1))}" stroke="${sp.finEdge}" stroke-width="3" fill="none" opacity=".85"/>`;
    for (const f of sp.fins.slice(0, 1)) behind += `<path d="${smooth(f.pts.slice(1, -1))}" stroke="${sp.finEdge}" stroke-width="3" fill="none" opacity=".85"/>`;
  }
  let detail = '';
  if (!sil) {
    for (const p of sp.pattern || []) detail += pattern(p, sp, id);
  }
  // garis ekor (nila) & tepi sirip merah (mujair)
  if (!sil && sp.tailBars) for (const x of sp.tailBars.x) detail += '';
  const e = sp.eye;
  let head = '';
  if (!sil) {
    if (sp.gill) head += `<path d="${smooth(sp.gill)}" stroke="rgba(30,20,20,.45)" stroke-width="1.6" fill="none"/>`;
    if (sp.lateral) head += `<path d="${smooth(sp.lateral)}" stroke="${c.lat || 'rgba(255,255,255,.45)'}" stroke-width="1.2" fill="none" stroke-dasharray="${c.latDash || '2 3'}"/>`;
    if (sp.lips) head += `<path d="${smooth(sp.lips)}" stroke="#c08a70" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
    if (sp.mouth) head += `<path d="${smooth(sp.mouth)}" stroke="rgba(30,15,15,.7)" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    for (const b of sp.barbels || []) head += `<path d="${smooth(b)}" stroke="${c.barbel || '#3a3028'}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    head += `<circle cx="${e[0]}" cy="${e[1]}" r="${e[2] + 1.6}" fill="${c.eyeRing || '#e8d9a8'}"/>
      <circle cx="${e[0]}" cy="${e[1]}" r="${e[2]}" fill="${c.iris || '#c79a2a'}"/>
      <circle cx="${e[0] - e[2] * .12}" cy="${e[1]}" r="${e[2] * .58}" fill="#111"/>
      <circle cx="${e[0] - e[2] * .35}" cy="${e[1] - e[2] * .35}" r="${e[2] * .25}" fill="#fff" opacity=".9"/>`;
  }
  const g = `g${id}`;
  return `<svg viewBox="${opt.vb || '0 0 400 200'}" xmlns="http://www.w3.org/2000/svg" class="${opt.cls || ''}">
  <defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.back}"/><stop offset="${c.mid ? .5 : .55}" stop-color="${c.mid || c.side}"/>
      ${c.mid ? `<stop offset=".62" stop-color="${c.side}"/>` : ''}<stop offset="1" stop-color="${c.belly}"/>
    </linearGradient>
    ${c.hx ? `<linearGradient id="h${id}" x1="0" y1="0" x2="1" y2="0">${c.hx.map((s, i) => `<stop offset="${i / (c.hx.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>` : ''}
    <radialGradient id="s${id}" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <clipPath id="c${id}"><path d="${body}"/></clipPath>
    <filter id="bl${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
  </defs>
  ${opt.shadow === false ? '' : `<ellipse cx="200" cy="192" rx="150" ry="6" fill="rgba(0,0,0,.18)"/>`}
  ${behind}${tail}
  <path d="${body}" fill="${sil ? '#0b1d2e' : `url(#${g})`}"/>
  ${sil ? '' : `<g clip-path="url(#c${id})">
    ${c.hx ? `<rect width="400" height="200" fill="url(#h${id})" opacity="${c.hxOp || .8}" style="mix-blend-mode:multiply"/>` : ''}
    ${detail}
    <path d="${body}" fill="url(#s${id})"/>
    <path d="M0,0" />
  </g>`}
  <path d="${body}" fill="none" stroke="rgba(15,15,25,.55)" stroke-width="1.4"/>
  ${front}${head}
</svg>`;
}

// ———————————————————— DATA SPESIES ————————————————————
// asal: wilayah; air: tawar/payau/laut; status: biasa / dilindungi (wajib lepas) / endemik
export const IKAN = {
  arwana: {
    nama: 'Arwana Super Red', latin: 'Scleropages formosus', lokal: 'Siluk Merah (Dayak)',
    tempat: 'Danau Sentarum · Kapuas Hulu, Kalimantan Barat', air: 'Tawar (air hitam gambut)',
    status: 'dilindungi', panjang: '60–90 cm', umpan: 'Serangga, katak kecil di permukaan',
    fakta: 'Mulutnya menghadap ke atas untuk menyambar serangga di permukaan. Sang ayah mengerami telur di dalam mulutnya!',
    langka: 4, seed: 11,
    top: [[14, 96], [40, 74], [90, 64], [160, 60], [230, 62], [290, 70], [334, 88]],
    bottom: [[14, 96], [34, 120], [80, 134], [150, 138], [220, 134], [285, 124], [334, 108]],
    tail: [[330, 86], [356, 66], [386, 72], [394, 98], [386, 126], [356, 132], [330, 112]],
    fins: [
      { pts: [[228, 63], [252, 44], [292, 46], [316, 60], [324, 80]] },
      { pts: [[214, 134], [240, 156], [290, 156], [318, 134], [326, 116]] },
      { pts: [[64, 130], [84, 168], [104, 170], [88, 134]], front: true, op: .8 },
      { pts: [[142, 137], [150, 156], [170, 158], [164, 138]] },
    ],
    col: { back: '#8a3a1c', side: '#d9572a', belly: '#f6b15e', fin: '#c22a18', ray: '#5a0d06', iris: '#d23a1a', barbel: '#5d2a10', hx: ['#ffd27a', '#ff7a3a', '#c4261a', '#a3140e'], hxOp: .55 },
    pattern: [{ type: 'scales', size: 17, edge: '#ffcf86', fill: 'rgba(160,30,15,.25)', w: 2.2, op: .85, from: 60, to: 340 }],
    eye: [50, 86, 7],
    mouth: [[14, 96], [26, 92], [44, 84]],
    barbels: [[[18, 104], [10, 112], [4, 120]], [[22, 106], [16, 118], [12, 126]]],
    gill: [[70, 66], [78, 96], [70, 128]],
  },
  gabus: {
    nama: 'Gabus', latin: 'Channa striata', lokal: 'Haruan (Banjar), Kutuk (Jawa)',
    tempat: 'Rawa & sungai seluruh Indonesia', air: 'Tawar', status: 'biasa', panjang: '30–60 cm',
    umpan: 'Katak tiruan (frog lure), cacing', fakta: 'Bisa menghirup udara langsung ke permukaan, jadi tahan hidup di rawa yang kekurangan oksigen.',
    langka: 1, seed: 3,
    top: [[12, 102], [30, 86], [70, 78], [140, 76], [220, 78], [290, 84], [330, 94]],
    bottom: [[12, 102], [30, 114], [80, 124], [150, 126], [230, 124], [290, 118], [330, 108]],
    tail: [[326, 90], [352, 76], [378, 84], [386, 100], [378, 118], [352, 126], [326, 110]],
    fins: [
      { pts: [[92, 79], [104, 66], [220, 64], [300, 72], [322, 90]] },
      { pts: [[160, 125], [176, 138], [290, 134], [318, 110]] },
      { pts: [[58, 118], [70, 142], [92, 140], [84, 118]], front: true },
    ],
    col: { back: '#3c3524', side: '#7a6a45', belly: '#e9e0c6', fin: '#55493a', ray: '#2a2218', iris: '#b88a2c' },
    pattern: [
      { type: 'chevron', list: [110, 150, 190, 230, 270, 305], color: '#2a2216', op: .55 },
      { type: 'scales', size: 8, edge: 'rgba(30,25,15,.5)', op: .5 },
    ],
    eye: [34, 94, 5], mouth: [[12, 102], [24, 104], [40, 104]], gill: [[64, 82], [70, 100], [64, 120]],
  },
  toman: {
    nama: 'Toman', latin: 'Channa micropeltes', lokal: 'Toman, Tomang',
    tempat: 'Sungai Kapuas, Musi & Batanghari', air: 'Tawar', status: 'biasa', panjang: '60–100 cm',
    umpan: 'Umpan ikan kecil, spoon & popper', fakta: 'Anaknya merah dengan garis hitam; makin besar berubah jadi biru-kehitaman. Induknya galak menjaga anak-anaknya.',
    langka: 3, seed: 5,
    top: [[10, 104], [30, 84], [70, 74], [150, 72], [230, 74], [295, 82], [332, 94]],
    bottom: [[10, 104], [30, 118], [80, 130], [160, 132], [240, 128], [295, 120], [332, 108]],
    tail: [[328, 88], [356, 72], [382, 82], [390, 100], [382, 120], [356, 130], [328, 112]],
    fins: [
      { pts: [[90, 75], [104, 62], [230, 60], [306, 70], [326, 90]] },
      { pts: [[150, 130], [166, 144], [292, 140], [322, 110]] },
      { pts: [[56, 120], [68, 146], [92, 144], [84, 120]], front: true },
    ],
    col: { back: '#1c2a3c', side: '#3f5a72', belly: '#dfe6e8', fin: '#26384a', ray: '#0d1520', iris: '#c9a23a' },
    pattern: [
      { type: 'stripe', pts: [[40, 100], [140, 98], [250, 100], [330, 100]], color: '#0c1622', w: 12, op: .55 },
      { type: 'scales', size: 8, edge: 'rgba(10,20,30,.5)', op: .45 },
    ],
    eye: [34, 94, 5.5], mouth: [[10, 104], [26, 108], [46, 108]], gill: [[64, 80], [72, 102], [64, 124]],
  },
  belida: {
    nama: 'Belida', latin: 'Chitala lopis', lokal: 'Belido (Palembang)',
    tempat: 'Sungai Musi, Kampar & Kapuas', air: 'Tawar', status: 'dilindungi', panjang: '50–150 cm',
    umpan: 'Udang & ikan kecil, malam hari', fakta: 'Dulu bahan asli pempek Palembang! Sekarang langka dan dilindungi, jadi pemancing yang baik selalu melepasnya.',
    langka: 4, seed: 9,
    top: [[14, 96], [40, 82], [80, 64], [120, 54], [170, 60], [240, 76], [320, 92], [372, 98]],
    bottom: [[14, 96], [36, 112], [80, 128], [140, 140], [210, 136], [290, 120], [372, 104]],
    tail: [[366, 96], [386, 90], [396, 100], [386, 110], [366, 106]],
    fins: [
      { pts: [[150, 58], [160, 44], [176, 46], [180, 62]] },
      { pts: [[100, 134], [140, 152], [240, 150], [320, 132], [380, 110], [370, 104]], op: .85 },
      { pts: [[52, 112], [62, 136], [82, 132], [74, 112]], front: true, op: .8 },
    ],
    col: { back: '#5d6670', side: '#a9b3b8', belly: '#eef1ef', fin: '#8b949a', ray: '#3a4248', iris: '#d6c27a' },
    pattern: [
      { type: 'spots', n: 70, x0: 60, x1: 360, y0: 66, y1: 118, r0: .8, r1: 2, color: '#2c3238', op: .55 },
      { type: 'scales', size: 5, edge: 'rgba(60,70,80,.35)', op: .4 },
    ],
    eye: [32, 88, 4.5], mouth: [[14, 96], [30, 102], [52, 104]], gill: [[58, 72], [66, 96], [60, 118]],
    lateral: [[60, 92], [200, 94], [370, 100]],
  },
  patin: {
    nama: 'Patin Jambal', latin: 'Pangasius djambal', lokal: 'Patin',
    tempat: 'Sungai Batanghari & Musi', air: 'Tawar', status: 'biasa', panjang: '40–90 cm',
    umpan: 'Buah-buahan, lumut roti, dasaran', fakta: 'Patin suka buah yang jatuh dari pohon ke sungai. Pemancing di Jambi sering memakai umpan buah!',
    langka: 2, seed: 4,
    top: [[10, 102], [30, 82], [80, 66], [150, 62], [230, 68], [300, 84], [332, 94]],
    bottom: [[10, 102], [30, 118], [90, 134], [170, 136], [240, 126], [300, 114], [332, 106]],
    tail: [[328, 90], [360, 56], [392, 50], [368, 100], [392, 150], [360, 144], [328, 110]],
    fins: [
      { pts: [[106, 66], [118, 30], [140, 40], [148, 64]] },
      { pts: [[262, 74], [272, 66], [290, 72], [292, 82]], fill: '#6c7a86' },
      { pts: [[190, 134], [206, 152], [290, 140], [312, 114]] },
      { pts: [[60, 122], [74, 150], [96, 146], [82, 122]], front: true },
    ],
    col: { back: '#3f4c5a', side: '#9fb0bc', belly: '#f3f4f2', fin: '#7a8894', ray: '#3a444e', iris: '#e0e0d0' },
    pattern: [],
    lateral: [[60, 96], [200, 98], [330, 100]],
    eye: [36, 104, 5], mouth: [[10, 102], [20, 108], [34, 110]],
    barbels: [[[16, 106], [10, 112], [8, 120]]], gill: [[66, 78], [72, 102], [64, 126]],
  },
  baung: {
    nama: 'Baung', latin: 'Hemibagrus nemurus', lokal: 'Baung, Senggaringan',
    tempat: 'Sungai besar Sumatra & Kalimantan', air: 'Tawar', status: 'biasa', panjang: '30–60 cm',
    umpan: 'Cacing, usus ayam, dasaran malam', fakta: 'Punya kumis panjang untuk "meraba" makanan di dasar sungai yang keruh. Hati-hati, sirip punggungnya berduri!',
    langka: 2, seed: 6,
    top: [[10, 104], [30, 88], [80, 74], [130, 68], [210, 76], [290, 88], [332, 96]],
    bottom: [[10, 104], [34, 116], [90, 128], [170, 128], [240, 120], [300, 112], [332, 106]],
    tail: [[328, 92], [358, 64], [388, 58], [366, 100], [388, 142], [358, 138], [328, 108]],
    fins: [
      { pts: [[110, 70], [118, 38], [136, 44], [146, 70]] },
      { pts: [[196, 74], [200, 66], [300, 80], [314, 92]], fill: '#5c5446' },
      { pts: [[220, 124], [236, 142], [290, 132], [306, 112]] },
      { pts: [[58, 120], [74, 146], [96, 142], [80, 120]], front: true },
    ],
    col: { back: '#3e3a2c', side: '#8c8466', belly: '#e8e2cc', fin: '#6b624c', ray: '#2c281e', iris: '#d8cf9a', barbel: '#2d281e' },
    pattern: [{ type: 'spots', n: 30, x0: 60, x1: 320, y0: 76, y1: 104, r0: .6, r1: 1.4, color: '#2a2618', op: .5 }],
    lateral: [[60, 98], [200, 100], [330, 100]],
    eye: [40, 96, 4.5], mouth: [[10, 104], [22, 108], [36, 108]],
    barbels: [[[14, 100], [-10, 80], [-30, 66], [-46, 70]], [[16, 108], [-6, 128], [-24, 140]], [[18, 110], [6, 122], [0, 132]]],
    gill: [[66, 80], [72, 102], [64, 124]],
  },
  jelawat: {
    nama: 'Jelawat', latin: 'Leptobarbus hoevenii', lokal: 'Jelawat, Ikan Gila',
    tempat: 'Sungai Kapuas & Mahakam', air: 'Tawar', status: 'biasa', panjang: '30–60 cm',
    umpan: 'Buah, pelet, jagung', fakta: 'Disebut "ikan gila" karena kalau makan buah yang sedikit beracun, jalannya jadi ngawur!',
    langka: 2, seed: 8,
    top: [[10, 100], [36, 80], [90, 66], [160, 62], [230, 66], [296, 80], [330, 92]],
    bottom: [[10, 100], [34, 118], [90, 132], [170, 134], [240, 126], [300, 114], [330, 106]],
    tail: [[326, 88], [358, 54], [392, 48], [370, 98], [392, 152], [358, 146], [326, 112]],
    fins: [
      { pts: [[140, 62], [152, 30], [176, 36], [188, 62]], fill: '#d4462c' },
      { pts: [[240, 126], [250, 148], [276, 146], [286, 118]], fill: '#d4462c' },
      { pts: [[150, 133], [160, 154], [180, 152], [178, 132]], fill: '#d4462c' },
      { pts: [[60, 120], [74, 144], [94, 140], [80, 120]], front: true, fill: '#d86a3c' },
    ],
    tailFill: '#cf3e28',
    col: { back: '#5a6a5c', side: '#c4ccbe', belly: '#f4f1e6', fin: '#d4462c', ray: '#7a1a0a', iris: '#e8b23a' },
    pattern: [
      { type: 'stripe', pts: [[40, 96], [150, 96], [260, 98], [330, 100]], color: '#2c3830', w: 5, op: .45 },
      { type: 'scales', size: 9, edge: 'rgba(60,70,60,.45)', op: .5 },
    ],
    eye: [36, 92, 5.5], mouth: [[10, 100], [20, 104], [30, 104]], gill: [[62, 76], [70, 100], [62, 124]],
  },
  batak: {
    nama: 'Ikan Batak', latin: 'Neolissochilus thienemanni', lokal: 'Ihan Batak',
    tempat: 'Danau Toba & sungai di sekitarnya', air: 'Tawar (danau dingin)', status: 'langka', panjang: '30–50 cm',
    umpan: 'Lumut, buah, serangga air', fakta: 'Ikan khas yang hanya ada di Sumatra Utara. Dulu disajikan pada upacara adat Batak. Sekarang sangat langka — lepaskan kembali!',
    langka: 4, seed: 12,
    top: [[12, 102], [36, 80], [90, 62], [150, 56], [220, 62], [292, 80], [330, 92]],
    bottom: [[12, 102], [34, 118], [90, 134], [170, 138], [240, 128], [300, 116], [330, 106]],
    tail: [[326, 88], [358, 52], [392, 46], [370, 98], [392, 152], [358, 148], [326, 112]],
    fins: [
      { pts: [[138, 58], [150, 22], [176, 28], [190, 58]] },
      { pts: [[240, 128], [252, 152], [278, 150], [288, 118]] },
      { pts: [[150, 137], [160, 160], [182, 158], [180, 136]] },
      { pts: [[60, 122], [74, 148], [96, 144], [80, 122]], front: true },
    ],
    col: { back: '#3d5246', side: '#b8b48a', belly: '#f2ecd6', fin: '#9a6a52', ray: '#4a2a1c', iris: '#d6a83a', hx: ['#e8d6a0', '#d8c890', '#c8b27a'], hxOp: .35 },
    pattern: [{ type: 'scales', size: 15, edge: 'rgba(70,60,30,.6)', fill: 'rgba(255,240,190,.12)', w: 1.6, op: .8 }],
    eye: [40, 94, 6], mouth: [[12, 102], [22, 108], [36, 108]], gill: [[66, 76], [74, 102], [66, 126]],
    barbels: [[[20, 108], [14, 116], [12, 122]]],
  },
  pelangi: {
    nama: 'Pelangi Boeseman', latin: 'Melanotaenia boesemani', lokal: 'Ikan Pelangi Ayamaru',
    tempat: 'Danau Ayamaru, Papua Barat Daya', air: 'Tawar', status: 'endemik', panjang: '8–10 cm',
    umpan: 'Pancing mini, umpan serangga kecil', fakta: 'Setengah badannya biru, setengah lagi oranye! Ikan kecil ini hanya hidup di Danau Ayamaru.',
    langka: 3, seed: 13,
    top: [[16, 104], [40, 82], [90, 56], [160, 46], [230, 54], [292, 76], [330, 92]],
    bottom: [[16, 104], [40, 122], [100, 144], [170, 150], [240, 140], [300, 120], [330, 106]],
    tail: [[326, 88], [356, 62], [386, 58], [376, 100], [386, 144], [356, 140], [326, 112]],
    fins: [
      { pts: [[120, 50], [134, 30], [150, 30], [160, 48]], fill: '#e07a2a' },
      { pts: [[200, 50], [214, 24], [270, 34], [300, 74]], fill: '#e8862c' },
      { pts: [[150, 150], [170, 172], [270, 162], [304, 118]], fill: '#e8862c' },
      { pts: [[64, 124], [78, 150], [98, 146], [84, 124]], front: true, fill: '#8aa4c8' },
    ],
    tailFill: '#e8862c',
    col: { back: '#3a4a8c', side: '#7d8fcf', belly: '#f0e6d4', fin: '#e8862c', ray: '#8a3a0a', iris: '#e8e8f0', hx: ['#4a5ab8', '#6a7ac8', '#9a8ab0', '#e8a040', '#f08a28'], hxOp: .85 },
    pattern: [{ type: 'scales', size: 10, edge: 'rgba(255,255,255,.35)', op: .6 }, { type: 'lines', n: 8, x0: 150, x1: 300, y0: 70, y1: 130, color: 'rgba(120,60,20,.4)' }],
    eye: [44, 94, 7.5], mouth: [[16, 104], [26, 100], [36, 96]], gill: [[72, 72], [80, 102], [72, 132]],
  },
  kerapu: {
    nama: 'Kerapu Macan', latin: 'Epinephelus fuscoguttatus', lokal: 'Kerapu Macan',
    tempat: 'Terumbu karang Wakatobi & Raja Ampat', air: 'Laut', status: 'biasa', panjang: '40–90 cm',
    umpan: 'Jig, ikan hidup, dasaran di karang', fakta: 'Suka bersembunyi di lubang karang. Begitu kena, langsung lari masuk karang — tarik cepat!',
    langka: 3, seed: 15,
    top: [[10, 108], [28, 84], [70, 66], [140, 60], [220, 64], [292, 80], [330, 92]],
    bottom: [[10, 108], [36, 126], [100, 140], [180, 140], [250, 128], [300, 116], [330, 106]],
    tail: [[326, 88], [356, 66], [384, 70], [392, 100], [384, 132], [356, 136], [326, 112]],
    fins: [
      { pts: [[90, 66], [104, 40], [180, 34], [260, 44], [306, 66], [318, 84]] },
      { pts: [[220, 134], [232, 160], [272, 156], [296, 118]] },
      { pts: [[130, 140], [140, 166], [164, 162], [160, 138]] },
      { pts: [[62, 120], [80, 150], [106, 146], [88, 120]], front: true },
    ],
    col: { back: '#5a4a32', side: '#a8946a', belly: '#d8cfae', fin: '#7d6a48', ray: '#3a2e1c', iris: '#c8a040' },
    pattern: [
      { type: 'blotch', n: 16, x0: 50, x1: 330, y0: 60, y1: 140, r0: 9, r1: 18, color: '#3e301e', op: .55 },
      { type: 'spots', n: 160, x0: 20, x1: 400, y0: 30, y1: 180, r0: .8, r1: 1.8, color: '#2a1e12', op: .75 },
    ],
    eye: [40, 92, 5.5], mouth: [[10, 108], [26, 112], [50, 110]], gill: [[72, 74], [80, 104], [70, 132]],
  },
  gt: {
    nama: 'Kuwe Rambe (GT)', latin: 'Caranx ignobilis', lokal: 'Kuwe, Bubara, Giant Trevally',
    tempat: 'Wakatobi, Banda & laut timur', air: 'Laut', status: 'biasa', panjang: '60–150 cm',
    umpan: 'Popper & stickbait (teknik popping)', fakta: 'Raja petarung di laut! Pemancing popping dari seluruh dunia datang ke Indonesia untuk melawan GT.',
    langka: 4, seed: 16,
    top: [[16, 110], [26, 76], [60, 46], [120, 36], [200, 46], [280, 74], [330, 94]],
    bottom: [[16, 110], [40, 134], [100, 154], [180, 154], [250, 134], [300, 114], [330, 104]],
    tail: [[324, 90], [354, 40], [396, 24], [368, 100], [396, 176], [354, 160], [324, 108]],
    fins: [
      { pts: [[110, 38], [118, 24], [132, 28], [136, 40]] },
      { pts: [[170, 42], [184, 14], [220, 36], [290, 74], [300, 82]] },
      { pts: [[170, 154], [186, 182], [230, 160], [296, 116]] },
      { pts: [[70, 112], [120, 88], [170, 94], [92, 122]], front: true, op: .85 },
    ],
    col: { back: '#2e3a46', side: '#94a2ac', belly: '#e6ebec', fin: '#3a4650', ray: '#1a2228', iris: '#e8e2b8' },
    pattern: [
      { type: 'spots', n: 20, x0: 70, x1: 280, y0: 50, y1: 100, r0: .8, r1: 1.6, color: '#1a2026', op: .6 },
      { type: 'stripe', pts: [[220, 110], [270, 104], [320, 100]], color: '#e0d8b0', w: 6, op: .6 },
    ],
    eye: [44, 82, 7], mouth: [[16, 110], [30, 114], [52, 108]], gill: [[78, 58], [90, 100], [80, 136]],
    lateral: [[80, 70], [180, 74], [240, 100], [330, 100]],
  },
  napoleon: {
    nama: 'Napoleon', latin: 'Cheilinus undulatus', lokal: 'Napoleon, Maming',
    tempat: 'Terumbu karang Raja Ampat & Wakatobi', air: 'Laut', status: 'dilindungi', panjang: '1–2 m',
    umpan: '— (tidak boleh dipancing, cukup difoto)', fakta: 'Punya jidat menonjol dan bibir tebal. Ia makan bintang laut berduri yang merusak karang, jadi penjaga terumbu!',
    langka: 5, seed: 17,
    top: [[12, 112], [22, 86], [36, 52], [62, 26], [96, 24], [140, 34], [220, 50], [292, 74], [330, 92]],
    bottom: [[12, 110], [34, 136], [100, 156], [180, 156], [250, 136], [300, 116], [330, 106]],
    tail: [[326, 88], [356, 62], [388, 66], [380, 100], [388, 136], [356, 140], [326, 112]],
    fins: [
      { pts: [[110, 36], [126, 20], [220, 26], [300, 52], [318, 80]] },
      { pts: [[200, 150], [216, 178], [280, 160], [306, 118]] },
      { pts: [[64, 116], [110, 100], [140, 118], [90, 132]], front: true, op: .85 },
    ],
    col: { back: '#1f6a64', side: '#3fa39a', belly: '#9fd4c4', fin: '#2e8078', ray: '#0f3a36', iris: '#e8c23a' },
    pattern: [
      { type: 'lines', n: 140, x0: 50, x1: 330, y0: 40, y1: 160, color: '#164c48', op: .6 },
      { type: 'wave', list: [30, 44], color: '#f0c070', w: 2, op: .7 },
    ],
    eye: [40, 86, 5.5], mouth: [[12, 112], [20, 120], [34, 120]], gill: [[74, 54], [86, 100], [74, 140]],
  },
  coelacanth: {
    nama: 'Raja Laut', latin: 'Latimeria menadoensis', lokal: 'Coelacanth Sulawesi',
    tempat: 'Laut dalam Teluk Manado, Sulawesi Utara', air: 'Laut dalam (150–200 m)', status: 'dilindungi', panjang: '1,5–2 m',
    umpan: '— (Legenda: hanya muncul malam bulan baru)', fakta: 'Disebut "fosil hidup" — sudah ada sejak zaman dinosaurus! Ditemukan di Manado tahun 1998.',
    langka: 6, seed: 21,
    top: [[14, 104], [36, 78], [90, 60], [170, 56], [250, 64], [310, 82], [350, 94]],
    bottom: [[14, 104], [40, 128], [110, 144], [190, 144], [260, 130], [314, 116], [350, 106]],
    tail: [[346, 88], [362, 62], [384, 70], [390, 92], [400, 100], [390, 108], [384, 130], [362, 138], [346, 112]],
    fins: [
      { pts: [[110, 60], [118, 30], [150, 26], [160, 58]] },
      { pts: [[244, 64], [256, 40], [284, 40], [290, 72]] },
      { pts: [[240, 130], [248, 158], [278, 158], [290, 120]] },
      { pts: [[150, 142], [156, 170], [182, 170], [184, 140]] },
      { pts: [[78, 110], [104, 120], [134, 146], [104, 138], [80, 124]], front: true, op: .9 },
    ],
    col: { back: '#1c2a48', side: '#34507a', belly: '#6a7fa0', fin: '#2a3f66', ray: '#0d1630', iris: '#f0e8b0' },
    pattern: [
      { type: 'blotch', n: 26, x0: 50, x1: 340, y0: 60, y1: 140, r0: 3, r1: 7, color: '#e8ecf2', op: .7 },
      { type: 'spots', n: 60, x0: 50, x1: 340, y0: 60, y1: 140, r0: .6, r1: 1.4, color: '#f0d27a', op: .8 },
    ],
    eye: [44, 92, 6.5], mouth: [[14, 104], [30, 110], [56, 110]], gill: [[78, 66], [88, 104], [78, 138]],
  },
};

export const URUT_BUKU = ['gabus', 'toman', 'belida', 'patin', 'baung', 'jelawat', 'arwana', 'batak', 'pelangi', 'kerapu', 'gt', 'napoleon'];

// ———————— DANAU TOBA (tempat pertama) ————————
Object.assign(IKAN, {
  nila: {
    nama: 'Nila', latin: 'Oreochromis niloticus', lokal: 'Nila', asing: 1,
    tempat: 'Keramba apung Danau Toba', air: 'Tawar', status: 'biasa', panjang: '20–35 cm', langka: 1, seed: 31,
    umpan: 'Pelet, lumut roti', fakta: 'Ikan paling banyak di Danau Toba — dipelihara di keramba. Ciri khasnya: ekor bergaris-garis hitam!',
    top: [[14, 104], [30, 76], [70, 52], [130, 42], [200, 46], [270, 64], [326, 90]],
    bottom: [[14, 104], [34, 128], [90, 150], [170, 156], [240, 142], [296, 122], [326, 108]],
    tail: [[322, 84], [350, 62], [380, 64], [386, 100], [380, 136], [350, 138], [322, 114]],
    tailFill: '#8a8f88',
    fins: [
      { pts: [[60, 56], [70, 34], [140, 24], [230, 30], [300, 58], [318, 82]] },
      { pts: [[200, 150], [214, 176], [272, 160], [304, 120]] },
      { pts: [[110, 154], [118, 180], [140, 176], [140, 154]] },
      { pts: [[66, 116], [96, 104], [130, 120], [86, 132]], front: true, op: .8 },
    ],
    col: { back: '#4e5a52', side: '#9ea69a', belly: '#e8e6da', fin: '#7a7f78', ray: '#30352f', iris: '#d8b84a' },
    pattern: [
      { type: 'bars', list: [[90, 14], [130, 14], [170, 14], [210, 14], [250, 14], [290, 12]], color: '#3a443c', op: .35 },
      { type: 'scales', size: 10, edge: 'rgba(40,50,40,.45)', op: .5 },
    ],
    tailBars: { x: [338, 350, 362, 374], color: '#2a2e2a' },
    eye: [42, 84, 6.5], mouth: [[14, 104], [24, 108], [36, 106]], gill: [[74, 58], [84, 100], [74, 138]],
  },
  mujair: {
    nama: 'Mujair', latin: 'Oreochromis mossambicus', lokal: 'Mujair', asing: 1,
    tempat: 'Tepi dangkal berpasir', air: 'Tawar', status: 'biasa', panjang: '15–30 cm', langka: 1, seed: 32,
    umpan: 'Cacing, lumut roti', fakta: 'Namanya dari Pak Mudjair, orang Blitar yang menemukannya di pantai tahun 1939. Ibunya menjaga telur di dalam mulut!',
    top: [[10, 100], [22, 74], [60, 50], [130, 42], [200, 46], [270, 64], [326, 90]],
    bottom: [[10, 100], [30, 126], [90, 148], [170, 152], [240, 140], [296, 120], [326, 108]],
    tail: [[322, 86], [352, 66], [382, 72], [388, 100], [382, 128], [352, 134], [322, 112]],
    fins: [
      { pts: [[56, 54], [66, 32], [140, 24], [232, 30], [300, 58], [318, 82]], fill: '#3a3430' },
      { pts: [[200, 148], [214, 174], [272, 158], [304, 118]], fill: '#3a3430' },
      { pts: [[108, 150], [116, 178], [138, 174], [138, 150]] },
      { pts: [[62, 112], [92, 102], [126, 118], [82, 128]], front: true, op: .8 },
    ],
    tailFill: '#3e3632',
    col: { back: '#2c2e2c', side: '#5c625a', belly: '#c8c8b8', fin: '#463e38', ray: '#1a1614', iris: '#e0a030' },
    pattern: [{ type: 'scales', size: 10, edge: 'rgba(160,170,150,.35)', op: .6 }, { type: 'spots', n: 10, x0: 70, x1: 300, y0: 90, y1: 110, r0: 4, r1: 7, color: '#1c1e1c', op: .45 }],
    finEdge: '#d0402a',
    eye: [40, 80, 6], mouth: [[10, 100], [18, 106], [32, 106]], gill: [[72, 56], [82, 100], [72, 136]],
  },
  mas: {
    nama: 'Ikan Mas', latin: 'Cyprinus carpio', lokal: 'Ikan Mas, Ihan Mas', asing: 1,
    tempat: 'Dasar danau dekat keramba', air: 'Tawar', status: 'biasa', panjang: '30–60 cm', langka: 2, seed: 33,
    umpan: 'Jagung manis, pelet', fakta: 'Ikan mas arsik adalah masakan khas Batak. Ikan mas suka mengaduk lumpur mencari makan pakai kumisnya.',
    top: [[12, 104], [30, 80], [80, 58], [150, 48], [220, 54], [290, 74], [328, 92]],
    bottom: [[12, 104], [34, 124], [90, 142], [170, 146], [240, 136], [298, 118], [328, 106]],
    tail: [[324, 88], [356, 54], [392, 48], [370, 100], [392, 152], [356, 146], [324, 112]],
    fins: [
      { pts: [[120, 52], [134, 26], [160, 30], [240, 44], [290, 66], [300, 76]] },
      { pts: [[244, 138], [254, 162], [278, 158], [290, 122]] },
      { pts: [[140, 145], [148, 168], [170, 166], [170, 144]] },
      { pts: [[62, 120], [76, 146], [98, 142], [82, 120]], front: true },
    ],
    col: { back: '#6a5a24', side: '#c9a24a', belly: '#f2dfa0', fin: '#a8823c', ray: '#5a4214', iris: '#e8c040', hx: ['#e8c060', '#d8a840', '#b88a30'], hxOp: .3 },
    pattern: [{ type: 'scales', size: 16, edge: 'rgba(90,60,10,.55)', fill: 'rgba(255,230,150,.12)', w: 1.8, op: .8 }],
    eye: [42, 92, 5.5], mouth: [[12, 104], [20, 108], [32, 108]], gill: [[66, 72], [74, 102], [66, 130]],
    barbels: [[[16, 108], [10, 116], [8, 122]], [[22, 110], [18, 118]]],
  },
  porapora: {
    nama: 'Wader Bintik', latin: 'Barbodes binotatus', lokal: 'Wader (Jawa)',
    tempat: 'Tepi berbatu & dermaga', air: 'Tawar', status: 'biasa', panjang: '8–15 cm', langka: 1, seed: 34,
    umpan: 'Nasi, cacing kecil', fakta: 'Ikan kecil yang berenang bergerombol. Lihat dua titik hitamnya: di punggung dan di pangkal ekor!',
    top: [[14, 102], [36, 80], [90, 62], [160, 56], [230, 62], [296, 80], [330, 94]],
    bottom: [[14, 102], [36, 120], [90, 136], [170, 140], [240, 130], [300, 116], [330, 106]],
    tail: [[326, 90], [358, 56], [392, 50], [370, 100], [392, 150], [358, 144], [326, 110]],
    fins: [
      { pts: [[140, 58], [152, 26], [174, 32], [188, 58]] },
      { pts: [[240, 130], [250, 152], [274, 150], [286, 118]] },
      { pts: [[150, 139], [158, 160], [178, 158], [178, 138]] },
      { pts: [[60, 122], [74, 146], [94, 142], [80, 122]], front: true },
    ],
    col: { back: '#6a7a6a', side: '#c8ccc0', belly: '#f6f4ec', fin: '#d8c8a8', ray: '#8a7a5a', iris: '#e8d070' },
    pattern: [
      { type: 'scales', size: 11, edge: 'rgba(90,100,90,.4)', op: .55 },
      { type: 'spots', n: 1, x0: 160, x1: 161, y0: 64, y1: 65, r0: 8, r1: 8, color: '#1a1a1a', op: .85 },
      { type: 'spots', n: 1, x0: 312, x1: 313, y0: 100, y1: 101, r0: 8, r1: 8, color: '#1a1a1a', op: .85 },
    ],
    eye: [42, 94, 7], mouth: [[14, 102], [24, 106], [34, 106]], gill: [[66, 74], [74, 100], [66, 126]],
    barbels: [[[20, 106], [14, 112]]],
  },
  bilih: {
    nama: 'Bilih', latin: 'Mystacoleucus padangensis', lokal: 'Bilih, Pora-pora (Toba)', asing: 1,
    tempat: 'Gerombolan di tengah danau', air: 'Tawar', status: 'biasa', panjang: '6–12 cm', langka: 1, seed: 35,
    umpan: 'Pelet kecil, kail mini', fakta: 'Asalnya dari Danau Singkarak, Sumatra Barat. Sekarang ribuan bilih hidup bergerombol di Danau Toba.',
    top: [[12, 102], [36, 86], [90, 72], [170, 68], [250, 74], [310, 88], [334, 96]],
    bottom: [[12, 102], [36, 114], [90, 124], [170, 126], [250, 120], [310, 110], [334, 104]],
    tail: [[330, 92], [360, 62], [394, 56], [372, 100], [394, 144], [360, 138], [330, 108]],
    fins: [
      { pts: [[150, 70], [160, 42], [180, 46], [194, 70]], fill: '#6a7a7a' },
      { pts: [[236, 121], [246, 140], [276, 136], [288, 114]] },
      { pts: [[150, 126], [158, 142], [176, 140], [176, 125]] },
      { pts: [[58, 116], [72, 136], [92, 132], [78, 116]], front: true },
    ],
    col: { back: '#4a6a6a', side: '#cfd8d4', belly: '#fbfbf6', fin: '#c0c8c4', ray: '#7a8a88', iris: '#e8e8d8' },
    pattern: [{ type: 'stripe', pts: [[60, 96], [200, 96], [330, 99]], color: '#9ab8c8', w: 5, op: .6 }, { type: 'scales', size: 7, edge: 'rgba(80,110,110,.35)', op: .5 }],
    eye: [38, 96, 7], mouth: [[12, 102], [22, 104], [30, 103]], gill: [[64, 82], [70, 100], [64, 118]],
  },
  lele: {
    nama: 'Lele Lokal', latin: 'Clarias batrachus', lokal: 'Lele, Limbat',
    tempat: 'Dasar berlumpur dekat sawah', air: 'Tawar', status: 'biasa', panjang: '20–40 cm', langka: 2, seed: 36,
    umpan: 'Cacing, keluar malam hari', fakta: 'Punya 8 kumis! Lele bisa bernapas dari udara, jadi tahan di lumpur yang airnya sedikit.',
    top: [[8, 104], [24, 88], [60, 82], [140, 82], [230, 86], [300, 92], [340, 98]],
    bottom: [[8, 104], [24, 118], [70, 124], [150, 122], [230, 116], [300, 110], [340, 104]],
    tail: [[336, 94], [358, 82], [380, 88], [386, 101], [380, 114], [358, 120], [336, 108]],
    fins: [
      { pts: [[96, 82], [106, 72], [220, 72], [320, 84], [334, 94]] },
      { pts: [[150, 121], [160, 134], [300, 124], [334, 108]] },
      { pts: [[50, 118], [62, 138], [80, 136], [74, 118]], front: true },
    ],
    col: { back: '#2e2a26', side: '#5e564c', belly: '#d8d0c0', fin: '#3e3832', ray: '#1a1612', iris: '#c8b070', barbel: '#2a2420' },
    pattern: [{ type: 'spots', n: 26, x0: 80, x1: 320, y0: 90, y1: 110, r0: 1.2, r1: 2, color: '#e8e0c8', op: .55 }],
    eye: [24, 98, 3.5], mouth: [[8, 104], [16, 110], [28, 112]], gill: [[50, 88], [56, 102], [50, 116]],
    barbels: [[[10, 100], [-14, 84], [-36, 78]], [[12, 102], [-10, 96], [-30, 98]], [[12, 110], [-10, 122], [-30, 130]], [[16, 112], [0, 128], [-14, 140]]],
  },
  sepat: {
    nama: 'Sepat Rawa', latin: 'Trichopodus trichopterus', lokal: 'Sepat',
    tempat: 'Di bawah eceng gondok', air: 'Tawar', status: 'biasa', panjang: '8–15 cm', langka: 2, seed: 37,
    umpan: 'Remah roti, jentik', fakta: 'Sirip perutnya seperti benang panjang untuk meraba-raba. Sepat jantan membuat sarang dari gelembung!',
    top: [[16, 102], [36, 78], [90, 56], [160, 50], [230, 56], [292, 78], [326, 94]],
    bottom: [[16, 102], [40, 126], [100, 146], [180, 150], [250, 138], [300, 118], [326, 106]],
    tail: [[322, 88], [352, 64], [384, 66], [384, 100], [384, 134], [352, 136], [322, 112]],
    fins: [
      { pts: [[220, 56], [236, 36], [262, 40], [276, 66]] },
      { pts: [[110, 146], [130, 172], [260, 166], [302, 120]] },
      { pts: [[84, 134], [130, 176], [230, 200], [236, 198], [134, 170], [92, 136]], front: true, op: .8 },
      { pts: [[64, 118], [80, 140], [100, 136], [84, 118]], front: true },
    ],
    col: { back: '#5a6a80', side: '#a8b6c4', belly: '#eef0ee', fin: '#9aa8b8', ray: '#4a5868', iris: '#e86a3a' },
    pattern: [
      { type: 'wave', list: [100, 140, 180, 220, 260, 300], color: '#5a6a82', w: 4, op: .3 },
      { type: 'spots', n: 1, x0: 180, x1: 181, y0: 98, y1: 99, r0: 9, r1: 9, color: '#1e2430', op: .8 },
      { type: 'spots', n: 1, x0: 314, x1: 315, y0: 100, y1: 101, r0: 7, r1: 7, color: '#1e2430', op: .8 },
    ],
    eye: [44, 92, 6.5], mouth: [[16, 102], [26, 98], [34, 94]], gill: [[72, 66], [80, 100], [72, 134]],
  },
  betok: {
    nama: 'Betok', latin: 'Anabas testudineus', lokal: 'Betok, Puyu, Papuyu',
    tempat: 'Rawa tepi danau, saat hujan', air: 'Tawar', status: 'biasa', panjang: '10–20 cm', langka: 2, seed: 38,
    umpan: 'Cacing, jangkrik', fakta: 'Ikan yang bisa "berjalan" di darat pakai tutup insangnya yang berduri! Kalau hujan, betok suka naik ke pinggir.',
    top: [[12, 104], [30, 80], [80, 62], [150, 56], [220, 60], [290, 78], [328, 94]],
    bottom: [[12, 104], [34, 124], [90, 140], [170, 142], [240, 132], [298, 116], [328, 106]],
    tail: [[324, 88], [354, 66], [384, 70], [388, 100], [384, 130], [354, 134], [324, 112]],
    fins: [
      { pts: [[80, 62], [92, 42], [160, 36], [250, 44], [304, 66], [318, 84]], ray: '#2a3a1a' },
      { pts: [[170, 140], [184, 164], [276, 152], [304, 118]] },
      { pts: [[62, 118], [78, 142], [98, 138], [82, 118]], front: true },
    ],
    col: { back: '#3a4a26', side: '#7a8a52', belly: '#d8d6aa', fin: '#5a6a3a', ray: '#2a3a1a', iris: '#d84a2a' },
    pattern: [{ type: 'scales', size: 10, edge: 'rgba(30,40,15,.55)', op: .7 }, { type: 'spots', n: 1, x0: 316, x1: 317, y0: 98, y1: 99, r0: 7, r1: 7, color: '#141a0c', op: .8 }],
    eye: [40, 92, 6], mouth: [[12, 104], [22, 110], [36, 110]], gill: [[70, 68], [80, 102], [70, 134]],
  },
  belut: {
    nama: 'Belut', latin: 'Monopterus albus', lokal: 'Belut, Ihan Bale',
    tempat: 'Lubang lumpur di pinggir sawah', air: 'Tawar', status: 'biasa', panjang: '25–60 cm', langka: 3, seed: 39,
    umpan: 'Cacing, dimasukkan ke lubang', fakta: 'Belut tidak punya sirip dan sisik yang terlihat. Ia bersembunyi di lubang lumpur — pancing pelan-pelan di mulut lubangnya!',
    top: [[8, 102], [24, 88], [70, 82], [150, 80], [240, 84], [320, 90], [380, 98]],
    bottom: [[8, 102], [24, 114], [70, 120], [150, 120], [240, 116], [320, 110], [380, 102]],
    tail: [[376, 98], [394, 100], [376, 102]],
    fins: [],
    col: { back: '#4a3a1a', side: '#9a7a3a', belly: '#e8c878', fin: '#7a5a2a', ray: '#3a2a10', iris: '#e8d090' },
    pattern: [{ type: 'spots', n: 90, x0: 20, x1: 380, y0: 86, y1: 104, r0: .8, r1: 1.8, color: '#2a1e0a', op: .6 }],
    eye: [22, 97, 3], mouth: [[8, 102], [16, 106], [26, 106]],
  },
  jurung: {
    nama: 'Ikan Jurung', latin: 'Tor soro', lokal: 'Jurung, Ikan Dewa, Ihan',
    tempat: 'Muara sungai yang dingin & deras', air: 'Tawar (air dingin jernih)', status: 'biasa', panjang: '40–80 cm', langka: 4, seed: 40,
    umpan: 'Lumut, buah, subuh hari', fakta: 'Bibirnya tebal untuk mengikis lumut di batu. Ikan yang kuat dan cerdik — langsung kabur kalau mendengar mesin perahu!',
    top: [[10, 104], [32, 80], [90, 60], [160, 52], [230, 58], [296, 78], [330, 92]],
    bottom: [[10, 104], [32, 122], [90, 138], [170, 142], [240, 132], [300, 116], [330, 106]],
    tail: [[326, 88], [358, 50], [394, 44], [372, 100], [394, 156], [358, 150], [326, 112]],
    fins: [
      { pts: [[140, 54], [152, 18], [180, 24], [194, 54]] },
      { pts: [[242, 132], [254, 156], [280, 154], [290, 118]] },
      { pts: [[150, 141], [158, 164], [180, 162], [180, 140]] },
      { pts: [[60, 120], [74, 148], [96, 144], [80, 120]], front: true },
    ],
    tailFill: '#9a5a4a',
    col: { back: '#3a4a3c', side: '#a4aa92', belly: '#efeadc', fin: '#a0604c', ray: '#4a2418', iris: '#d8a83a' },
    pattern: [{ type: 'scales', size: 18, edge: 'rgba(50,60,40,.6)', fill: 'rgba(255,250,220,.1)', w: 2, op: .85 }],
    eye: [42, 92, 6], mouth: [[10, 104], [16, 110], [28, 112]], gill: [[66, 72], [74, 102], [66, 128]],
    lips: [[8, 106], [12, 116], [24, 116]],
    barbels: [[[18, 112], [12, 120], [10, 126]], [[24, 114], [20, 124]]],
  },
  masemas: {
    nama: 'Ikan Mas Emas Toba', latin: 'Legenda Danau Toba', lokal: 'Dari dongeng asal-usul Danau Toba',
    tempat: 'Dekat Batu Gantung, malam bulan purnama', air: 'Tawar', status: 'legenda', panjang: '± 1 m', langka: 6, seed: 41,
    umpan: 'Nasi dibungkus daun pisang', fakta: 'Dalam dongeng, seorang pemuda bernama Toba memancing ikan mas emas yang bisa berbicara. Hanya pemancing yang sabar bisa bertemu dengannya.',
    top: [[12, 104], [30, 80], [80, 56], [150, 46], [220, 52], [290, 72], [328, 92]],
    bottom: [[12, 104], [34, 126], [90, 146], [170, 150], [240, 138], [298, 118], [328, 106]],
    tail: [[324, 88], [354, 46], [398, 30], [376, 100], [398, 170], [354, 154], [324, 112]],
    fins: [
      { pts: [[110, 50], [124, 16], [160, 18], [240, 36], [290, 62], [302, 76]], fill: '#ffb030' },
      { pts: [[244, 140], [256, 170], [284, 164], [292, 122]], fill: '#ffb030' },
      { pts: [[140, 148], [146, 178], [172, 176], [172, 146]], fill: '#ffb030' },
      { pts: [[62, 120], [76, 150], [100, 146], [82, 120]], front: true, fill: '#ffc850' },
    ],
    tailFill: '#ffa828',
    col: { back: '#c8781a', side: '#ffc23a', belly: '#fff0b0', fin: '#ffb030', ray: '#a8580a', iris: '#2a6ad8', hx: ['#fff2a0', '#ffd040', '#ffb020'], hxOp: .35 },
    pattern: [{ type: 'scales', size: 17, edge: 'rgba(255,250,210,.9)', fill: 'rgba(255,200,60,.25)', w: 2, op: .9 }],
    eye: [42, 90, 6.5], mouth: [[12, 104], [20, 108], [32, 108]], gill: [[66, 70], [74, 102], [66, 132]],
    barbels: [[[16, 108], [10, 118], [8, 126]]],
  },
});
IKAN.batak.tempat = 'Muara sungai jernih di Samosir';
IKAN.batak.umpan = 'Lumut & buah, pagi setelah hujan';
IKAN.gabus.tempat = 'Rumpun eceng gondok';
IKAN.gabus.umpan = 'Katak tiruan, pagi hari';

// Lobster air tawar — digambar khusus (bukan ikan)
export function lobsterSVG(opt = {}) {
  const b = '#2a6a8a', d = '#1a4a66', r = '#c8302a';
  return `<svg viewBox="${opt.vb || '0 0 400 200'}" xmlns="http://www.w3.org/2000/svg" ${opt.silhouette ? 'style="filter:brightness(0.12) saturate(0)"' : ''}>
  ${opt.shadow === false ? '' : '<ellipse cx="200" cy="192" rx="150" ry="6" fill="rgba(0,0,0,.18)"/>'}
  <g stroke="rgba(10,20,30,.55)" stroke-width="1.4">
  <path d="M120,96 C60,70 20,40 4,20" fill="none" stroke="${d}" stroke-width="2.5"/>
  <path d="M118,100 C70,90 30,80 6,86" fill="none" stroke="${d}" stroke-width="2.5"/>
  ${[0, 1, 2, 3].map(i => `<path d="M${150 + i * 22},116 l${-6 + i * 2},28 l${-10},16" fill="none" stroke="${d}" stroke-width="3"/>`).join('')}
  <path d="M120,92 C100,70 90,58 74,56" fill="none" stroke="${b}" stroke-width="9" stroke-linecap="round"/>
  <path d="M74,56 C40,44 22,52 18,66 C40,64 50,70 62,74 Z" fill="${b}"/>
  <path d="M74,58 C46,64 30,76 30,86 C50,78 62,76 78,72 Z" fill="${r}"/>
  <path d="M120,110 C100,128 90,140 76,144" fill="none" stroke="${b}" stroke-width="9" stroke-linecap="round"/>
  <path d="M76,142 C42,148 24,140 20,128 C42,132 52,128 64,124 Z" fill="${b}"/>
  <path d="M76,144 C48,140 32,128 32,118 C52,124 64,126 80,128 Z" fill="${r}"/>
  <path d="M112,100 C112,80 140,70 200,72 C230,74 236,88 236,100 C236,114 228,126 200,128 C140,130 112,120 112,100 Z" fill="${b}"/>
  <path d="M200,74 C214,86 214,114 200,126" fill="none" stroke="${d}" stroke-width="2"/>
  ${[0, 1, 2, 3, 4].map(i => `<path d="M${236 + i * 24},${78 + i * 2} C${250 + i * 24},${80 + i * 2} ${256 + i * 24},${120 - i * 2} ${236 + i * 24},${122 - i * 2} C${224 + i * 24},${110} ${224 + i * 24},${90} ${236 + i * 24},${78 + i * 2} Z" fill="${i % 2 ? b : '#3a7a9a'}"/>`).join('')}
  <path d="M352,88 C372,70 392,72 396,100 C392,128 372,130 352,112 Z" fill="${b}"/>
  </g>
  <circle cx="122" cy="90" r="4" fill="#111"/><circle cx="121" cy="89" r="1.3" fill="#fff"/>
  <ellipse cx="170" cy="88" rx="40" ry="8" fill="#fff" opacity=".18"/>
</svg>`;
}
IKAN.lobster = {
  nama: 'Lobster Capit Merah', latin: 'Cherax quadricarinatus', lokal: 'Lobster air tawar', asing: 1, khusus: 'lobster',
  tempat: 'Celah batu dermaga, malam', air: 'Tawar', status: 'biasa', panjang: '15–25 cm', langka: 3,
  umpan: 'Potongan ikan, malam hari', fakta: 'Bukan ikan! Lobster ini berjalan mundur cepat sekali. Capitnya ada tanda merah, makanya disebut capit merah.',
};

export const TOBA = ['nila', 'mujair', 'bilih', 'porapora', 'mas', 'lele', 'sepat', 'betok', 'gabus', 'belut', 'lobster', 'jurung', 'batak', 'masemas'];
// Gambar buatan pengguna (latar hijau sudah dipotong) — dipakai bila ada; selain itu ilustrasi vektor.
export const PNG = new Set(['nila','mujair','bilih','porapora','mas','lele','sepat','betok','gabus','belut','lobster','jurung','batak','masemas']);
export const fotoIkan = (k) => `img/ikan/${k}.png`;
export const gambar = (k, opt = {}) => PNG.has(k)
  ? `<img class="ikan${opt.silhouette ? ' siluet' : ''}" src="${fotoIkan(k)}" alt="" draggable="false">`
  : IKAN[k].khusus === 'lobster' ? lobsterSVG(opt) : fishSVG(IKAN[k], opt);

// Cara menemukan tiap ikan di Danau Toba (dasar tingkat kesulitan)
// zona: keramba | tepi | tengah | eceng | dermaga | sawah | muara | batu-gantung
export const TOBA_CARI = {
  nila:     { bin: 1, zona: '🛖 Keramba', waktu: '☀️🌙 Kapan saja', umpan: '🟤 Pelet', cuaca: '—', ekstra: '' },
  mujair:   { bin: 1, zona: '🏖️ Tepi pasir', waktu: '☀️ Siang', umpan: '🪱 Cacing', cuaca: '—', ekstra: '' },
  bilih:    { bin: 1, zona: '🌊 Tengah danau', waktu: '☀️ Siang', umpan: '🟤 Pelet kecil', cuaca: '—', ekstra: 'Bergerombol: bisa dapat 3 sekaligus!' },
  porapora: { bin: 1, zona: '🪵 Dermaga batu', waktu: '☀️ Pagi', umpan: '🍚 Nasi', cuaca: '—', ekstra: '' },
  mas:      { bin: 2, zona: '🛖 Keramba (dasar)', waktu: '🌅 Pagi / sore', umpan: '🌽 Jagung', cuaca: '—', ekstra: 'Pakai pemberat — ikan mas makan di dasar.' },
  lele:     { bin: 2, zona: '🌾 Pinggir sawah', waktu: '🌙 Malam', umpan: '🪱 Cacing', cuaca: '—', ekstra: '' },
  sepat:    { bin: 2, zona: '🌿 Eceng gondok', waktu: '☀️ Siang', umpan: '🍞 Roti', cuaca: '—', ekstra: '' },
  betok:    { bin: 2, zona: '🌿 Eceng gondok', waktu: '☀️🌙', umpan: '🦗 Jangkrik', cuaca: '🌧️ Hujan', ekstra: 'Hanya muncul saat hujan.' },
  gabus:    { bin: 3, zona: '🌿 Eceng gondok', waktu: '🌅 Pagi', umpan: '🐸 Katak tiruan', cuaca: '—', ekstra: 'Lempar tepat di celah daun. Gabus kuat menarik ke bawah!' },
  belut:    { bin: 3, zona: '🌾 Lubang lumpur', waktu: '🌙 Malam', umpan: '🪱 Cacing', cuaca: '—', ekstra: 'Tunggu sampai pelampung tenggelam lama, baru tarik.' },
  lobster:  { bin: 3, zona: '🪵 Celah batu', waktu: '🌙 Malam', umpan: '🐟 Potongan ikan', cuaca: '—', ekstra: 'Jalannya mundur — tarik cepat sebelum masuk celah.' },
  jurung:   { bin: 4, zona: '🏞️ Muara sungai', waktu: '🌄 Subuh', umpan: '🌿 Lumut', cuaca: '—', ekstra: 'Matikan mesin & dayung pelan, kalau berisik ia kabur. Tarikan sangat kuat: perlu Senar Kuat.' },
  batak:    { bin: 5, zona: '🏞️ Muara sungai jernih', waktu: '🌅 Pagi', umpan: '🌿 Lumut', cuaca: '🌦️ Setelah hujan', ekstra: 'Sangat langka: foto, lalu lepaskan.' },
  masemas:  { bin: 6, zona: '🪨 Batu Gantung', waktu: '🌕 Malam purnama', umpan: '🍙 Nasi daun pisang', cuaca: '—', ekstra: 'Terbuka setelah 10 ikan Toba ditemukan & Ayah bercerita dongeng Danau Toba.' },
};

// ---- Sungai Musi (gambar dari pengguna) ----
const IKAN_MUSI = {
  seluang: { nama: 'Seluang', latin: 'Rasbora argyrotaenia', lokal: 'Seluang (Palembang), Wader', tempat: 'Tengah Sungai Musi', air: 'Tawar', status: 'biasa', panjang: '7–12 cm', fakta: '' },
  patin: { nama: 'Patin', latin: 'Pangasius sp.', lokal: 'Patin', tempat: 'Keramba rumah rakit', air: 'Tawar', status: 'biasa', panjang: '30–60 cm', fakta: '' },
  lampam: { nama: 'Lampam', latin: 'Barbonymus schwanenfeldii', lokal: 'Lampam, Kepiat', tempat: 'Anak sungai berbatu', air: 'Tawar', status: 'biasa', panjang: '15–30 cm', fakta: '' },
  tembakang: { nama: 'Tembakang', latin: 'Helostoma temminckii', lokal: 'Tembakang, Ikan Pencium', tempat: 'Rawa lebak', air: 'Tawar', status: 'biasa', panjang: '12–25 cm', fakta: '' },
  baung: { nama: 'Baung', latin: 'Hemibagrus nemurus', lokal: 'Baung', tempat: 'Dermaga Benteng Kuto Besak', air: 'Tawar', status: 'biasa', panjang: '25–50 cm', fakta: '' },
  lais: { nama: 'Lais', latin: 'Kryptopterus sp.', lokal: 'Lais, Ikan Kaca', tempat: 'Sekitar Pulau Kemaro', air: 'Tawar', status: 'biasa', panjang: '12–25 cm', fakta: '' },
  jelawat: { nama: 'Jelawat', latin: 'Leptobarbus hoevenii', lokal: 'Jelawat', tempat: 'Tepi Pulau Kemaro', air: 'Tawar', status: 'biasa', panjang: '30–60 cm', fakta: '' },
  toman: { nama: 'Toman', latin: 'Channa micropeltes', lokal: 'Toman, Gabus Raksasa', tempat: 'Rawa lebak', air: 'Tawar', status: 'biasa', panjang: '50–100 cm', fakta: '' },
  udanggalah: { nama: 'Udang Galah', latin: 'Macrobrachium rosenbergii', lokal: 'Udang galah', tempat: 'Tiang Jembatan Ampera, malam', air: 'Tawar & payau', status: 'biasa', panjang: '15–30 cm', fakta: '' },
  betutu: { nama: 'Betutu', latin: 'Oxyeleotris marmorata', lokal: 'Betutu, Ikan Malas', tempat: 'Bawah rumah rakit', air: 'Tawar', status: 'biasa', panjang: '20–40 cm', fakta: '' },
  botia: { nama: 'Botia', latin: 'Chromobotia macracanthus', lokal: 'Botia, Ikan Macan', tempat: 'Anak sungai jernih', air: 'Tawar', status: 'biasa', panjang: '12–25 cm', fakta: '' },
  belida: { nama: 'Belida', latin: 'Chitala lopis', lokal: 'Belido (Palembang)', tempat: 'Tiang Jembatan Ampera, subuh', air: 'Tawar', status: 'dilindungi', panjang: '50–90 cm', fakta: '' },
  tapah: { nama: 'Tapah Raksasa', latin: 'Wallago leerii', lokal: 'Tapah', tempat: 'Muara anak sungai, malam', air: 'Tawar', status: 'legenda', panjang: '120–160 cm', fakta: '' },
};
for (const [k, v] of Object.entries(IKAN_MUSI)) { IKAN[k] = { ...(IKAN[k] || {}), ...v }; PNG.add(k); }
