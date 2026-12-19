// Caka dan Kailnya — data permainan (Danau Toba)
export const VERSION = 3;

// Bagian hari dari jam (0–24)
export const BAGIAN = {
  subuh: { nama: 'Subuh', ic: '🌄' },
  pagi: { nama: 'Pagi', ic: '🌅' },
  siang: { nama: 'Siang', ic: '☀️' },
  sore: { nama: 'Sore', ic: '🌇' },
  malam: { nama: 'Malam', ic: '🌙' },
};
export const bagianDari = (h) => h >= 4 && h < 6 ? 'subuh' : h >= 6 && h < 10 ? 'pagi' : h >= 10 && h < 15 ? 'siang' : h >= 15 && h < 18 ? 'sore' : 'malam';
// 1 jam permainan = 30 detik → satu hari ±12 menit
export const DETIK_PER_JAM = 30;

// Cuaca terjadwal: pola 3 hari supaya anak bisa belajar menunggu
//  hari%3 = 1 cerah · 2 hujan subuh (03–06) → pagi setelah hujan · 0 hujan sore (15–17)
export function cuaca(hari, h) {
  const pola = hari % 3;
  const hujan = pola === 2 ? [3, 6] : pola === 0 ? [15, 17] : null;
  if (!hujan) return { hujan: false, setelah: false, nanti: null };
  const [a, b] = hujan;
  return { hujan: h >= a && h < b, setelah: h >= b && h < b + 3.5, nanti: h < a ? a : null, jam: hujan };
}
// Malam purnama: malam hari genap (malam yang dimulai jam 18). Jam 0–4 ikut malam hari sebelumnya.
export const purnama = (hari, h) => { const malamHari = h < 6 ? hari - 1 : hari; return malamHari % 2 === 0; };

export const UMPAN = [
  { id: 'cacing', ic: '🪱', nama: 'Cacing' },
  { id: 'pelet', ic: '🟤', nama: 'Pelet' },
  { id: 'nasi', ic: '🍚', nama: 'Nasi' },
  { id: 'jagung', ic: '🌽', nama: 'Jagung' },
  { id: 'roti', ic: '🍞', nama: 'Roti' },
  { id: 'jangkrik', ic: '🦗', nama: 'Jangkrik' },
  { id: 'katak', ic: '🐸', nama: 'Katak tiruan' },
  { id: 'potongan', ic: '🐟', nama: 'Potongan ikan' },
  { id: 'lumut', ic: '🌿', nama: 'Lumut' },
  { id: 'nasidaun', ic: '🍙', nama: 'Nasi daun pisang', kunci: 'dongeng' },
];
export const umpanById = Object.fromEntries(UMPAN.map(u => [u.id, u]));

// Zona di Danau Toba (koordinat dunia 3D). r = jari-jari zona.
export const ZONA = [
  { id: 'keramba', ic: '🛖', nama: 'Keramba', x: 8, z: -30, r: 10 },
  { id: 'eceng', ic: '🌿', nama: 'Eceng gondok', x: -28, z: -27, r: 9 },
  { id: 'dermaga', ic: '🪵', nama: 'Dermaga batu', x: -19, z: -38, r: 5.5 },
  { id: 'pasir', ic: '🏖️', nama: 'Tepi pasir', x: -46, z: -36, r: 7 },
  { id: 'muara', ic: '🏞️', nama: 'Muara sungai', x: 4, z: -62, r: 8 },
  { id: 'sawah', ic: '🌾', nama: 'Pinggir sawah', x: 30, z: -50, r: 8 },
  { id: 'batu', ic: '🪨', nama: 'Batu Gantung', x: -58, z: -31, r: 7, kunci: 'dongeng' },
  { id: 'tengah', ic: '🌊', nama: 'Tengah danau', x: 0, z: 0, r: 999 },
];
export function zonaDi(x, z) {
  let best = null, bd = 1;
  for (const zn of ZONA) { if (zn.id === 'tengah') continue; const d = Math.hypot(x - zn.x, z - zn.z) / zn.r; if (d < bd) { bd = d; best = zn; } }
  return best || ZONA.find(z => z.id === 'tengah');
}

// Ikan Danau Toba + syarat. bin: 1★ … 5★, 6 = 👑 legenda.
// kuat = tarikan (0..1), lincah = seberapa sering melawan, cm = [min,max]
export const TOBA = [
  { k: 'nila', bin: 1, zona: ['keramba'], waktu: ['subuh', 'pagi', 'siang', 'sore', 'malam'], umpan: ['pelet'], kuat: .3, lincah: .3, cm: [18, 34], kg: 1.6,
    hint: 'Nila tinggal di keramba apung. Ia suka sekali pelet!' },
  { k: 'mujair', bin: 1, zona: ['pasir'], waktu: ['pagi', 'siang', 'sore'], umpan: ['cacing'], kuat: .3, lincah: .35, cm: [12, 24], kg: 1.4,
    hint: 'Mujair suka main di air dangkal dekat tepi pasir. Pakai cacing, waktu terang.' },
  { k: 'bilih', bin: 1, zona: ['tengah'], waktu: ['pagi', 'siang'], umpan: ['pelet'], kuat: .2, lincah: .5, cm: [9, 14], kg: .9, rombongan: 3,
    hint: 'Ikan bilih berenang bergerombol di tengah danau waktu terang. Coba pelet!' },
  { k: 'porapora', bin: 1, zona: ['dermaga'], waktu: ['pagi', 'siang'], umpan: ['nasi'], kuat: .25, lincah: .4, cm: [8, 14], kg: .9,
    hint: 'Wader bintik sembunyi di sela batu dermaga. Ia suka butiran nasi, pagi atau siang.' },
  { k: 'mas', bin: 2, zona: ['keramba'], waktu: ['pagi', 'sore'], umpan: ['jagung'], kuat: .55, lincah: .35, cm: [30, 55], kg: 1.5,
    hint: 'Ikan mas makan di dasar dekat keramba waktu pagi atau sore. Umpannya jagung manis!' },
  { k: 'lele', bin: 2, zona: ['sawah'], waktu: ['malam'], umpan: ['cacing'], kuat: .5, lincah: .4, cm: [25, 45], kg: .8,
    hint: 'Lele keluar malam hari di air keruh pinggir sawah. Kumisnya bisa mencium cacing.' },
  { k: 'sepat', bin: 2, zona: ['eceng'], waktu: ['siang'], umpan: ['roti'], kuat: .25, lincah: .5, cm: [8, 15], kg: 1,
    hint: 'Sepat suka berteduh di bawah eceng gondok saat siang. Remahan roti kesukaannya.' },
  { k: 'betok', bin: 2, zona: ['eceng'], waktu: ['subuh', 'pagi', 'siang', 'sore', 'malam'], umpan: ['jangkrik'], cuaca: 'hujan', kuat: .4, lincah: .55, cm: [10, 20], kg: 1.2,
    hint: 'Ikan betok baru keluar kalau HUJAN turun. Ia suka jangkrik, di dekat eceng gondok.' },
  { k: 'gabus', bin: 3, zona: ['eceng'], waktu: ['pagi'], umpan: ['katak'], kuat: .7, lincah: .55, cm: [35, 70], kg: 1.6,
    hint: 'Gabus pemburu di sela eceng gondok waktu pagi. Ia menyergap katak tiruan. Tarikannya kuat!' },
  { k: 'belut', bin: 3, zona: ['sawah'], waktu: ['malam'], umpan: ['potongan'], kuat: .55, lincah: .75, cm: [40, 70], kg: .22,
    hint: 'Belut keluar dari lubang lumpur pinggir sawah waktu malam. Ia suka potongan ikan. Licin sekali!' },
  { k: 'lobster', bin: 3, zona: ['dermaga'], waktu: ['malam'], umpan: ['potongan'], kuat: .45, lincah: .7, cm: [12, 22], kg: 1.2,
    hint: 'Lobster capit merah jalan-jalan di celah batu dermaga waktu malam. Beri potongan ikan.' },
  { k: 'jurung', bin: 4, zona: ['muara'], waktu: ['subuh'], umpan: ['lumut'], mesin: 'mati', senar: true, kuat: .9, lincah: .6, cm: [50, 90], kg: 1.7,
    hint: 'Ikan jurung besar sekali. Ia makan lumut di muara sungai waktu subuh. Kalau dengar mesin, langsung kabur!' },
  { k: 'batak', bin: 5, zona: ['muara'], waktu: ['pagi'], umpan: ['lumut'], cuaca: 'setelah', kuat: .75, lincah: .5, cm: [30, 50], kg: 1.5, lindung: true,
    hint: 'Ihan Batak hanya muncul di muara sungai, pagi hari SETELAH HUJAN. Ia suka lumut.' },
  { k: 'masemas', bin: 6, zona: ['batu'], waktu: ['malam'], umpan: ['nasidaun'], bulan: 'purnama', kuat: .8, lincah: .5, cm: [90, 110], kg: 1.6, legenda: true, kunci: 'dongeng',
    hint: 'Dalam dongeng, Ikan Mas Emas muncul dekat Batu Gantung pada malam bulan purnama. Umpannya nasi dibungkus daun pisang.' },
];
export const tobaByK = Object.fromEntries(TOBA.map(f => [f.k, f]));
export const BIN = ['', '★', '★★', '★★★', '★★★★', '★★★★★', '👑'];
export const BIN_NAMA = ['', 'Umum', 'Mudah', 'Perlu trik', 'Langka', 'Sangat langka', 'Legenda'];
export const BIN_WARNA = ['', '#e6f4e0', '#e6f4e0', '#fff1c8', '#ffe0c8', '#ffd8e0', '#ffe9a0'];
export const SENAR_KUAT_SETELAH = 6;   // jenis ikan
export const DONGENG_SETELAH = 10;     // jenis ikan

// Cek syarat satu ikan terhadap keadaan sekarang → daftar syarat {ic, label, nilai, ok}
export function syarat(f, st) {
  const L = [];
  const zn = ZONA.find(z => z.id === f.zona[0]);
  L.push({ ic: '📍', label: 'Tempat', nilai: `${zn.ic} ${zn.nama}`, ok: f.zona.includes(st.zona) });
  const semua = f.waktu.length >= 5;
  L.push({ ic: '🕐', label: 'Waktu', nilai: semua ? '🕐 Kapan saja' : f.waktu.map(w => `${BAGIAN[w].ic} ${BAGIAN[w].nama}`).join(' / '), ok: f.waktu.includes(st.bagian) });
  L.push({ ic: '🎣', label: 'Umpan', nilai: f.umpan.map(u => `${umpanById[u].ic} ${umpanById[u].nama}`).join(' / '), ok: f.umpan.includes(st.umpan) });
  if (f.cuaca === 'hujan') L.push({ ic: '🌧️', label: 'Cuaca', nilai: '🌧️ Sedang hujan', ok: st.hujan });
  if (f.cuaca === 'setelah') L.push({ ic: '🌈', label: 'Cuaca', nilai: '🌈 Setelah hujan', ok: st.setelah });
  if (f.mesin === 'mati') L.push({ ic: '🔇', label: 'Perahu', nilai: '🔇 Mesin mati', ok: !st.mesin });
  if (f.bulan === 'purnama') L.push({ ic: '🌕', label: 'Bulan', nilai: '🌕 Purnama', ok: st.purnama && st.bagian === 'malam' });
  if (f.senar) L.push({ ic: '🧵', label: 'Senar', nilai: '🧵 Senar Kuat', ok: st.senar });
  return L;
}

// Fakta ikan untuk anak (kalimat pendek, sesuai fakta). Kartu tangkapan menampilkan 1 fakta bergiliran, Buku Ikan semuanya.
export const FAKTA = {
  nila: ['🌍 Nila berasal dari Sungai Nil di Afrika. Namanya juga dari sana!', '🦓 Ciri khasnya: ekornya bergaris-garis hitam.', '👄 Induk nila menyimpan telur di dalam mulutnya sampai menetas.'],
  mujair: ['👨‍🌾 Namanya dari Pak Mujair, orang Blitar yang menemukannya di pantai tahun 1939.', '🧂 Mujair bisa hidup di air tawar, juga di air payau (campuran air laut).', '👄 Ibu mujair melindungi anaknya di dalam mulut. Kalau ada bahaya, anaknya masuk ke mulut ibu!'],
  bilih: ['🏞️ Bilih asalnya dari Danau Singkarak, Sumatra Barat. Sekitar tahun 2003 dibawa ke Danau Toba.', '🗣️ Di Danau Toba, warga menyebut bilih "ikan pora-pora".', '🐟 Bilih selalu berenang bergerombol, ratusan ekor sekaligus.'],
  porapora: ['⚫ Lihat dua titik hitamnya: satu di bawah sirip punggung, satu di pangkal ekor.', '🐟 Ikan kecil ini suka berenang bergerombol di air yang jernih.', '🐛 Makanannya serangga kecil, lumut, dan biji yang jatuh ke air.'],
  mas: ['🥘 Ikan mas arsik adalah masakan khas Batak, disajikan di acara adat.', '🧔 Ikan mas punya 4 kumis kecil di dekat mulutnya.', '🌏 Aslinya dari daratan Asia dan Eropa. Sekarang dipelihara di seluruh Indonesia.'],
  lele: ['🧔 Lele punya 8 kumis untuk meraba makanan di air yang keruh.', '🌬️ Lele bisa mengambil napas dari udara, jadi tahan hidup di lumpur.', '⚠️ Hati-hati! Sirip dadanya punya duri tajam bernama patil.'],
  sepat: ['🧵 Sirip perutnya panjang seperti benang, dipakai untuk meraba-raba.', '🫧 Sepat jantan membuat sarang dari gelembung udara di permukaan air.', '⚫ Ada dua titik hitam di badannya. Matanya jadi seperti titik ketiga!'],
  betok: ['🚶 Betok bisa "berjalan" di darat memakai tutup insangnya yang berduri.', '🌬️ Betok bisa bernapas dari udara, jadi tahan lama di luar air.', '🌧️ Kalau hujan, betok suka naik ke pinggir sawah dan kolam.'],
  gabus: ['🌬️ Gabus naik ke permukaan air untuk menghirup udara.', '👪 Ayah dan ibu gabus menjaga anak-anaknya. Anak gabus berwarna merah oranye!', '🩹 Ikan gabus sering dimasak untuk orang yang baru sembuh dari sakit atau luka.'],
  belut: ['🐍 Belut bukan ular, tapi ikan! Badannya licin dan tidak bersisik.', '🕳️ Belut tinggal di lubang lumpur sawah dan keluar di malam hari.', '🔄 Belut muda semuanya betina. Setelah besar, banyak yang berubah jadi jantan!'],
  lobster: ['🦞 Lobster bukan ikan! Ia keluarga udang dan punya 10 kaki, termasuk capitnya.', '🔴 Lobster jantan punya tanda merah di capitnya.', '🌏 Asalnya dari Australia. Ia berganti kulit berkali-kali supaya bisa tumbuh besar.'],
  jurung: ['🪨 Bibirnya tebal untuk mengikis lumut di batu.', '💧 Jurung suka sungai yang airnya dingin, jernih, dan mengalir deras.', '🙏 Di Kuningan, Jawa Barat, ikan ini disebut "ikan dewa" dan tidak boleh ditangkap.'],
  batak: ['🏞️ Ihan Batak hanya ada di Danau Toba dan sungai di sekitarnya. Tidak ada di tempat lain di dunia!', '🎎 Dulu ihan disajikan dalam upacara adat Batak sebagai tanda doa dan berkah.', '🌱 Sekarang ihan sangat langka. Kalau menemukannya, lepaskan supaya tetap ada.'],
  masemas: ['📖 Dongeng: pemuda bernama Toba memancing ikan mas emas yang berubah menjadi seorang putri.', '🏝️ Dongeng: Pulau Samosir di tengah danau dinamai dari Samosir, anak dalam dongeng itu.', '🌋 Fakta: Danau Toba terbentuk dari letusan gunung api raksasa sekitar 74.000 tahun lalu. Ini danau gunung api terbesar di dunia!'],
};
