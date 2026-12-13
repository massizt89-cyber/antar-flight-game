// ANTAR — data bernama: pulau, rute, muatan, pelanggan, upgrade, radio.
// Satu-satunya file yang memegang angka-angka dunia; semua sistem lain membaca dari sini.
var ANTAR_DATA = {
  // 12 pulau: 8 di jalur kampanye + 4 pulau pemandangan (dilewati, ada pasarnya).
  islands: [
    { name: 'Jakarta',  x: -280, z: 0,   r: 42, h: 6,  theme: 'kota',    landmark: 'Monas Mini',      cheap: 'Obat Herbal Jawa', dear: 'Kopi Gayo' },
    { name: 'Bandung',  x: -200, z: -60, r: 36, h: 12, theme: 'kebun',   landmark: 'Kawah Putih',     cheap: 'Teh Bandung',      dear: 'Ikan Asin Bali' },
    { name: 'Yogyakarta', x: -120, z: 40, r: 38, h: 9, theme: 'sawah',  landmark: 'Candi Prambanan', cheap: 'Obat Herbal Jawa', dear: 'Pala Banda' },
    { name: 'Surabaya', x: -40,  z: -40, r: 40, h: 7,  theme: 'kota',    landmark: 'Jembatan Suramadu', cheap: 'Garam Madura',    dear: 'Kain Tenun Sumba' },
    { name: 'Bali',     x: 40,   z: 30,  r: 38, h: 14, theme: 'sawah',   landmark: 'Pura Uluwatu',    cheap: 'Ikan Asin Bali',   dear: 'Teh Bandung' },
    { name: 'Lombok',   x: 120,  z: -30, r: 34, h: 16, theme: 'gunung',  landmark: 'Gunung Rinjani',  cheap: 'Kayu Cendana',     dear: 'Kopi Gayo' },
    { name: 'Makassar', x: 200,  z: 40,  r: 40, h: 8,  theme: 'kota',    landmark: 'Benteng Rotterdam', cheap: 'Cengkeh',         dear: 'Teh Bandung' },
    { name: 'Banda',    x: 280,  z: -10, r: 30, h: 11, theme: 'rempah',  landmark: 'Benteng Belgica',  cheap: 'Pala Banda',       dear: 'Garam Madura' },
    { name: 'Aceh',     x: -260, z: 110, r: 30, h: 10, theme: 'gunung',  landmark: 'Masjid Baiturrahman', cheap: 'Kopi Gayo',      dear: 'Cengkeh' },
    { name: 'Madura',   x: -60,  z: 100, r: 28, h: 5,  theme: 'garam',   landmark: 'Tambak Garam',    cheap: 'Garam Madura',     dear: 'Kayu Cendana' },
    { name: 'Sumba',    x: 80,   z: 120, r: 32, h: 9,  theme: 'tenun',   landmark: 'Bukit Wairinding', cheap: 'Kain Tenun Sumba', dear: 'Pala Banda' },
    { name: 'Flores',   x: 170,  z: -110, r: 30, h: 13, theme: 'gunung', landmark: 'Danau Kelimutu',  cheap: 'Kayu Cendana',     dear: 'Kopi Gayo' }
  ],

  // 7 rute kampanye: dari → ke, arah monsun (derajat, 0 = timur), kekuatan angin.
  legs: [
    { from: 'Jakarta',    to: 'Bandung',    title: 'Rute Kopi Pagi',      windDir: 90,  wind: 3, note: 'Angin tenang, cocok pemanasan.' },
    { from: 'Bandung',    to: 'Yogyakarta', title: 'Rute Sawah Hijau',    windDir: 100, wind: 4, note: 'Monsun mulai terasa dari barat.' },
    { from: 'Yogyakarta', to: 'Surabaya',   title: 'Rute Garam Madura',   windDir: 80,  wind: 4, note: 'Terbang rendah hemat bahan bakar.' },
    { from: 'Surabaya',   to: 'Bali',       title: 'Rute Pura Senja',     windDir: 70,  wind: 5, note: 'Angin searah — gas tipis-tipis.' },
    { from: 'Bali',       to: 'Lombok',     title: 'Selat Lombok',        windDir: 60,  wind: 7, note: 'Selat sempit, angin kencang!' },
    { from: 'Lombok',     to: 'Makassar',   title: 'Rute Laut Flores',    windDir: 50,  wind: 5, note: 'Perjalanan jauh, isi tangki penuh.' },
    { from: 'Makassar',   to: 'Banda',      title: 'Rute Rempah Terjauh', windDir: 40,  wind: 8, note: 'Badai monsun — bayaran 2x, risiko 2x.' }
  ],

  // 9 muatan bernama. harga = harga dasar (Rp ribu); murah di pulau 'cheap', mahal di 'dear'.
  goods: [
    { name: 'Kopi Gayo',       base: 42, weight: 3, fragile: false },
    { name: 'Pala Banda',      base: 55, weight: 2, fragile: false },
    { name: 'Cengkeh',         base: 38, weight: 2, fragile: false },
    { name: 'Kain Tenun Sumba', base: 68, weight: 2, fragile: true },
    { name: 'Garam Madura',    base: 12, weight: 4, fragile: false },
    { name: 'Obat Herbal Jawa', base: 30, weight: 2, fragile: true },
    { name: 'Teh Bandung',     base: 24, weight: 2, fragile: false },
    { name: 'Ikan Asin Bali',  base: 18, weight: 3, fragile: false },
    { name: 'Kayu Cendana',    base: 75, weight: 4, fragile: false }
  ],

  // 8 pelanggan bernama — satu per pulau tujuan kampanye + kritikus di Banda.
  customers: [
    { name: 'Pak RT',    island: 'Bandung',    line: 'Kopi buat rapat warga, jangan telat ya!' },
    { name: 'Mbak Sari',  island: 'Yogyakarta', line: 'Jamu buat ibu, dibungkus rapi ya Mas.' },
    { name: 'Bang Jago',  island: 'Surabaya',   line: 'Garamnya buat tambak, berat tidak apa.' },
    { name: 'Bu Lastri',  island: 'Bali',       line: 'Ikan asin buat warung, yang segar ya.' },
    { name: 'Mas Dedi',   island: 'Lombok',     line: 'Cendana buat ukiran, hati-hati pecah.' },
    { name: 'Kak Rani',   island: 'Makassar',   line: 'Cengkeh buat dapur, aromanya juara.' },
    { name: 'Bang Udin',  island: 'Banda',      line: 'Pala asli Banda, jangan sampai basah.' },
    { name: 'Pak Tanto',  island: 'Banda',      line: 'Saya kritikus rasa. SEMPURNA atau jangan datang.', critic: true }
  ],

  // 6 upgrade hanggar bernama.
  upgrades: [
    { id: 'turbo',    name: 'Mesin Turbo',        cost: 80,  desc: 'Kecepatan maks +20%.',            apply: { maxSpeed: 1.20 } },
    { id: 'sayap',    name: 'Sayap Lebar',        cost: 120, desc: 'Belokan +25% lebih lincah.',     apply: { turn: 1.25 } },
    { id: 'tangki',   name: 'Tangki Cadangan',    cost: 150, desc: 'Bahan bakar +40%.',              apply: { fuel: 1.40 } },
    { id: 'instrumen', name: 'Instrumen Presisi', cost: 100, desc: 'Radius drop +30% lebih longgar.', apply: { dropR: 1.30 } },
    { id: 'amfibi',   name: 'Roda Pendarat Amfibi', cost: 140, desc: 'Bonus pendaratan air +25%.',   apply: { landBonus: 1.25 } },
    { id: 'garuda',   name: 'Cat Garuda',         cost: 90,  desc: 'Reputasi naik — upah +10%.',     apply: { pay: 1.10 } }
  ],

  // Penyiar Radio Warung.
  radioHost: 'Mbak Rini',
  radioStation: 'RADIO WARUNG 88.4 FM'
};

function islandByName(name) {
  for (var i = 0; i < ANTAR_DATA.islands.length; i++)
    if (ANTAR_DATA.islands[i].name === name) return ANTAR_DATA.islands[i];
  return ANTAR_DATA.islands[0];
}
function goodByName(name) {
  for (var i = 0; i < ANTAR_DATA.goods.length; i++)
    if (ANTAR_DATA.goods[i].name === name) return ANTAR_DATA.goods[i];
  return ANTAR_DATA.goods[0];
}
function customerByIsland(island) {
  for (var i = 0; i < ANTAR_DATA.customers.length; i++)
    if (ANTAR_DATA.customers[i].island === island) return ANTAR_DATA.customers[i];
  return ANTAR_DATA.customers[0];
}
function upgradeById(id) {
  for (var i = 0; i < ANTAR_DATA.upgrades.length; i++)
    if (ANTAR_DATA.upgrades[i].id === id) return ANTAR_DATA.upgrades[i];
  return null;
}
