/* Titip Doa — pengingat doa titipan untuk umroh.
   Semua data hanya disimpan di HP (localStorage). Tidak ada server. */
'use strict';

const KEY = 'titipdoa.v1';

const KATEGORI = [
  { id: 'jodoh', label: 'Jodoh', em: '💍', bg: '#FBE3EA', fg: '#A3385A', kw: ['jodoh', 'menikah', 'nikah', 'pasangan', 'calon suami', 'calon istri', 'pendamping'] },
  { id: 'keturunan', label: 'Keturunan', em: '👶', bg: '#FFF0D9', fg: '#9A5B10', kw: ['keturunan', 'momongan', 'hamil', 'buah hati', 'diberi anak', 'dikaruniai anak', 'program anak', 'promil'] },
  { id: 'rezeki', label: 'Rezeki', em: '💰', bg: '#E2F2E6', fg: '#24704A', kw: ['rezeki', 'rejeki', 'usaha', 'kerja', 'pekerjaan', 'utang', 'hutang', 'bisnis', 'gaji', 'karier', 'karir', 'jualan', 'dagang', 'promosi', 'naik jabatan'] },
  { id: 'kesehatan', label: 'Kesehatan', em: '💊', bg: '#E1EEFA', fg: '#2B5F8E', kw: ['sembuh', 'sakit', 'sehat', 'operasi', 'kanker', 'penyakit', 'pengobatan', 'kemo', 'dirawat', 'stroke', 'jantung'] },
  { id: 'ilmu', label: 'Ilmu', em: '📚', bg: '#E6F4F4', fg: '#22706F', kw: ['lulus', 'ujian', 'kuliah', 'sekolah', 'ilmu', 'skripsi', 'tesis', 'disertasi', 'beasiswa', 's2', 's3', 'hafalan', 'hafal', 'pesantren', 'cpns', 'tes'] },
  { id: 'keluarga', label: 'Keluarga', em: '🏡', bg: '#F5E9DD', fg: '#8A5532', kw: ['rumah tangga', 'sakinah', 'keluarga', 'orang tua', 'orangtua', 'anak-anak', 'rukun', 'berbakti'] },
  { id: 'almarhum', label: 'Almarhum', em: '🤲', bg: '#ECE7F6', fg: '#5B4A8C', kw: ['almarhum', 'almarhumah', 'almh', 'alm.', '(alm)', 'wafat', 'meninggal', 'kubur', 'arwah', 'husnul khotimah'] },
  { id: 'tanahsuci', label: 'Ke Tanah Suci', em: '🕋', bg: '#EFE7D2', fg: '#6E5718', kw: ['umroh', 'umrah', 'haji', 'tanah suci', 'baitullah', 'ka\'bah', 'kabah', 'dipanggil ke'] },
  { id: 'hajat', label: 'Hajat lain', em: '✨', bg: '#F1ECE2', fg: '#7a6f5d', kw: [] },
];
const KAT = Object.fromEntries(KATEGORI.map(k => [k.id, k]));

const TEMPAT_AWAL = [
  { id: 'thawaf', em: '🔄', nama: 'Saat thawaf', ket: 'Terutama antara Rukun Yamani – Hajar Aswad' },
  { id: 'multazam', em: '🕋', nama: 'Multazam', ket: 'Antara Hajar Aswad & pintu Ka\'bah' },
  { id: 'hijir', em: '🌙', nama: 'Hijir Ismail', ket: 'Sholat sunnah lalu berdoa' },
  { id: 'maqam', em: '👣', nama: 'Di belakang Maqam Ibrahim', ket: 'Setelah sholat sunnah thawaf' },
  { id: 'zamzam', em: '💧', nama: 'Saat minum zamzam', ket: 'Berdoa dengan niat masing-masing' },
  { id: 'shafa', em: '⛰️', nama: 'Bukit Shafa & Marwah', ket: 'Menghadap Ka\'bah saat sa\'i' },
  { id: 'sujud', em: '🧎', nama: 'Saat sujud', ket: 'Sholat di Masjidil Haram' },
  { id: 'sepertiga', em: '🌌', nama: 'Sepertiga malam', ket: 'Tahajud sebelum Subuh' },
  { id: 'raudhah', em: '🕌', nama: 'Raudhah (Madinah)', ket: 'Perlu jadwal/tasreh Nusuk' },
];

const PENGINGAT_AWAL = [
  { id: 'p1', jam: '03:00', label: 'Sepertiga malam terakhir 🌙' },
  { id: 'p2', jam: '05:30', label: 'Setelah Subuh — baca titipan yang belum' },
  { id: 'p3', jam: '17:00', label: 'Sore, waktu mustajab menjelang Maghrib' },
];

const TEMPLATE_KABAR = 'Assalamu\'alaikum {nama} 🤍\nAlhamdulillah, titipan doamu sudah kubacakan di {tempat}. Semoga Allah ijabah, aamiin 🤲';
const TEMPLATE_LAMA = ['Assalamu\'alaikum {nama} 🤍\nAlhamdulillah, doamu {doa} sudah kubacakan di {tempat}. Semoga Allah ijabah, aamiin 🤲',
  'Assalamu\'alaikum 🤍\nAlhamdulillah, titipan doa untuk {nama} — {doa} — sudah kubacakan di {tempat}. Semoga Allah ijabah, aamiin 🤲'];

/* ---------------- state ---------------- */
let S = load();
function blank() {
  return {
    v: 1,
    meta: { mulai: '', selesai: '', pengirim: '', template: TEMPLATE_KABAR },
    tempat: TEMPAT_AWAL.map(t => ({ ...t })),
    pengingat: PENGINGAT_AWAL.map(p => ({ ...p })),
    items: [],
  };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) { if (TEMPLATE_LAMA.includes(s.meta.template)) s.meta.template = TEMPLATE_KABAR; return s; }
  } catch (e) { /* data rusak → mulai kosong */ }
  return blank();
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(S));
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const ui = { view: 'titipan', filter: 'semua', q: '', urut: 'urutan' };

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const COLORS = ['#C2733E', '#6B5AA6', '#B8466B', '#2F7A9E', '#3E8C6B', '#9A6B2F', '#5E7D2F', '#A0524A', '#46709A', '#7B4F8E'];
function inisial(n) {
  const w = String(n || '?').replace(/\(.*?\)/g, '').trim().split(/\s+|&/).filter(Boolean);
  return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
}
function warna(n) { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
const av = (n, cls = '') => `<div class="av ${cls}" style="background:${warna(n)}">${esc(inisial(n))}</div>`;
const tempatById = id => S.tempat.find(t => t.id === id);
const dibaca = it => Object.keys(it.reads || {}).filter(id => tempatById(id));
const tgl = ts => new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), 2200);
}
function tebakKategori(teks) {
  const s = ' ' + String(teks).toLowerCase() + ' ';
  const hit = KATEGORI.filter(k => k.kw.some(w => s.includes(w)));
  return hit.length ? hit.slice(0, 2).map(k => k.id) : ['hajat'];
}

/* ---------------- parser pesan WA ---------------- */
const STOP = new Set(['Doakan', 'Doain', 'Titip', 'Tolong', 'Mohon', 'Semoga', 'Sama', 'Untuk', 'Buat', 'Ya', 'Yaa', 'Dan', 'Juga', 'Terus', 'Trus', 'Lalu', 'Biar', 'Supaya', 'Agar', 'Insya', 'Insyaallah', 'Aamiin', 'Amin', 'Allah', 'Ya Allah', 'Assalamualaikum', 'Assalamu\'alaikum', 'Bismillah', 'Mas', 'Mbak', 'Kak', 'Teh', 'Bang', 'Pak', 'Bu', 'Om', 'Tante', 'Ibu', 'Bapak', 'Nenek', 'Kakek', 'Eyang', 'Mbah', 'Bude', 'Pakde', 'Bulik', 'Paklik', 'Ustadz', 'Ustadzah', 'Haji', 'Hj', 'H']);
const SAPAAN = new Set(['Mas', 'Mbak', 'Kak', 'Teh', 'Bang', 'Pak', 'Bu', 'Om', 'Tante', 'Ibu', 'Bapak', 'Nenek', 'Kakek', 'Eyang', 'Mbah', 'Bude', 'Pakde', 'Bulik', 'Paklik', 'Ustadz', 'Ustadzah', 'Hj', 'H']);
const DIRI = /\b(aku|saya|ku|gue|gw|diriku|kami)\b/i;

function bersihkanBaris(line) {
  let dari = '';
  // [12/11/26 09.41] Nama: pesan   atau   12/11/26, 09.41 - Nama: pesan
  const ts = /^\[?\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4},?\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?(?:\s?[AP]M)?\]?\s*(?:-\s*)?/i;
  if (ts.test(line)) {
    line = line.replace(ts, '');
    const m = line.match(/^([^:]{1,40}):\s+/);
    if (m) { dari = m[1].trim(); line = line.slice(m[0].length); }
  }
  return { line, dari };
}
function bersihkanDoa(s) {
  return s
    .replace(/^[\s,:;.\-–—]+/, '')
    .replace(/^(ya|yaa|ya allah|semoga|biar|supaya|agar|yg|yang|untuk|buat|mohon|minta|didoakan|doakan)\b[\s,]*/i, '')
    .replace(/^(semoga|biar|supaya|agar)\b[\s,]*/i, '')
    .replace(/[\s🙏🤲❤️🤍😊🥺]+$/u, '')
    .replace(/[\s,]+(ya+|yah|dong|ok|oke)[\s.!]*$/i, '')
    .trim();
}
function huruf1Besar(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

// Cari nama orang (deretan kata berhuruf besar) dalam satu kalimat.
function cariNama(seg) {
  const w = seg.split(/\s+/);
  for (let i = 0; i < w.length; i++) {
    const bersih = w[i].replace(/[,:;.!?]+$/, '');
    if (!/^[A-Z]/.test(bersih)) continue;
    if (STOP.has(bersih) && !SAPAAN.has(bersih)) continue;
    // ambil deret nama: kata berhuruf besar, sapaan, "&", "dan" di antara nama, "(almh)"
    const ambil = [];
    let j = i;
    while (j < w.length) {
      const raw = w[j], b = raw.replace(/[,:;.!?]+$/, '');
      const ok = /^[A-Z][\p{L}'.]*$/u.test(b) && !(STOP.has(b) && !SAPAAN.has(b))
        || /^\((alm|almh|almarhum|almarhumah)\.?\)$/i.test(b)
        || ((b === '&' || b === 'dan') && ambil.length && /^[A-Z]/.test(w[j + 1] || '') && !STOP.has((w[j + 1] || '').replace(/[,:;.!?]+$/, '')));
      if (!ok) break;
      ambil.push(b);
      j++;
      if (/[,:;.!?]$/.test(raw)) break;
    }
    if (!ambil.length) continue;
    let nama = ambil.join(' ');
    // "Bapak saya", "Adik saya Fajar" → "Bapak", "Fajar (adik)"
    if (/^(saya|aku|ku|kami|gue|gw)[,.]?$/i.test(w[j] || '')) {
      j++;
      const asli = [];
      while (j < w.length && /^[A-Z][\p{L}'.]*[,.]?$/u.test(w[j]) && !STOP.has(w[j].replace(/[,.]$/, ''))) { asli.push(w[j].replace(/[,.]$/, '')); j++; }
      if (asli.length) nama = asli.join(' ') + ' (' + nama.toLowerCase() + ')';
    }
    return { nama, sisa: w.slice(j).join(' '), awal: w.slice(0, i).join(' ') };
  }
  return null;
}

function parseWA(teks) {
  const hasil = [];
  let dariTerakhir = '';
  for (const raw of String(teks).split(/\r?\n/)) {
    if (!raw.trim()) continue;
    let { line, dari } = bersihkanBaris(raw.trim());
    if (dari) dariTerakhir = dari; else dari = dariTerakhir;
    line = line.replace(/^(titip(an)?\s+doa(nya)?|nitip\s+doa|minta\s+doa(nya)?|mohon\s+doa(nya)?)\s*(ya+|yah|dong|ka?k|mas|mbak|bro|sis)?[\s,:!.\-–—]*/i, '').trim();
    if (!line) continue;

    // Format "Nama – doa" / "Nama: doa" (daftar)
    const m = line.match(/^[•*\-\d.)\s]*([^:–—\-]{1,48}?)\s*(?:[:–—]|\s-\s)\s*(.+)$/);
    if (m && m[1].split(/\s+/).length <= 6 && /^[A-Z(]/.test(m[1].trim()) && !/^(semoga|ya allah|doakan)/i.test(m[1])) {
      const doa = bersihkanDoa(m[2]);
      hasil.push(buatItem(m[1].trim(), doa || m[2], dari));
      continue;
    }

    // Kalimat bebas: pecah per kalimat & penghubung "Sama X", "Terus X", "Dan juga X"
    const segs = line.split(/(?<=[.!?])\s+|\s+(?=(?:[Ss]ama|[Tt]erus|[Tt]rus|[Ll]alu|[Dd]an juga|[Jj]uga untuk|[Dd]an untuk)\s+[A-Z])/);
    for (let seg of segs) {
      seg = seg.trim();
      if (!seg || /^(aamiin|amin|makasih|terima ?kasih|jazakallah|syukron|ok|oke)\b/i.test(seg)) continue;
      const n = cariNama(seg);
      if (n) {
        const doa = bersihkanDoa(n.sisa) || bersihkanDoa(seg);
        hasil.push(buatItem(n.nama, doa, dari));
      } else if (DIRI.test(seg) && dari) {
        hasil.push(buatItem(dari, bersihkanDoa(seg.replace(/^(doakan|doain|tolong doakan)\s+(aku|saya|gue|gw)\s*/i, '')), dari));
      } else if (hasil.length && hasil[hasil.length - 1]._dari === dari && seg.length < 140) {
        // lanjutan doa orang sebelumnya
        const last = hasil[hasil.length - 1];
        last.doa = (last.doa.replace(/[.\s]+$/, '') + '. ' + huruf1Besar(bersihkanDoa(seg))).trim();
        last.kat = tebakKategori(last.nama + ' ' + last.doa);
      } else {
        hasil.push(buatItem(dari || '', bersihkanDoa(seg), dari));
      }
    }
  }
  return hasil.map(h => { h.doa = huruf1Besar(h.doa); return h; });
}
function buatItem(nama, doa, dari) {
  nama = nama.replace(/[,:;.!?]+$/, '').trim();
  return { nama, doa: doa.trim(), kat: tebakKategori(nama + ' ' + doa), dari: dari && dari !== nama ? dari : '', _dari: dari };
}

/* ---------------- render: halaman ---------------- */
function render() {
  document.querySelectorAll('.tab button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === ui.view));
  const v = { titipan: vTitipan, tempat: vTempat, pengingat: vPengingat, atur: vAtur }[ui.view];
  $('#app').innerHTML = v();
  window.scrollTo(0, ui.view === ui._lastView ? window.scrollY : 0);
  ui._lastView = ui.view;
}

function hariLagi() {
  if (!S.meta.mulai) return '';
  const d = Math.ceil((new Date(S.meta.mulai + 'T00:00') - new Date(new Date().toDateString())) / 864e5);
  if (d > 0) return `🕋 Berangkat ${d} hari lagi`;
  if (S.meta.selesai && new Date() > new Date(S.meta.selesai + 'T23:59')) return '🤍 Umroh selesai — semoga mabrur';
  return '🕋 Sedang di Tanah Suci';
}
function labelUmroh() {
  if (!S.meta.mulai) return 'Titipan doa umroh';
  return 'Umroh · ' + new Date(S.meta.mulai + 'T00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function vTitipan() {
  const items = S.items;
  const sudah = items.filter(i => dibaca(i).length).length;
  const pct = items.length ? Math.round(sudah / items.length * 100) : 0;
  const penitip = new Set(items.map(i => (i.dari || i.nama).toLowerCase())).size;
  const hl = hariLagi();
  const hero = `<header class="hero">
    <small>${esc(labelUmroh())}</small>
    <h1>Titipan Doa</h1>
    <div class="prog">
      <div class="ring" style="background:conic-gradient(var(--gold) 0 ${pct}%,rgba(255,255,255,.16) ${pct}% 100%)"><div><span><b>${sudah}</b><em>dari ${items.length}</em></span></div></div>
      <div>
        <p>${items.length ? `<b>${items.length - sudah} doa</b> belum dibacakan · dari <b>${penitip} orang</b>` : 'Belum ada titipan. Tekan <b>+</b> untuk menambah.'}</p>
        ${hl ? `<div class="pill">${hl}</div>` : `<button class="pill" data-go="atur">📅 Atur tanggal umroh</button>`}
      </div>
    </div>
  </header>`;

  if (!items.length) return hero + `<div class="empty"><div class="big">📿</div><b>Belum ada titipan doa</b>
    Tempel pesan titipan dari WhatsApp atau ketik satu per satu.<br><br>
    <button class="btn gold" data-act="tambah" style="max-width:280px;margin:0 auto">+ Tambah titipan</button></div>`;

  const ada = new Set(items.flatMap(i => i.kat));
  const chips = [['semua', `Semua ${items.length}`], ['belum', `Belum ${items.length - sudah}`], ['sudah', `Sudah ${sudah}`]];

  const q = ui.q.toLowerCase();
  let list = items.filter(i => {
    if (ui.filter === 'belum' && dibaca(i).length) return false;
    if (ui.filter === 'sudah' && !dibaca(i).length) return false;
    if (KAT[ui.filter] && !i.kat.includes(ui.filter)) return false;
    return !q || (i.nama + ' ' + (i.nasab || '') + ' ' + i.doa + ' ' + (i.dari || '')).toLowerCase().includes(q);
  });
  if (ui.urut === 'nama') list = [...list].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  else if (ui.urut === 'lama') list = [...list].sort((a, b) => a.dibuat - b.dibuat);
  else if (ui.urut === 'baru') list = [...list].sort((a, b) => b.dibuat - a.dibuat);
  // 'urutan' = urutan simpanan (sama dengan urutan mode baca)

  return hero + `<section class="page">
    <div class="sec"><h3>Semua titipan</h3>
      <select id="urut"><option value="urutan"${ui.urut === 'urutan' ? ' selected' : ''}>Urutan baca ▾</option><option value="baru"${ui.urut === 'baru' ? ' selected' : ''}>Terbaru ▾</option><option value="lama"${ui.urut === 'lama' ? ' selected' : ''}>Terlama ▾</option><option value="nama"${ui.urut === 'nama' ? ' selected' : ''}>Nama A–Z ▾</option></select></div>
    ${items.length > 6 ? `<input class="search" id="cari" type="search" placeholder="🔍 Cari nama atau doa…" value="${esc(ui.q)}">` : ''}
    <div class="chips">${chips.map(([id, l]) => `<button class="chip${ui.filter === id ? ' on' : ''}" data-filter="${id}">${esc(l)}</button>`).join('')}</div>
    ${list.map(itemRow).join('') || '<div class="empty">Tidak ada yang cocok.</div>'}
  </section>`;
}
function itemRow(i) {
  const r = dibaca(i);
  const tempatTxt = r.map(id => tempatById(id).nama).join(' · ');
  return `<button class="item" data-item="${i.id}">
    ${av(i.nama)}
    <div class="it"><b>${esc(i.nama)}</b><p>${esc(i.doa.replace(/^▸ .*\n?/gm, ''))}</p>
      <div class="tags">${i.dari ? `<span class="tag">dari ${esc(i.dari)}</span>` : ''}${r.length ? `<span class="done">✓ ${esc(tempatTxt)}</span>` : ''}</div></div>
    <div class="ck${r.length ? (i.kabar ? ' y' : ' y') : ''}">${r.length ? '✓' : ''}</div>
  </button>`;
}

function vTempat() {
  const n = S.items.length;
  const total = S.items.reduce((a, i) => a + dibaca(i).length, 0);
  const dikunjungi = S.tempat.filter(t => S.items.some(i => i.reads && i.reads[t.id])).length;
  const belum = S.items.filter(i => !dibaca(i).length).length;
  // "berikutnya" = tempat yang sudah mulai tapi belum tuntas
  const next = S.tempat.find(t => { const c = S.items.filter(i => i.reads && i.reads[t.id]).length; return c > 0 && c < n; });
  return `<div class="ptitle"><h1>Tempat mustajab</h1><p>Pilih tempat kamu berada, lalu bacakan doa satu per satu.</p></div>
  <section class="page" style="padding-top:6px">
    <div class="summary"><div><b>${dikunjungi}</b><span>tempat dikunjungi</span></div><div><b>${total}</b><span>kali dibacakan</span></div><div><b>${belum}</b><span>titipan belum</span></div></div>
    ${S.tempat.map(t => {
      const c = S.items.filter(i => i.reads && i.reads[t.id]).length;
      const p = n ? Math.round(c / n * 100) : 0;
      const isNext = next && next.id === t.id;
      return `<button class="pl${isNext ? ' next' : ''}" data-baca="${t.id}">
        <div class="ic">${esc(t.em)}</div>
        <div class="it"><b>${esc(t.nama)}</b><p>${esc(t.ket || '')}</p>
          <div class="bar"><i style="width:${p}%${isNext ? ';background:var(--gold2)' : ''}"></i></div>
          ${n ? (c >= n ? '<span class="go full">✓ Semua sudah · baca ulang</span>' : `<span class="go">▶ ${c ? 'Lanjut baca' : 'Mulai baca'} · ${n - c} lagi</span>`) : ''}</div>
        <div class="n">${c}<small>/ ${n}</small></div>
      </button>`;
    }).join('')}
    <button class="btn ghost sm" data-act="aturTempat" style="margin-top:6px">✎ Ubah daftar tempat</button>
  </section>`;
}

function vPengingat() {
  const hl = S.meta.mulai && S.meta.selesai;
  return `<div class="ptitle"><h1>Pengingat</h1><p>Supaya tidak ada titipan yang terlewat di waktu-waktu mustajab.</p></div>
  <section class="page" style="padding-top:6px">
    <div class="box">
      <h3>📅 Tanggal di Tanah Suci</h3>
      <div class="btns" style="margin-top:6px">
        <div style="flex:1"><label class="f" style="margin-top:0">Mulai</label><input class="in" type="date" id="mulai" value="${esc(S.meta.mulai)}"></div>
        <div style="flex:1"><label class="f" style="margin-top:0">Selesai</label><input class="in" type="date" id="selesai" value="${esc(S.meta.selesai)}"></div>
      </div>
    </div>
    <div class="box">
      <h3>⏰ Jam pengingat setiap hari</h3>
      <p class="note" style="margin-top:0">Pakai jam HP. Saat HP sudah di waktu Saudi, pengingat ikut waktu setempat.</p>
      ${S.pengingat.map(p => `<div class="mini-row">
        <input class="in tm" type="time" value="${esc(p.jam)}" data-pjam="${p.id}">
        <input class="in" value="${esc(p.label)}" data-plabel="${p.id}">
        <button class="x" data-pdel="${p.id}" aria-label="Hapus">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-act="pTambah" style="margin-top:10px">+ Tambah jam</button>
    </div>
    <div class="box ${hl ? '' : 'warn'}">
      <h3>🔔 Pasang ke kalender HP</h3>
      <p class="note" style="margin-top:0">Aplikasi web tidak bisa membunyikan alarm sendiri saat ditutup. Jadi pengingat dipasang sebagai acara di <b>Kalender HP</b> (lengkap dengan alarm). Unduh file, buka, lalu pilih “Tambahkan semua”.</p>
      ${hl ? `<button class="btn" data-act="ics" style="margin-top:10px">⬇︎ Unduh pengingat (${hariRentang()} hari × ${S.pengingat.length} jam)</button>`
           : '<p class="note"><b>Isi tanggal mulai & selesai dulu.</b></p>'}
    </div>
    <div class="box">
      <h3>✉️ Kabari teman</h3>
      <p class="note" style="margin-top:0">Setelah doa dibacakan, kirim kabar lewat WhatsApp ke penitipnya.</p>
      ${vKabarList()}
    </div>
  </section>`;
}
function hariRentang() {
  if (!S.meta.mulai || !S.meta.selesai) return 0;
  return Math.max(0, Math.round((new Date(S.meta.selesai) - new Date(S.meta.mulai)) / 864e5) + 1);
}
function vKabarList() {
  const siap = S.items.filter(i => dibaca(i).length);
  if (!siap.length) return '<p class="note">Belum ada doa yang dibacakan.</p>';
  const g = grupPenitip(siap).sort((a, b) => a.kabar - b.kabar);
  const belum = g.filter(x => !x.kabar).length;
  return `<p class="note"><b>${belum}</b> penitip belum dikabari · ${g.length - belum} sudah.</p>` + g.map(rowKabar).join('');
}

function vAtur() {
  const bytes = new Blob([localStorage.getItem(KEY) || '']).size;
  return `<div class="ptitle"><h1>Atur</h1><p>Semua titipan hanya tersimpan di HP ini.</p></div>
  <section class="page" style="padding-top:6px">
    <div class="box">
      <h3>✍️ Pesan kabar ke teman</h3>
      <label class="f">Namamu (penutup pesan, boleh kosong)</label>
      <input class="in" id="pengirim" value="${esc(S.meta.pengirim)}" placeholder="mis. Rad">
      <label class="f">Templat pesan</label>
      <textarea class="in" id="template" rows="4">${esc(S.meta.template)}</textarea>
      <p class="note">{nama} = nama teman · {doa} = isi doa singkat · {tempat} = tempat dibacakan</p>
    </div>
    <div class="box warn">
      <h3>🔒 Penyimpanan & cadangan</h3>
      <p class="note" style="margin-top:0">Data ada di browser HP ini (${(bytes / 1024).toFixed(1)} KB), tidak dikirim ke mana pun. Agar tidak hilang:<br>
      • <b>Tambahkan ke Layar Utama</b> (Safari: Bagikan → Tambah ke Layar Utama · Chrome: ⋮ → Instal aplikasi). Di iPhone, data web biasa bisa terhapus bila lama tidak dibuka.<br>
      • Simpan <b>cadangan</b> sebelum berangkat, mis. kirim ke chat WA dirimu sendiri.</p>
      <div class="btns"><button class="btn sm" data-act="ekspor">⬇︎ Simpan cadangan</button><button class="btn ghost sm" data-act="impor">⬆︎ Pulihkan</button></div>
      <input type="file" id="fileImpor" accept="application/json,.json" class="hidden">
    </div>
    <div class="box">
      <h3>🕋 Tempat mustajab</h3>
      <button class="btn ghost sm" data-act="aturTempat" style="margin-top:6px">✎ Ubah daftar tempat</button>
    </div>
    <div class="box">
      <h3>🧹 Hapus</h3>
      <div class="btns"><button class="btn red sm" data-act="resetBaca">Hapus tanda dibaca</button><button class="btn red sm" data-act="hapusSemua">Hapus semua data</button></div>
    </div>
    <p class="note" style="text-align:center;margin-top:16px">Titip Doa · bisa dipakai tanpa internet setelah dibuka sekali</p>
  </section>`;
}

/* ---------------- sheets ---------------- */
function openSheet(html) {
  $('#sheetIn').innerHTML = '<div class="grab"></div>' + html;
  $('#sheet').classList.remove('hidden');
  $('#sheetIn').scrollTop = 0;
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  $('#sheet').classList.add('hidden');
  document.body.style.overflow = '';
  render();
}

let draft = [];
function sheetTambah(mode = 'tempel') {
  ui.tambahMode = mode;
  const head = `<div class="shead"><h2>Tambah titipan</h2><button class="x" data-close>✕</button></div>
    <div class="seg"><button data-mode="ketik"${mode === 'ketik' ? ' class="on"' : ''}>✍️ Ketik satu-satu</button><button data-mode="tempel"${mode === 'tempel' ? ' class="on"' : ''}>📋 Tempel dari WA</button></div>`;
  if (mode === 'ketik') return openSheet(head + formItem({ nama: '', doa: '', kat: [], dari: '', hp: '' }) +
    `<div class="btns" style="margin-top:16px"><button class="btn" data-act="simpanSatu">Simpan</button></div>`);
  draft = [];
  openSheet(head + `
    <textarea class="in paste" id="tempelan" rows="6" placeholder="Tempel pesan titipan di sini. Contoh:&#10;Budi – semoga lulus S2 dan dapat kerja&#10;Doakan Tante Lia cepat sembuh. Sama Nadia biar dapat jodoh"></textarea>
    <div class="btns"><button class="btn ghost sm" data-act="tempelClip">📋 Tempel dari clipboard</button><button class="btn sm" data-act="urai">✨ Pisahkan</button></div>
    <div id="hasilUrai"></div>
    <p class="note" style="text-align:center">🔒 Tersimpan di HP ini saja · tidak diunggah ke mana pun</p>`);
}
function renderDraft() {
  const el = $('#hasilUrai');
  if (!draft.length) { el.innerHTML = '<p class="note" style="text-align:center">Belum ada titipan yang terbaca.</p>'; return; }
  el.innerHTML = `<div class="arrow">✨ Terbaca ${draft.length} titipan — cek & perbaiki bila perlu</div>` +
    draft.map((d, k) => `<div class="pc">
      <div class="row">${av(d.nama || '?', 's')}<input value="${esc(d.nama)}" data-dn="${k}" placeholder="Nama"><button class="rm" data-drm="${k}" aria-label="Buang">✕</button></div>
      <textarea data-dd="${k}" rows="2" placeholder="Isi doa">${esc(d.doa)}</textarea>
      <div class="tags">${d.dari ? `<span class="tag">dari ${esc(d.dari)}</span>` : ''}</div>
    </div>`).join('') +
    `<button class="btn" data-act="simpanDraft" style="margin-top:12px">Simpan ${draft.length} titipan</button>`;
  el.querySelectorAll('textarea').forEach(autoGrow);
}
function autoGrow(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }

function formItem(i) {
  return `<label class="f">Nama penitip</label><input class="in" id="fNama" value="${esc(i.nama)}" placeholder="mis. Budi / Ibu Siti (almh)">
    <label class="f">Nama lengkap bin/binti <span style="font-weight:500">(opsional, dibaca saat berdoa)</span></label><textarea class="in" id="fNasab" rows="2" style="min-height:50px" placeholder="mis. Budi Santoso bin Ahmad">${esc(i.nasab || '')}</textarea>
    <label class="f">Doa yang dititipkan</label><textarea class="in" id="fDoa" placeholder="mis. Semoga lulus S2 dan dapat pekerjaan yang berkah">${esc(i.doa)}</textarea>
    <div class="btns"><div style="flex:1"><label class="f">Dititip lewat (opsional)</label><input class="in" id="fDari" value="${esc(i.dari)}" placeholder="mis. Mama"></div>
    <div style="flex:1"><label class="f">No. WA (opsional)</label><input class="in" id="fHp" inputmode="tel" value="${esc(i.hp || '')}" placeholder="08…"></div></div>`;
}
function bacaForm() {
  const nama = $('#fNama').value.trim(), doa = $('#fDoa').value.trim();
  const kat = tebakKategori(nama + ' ' + doa);
  return { nama, nasab: $('#fNasab').value.trim(), doa, kat, dari: $('#fDari').value.trim(), hp: $('#fHp').value.trim() };
}

function sheetItem(id) {
  const i = S.items.find(x => x.id === id); if (!i) return;
  openSheet(`<div class="shead">${av(i.nama)}<h2>${esc(i.nama)}</h2><button class="x" data-close>✕</button></div>
    <div class="box">${i.nasab ? `<p class="note" style="margin:0 0 8px;white-space:pre-wrap;font-weight:700;color:var(--grn3)">${esc(i.nasab)}</p>` : ''}<p style="font-size:16px;line-height:1.55;white-space:pre-wrap">${esc(i.doa)}</p>
      <div class="tags">${i.dari ? `<span class="tag">dari ${esc(i.dari)}</span>` : ''}<span class="tag">dicatat ${tgl(i.dibuat)}</span></div></div>
    <div class="box"><h3>Sudah dibacakan di</h3><p class="note" style="margin:0 0 4px">Ketuk untuk menandai / membatalkan.</p>
      ${S.tempat.map(t => { const r = i.reads && i.reads[t.id]; return `<button class="placeck" data-toggle="${i.id}|${t.id}">
        <span class="ic">${esc(t.em)}</span><span class="t">${esc(t.nama)}${r ? `<small>${new Date(r).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>` : ''}</span>
        <span class="ck${r ? ' y' : ''}" style="margin:0">${r ? '✓' : ''}</span></button>`; }).join('')}</div>
    <div class="btns">
      <button class="btn wa sm" data-kabar="${i.id}"${dibaca(i).length ? '' : ' disabled style="opacity:.45"'}>✉️ Kabari${i.kabar ? ' lagi' : ''}</button>
      <button class="btn ghost sm" data-edit="${i.id}">✎ Ubah</button>
    </div>
    <button class="btn red sm" data-hapus="${i.id}" style="margin-top:10px">Hapus titipan ini</button>`);
}
function sheetEdit(id) {
  const i = S.items.find(x => x.id === id);
  openSheet(`<div class="shead"><h2>Ubah titipan</h2><button class="x" data-close>✕</button></div>` + formItem(i) +
    `<div class="btns" style="margin-top:16px"><button class="btn" data-simpanEdit="${i.id}">Simpan</button></div>`);
}
function sheetTempat() {
  openSheet(`<div class="shead"><h2>Daftar tempat</h2><button class="x" data-close>✕</button></div>
    <p class="note" style="margin:-4px 2px 8px">Ubah nama, ikon, hapus, atau tambah tempat sendiri.</p>
    <div class="box" id="tlist">${S.tempat.map(t => `<div class="mini-row">
      <input class="in em" value="${esc(t.em)}" data-tem="${t.id}">
      <input class="in" value="${esc(t.nama)}" data-tnama="${t.id}">
      <button class="x" data-tup="${t.id}" aria-label="Naik">↑</button>
      <button class="x" data-tdel="${t.id}" aria-label="Hapus">✕</button></div>`).join('')}</div>
    <div class="btns"><button class="btn ghost sm" data-act="tTambah">+ Tambah tempat</button><button class="btn sm" data-close>Selesai</button></div>`);
}

/* ---------------- mode baca ---------------- */
const R = { tempat: null, antrian: [], pos: 0, fs: 1, ulang: false, dibacaSesi: [] };
let wakeLock = null;
async function bukaBaca(tempatId, ulang = false) {
  const t = tempatById(tempatId); if (!t) return;
  if (!S.items.length) { toast('Belum ada titipan.'); return; }
  let belum = S.items.filter(i => !(i.reads && i.reads[tempatId]));
  const semua = !belum.length || ulang;
  Object.assign(R, { tempat: t, antrian: semua ? [...S.items] : belum, pos: 0, ulang: semua, dibacaSesi: [] });
  R.fs = +(localStorage.getItem('titipdoa.fs') || 1);
  $('#reader').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (e) { /* tidak didukung */ }
  renderBaca();
}
function tutupBaca() {
  $('#reader').classList.add('hidden');
  document.body.style.overflow = '';
  wakeLock?.release?.().catch(() => {}); wakeLock = null;
  render();
}
function renderBaca() {
  const el = $('#reader');
  const t = R.tempat, n = R.antrian.length;
  const top = `<div class="rtop"><div class="loc">📍 ${esc(t.nama)}</div><div class="r">
    <button class="rx" data-r="kecil" aria-label="Huruf lebih kecil">A−</button><button class="rx" data-r="besar" aria-label="Huruf lebih besar">A+</button>
    <button class="rx" data-r="tutup" aria-label="Tutup">✕</button></div></div>`;
  if (R.pos >= n) {
    const k = R.dibacaSesi.length;
    el.innerHTML = `<div class="rwrap">${top}<div class="rdone"><div class="big">🤲</div>
      <h2>Alhamdulillah</h2><p>${k ? `${k} doa sudah kamu bacakan di ${esc(t.nama)}.` : 'Tidak ada doa baru yang ditandai.'} Semoga Allah ijabah semuanya, aamiin.</p>
      ${k ? `<button class="btn wa" data-r="kabari">✉️ Kabari teman (${k})</button>` : ''}
      <button class="btn gold" data-r="tutup">Selesai</button>
      <button class="btn ghost" data-r="ulang" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.25)">↺ Baca ulang semua</button></div></div>`;
    return;
  }
  const i = R.antrian[R.pos];
  const sudahDiSini = i.reads && i.reads[t.id];
  const dots = n <= 40 ? `<div class="dots">${R.antrian.map((_, k) => `<i class="${k < R.pos ? 'd' : k === R.pos ? 'c' : ''}"></i>`).join('')}</div>` : '';
  el.innerHTML = `<div class="rwrap">${top}${dots}
    <div class="cnt">${R.pos + 1} dari ${n}${R.ulang ? ' · baca ulang' : ` · sisa ${n - R.pos} untuk ${esc(t.nama)}`}</div>
    <div class="rcard" id="rcard" style="--fs:${R.fs * (i.doa.length > 450 ? 0.78 : i.doa.length > 250 ? 0.88 : 1)}">
      <div class="for">Titipan dari</div>
      <h2>${esc(i.nama)}</h2>
      ${i.nasab ? `<div class="nasab">${esc(i.nasab)}</div>` : ''}
      ${i.dari ? `<div class="meta">dititip lewat ${esc(i.dari)}</div>` : ''}
      <div class="doa">${esc(i.doa).replace(/^▸ (.*)\n?/gm, '<span class="sub">$1</span>')}</div>
      <div class="amin">Aamiin, ya Rabbal ‘alamin</div>
    </div>
    <div class="ractions"><button class="rb sk" data-r="lewati" aria-label="Lewati">⏭</button>
      <button class="rb ok${sudahDiSini ? ' was' : ''}" data-r="ok">${sudahDiSini && !R.dibacaSesi.includes(i.id) ? '✓ Sudah · lanjut' : '✓ Sudah kubacakan'}</button></div></div>`;
}
function majuBaca(tandai) {
  const i = R.antrian[R.pos];
  if (tandai && i) {
    i.reads = i.reads || {};
    i.reads[R.tempat.id] = Date.now();
    if (!R.dibacaSesi.includes(i.id)) R.dibacaSesi.push(i.id);
    save();
  }
  const c = $('#rcard');
  if (c) { c.classList.add('out'); setTimeout(() => { R.pos++; renderBaca(); }, 160); }
  else { R.pos++; renderBaca(); }
}
// geser kiri = lewati, geser kanan = kembali
let sx = null;
$('#reader').addEventListener('touchstart', e => { if (e.target.closest('#rcard')) sx = e.touches[0].clientX; }, { passive: true });
$('#reader').addEventListener('touchend', e => {
  if (sx == null) return;
  const dx = e.changedTouches[0].clientX - sx; sx = null;
  if (dx < -70) majuBaca(false);
  else if (dx > 70 && R.pos > 0) { R.pos--; renderBaca(); }
});

/* ---------------- kabar WA ---------------- */
function pesanKabar(i) {
  const tempat = dibaca(i).map(id => tempatById(id).nama);
  const tempatTxt = tempat.length > 1 ? tempat.slice(0, -1).join(', ') + ' dan ' + tempat[tempat.length - 1] : tempat[0] || '';
  let doa = i.doa.replace(/^(semoga|agar|supaya|biar)\s+/i, '').replace(/[.\s]+$/, '');
  doa = doa.charAt(0).toLowerCase() + doa.slice(1);
  if (doa.length > 90) doa = doa.slice(0, 87).replace(/\s+\S*$/, '') + '…';
  const panggil = i.nama.replace(/\s*\((alm|almh|almarhum|almarhumah)\.?\)/i, '');
  let s = (S.meta.template || TEMPLATE_KABAR).replace(/\{nama\}/g, panggil).replace(/\{doa\}/g, `“${doa}”`).replace(/\{tempat\}/g, tempatTxt);
  if (S.meta.pengirim) s += `\n\n— ${S.meta.pengirim}`;
  return s;
}
const kunciPenitip = i => (i.dari || i.nama).trim();
function grupPenitip(items) {
  const m = new Map();
  for (const i of items) { const k = kunciPenitip(i); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  return [...m.entries()].map(([nama, list]) => ({ nama, list, id: list[0].id, kabar: list.every(x => x.kabar) }));
}
function daftarTempat(ids) {
  const t = ids.map(id => tempatById(id).nama);
  return t.length > 1 ? t.slice(0, -1).join(', ') + ' dan ' + t[t.length - 1] : t[0] || '';
}
function pesanKabarGrup(nama, list) {
  const bersih = i => i.nama.replace(/\s*\((alm|almh|almarhum|almarhumah)\.?\)/i, '');
  const tempatSama = new Set(list.map(i => dibaca(i).join('|'))).size === 1;
  if (tempatSama) {
    let s = `Assalamu'alaikum ${nama} 🤍\nAlhamdulillah, ${list.length} titipan doamu sudah kubacakan di ${daftarTempat(dibaca(list[0]))}:\n` +
      list.map(i => `• ${bersih(i)}`).join('\n') + `\nSemoga Allah ijabah semuanya, aamiin 🤲`;
    if (S.meta.pengirim) s += `\n\n— ${S.meta.pengirim}`;
    return s;
  }
  let s = `Assalamu'alaikum ${nama} 🤍\nAlhamdulillah, ${list.length} titipan doamu sudah kubacakan:\n` +
    list.map(i => `• untuk ${i.nama.replace(/\s*\((alm|almh|almarhum|almarhumah)\.?\)/i, '')} — di ${daftarTempat(dibaca(i))}`).join('\n') +
    `\nSemoga Allah ijabah semuanya, aamiin 🤲`;
  if (S.meta.pengirim) s += `\n\n— ${S.meta.pengirim}`;
  return s;
}
function kirimKabar(id) {
  const i0 = S.items.find(x => x.id === id); if (!i0) return;
  const list = S.items.filter(x => kunciPenitip(x) === kunciPenitip(i0) && dibaca(x).length);
  if (!list.length) return;
  const i = list.find(x => x.hp) || i0;
  const teks = list.length > 1 ? pesanKabarGrup(kunciPenitip(i0), list) : pesanKabar(list[0]);
  let hp = (i.hp || '').replace(/[^\d+]/g, '');
  if (hp.startsWith('+')) hp = hp.slice(1); else if (hp.startsWith('0')) hp = '62' + hp.slice(1);
  window.open(`https://wa.me/${hp}?text=${encodeURIComponent(teks)}`, '_blank');
  const now = Date.now(); list.forEach(x => { x.kabar = now; }); save();
}
function sheetKabariSesi(ids) {
  const list = ids.map(id => S.items.find(x => x.id === id)).filter(Boolean);
  openSheet(`<div class="shead"><h2>Kabari teman</h2><button class="x" data-close>✕</button></div>
    <p class="note" style="margin:-4px 2px 10px">Satu pesan per penitip. Ketuk “Kirim” untuk membuka WhatsApp dengan pesan yang sudah jadi.</p>
    <div class="box">${grupPenitip(list).map(rowKabar).join('')}</div>`);
}
function rowKabar(g) {
  return `<div class="mini-row">${av(g.nama, 's')}<div class="it"><b style="font-size:13.5px">${esc(g.nama)}</b><p style="font-size:11.5px">${g.list.length > 1 ? g.list.length + ' doa · ' : ''}${esc(daftarTempat([...new Set(g.list.flatMap(dibaca))]))}</p></div>
    <button class="btn ${g.kabar ? 'ghost' : 'wa'} sm" style="width:auto;padding:0 14px" data-kabar="${g.id}">${g.kabar ? '✓ Terkirim' : 'Kirim'}</button></div>`;
}

function imporData(s) {
  if (!S.items.length) {
    if (confirm(`Masukkan ${s.items.length} titipan dari file ini?`)) { if (!s.tempat) s.tempat = S.tempat; if (!s.pengingat) s.pengingat = S.pengingat; if (!s.meta) s.meta = S.meta; S = s; save(); render(); toast(`${s.items.length} titipan masuk 🤲`); }
    return;
  }
  const lama = new Map(S.items.map(i => [i.id, i]));
  // `ganti: [id lama]` → kartu gabungan menggantikan kartu-kartu lama; tempat yang sudah dibacakan di SEMUA kartu lama ikut terbawa
  const hapus = new Set();
  const siap = s.items.map(i => {
    const olds = (i.ganti || []).map(id => lama.get(id)).filter(Boolean);
    if (!olds.length || lama.has(i.id)) return i;
    olds.forEach(o => hapus.add(o.id));
    const reads = {};
    for (const t of S.tempat) { const ts = olds.map(o => o.reads && o.reads[t.id]); if (ts.every(Boolean)) reads[t.id] = Math.max(...ts); }
    const n = { ...i, reads };
    if (olds.every(o => o.kabar)) n.kabar = Math.max(...olds.map(o => o.kabar));
    if (!n.hp) n.hp = (olds.find(o => o.hp) || {}).hp || '';
    return n;
  });
  const baru = siap.filter(i => !lama.has(i.id));
  const ubah = siap.filter(i => lama.has(i.id) && (i.diubah || 0) > (lama.get(i.id).diubah || 0));
  if (!baru.length && !ubah.length && !hapus.size) return toast('Semua titipan di file ini sudah ada.');
  const teks = hapus.size
    ? `Rapikan: ${hapus.size} kartu lama digabung menjadi ${baru.length} kartu${ubah.length ? `, ${ubah.length} kartu diperbarui` : ''}`
    : [baru.length && `${baru.length} titipan baru`, ubah.length && `${ubah.length} titipan diperbarui`].filter(Boolean).join(' dan ');
  if (!confirm(`${teks}? Tanda “sudah dibacakan” tetap tersimpan.`)) return;
  for (const i of ubah) {
    const o = lama.get(i.id);
    for (const k of ['nama', 'nasab', 'doa', 'kat', 'dari', 'diubah']) if (k in i) o[k] = i[k];
    if (i.hp && !o.hp) o.hp = i.hp;
  }
  S.items = S.items.filter(i => !hapus.has(i.id));
  S.items.push(...baru.map(({ ganti, ...i }) => i));
  // urutan mengikuti file; titipan yang hanya ada di HP tetap di belakang
  const pos = new Map(s.items.map((i, k) => [i.id, k]));
  S.items.sort((x, y) => (pos.has(x.id) ? pos.get(x.id) : 1e9) - (pos.has(y.id) ? pos.get(y.id) : 1e9));
  save(); render(); toast(`${teks} 🤲`);
}

/* ---------------- kalender (.ics) ---------------- */
function unduhICS() {
  const pad = n => String(n).padStart(2, '0');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Titip Doa//ID', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Titip Doa'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const d0 = new Date(S.meta.mulai + 'T00:00'), hari = hariRentang();
  for (let h = 0; h < hari; h++) {
    const d = new Date(d0); d.setDate(d.getDate() + h);
    const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    for (const p of S.pengingat) {
      if (!/^\d{2}:\d{2}$/.test(p.jam)) continue;
      const [hh, mm] = p.jam.split(':');
      const end = new Date(d); end.setHours(+hh, +mm + 15);
      const ymdE = `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
      const ics = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
      lines.push('BEGIN:VEVENT', `UID:${ymd}-${p.id}@titipdoa`, `DTSTAMP:${stamp}`,
        `DTSTART:${ymd}T${hh}${mm}00`, `DTEND:${ymdE}`,
        `SUMMARY:📿 ${ics(p.label || 'Bacakan titipan doa')}`,
        `DESCRIPTION:${ics('Buka aplikasi Titip Doa → Tempat → pilih lokasi → bacakan doa yang belum.')}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics(p.label || 'Titip Doa')}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    }
  }
  lines.push('END:VCALENDAR');
  unduh('pengingat-titip-doa.ics', lines.join('\r\n'), 'text/calendar');
}
function unduh(nama, isi, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isi], { type }));
  a.download = nama; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------------- event ---------------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('button, [data-close]'); if (!b) return;
  const d = b.dataset;

  if (d.close !== undefined) return closeSheet();
  if (d.v) { ui.view = d.v; return render(); }
  if (d.go) { ui.view = d.go; return render(); }
  if (b.id === 'fab') return sheetTambah(ui.tambahMode || 'tempel');
  if (d.filter) { ui.filter = d.filter; return render(); }
  if (d.item) return sheetItem(d.item);
  if (d.baca) return bukaBaca(d.baca, !S.items.some(i => !(i.reads && i.reads[d.baca])));
  if (d.mode) return sheetTambah(d.mode);
  if (d.kabar) { kirimKabar(d.kabar); b.textContent = '✓ Terkirim'; b.className = 'btn ghost sm'; b.style.width = 'auto'; b.style.padding = '0 14px'; return; }
  if (d.edit) return sheetEdit(d.edit);
  if (d.simpanedit) {
    const f = bacaForm(); if (!f.nama || !f.doa) return toast('Nama dan doa wajib diisi.');
    Object.assign(S.items.find(x => x.id === d.simpanedit), f, { diubah: Date.now() }); save(); toast('Tersimpan'); return sheetItem(d.simpanedit);
  }
  if (d.hapus) {
    const i = S.items.find(x => x.id === d.hapus);
    if (confirm(`Hapus titipan untuk ${i.nama}?`)) { S.items = S.items.filter(x => x.id !== d.hapus); save(); closeSheet(); toast('Dihapus'); }
    return;
  }
  if (d.toggle) {
    const [iid, tid] = d.toggle.split('|'); const i = S.items.find(x => x.id === iid);
    i.reads = i.reads || {};
    if (i.reads[tid]) delete i.reads[tid]; else i.reads[tid] = Date.now();
    save(); return sheetItem(iid);
  }
  if (d.drm !== undefined) { draft.splice(+d.drm, 1); return renderDraft(); }
  if (d.pdel) { S.pengingat = S.pengingat.filter(p => p.id !== d.pdel); save(); return render(); }
  if (d.tdel) {
    const t = tempatById(d.tdel);
    if (confirm(`Hapus tempat “${t.nama}”? Tanda dibaca di tempat ini ikut hilang.`)) {
      S.tempat = S.tempat.filter(x => x.id !== d.tdel); S.items.forEach(i => i.reads && delete i.reads[d.tdel]); save(); sheetTempat();
    }
    return;
  }
  if (d.tup) {
    const k = S.tempat.findIndex(x => x.id === d.tup);
    if (k > 0) { [S.tempat[k - 1], S.tempat[k]] = [S.tempat[k], S.tempat[k - 1]]; save(); sheetTempat(); }
    return;
  }

  // reader
  if (d.r) {
    if (d.r === 'tutup') return tutupBaca();
    if (d.r === 'ok') return majuBaca(true);
    if (d.r === 'lewati') return majuBaca(false);
    if (d.r === 'ulang') return bukaBaca(R.tempat.id, true);
    if (d.r === 'besar' || d.r === 'kecil') {
      R.fs = Math.min(1.8, Math.max(0.7, R.fs + (d.r === 'besar' ? 0.12 : -0.12)));
      localStorage.setItem('titipdoa.fs', R.fs); return renderBaca();
    }
    if (d.r === 'kabari') { const ids = R.dibacaSesi; tutupBaca(); return sheetKabariSesi(ids); }
  }

  switch (d.act) {
    case 'tambah': return sheetTambah('tempel');
    case 'tempelClip':
      try { $('#tempelan').value = await navigator.clipboard.readText(); } catch (err) { toast('Tekan lama kotak di atas lalu pilih Tempel.'); }
      return;
    case 'urai': {
      const v = $('#tempelan').value.trim();
      if (v.startsWith('{')) { try { const s = JSON.parse(v); if (s.v === 1 && Array.isArray(s.items)) { closeSheet(); return imporData(s); } } catch (err) { /* bukan JSON */ } }
      draft = parseWA(v); return renderDraft();
    }
    case 'simpanDraft': {
      const ok = draft.filter(x => x.nama.trim() && x.doa.trim());
      if (ok.length < draft.length) return toast('Masih ada nama atau doa yang kosong.');
      const now = Date.now();
      ok.forEach((x, k) => S.items.push({ id: uid(), nama: x.nama.trim(), doa: x.doa.trim(), kat: x.kat, dari: x.dari || '', hp: '', dibuat: now + k, reads: {} }));
      save(); ui.filter = 'semua'; ui.urut = 'urutan'; closeSheet(); toast(`${ok.length} titipan tersimpan 🤲`); return;
    }
    case 'simpanSatu': {
      const f = bacaForm(); if (!f.nama || !f.doa) return toast('Nama dan doa wajib diisi.');
      S.items.push({ id: uid(), ...f, dibuat: Date.now(), reads: {} }); save();
      toast('Tersimpan 🤲'); return sheetTambah('ketik');
    }
    case 'aturTempat': return sheetTempat();
    case 'tTambah': S.tempat.push({ id: 't' + uid(), em: '📍', nama: 'Tempat baru', ket: '' }); save(); return sheetTempat();
    case 'pTambah': S.pengingat.push({ id: 'p' + uid(), jam: '21:00', label: 'Bacakan titipan doa' }); save(); return render();
    case 'ics': return unduhICS();
    case 'ekspor': {
      const tg = new Date().toISOString().slice(0, 10);
      return unduh(`titip-doa-cadangan-${tg}.json`, JSON.stringify(S, null, 1), 'application/json');
    }
    case 'impor': return $('#fileImpor').click();
    case 'resetBaca':
      if (confirm('Hapus semua tanda “sudah dibacakan”? Titipan tetap ada.')) { S.items.forEach(i => { i.reads = {}; delete i.kabar; }); save(); render(); toast('Tanda dibaca dihapus'); }
      return;
    case 'hapusSemua':
      if (confirm('Hapus SEMUA titipan dan pengaturan dari HP ini?') && confirm('Yakin? Ini tidak bisa dibatalkan kecuali punya cadangan.')) { S = blank(); save(); render(); toast('Semua data dihapus'); }
      return;
  }
});

document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'cari') { ui.q = t.value; const pos = t.selectionStart; render(); const c = $('#cari'); c.focus(); c.setSelectionRange(pos, pos); return; }
  if (d.dn !== undefined) { draft[+d.dn].nama = t.value; draft[+d.dn].kat = tebakKategori(t.value + ' ' + draft[+d.dn].doa); return; }
  if (d.dd !== undefined) { draft[+d.dd].doa = t.value; autoGrow(t); return; }
  if (d.plabel) { S.pengingat.find(p => p.id === d.plabel).label = t.value; return save(); }
  if (d.tnama) { tempatById(d.tnama).nama = t.value; return save(); }
  if (d.tem) { tempatById(d.tem).em = t.value; return save(); }
  if (t.id === 'pengirim') { S.meta.pengirim = t.value; return save(); }
  if (t.id === 'template') { S.meta.template = t.value; return save(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'urut') { ui.urut = t.value; return render(); }
  if (d.pjam) { S.pengingat.find(p => p.id === d.pjam).jam = t.value; save(); return; }
  if (t.id === 'mulai' || t.id === 'selesai') {
    S.meta[t.id] = t.value;
    if (t.id === 'mulai' && (!S.meta.selesai || S.meta.selesai < t.value)) {
      const x = new Date(t.value + 'T00:00'); x.setDate(x.getDate() + 8);
      S.meta.selesai = x.toISOString().slice(0, 10);
    }
    save(); return render();
  }
  if (t.id === 'fileImpor' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const s = JSON.parse(r.result);
        if (!s || s.v !== 1 || !Array.isArray(s.items)) throw 0;
        imporData(s);
      } catch (err) { toast('File cadangan tidak dikenali.'); }
      t.value = '';
    };
    r.readAsText(t.files[0]);
  }
});
document.addEventListener('keydown', e => {
  if ($('#reader').classList.contains('hidden')) { if (e.key === 'Escape' && !$('#sheet').classList.contains('hidden')) closeSheet(); return; }
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); majuBaca(true); }
  else if (e.key === 'ArrowLeft' && R.pos > 0) { R.pos--; renderBaca(); }
  else if (e.key === 'Escape') tutupBaca();
});

render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

// untuk pengujian
window.__titipdoa = { parseWA, tebakKategori, pesanKabar };
