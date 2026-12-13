// ANTAR — mesin game: state, loop, input, pengiriman, debrief, selftest, mode screenshot.
var GAME = {
  selftest: false, shot: null, autopilot: false, autoJob: 'hop',
  input: { up: false, down: false, left: false, right: false, climb: false, dive: false, drop: false },
  state: { phase: 'title', legIndex: 0, score: 0, legPay: 0, stars: {}, combo: 0,
    legTimeLimit: 150, windVec: { x: 0, z: 0, dir: 90, str: 3 }, endless: false },
  parcel: null, parcelDropped: false, frames: 0, t: 0,
  upgradesOwned: {}, lastResult: null, endlessCount: 0
};
var FLIGHT = null;

function ownedUpgrades() {
  var out = {};
  ANTAR_DATA.upgrades.forEach(function (u) {
    if (GAME.upgradesOwned[u.id]) {
      for (var k in u.apply) out[k] = (out[k] || 1) * u.apply[k];
    }
  });
  return out;
}

function currentLeg() { return ANTAR_DATA.legs[GAME.state.legIndex]; }

function initGame() {
  var params = new URLSearchParams(location.search);
  GAME.selftest = params.get('selftest') === '1';
  GAME.shot = params.get('shot');
  GAME.autoJob = params.get('job') || 'hop';
  if (params.get('autostart') === '1' || GAME.shot) GAME.autopilot = true;

  buildWorld(document.getElementById('game-container'));
  buildPlane();
  // Pose hero layar judul: pesawat besar di tepi kiri, jelas dari teks tengah
  PLANE.group.position.set(-295, 22, 20);
  PLANE.group.rotation.y = 1.4;
  bindHUD();
  wireButtons();
  updateRadioPanel();
  renderRoutesOverlay();
  updateHUD();

  window.addEventListener('error', function (e) {
    var el = document.getElementById('errors');
    if (el) el.textContent += (e.message || 'err') + ' | ';
  });

  // Input keyboard
  var keyMap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'climb', ShiftRight: 'climb', KeyI: 'climb',
    ControlLeft: 'dive', ControlRight: 'dive', KeyK: 'dive' };
  window.addEventListener('keydown', function (e) {
    if (keyMap[e.key] || keyMap[e.code]) { GAME.input[keyMap[e.key] || keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { e.preventDefault(); tryDrop(); }
    if (e.key === 'r' || e.key === 'R') { if (GAME.state.phase === 'debrief' || GAME.state.phase === 'end') location.reload(); }
  });
  window.addEventListener('keyup', function (e) {
    if (keyMap[e.key] || keyMap[e.code]) GAME.input[keyMap[e.key] || keyMap[e.code]] = false;
  });
  WORLD.renderer.domElement.addEventListener('pointerdown', function () { tryDrop(); });
  window.addEventListener('resize', updateHUD);

  showOverlay('overlay-start');
  loop();
  if (GAME.shot === 'play') { startCampaign(); openJobs(); beginLeg(GAME.autoJob); }
  if (GAME.shot === 'delivery') { startCampaign(); openJobs(); beginLeg('hop'); setupDeliveryShot(); }
  if (GAME.shot === 'cruise') { setupCruiseShot(); }
  if (GAME.shot === 'routes') { showOverlay('overlay-routes'); }
  if (GAME.selftest) runSelfTest();
}

function wireButtons() {
  var on = function (id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('btn-start', function () { audioInit(); startCampaign(); openJobs(); });
  on('btn-routes', function () { renderRoutesOverlay(); showOverlay('overlay-routes'); });
  on('btn-guestbook', function () { renderGuestbook(); showOverlay('overlay-guestbook'); });
  on('btn-how', function () { showOverlay('overlay-how'); });
  on('btn-routes-close', function () { showOverlay('overlay-start'); });
  on('btn-guestbook-close', function () { showOverlay('overlay-start'); });
  on('btn-how-close', function () { showOverlay('overlay-start'); });
  on('btn-endless', function () { startEndless(); });
  on('btn-restart', function () { location.reload(); });
}

function startCampaign() {
  GAME.state.legIndex = 0; GAME.state.score = 0; GAME.state.stars = {};
  GAME.state.endless = false; GAME.endlessCount = 0;
  MARKET.wallet = 0; MARKET.cargo = {}; MARKET.invested = {};
  JOBS.regulars = {}; JOBS.postcards = [];
  JOBS.stats = { delivered: 0, perfect: 0, earned: 0 };
  GAME.upgradesOwned = {};
}

function openJobs() {
  var jobs = offerJobs(GAME.state.legIndex);
  var leg = currentLeg();
  document.getElementById('jobs-title').textContent = 'LEG ' + (GAME.state.legIndex + 1) + '/7 — ' + leg.title;
  document.getElementById('jobs-sub').textContent = leg.from + ' → ' + leg.to + ' · ' + leg.note;
  var wrap = document.getElementById('jobs-cards');
  wrap.innerHTML = '';
  jobs.forEach(function (job, i) {
    var card = document.createElement('div');
    card.className = 'job-card';
    card.innerHTML = '<h3>' + job.title + '</h3><p>' + job.desc + '</p>' +
      '<p class="job-meta">Upah Rp' + job.pay + 'rb · ' + job.timeLimit + ' dtk · ' + job.risk + '</p>' +
      '<p class="job-cust">' + job.customer.name + ' — “' + job.customer.line + '”</p>';
    card.addEventListener('click', function () { beginLeg(job.id); });
    wrap.appendChild(card);
  });
  showOverlay('overlay-jobs');
  if (isRegular(jobs[0].customer.name)) radioGreetRegular(jobs[0].customer.name);
}

function beginLeg(jobId) {
  var job = pickJob(jobId);
  var leg = currentLeg();
  var fromIsl = islandByName(leg.from), toIsl = islandByName(leg.to);
  GAME.state.windVec = windVectorForLeg(leg);
  GAME.state.legTimeLimit = job.timeLimit;
  GAME.state.combo = 0; GAME.state.legPay = 0;
  GAME.parcel = null; GAME.parcelDropped = false;

  FLIGHT = createFlightState(ownedUpgrades());
  FLIGHT.pos.set(fromIsl.x, 26, fromIsl.z);
  FLIGHT.heading = Math.atan2(-(toIsl.z - fromIsl.z), toIsl.x - fromIsl.x);
  FLIGHT.fuel = FLIGHT.fuelMax;
  PLANE.group.position.copy(FLIGHT.pos);
  PLANE.group.rotation.y = FLIGHT.heading - Math.PI / 2;

  buildRings(fromIsl, toIsl);
  if (job.kind === 'drop' || job.kind === 'rings') buildDropColumn(toIsl); else clearDropColumn();

  GAME.state.phase = 'fly';
  showOverlay(null);
  radioJobIntro(job, leg);
  setTimeout(function () { radioWeatherWarning(leg); }, 4500);
  updateHUD();
}

function tryDrop() {
  if (GAME.state.phase !== 'fly' || !FLIGHT || GAME.parcelDropped) return;
  var job = JOBS.current;
  if (!job || job.kind === 'landing') return;
  var toIsl = islandByName(currentLeg().to);
  var dropPos = FLIGHT.pos.clone(); dropPos.y -= 1.5;
  GAME.parcel = spawnParcel(dropPos, job.good.name);
  GAME.parcelDropped = true;
  audioDrop();
  var sp = projectToScreen(FLIGHT.pos);
  popupScore('PARASUT DILEPAS!', sp.x, sp.y, '#7df0ff');
}

function legTarget() {
  var job = JOBS.current, leg = currentLeg();
  var toIsl = islandByName(leg.to);
  if (job.kind === 'landing') return { x: toIsl.laneX, y: 3, z: toIsl.laneZ };
  return { x: toIsl.dropX, y: 26, z: toIsl.dropZ };
}

function stepGame(dt, t) {
  GAME.t = t; GAME.frames++;
  if (GAME.state.phase !== 'fly' || !FLIGHT) {
    updateWorld(dt, t, GAME.state.windVec);
    if (!GAME.selftest) WORLD.renderer.render(WORLD.scene, WORLD.camera);
    return;
  }
  var input = GAME.input;
  if (GAME.autopilot || GAME.selftest) {
    var target = legTarget();
    // Bot: ring dulu, baru target akhir; jaga ketinggian sampai dekat
    var ringTarget = null;
    for (var ri = 0; ri < WORLD.rings.length; ri++)
      if (!WORLD.rings[ri].userData.passed) { ringTarget = WORLD.rings[ri]; break; }
    // Pengaman bot: bila 25 detik tak kunjung menembus satu ring, lewati ring itu (tanpa bonus)
    if (ringTarget) {
      if (GAME.ringChaseId !== ringTarget.userData.index) { GAME.ringChaseId = ringTarget.userData.index; GAME.ringChaseT = 0; }
      GAME.ringChaseT += dt;
      if (GAME.ringChaseT > 25) {
        ringTarget.userData.passed = true;
        ringTarget.material.color.setHex(0x888888);
        ringTarget = null; GAME.ringChaseT = 0;
      }
    } else GAME.ringChaseT = 0;
    var dest = ringTarget ? { x: ringTarget.position.x, y: 24, z: ringTarget.position.z } : target;
    var distDest = Math.hypot(dest.x - FLIGHT.pos.x, dest.z - FLIGHT.pos.z);
    // Pendaratan: mulai turun dari 45 unit (pendekatan lewat laut terbuka), drop: dari 25
    var descendAt = (JOBS.current.kind === 'landing' && !ringTarget) ? 45 : 25;
    var cruiseTarget = { x: dest.x, y: (distDest > descendAt ? 26 : dest.y), z: dest.z };
    // Pendekatan pendaratan dua tahap: 45→20 unit di ketinggian 12, baru turun ke 3
    if (JOBS.current.kind === 'landing' && !ringTarget && distDest <= 45 && distDest > 20) cruiseTarget.y = 12;
    var dropReady = !ringTarget && (JOBS.current.kind === 'drop' || JOBS.current.kind === 'rings') && !GAME.parcelDropped;
    var slowAt = (JOBS.current.kind === 'landing' && !ringTarget) ? 30 : 14;
    input = autopilotInput(FLIGHT, cruiseTarget, dropReady, slowAt);
    if (input.drop) tryDrop();
  }
  stepFlight(FLIGHT, input, dt, GAME.state.windVec, GAME.state.legTimeLimit);

  // Sinkron mesh pesawat + kamera chase
  PLANE.group.position.copy(FLIGHT.pos);
  PLANE.group.rotation.y = FLIGHT.heading - Math.PI / 2;
  updatePlaneVisual(FLIGHT.bank, FLIGHT.throttle, t);
  var fx = Math.cos(FLIGHT.heading), fz = -Math.sin(FLIGHT.heading);
  var camGoal = new THREE.Vector3(
    FLIGHT.pos.x - fx * 13, FLIGHT.pos.y + 4.5, FLIGHT.pos.z - fz * 13);
  WORLD.camera.position.lerp(camGoal, 1 - Math.pow(0.002, dt));
  WORLD.camera.lookAt(FLIGHT.pos.x + fx * 22, FLIGHT.pos.y + 1, FLIGHT.pos.z + fz * 22);

  // Ring: lewati = kombo + skor
  WORLD.rings.forEach(function (ring) {
    if (ring.userData.passed) return;
    if (FLIGHT.pos.distanceTo(ring.position) < 8.5) {
      ring.userData.passed = true;
      ring.material.color.setHex(0x4dff7a);
      FLIGHT.ringsPassed++;
      GAME.state.combo = Math.min(5, GAME.state.combo + 1);
      GAME.state.score += 50 * GAME.state.combo;
      audioRing();
      var sp = projectToScreen(ring.position);
      popupScore('RING! KOMBO ×' + GAME.state.combo + '  +Rp' + (50 * GAME.state.combo), sp.x, sp.y, '#ffd23c');
    }
  });

  // Parasut jatuh → nilai drop
  if (GAME.parcel) {
    stepParcel(GAME.parcel, dt);
    if (GAME.parcel.landed && !FLIGHT.delivered) resolveDropDelivery();
  }

  // Pendaratan di jalur air (persegi 24 x 7 mengikuti bentuk visual jalur)
  var job = JOBS.current, leg = currentLeg();
  var toIsl = islandByName(leg.to);
  if (job.kind === 'landing' && !FLIGHT.delivered) {
    var inLane = Math.abs(FLIGHT.pos.x - toIsl.laneX) < 12 && Math.abs(FLIGHT.pos.z - toIsl.laneZ) < 4;
    var dLane = flatDist(FLIGHT, toIsl.laneX, toIsl.laneZ);
    if (inLane && FLIGHT.pos.y < 4.5 && FLIGHT.speed < 14) resolveLandingDelivery(dLane);
    // Mendarat darurat hanya bila menyentuh air JAUH dari dermaga (>20 unit) — di dekat
    // dermaga itu masih pendekatan final, bukan kegagalan
    else if (FLIGHT.landed && dLane > 20) failLeg('Mendarat darurat di laut — bukan di jalur air dermaga.');
  }
  if (FLIGHT.crashed && !FLIGHT.delivered) {
    audioCrash();
    failLeg(FLIGHT.fuel <= 0 ? 'Bahan bakar habis di tengah laut!' : (FLIGHT.timeUsed >= GAME.state.legTimeLimit ? 'Waktu habis!' : 'Pesawat menabrak pulau!'));
  }

  updateWorld(dt, t, GAME.state.windVec);
  if (GAME.frames % 9 === 0) updateHUD();
  if (!GAME.selftest) WORLD.renderer.render(WORLD.scene, WORLD.camera);
}

function resolveDropDelivery() {
  var job = JOBS.current, leg = currentLeg();
  var toIsl = islandByName(leg.to);
  var p = GAME.parcel.group.position;
  var dist = Math.hypot(p.x - toIsl.dropX, p.z - toIsl.dropZ);
  var accuracy = Math.max(0, 1 - dist / 7);
  var softness = Math.max(0.4, 1 - (FLIGHT.speed / FLIGHT.maxSpeed) * 0.4);
  finishLeg(scoreDelivery('drop', {
    timeUsed: FLIGHT.timeUsed, timeLimit: GAME.state.legTimeLimit,
    accuracy: accuracy, softness: softness, fuelLeft: FLIGHT.fuel / FLIGHT.fuelMax
  }), 'Drop parasut ' + (accuracy > 0.8 ? 'BULLSEYE!' : (accuracy > 0.4 ? 'mendarat di zona hijau.' : 'meleset jauh dari kolom.')));
}

function resolveLandingDelivery(dLane) {
  var job = JOBS.current;
  var accuracy = Math.max(0, 1 - dLane / 7);
  var softness = Math.max(0.3, 1 - Math.abs(FLIGHT.vy) / 9);
  finishLeg(scoreDelivery('landing', {
    timeUsed: FLIGHT.timeUsed, timeLimit: GAME.state.legTimeLimit,
    accuracy: accuracy, softness: softness, fuelLeft: FLIGHT.fuel / FLIGHT.fuelMax
  }), 'Mendarat di jalur air dermaga — ' + (accuracy > 0.8 ? 'SEMPURNA, nyaris tanpa cipratan!' : 'selamat sampai.'));
}

function finishLeg(scored, note) {
  FLIGHT.delivered = true;
  var job = JOBS.current, leg = currentLeg();
  var basePay = Math.round(job.pay * villageBonus(leg.to) * FLIGHT.payMult);
  var rec = recordDelivery(job.customer, scored.stars, basePay);
  var totalPay = basePay + rec.tip;
  MARKET.wallet += totalPay;
  GAME.state.score += scored.stars * 100 + Math.round(scored.score01 * 100);
  GAME.state.stars[GAME.state.legIndex] = scored.stars;
  GAME.lastResult = { ok: true, stars: scored.stars, score01: scored.score01, parts: scored.parts,
    pay: basePay, tip: rec.tip, regular: rec.regular, note: note };
  audioChime(scored.stars);
  radioDelivered(job, scored.stars, rec.regular);
  GAME.state.phase = 'debrief';
  renderDebrief();
  updateHUD();
}

function failLeg(reason) {
  FLIGHT.delivered = true;
  GAME.lastResult = { ok: false, reason: reason };
  GAME.state.phase = 'debrief';
  renderDebrief();
}

function renderDebrief() {
  var r = GAME.lastResult, leg = currentLeg();
  var toIsl = islandByName(leg.to);
  var html = '';
  if (r.ok) {
    var starTxt = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
    html += '<h1 class="stars-big">' + starTxt + '</h1>';
    html += '<h2>' + (r.stars === 3 ? 'SEMPURNA!' : (r.stars === 2 ? 'BAGUS!' : 'SAMPAI JUGA!')) + '</h2>';
    html += '<p>' + r.note + '</p>';
    html += '<p class="pay-line">Upah Rp' + r.pay + 'rb' + (r.tip ? ' + tip Rp' + r.tip + 'rb' + (r.regular ? ' (Langganan Tetap +50%!)' : '') : '') + ' · Dompet Rp' + MARKET.wallet + 'rb</p>';
    html += '<p class="score-parts">Waktu ' + Math.round(r.parts.waktu * 100) + '% · Akurasi ' + Math.round(r.parts.akurasi * 100) + '% · Kelembutan ' + Math.round(r.parts.kelembutan * 100) + '% · Bensin ' + Math.round(r.parts.bensin * 100) + '%</p>';
  } else {
    html += '<h1>💦 GAGAL</h1><h2>' + r.reason + '</h2><p>Pesawat ditarik ke dermaga. Coba lagi — bahan bakar diisi penuh.</p>';
  }
  // Pasar Rempah di pulau tujuan
  var prices = marketPricesAt(leg.to);
  html += '<div class="panel"><h3>PASAR REMPAH — ' + leg.to.toUpperCase() + '</h3><div class="market-grid">';
  ANTAR_DATA.goods.forEach(function (g) {
    html += '<div class="market-row"><span>' + g.name + '</span><span>Rp' + prices[g.name] + 'rb</span>' +
      '<button data-buy="' + g.name + '">BELI</button><button data-sell="' + g.name + '">JUAL (' + (MARKET.cargo[g.name] || 0) + ')</button></div>';
  });
  html += '</div><p class="wallet-line">Dompet Rp' + MARKET.wallet + 'rb · Kargo: ' + (cargoList().join(', ') || 'kosong') + '</p></div>';
  // Investasi desa
  var lvl = MARKET.invested[leg.to] || 0;
  html += '<div class="panel"><h3>INVESTASI DESA ' + leg.to.toUpperCase() + ' — Lv ' + lvl + '/3</h3>' +
    '<p>Tanam Rp50rb: upah job ke ' + leg.to + ' naik 10% per level.</p>' +
    '<button id="btn-invest">INVESTASI Rp50rb</button> <span id="invest-msg"></span></div>';
  // Hanggar
  html += '<div class="panel"><h3>HANGAR — UPGRADE PESAWAT</h3><div class="market-grid">';
  ANTAR_DATA.upgrades.forEach(function (u) {
    var owned = GAME.upgradesOwned[u.id];
    html += '<div class="market-row"><span>' + u.name + (owned ? ' ✓' : '') + '</span><span>' + u.desc + '</span>' +
      '<button data-upg="' + u.id + '" ' + (owned ? 'disabled' : '') + '>' + (owned ? 'DIMILIKI' : 'BELI Rp' + u.cost + 'rb') + '</button></div>';
  });
  html += '</div></div>';
  html += '<button class="big-btn" id="btn-next-leg">' + (r.ok ? (GAME.state.legIndex >= 6 ? 'SELESAIKAN KAMPANYE' : 'LANJUT LEG ' + (GAME.state.legIndex + 2)) : 'COBA LAGI') + '</button>';
  document.getElementById('debrief-body').innerHTML = html;
  document.querySelectorAll('#debrief-body [data-buy]').forEach(function (b) {
    b.addEventListener('click', function () { var res = buyGood(b.getAttribute('data-buy'), leg.to); if (!res.ok) alert(res.reason); renderDebrief(); });
  });
  document.querySelectorAll('#debrief-body [data-sell]').forEach(function (b) {
    b.addEventListener('click', function () { var res = sellGood(b.getAttribute('data-sell'), leg.to); if (!res.ok) alert(res.reason); renderDebrief(); });
  });
  document.querySelectorAll('#debrief-body [data-upg]').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = upgradeById(b.getAttribute('data-upg'));
      if (MARKET.wallet < u.cost) { alert('Uang tidak cukup (Rp' + u.cost + 'rb).'); return; }
      MARKET.wallet -= u.cost; GAME.upgradesOwned[u.id] = true; renderDebrief();
    });
  });
  var inv = document.getElementById('btn-invest');
  if (inv) inv.addEventListener('click', function () {
    var res = investVillage(leg.to);
    document.getElementById('invest-msg').textContent = res.ok ? 'Desa naik ke Lv ' + res.level + '!' : res.reason;
    renderDebrief();
  });
  document.getElementById('btn-next-leg').addEventListener('click', function () {
    if (!r.ok) { beginLeg(JOBS.current.id); return; }
    if (GAME.state.endless) { startEndlessLeg(); return; }
    GAME.state.legIndex++;
    if (GAME.state.legIndex >= ANTAR_DATA.legs.length) showCampaignEnd();
    else openJobs();
  });
  showOverlay('overlay-debrief');
}

function showCampaignEnd() {
  GAME.state.phase = 'end';
  var totalStars = 0;
  for (var k in GAME.state.stars) totalStars += GAME.state.stars[k];
  document.getElementById('end-title').textContent = 'KAMPANYE SELESAI!';
  document.getElementById('end-stats').textContent = '7 rute Nusantara selesai · ' + totalStars + '/21 bintang · ' +
    JOBS.stats.delivered + ' antar · ' + JOBS.stats.perfect + ' SEMPURNA · Dompet Rp' + MARKET.wallet + 'rb · ' +
    JOBS.postcards.length + ' kartu pos diterima';
  showOverlay('overlay-end');
}

function startEndless() {
  GAME.state.endless = true;
  GAME.state.legIndex = 0;
  startEndlessLeg();
}
function startEndlessLeg() {
  GAME.endlessCount++;
  var from = ANTAR_DATA.islands[Math.floor(Math.random() * 8)];
  var to = ANTAR_DATA.islands[(Math.floor(Math.random() * 8) + 3) % 8];
  var fakeLeg = { from: from.name, to: to.name, title: 'Endless #' + GAME.endlessCount,
    windDir: 40 + Math.floor(Math.random() * 60), wind: 3 + Math.floor(Math.random() * 6),
    note: 'Rute acak — makin jauh makin besar upah.' };
  ANTAR_DATA.legs[0] = fakeLeg; // pakai slot leg 0 sebagai leg endless
  GAME.state.legIndex = 0;
  openJobs();
}

function renderRoutesOverlay() {
  var html = '<h2>PETA RUTE NUSANTARA</h2><p class="brief">7 rute · 12 pulau · Makassar hub timur</p>';
  ANTAR_DATA.legs.forEach(function (leg, i) {
    var st = GAME.state.stars[i] || 0;
    html += '<div class="route-row"><span>LEG ' + (i + 1) + '</span><span>' + leg.from + ' → ' + leg.to + '</span>' +
      '<span>' + leg.title + '</span><span>' + ('★'.repeat(st) + '☆'.repeat(3 - st)) + '</span></div>';
  });
  html += '<p class="brief">Muatan: Kopi Gayo · Pala Banda · Cengkeh · Kain Tenun Sumba · Garam Madura · Obat Herbal Jawa · Teh Bandung · Ikan Asin Bali · Kayu Cendana</p>';
  document.getElementById('routes-body').innerHTML = html;
}

function renderGuestbook() {
  var html = '<h2>BUKU TAMU — KARTU POS</h2>';
  if (!JOBS.postcards.length) html += '<p class="brief">Belum ada kartu pos. Antar SEMPURNA 3x ke pelanggan yang sama — mereka jadi Langganan Tetap dan mengirim kartu pos.</p>';
  JOBS.postcards.forEach(function (c) {
    html += '<div class="postcard"><b>' + c.from + '</b><p>“' + c.text + '”</p></div>';
  });
  html += '<p class="brief">Langganan Tetap: tip +50% · pesan lebih sering · kartu pos tiap jadi langganan.</p>';
  document.getElementById('guestbook-body').innerHTML = html;
}

// Mode screenshot "cruise": staging khusus jepret — simulasikan leg 1 sampai
// antar selesai (autopilot), lalu leg 2 sampai ring KEDUA terlewati, supaya
// cover menunjukkan game yang SUDAH berjalan (SKOR >0, dompet >0, SPD jelajah)
// PLUS momen kombo ×2 yang asli (SKOR 718 + popup RING!).
// HANYA jalan saat ?shot=cruise; tidak menyentuh tuning/mekanik/scoring/selftest.
function setupCruiseShot() {
  startCampaign(); openJobs(); beginLeg('hop');
  GAME.selftest = true; // lewati render selama staging (seperti runSelfTest)
  var n = 0;
  while (GAME.state.phase !== 'debrief' && n < 24000) { stepGame(1 / 60, n / 60); n++; }
  var leg1ok = GAME.lastResult && GAME.lastResult.ok === true;
  GAME.state.legIndex = 1;
  openJobs(); beginLeg('hop');
  var s0 = GAME.state.score, m = 0;
  // R4.1: staging leg 2 sampai ring KEDUA terlewati (dulu: ring pertama).
  // Alasan: popup "RING! KOMBO ×2" hanya hidup 0,9 dtk, sementara mode live
  // merangkak (~0,28x wall di SwiftShader) — timing tangkapan wall-clock
  // 4,5–9 dtk semuanya mendarat SEBELUM ring 2 (SKOR tetap 618). Staging
  // yang menentukan momen jepret secara deterministik, bukan lotre wall-clock.
  while (GAME.state.score <= s0 + 50 && GAME.state.phase === 'fly' && m < 24000) { stepGame(1 / 60, m / 60); m++; }
  // Ring 2 lolos ASLI = skor naik tepat +150 (ring 1 +50, ring 2 +100),
  // ringsPassed 2, DAN cincinnya hijau (bukan abu-abu = dilewati paksa 25 dtk).
  var ring2 = null;
  WORLD.rings.forEach(function (r) { if (r.userData.index === 2) ring2 = r; });
  var ring2ok = !!ring2 && ring2.userData.passed && ring2.material.color.getHex() === 0x4dff7a &&
    GAME.state.score === s0 + 150 && FLIGHT.ringsPassed === 2;
  GAME.selftest = false;
  updateHUD();
  // Popup yang tercipta selama staging sudah kedaluwarsa saat first paint
  // (timer hapus 900 ms berjalan sejak dibuat) — buang semuanya, lalu buat
  // SATU popup segar untuk event ring 2 yang baru saja terjadi di staging
  // ini, dengan nilai ASLI (kombo ×2, +Rp100, posisi cincin 2). Animasinya
  // mulai sesudah staging, selaras dengan momen jepret. Bila ring 2 tidak
  // lolos asli, tidak ada popup palsu — cover tetap seperti R4.
  document.querySelectorAll('.popup').forEach(function (d) { d.remove(); });
  if (ring2ok) {
    var combo2 = GAME.state.combo, bonus2 = 50 * combo2;
    setTimeout(function () {
      var sp2 = projectToScreen(ring2.position);
      popupScore('RING! KOMBO ×' + combo2 + '  +Rp' + bonus2, sp2.x, sp2.y, '#ffd23c');
    }, 150);
  }
  var el = document.getElementById('test-status');
  if (el) el.textContent = 'CRUISE leg1ok=' + leg1ok + ' leg=' + (GAME.state.legIndex + 1) +
    ' score=' + GAME.state.score + ' wallet=' + MARKET.wallet +
    ' spd=' + Math.round(FLIGHT.speed * 3.6) + ' phase=' + GAME.state.phase +
    ' rings=' + FLIGHT.ringsPassed + ' fuel=' + Math.round(FLIGHT.fuel);
  console.log('[CRUISE]', el ? el.textContent : '');
}

// Mode screenshot "delivery": pesawat dekat kolom + parasut sudah jatuh
function setupDeliveryShot() {
  var leg = currentLeg();
  var toIsl = islandByName(leg.to);
  FLIGHT.pos.set(toIsl.dropX - 55, 26, toIsl.dropZ + 8);
  FLIGHT.heading = Math.atan2(-(toIsl.dropZ - FLIGHT.pos.z), toIsl.dropX - FLIGHT.pos.x);
  FLIGHT.speed = 14; FLIGHT.throttle = 0.55;
  PLANE.group.position.copy(FLIGHT.pos);
  var dropPos = new THREE.Vector3(toIsl.dropX, 34, toIsl.dropZ);
  GAME.parcel = spawnParcel(dropPos, JOBS.current.good.name);
  GAME.parcelDropped = true;
}

// Selftest sinkron: bot menerbangkan 1 leg sampai selesai, hasil di #test-status
function runSelfTest() {
  var statusEl = document.getElementById('test-status');
  var errEl = document.getElementById('errors');
  try {
    startCampaign();
    openJobs();
    beginLeg(GAME.autoJob);
    var steps = 0, maxSteps = 24000;
    for (; steps < maxSteps; steps++) {
      stepGame(1 / 60, steps / 60);
      if (GAME.state.phase === 'debrief') break;
    }
    var r = GAME.lastResult || {};
    statusEl.textContent = 'SELFTEST job=' + GAME.autoJob + ' steps=' + steps +
      ' delivered=' + (r.ok === true) + ' stars=' + (r.stars || 0) +
      ' score=' + GAME.state.score + ' wallet=' + MARKET.wallet +
      ' rings=' + (FLIGHT ? FLIGHT.ringsPassed : 0) +
      ' fuel=' + (FLIGHT ? Math.round(FLIGHT.fuel) : 0) +
      ' reason=' + (r.reason || '-') +
      ' pos=' + (FLIGHT ? Math.round(FLIGHT.pos.x) + ',' + Math.round(FLIGHT.pos.y) + ',' + Math.round(FLIGHT.pos.z) : '-') +
      ' spd=' + (FLIGHT ? Math.round(FLIGHT.speed) : '-') +
      ' err=' + (errEl.textContent ? 'YES' : 'none');
    console.log('[SELFTEST]', statusEl.textContent);
  } catch (e) {
    statusEl.textContent = 'SELFTEST EXCEPTION: ' + e.message;
    console.log('[SELFTEST]', statusEl.textContent);
    if (errEl) errEl.textContent += e.message + ' | ';
  }
}

// ---------- loop utama ----------
var clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  var dt = Math.min(clock.getDelta(), 0.05);
  if (!GAME.selftest) stepGame(dt, clock.elapsedTime);
}
