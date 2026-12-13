// ANTAR — Radio Warung (Kabar Angin): dispatcher radio berpenyiar warung.
// Mbak Rini membacakan job, memperingatkan cuaca, menyapa pelanggan tetap, memutar lagu permintaan.
var RADIO = {
  host: ANTAR_DATA.radioHost,
  station: ANTAR_DATA.radioStation,
  currentLine: 'Selamat pagi, pilot! Ini Radio Warung 88.4 FM — Mbak Rini menemani terbangmu.',
  queue: [],
  songFor: null
};

function radioSay(line) {
  RADIO.currentLine = line;
  if (typeof updateRadioPanel === 'function') updateRadioPanel();
}

function radioJobIntro(job, leg) {
  var lines = [
    'Halo halo! Job baru dari ' + job.customer.name + ' di ' + leg.to + ': ' + job.desc,
    'Pesawat Garuda Kecil siap? ' + job.customer.name + ' menunggu ' + job.good.name + ' — ' + job.customer.line,
    'Mbak Rini bacakan: ' + job.title + ', upah Rp' + job.pay + 'rb. ' + job.customer.line
  ];
  radioSay(lines[Math.floor(Math.random() * lines.length)]);
}

function radioWeatherWarning(leg) {
  var lines = [
    'Perhatian! Angin monsun naik dari barat, hati-hati di ' + leg.title + '!',
    'Kabar angin: monsun ' + leg.wind + ' m/detik di ' + leg.title + '. Terbang searah angin biar hemat bensin!',
    'Cuaca ' + leg.title + ': ' + leg.note + ' Jaga bahan bakar ya!'
  ];
  radioSay(lines[Math.floor(Math.random() * lines.length)]);
}

function radioDelivered(job, stars, regular) {
  if (regular) {
    radioSay('Lagu permintaan untuk ' + job.customer.name + '! Sudah 3x SEMPURNA — resmi jadi Langganan Tetap. Tip +50%!');
  } else if (stars === 3) {
    radioSay('SEMPURNA! ' + job.customer.name + ' senyum lebar di ' + job.customer.island + '. Satu lagi menuju langganan tetap!');
  } else if (stars === 2) {
    radioSay('Sampai juga! ' + job.customer.name + ' bilang lumayan — lain kali lebih halus ya.');
  } else {
    radioSay('Aduh, ' + job.customer.name + ' cemberut... lain kali pelan-pelan mendaratnya ya, pilot.');
  }
}

function radioGreetRegular(customerName) {
  radioSay('Eh, ' + customerName + ' langganan kita! Pesanannya diprioritaskan hari ini. Mbak Rini yang jamin.');
}
