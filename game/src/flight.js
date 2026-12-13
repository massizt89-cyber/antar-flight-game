// ANTAR — model terbang arcade: throttle, belok, naik-turun, angin monsun, bahan bakar.
// Disiplin terbang dihargai: throttle penuh boros, melawan angin boros, terbang rendah hemat.
var FLIGHT = null;

function createFlightState(upgrades) {
  var up = upgrades || {};
  return {
    pos: new THREE.Vector3(-280, 24, 0),
    heading: 0,            // radian; 0 = ke timur (+x)
    bank: 0,
    speed: 0,
    throttle: 0.55,
    fuel: 100, fuelMax: 100 * (up.fuel || 1),
    maxSpeed: 26 * (up.maxSpeed || 1),
    turnRate: 0.85 * (up.turn || 1),
    dropR: 7 * (up.dropR || 1),
    landBonus: up.landBonus || 1,
    payMult: up.pay || 1,
    crashed: false, landed: false, delivered: false,
    ringsPassed: 0, timeUsed: 0, distFlown: 0,
    vy: 0
  };
}

// Angin monsun untuk satu leg: vektor (x,z) dari arah + kekuatan
function windVectorForLeg(leg) {
  var rad = leg.windDir * Math.PI / 180;
  return { x: Math.cos(rad) * leg.wind, z: -Math.sin(rad) * leg.wind, dir: leg.windDir, str: leg.wind };
}

// Seberapa searah angin dengan arah terbang? 1 = ekor penuh, -1 = melawan penuh
function tailwindFactor(heading, windVec) {
  var hx = Math.cos(heading), hz = -Math.sin(heading);
  var wl = Math.hypot(windVec.x, windVec.z) || 1;
  return (hx * windVec.x + hz * windVec.z) / wl;
}

function stepFlight(state, input, dt, windVec, legTimeLimit) {
  if (state.crashed || state.delivered) return;
  state.timeUsed += dt;

  // Throttle: W / ArrowUp naik, S / ArrowDown turun
  if (input.up) state.throttle = Math.min(1, state.throttle + dt * 0.5);
  if (input.down) state.throttle = Math.max(0.15, state.throttle - dt * 0.6);
  // Belok: kiri/kanan memiringkan pesawat, heading ikut bank
  var targetBank = 0;
  if (input.left) targetBank = 0.65;
  if (input.right) targetBank = -0.65;
  state.bank += (targetBank - state.bank) * Math.min(1, dt * 5);
  state.heading += state.bank * state.turnRate * dt;
  // Naik-turun: Shift naik, Ctrl turun (juga tombol I/K)
  var climb = 0;
  if (input.climb) climb = 1;
  if (input.dive) climb = -1;
  state.vy += (climb * 7 - state.vy) * Math.min(1, dt * 3);

  // Kecepatan menuju target throttle; angin ekor menambah, angin depan mengurangi
  var tw = tailwindFactor(state.heading, windVec);
  var targetSpeed = state.throttle * state.maxSpeed * (1 + tw * 0.12);
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 1.2);

  // Gerak: maju + dorongan angin + naik/turun
  var fx = Math.cos(state.heading), fz = -Math.sin(state.heading);
  var nx = state.pos.x + (fx * state.speed + windVec.x * 0.55) * dt;
  var nz = state.pos.z + (fz * state.speed + windVec.z * 0.55) * dt;
  var ny = state.pos.y + state.vy * dt;
  state.distFlown += Math.hypot(nx - state.pos.x, nz - state.pos.z);
  state.pos.set(nx, ny, nz);

  // Batas dunia + ketinggian
  state.pos.x = Math.max(-340, Math.min(340, state.pos.x));
  state.pos.z = Math.max(-190, Math.min(190, state.pos.z));
  state.pos.y = Math.max(2.5, Math.min(58, state.pos.y));

  // Bahan bakar: dasar + throttle + penalti melawan angin (hemat bila searah)
  var burn = (0.55 + state.throttle * 1.15) * (tw < 0 ? 1.35 : (tw > 0.4 ? 0.8 : 1.0));
  state.fuel -= burn * dt;
  if (state.fuel <= 0) {
    state.fuel = 0;
    state.throttle = Math.max(0.15, state.throttle - dt * 0.3); // melayang kehabisan bensin
    if (state.speed < 4) state.crashed = true; // jatuh ke laut
  }

  // Tabrakan bukit/gunung: bukit itu kerucut, bukan silinder — tingginya
  // mengecil ke tepi (1,5 + h di puncak, ~0 di pantai), jadi tabrakan
  // dihitung dari tinggi kerucut di jarak itu, bukan tinggi penuh pulau
  for (var i = 0; i < ANTAR_DATA.islands.length; i++) {
    var isl = ANTAR_DATA.islands[i];
    var d = Math.hypot(state.pos.x - isl.x, state.pos.z - isl.z);
    var baseR = isl.r * 0.92;
    if (d < baseR) {
      var hillH = 1.5 + isl.h * (1 - d / baseR);
      if (state.pos.y < hillH + 1) { state.crashed = true; break; }
    }
  }
  // Mendarat di laut (y rendah + pelan) di luar jalur = mendarat darurat (bukan crash)
  if (state.pos.y <= 2.6 && state.speed < 9) state.landed = true;

  // Timeout leg
  if (state.timeUsed > legTimeLimit) state.crashed = true;
}

// Jarak horizontal ke sebuah titik
function flatDist(state, x, z) {
  return Math.hypot(state.pos.x - x, state.pos.z - z);
}

// Bot autopilot (dipakai selftest + mode ?shot=play): arahkan ke target, jaga ketinggian
function autopilotInput(state, target, dropReady, slowDist) {
  var dx = target.x - state.pos.x, dz = target.z - state.pos.z;
  var wantHeading = Math.atan2(-dz, dx);
  var diff = wantHeading - state.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  var input = { up: false, down: false, left: false, right: false, climb: false, dive: false, drop: false };
  if (diff > 0.06) input.left = true;
  else if (diff < -0.06) input.right = true;
  var dist = Math.hypot(dx, dz);
  var slowAt = slowDist || 14;
  if (dist > 26) input.up = true;
  else if (dist < slowAt) input.down = true;
  var wantY = target.y || 24;
  if (state.pos.y < wantY - 2) input.climb = true;
  else if (state.pos.y > wantY + 2) input.dive = true;
  if (dropReady && dist < 4.5) input.drop = true;
  return input;
}

// Nilai pengiriman ala Pilotwings: waktu + akurasi + kelembutan + sisa bahan bakar → bintang
function scoreDelivery(kind, detail) {
  // detail: {timeUsed, timeLimit, accuracy (0..1, 1 = bullseye), softness (0..1), fuelLeft (0..1)}
  var timeScore = Math.max(0, 1 - detail.timeUsed / detail.timeLimit);
  var s = 0.35 * timeScore + 0.30 * detail.accuracy + 0.20 * detail.softness + 0.15 * detail.fuelLeft;
  var stars = s >= 0.82 ? 3 : (s >= 0.6 ? 2 : 1);
  return { score01: s, stars: stars, perfect: stars === 3,
    parts: { waktu: timeScore, akurasi: detail.accuracy, kelembutan: detail.softness, bensin: detail.fuelLeft } };
}
