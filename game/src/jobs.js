// ANTAR — papan job + pelanggan tetap + kartu pos (Buku Tamu).
// Tiap leg menawarkan 3 job ke pulau tujuan yang sama: hop pendek / haul panjang / storm run.
var JOBS = {
  current: null,       // job yang sedang diterbangkan
  offered: [],
  regulars: {},        // nama pelanggan -> jumlah SEMPURNA beruntun
  postcards: [],       // kartu pos yang sudah diterima
  stats: { delivered: 0, perfect: 0, earned: 0 }
};

function offerJobs(legIndex) {
  var leg = ANTAR_DATA.legs[legIndex];
  var toIsl = islandByName(leg.to);
  var cust = customerByIsland(leg.to);
  var goodsHere = ANTAR_DATA.goods.filter(function (g) { return g.name !== toIsl.cheap; });
  var pick = goodsHere[(legIndex * 3) % goodsHere.length];
  var pick2 = goodsHere[(legIndex * 3 + 4) % goodsHere.length];
  var jobs = [
    { id: 'hop', kind: 'drop', title: 'Hop Pendek', desc: 'Antar ' + pick.name + ' ke ' + cust.name + ' — drop parasut.',
      customer: cust, good: pick, pay: 60 + legIndex * 12, timeLimit: 150, risk: 'Aman' },
    { id: 'haul', kind: 'landing', title: 'Haul Panjang', desc: 'Muatan rapuh ' + pick2.name + ' — mendarat di jalur air.',
      customer: cust, good: pick2, pay: 95 + legIndex * 16, timeLimit: 170, risk: 'Rapuh — jangan kasar' },
    { id: 'storm', kind: 'rings', title: 'Storm Run', desc: 'Lewati 3 ring lalu drop di tengah badai monsun.',
      customer: cust, good: pick, pay: (60 + legIndex * 12) * 2, timeLimit: 140, risk: 'Badai! Bayaran 2x' }
  ];
  // Kritikus Pak Tanto di leg terakhir: job haul diganti pesanan kritikus
  if (legIndex === ANTAR_DATA.legs.length - 1) {
    jobs[1] = { id: 'critic', kind: 'landing', title: 'Pesanan Kritikus',
      desc: 'Pak Tanto memesan Kopi Gayo — SEMPURNA atau jangan datang.',
      customer: ANTAR_DATA.customers[7], good: goodByName('Kopi Gayo'),
      pay: 260, timeLimit: 170, risk: 'Kritikus rasa!' };
  }
  JOBS.offered = jobs;
  return jobs;
}

function pickJob(jobId) {
  for (var i = 0; i < JOBS.offered.length; i++)
    if (JOBS.offered[i].id === jobId) { JOBS.current = JOBS.offered[i]; return JOBS.current; }
  JOBS.current = JOBS.offered[0];
  return JOBS.current;
}

// Dicatat saat satu pengiriman selesai: bintang, tip langganan, kartu pos
function recordDelivery(customer, stars, pay) {
  var name = customer.name;
  var isPerfect = stars === 3;
  if (isPerfect) JOBS.regulars[name] = (JOBS.regulars[name] || 0) + 1;
  else JOBS.regulars[name] = 0;
  var regular = (JOBS.regulars[name] || 0) >= 3;
  var tip = regular ? Math.round(pay * 0.5) : (isPerfect ? Math.round(pay * 0.15) : 0);
  if (regular && JOBS.regulars[name] === 3) {
    JOBS.postcards.push({ from: name, text: 'Terima kasih, pilot! Langganan tetap mulai hari ini. — ' + name });
  }
  JOBS.stats.delivered++;
  if (isPerfect) JOBS.stats.perfect++;
  JOBS.stats.earned += pay + tip;
  return { regular: regular, tip: tip, perfectStreak: JOBS.regulars[name] || 0 };
}

function isRegular(customerName) {
  return (JOBS.regulars[customerName] || 0) >= 3;
}
