// ANTAR — Pasar Rempah + investasi desa.
// Tiap pulau membeli/menjual barang bernama dengan harga berbeda; upah bisa ditanam ke desa.
var MARKET = {
  wallet: 0,                 // Rp ribu
  cargo: {},                 // nama barang -> jumlah di kargo
  invested: {},              // nama pulau -> level investasi (0..3)
  lastPrices: {}
};

// Harga di sebuah pulau: murah bila pulau itu penghasilnya, mahal bila langka di sana
function priceOf(goodName, islandName) {
  var good = goodByName(goodName);
  var isl = islandByName(islandName);
  var mult = 1;
  if (isl.cheap === goodName) mult = 0.6;
  else if (isl.dear === goodName) mult = 1.6;
  return Math.round(good.base * mult);
}

function marketPricesAt(islandName) {
  var out = {};
  ANTAR_DATA.goods.forEach(function (g) { out[g.name] = priceOf(g.name, islandName); });
  MARKET.lastPrices = out;
  return out;
}

function buyGood(goodName, islandName) {
  var price = priceOf(goodName, islandName);
  if (MARKET.wallet < price) return { ok: false, reason: 'Uang tidak cukup (Rp' + price + 'rb).' };
  MARKET.wallet -= price;
  MARKET.cargo[goodName] = (MARKET.cargo[goodName] || 0) + 1;
  return { ok: true, price: price };
}
function sellGood(goodName, islandName) {
  if (!(MARKET.cargo[goodName] > 0)) return { ok: false, reason: 'Tidak ada ' + goodName + ' di kargo.' };
  var price = priceOf(goodName, islandName);
  MARKET.wallet += price;
  MARKET.cargo[goodName]--;
  return { ok: true, price: price };
}
function cargoCount() {
  var n = 0;
  for (var k in MARKET.cargo) n += MARKET.cargo[k];
  return n;
}
function cargoList() {
  var out = [];
  for (var k in MARKET.cargo) if (MARKET.cargo[k] > 0) out.push(k + ' x' + MARKET.cargo[k]);
  return out;
}

// Investasi desa: Rp50rb per level, maks 3 — upah job ke pulau itu naik 10% per level
function investVillage(islandName) {
  var lvl = MARKET.invested[islandName] || 0;
  if (lvl >= 3) return { ok: false, reason: 'Desa ' + islandName + ' sudah maks (Lv 3).' };
  if (MARKET.wallet < 50) return { ok: false, reason: 'Butuh Rp50rb untuk investasi desa.' };
  MARKET.wallet -= 50;
  MARKET.invested[islandName] = lvl + 1;
  return { ok: true, level: lvl + 1 };
}
function villageBonus(islandName) {
  return 1 + 0.10 * (MARKET.invested[islandName] || 0);
}
