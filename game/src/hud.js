// ANTAR — HUD + overlay: instrumen menyala (ALT/SPD/HDG), bahan bakar, angin, muatan, radio.
var HUD = { els: {} };

function bindHUD() {
  ['score', 'money', 'leg', 'timer', 'alt', 'spd', 'hdg', 'fuel-fill', 'fuel-text',
   'wind-arrow', 'wind-text', 'cargo', 'dest', 'radio-line', 'combo', 'stars-line'
  ].forEach(function (id) { HUD.els[id] = document.getElementById('hud-' + id); });
  // Compass strip: ticks tiap 15° x 3 putaran (0..1079°) supaya bisa digeser
  var strip = document.getElementById('hud-compass-strip');
  if (strip && !strip.hasChildNodes()) {
    var cardNames = { 0: 'U', 90: 'T', 180: 'S', 270: 'B' };
    for (var d = 0; d < 1080; d += 15) {
      var sp = document.createElement('span');
      var deg = d % 360;
      sp.style.left = (d * 2) + 'px';
      sp.textContent = cardNames[deg] || (deg % 45 === 0 ? deg + '°' : '·');
      if (cardNames[deg]) sp.className = 'card';
      strip.appendChild(sp);
    }
  }
}

function compass16(headingDeg) {
  var pts = ['U', 'UTL', 'TL', 'TTL', 'T', 'TBD', 'BD', 'BBL', 'B', 'BBL', 'BD', 'TBD', 'T', 'TTL', 'TL', 'UTL'];
  var idx = Math.round(((headingDeg % 360) + 360) % 360 / 22.5) % 16;
  return pts[idx];
}

function updateHUD() {
  var F = FLIGHT, st = GAME.state;
  if (!F || !HUD.els.score) return;
  HUD.els.score.textContent = 'Rp' + (MARKET.wallet + st.legPay) + 'rb';
  HUD.els.money.textContent = 'SKOR ' + st.score + ' · ANTAR ' + JOBS.stats.delivered + 'x';
  var leg = ANTAR_DATA.legs[st.legIndex];
  HUD.els.leg.textContent = leg ? ('LEG ' + (st.legIndex + 1) + '/7 — ' + leg.title) : 'ENDLESS';
  var tl = Math.max(0, Math.ceil((st.legTimeLimit - F.timeUsed)));
  HUD.els.timer.textContent = Math.floor(tl / 60) + ':' + String(tl % 60).padStart(2, '0');
  HUD.els.alt.textContent = Math.round(F.pos.y * 10) + ' m';
  HUD.els.spd.textContent = Math.round(F.speed * 3.6) + ' km/j';
  var hdgDeg = ((Math.round(-F.heading * 180 / Math.PI) % 360) + 360) % 360;
  HUD.els.hdg.textContent = hdgDeg + '° ' + compass16(hdgDeg);
  // Compass strip: geser supaya heading saat ini tepat di tengah (caret).
  // Tick yang pusatnya <16px dari tepi strip disembunyikan — teks terpotong
  // setengah di tepi strip = bug yang terlihat di screenshot cover.
  var strip = document.getElementById('hud-compass-strip');
  if (strip) {
    var tx = -570 - hdgDeg * 2;
    strip.style.transform = 'translateX(' + tx + 'px)';
    for (var ci = 0; ci < strip.children.length; ci++) {
      var spn = strip.children[ci];
      var cx = parseFloat(spn.style.left) + tx;
      spn.style.visibility = (cx < 16 || cx > 284) ? 'hidden' : '';
    }
  }
  var fuelPct = Math.max(0, Math.round(F.fuel / F.fuelMax * 100));
  HUD.els['fuel-fill'].style.width = fuelPct + '%';
  HUD.els['fuel-fill'].style.background = fuelPct > 40 ? '#58d868' : (fuelPct > 20 ? '#ffb13c' : '#ff4a3c');
  HUD.els['fuel-text'].textContent = 'BAHAN BAKAR ' + fuelPct + '%';
  var wv = st.windVec;
  HUD.els['wind-arrow'].style.transform = 'rotate(' + (wv.dir - 90) + 'deg)';
  HUD.els['wind-text'].textContent = 'MONSUN ' + wv.str + ' m/s · ' + (tailwindFactor(F.heading, wv) > 0.2 ? 'EKOR — HEMAT' : (tailwindFactor(F.heading, wv) < -0.2 ? 'MELAWAN — BOROS' : 'SAMPING'));
  HUD.els.cargo.textContent = JOBS.current ? ('MUATAN: ' + JOBS.current.good.name + ' → ' + JOBS.current.customer.name) : 'MUATAN: —';
  HUD.els.dest.textContent = leg ? ('TUJUAN: ' + leg.to + ' · ' + (JOBS.current ? JOBS.current.title : '')) : 'ENDLESS';
  if (st.combo >= 2) {
    HUD.els.combo.textContent = 'KOMBO RING ×' + st.combo;
    HUD.els.combo.classList.add('hot');
  } else { HUD.els.combo.classList.remove('hot'); }
  HUD.els['stars-line'].textContent = starString(st.stars);
}

function starString(stars) {
  var s = '';
  for (var i = 0; i < 7; i++) s += (stars[i] || 0) >= 3 ? '★' : ((stars[i] || 0) >= 1 ? '☆' : '·');
  return 'BINTANG RUTE: ' + s;
}

function updateRadioPanel() {
  if (HUD.els['radio-line']) HUD.els['radio-line'].textContent = RADIO.station + ' — ' + RADIO.host + ': ' + RADIO.currentLine;
}

function popupScore(text, x, y, color) {
  var d = document.createElement('div');
  d.className = 'popup'; d.textContent = text;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  if (color) d.style.color = color;
  document.body.appendChild(d);
  setTimeout(function () { d.remove(); }, 900);
}

function showOverlay(id) {
  ['overlay-start', 'overlay-jobs', 'overlay-debrief', 'overlay-end', 'overlay-routes',
   'overlay-guestbook', 'overlay-how'].forEach(function (o) {
    var el = document.getElementById(o);
    if (el) el.classList.toggle('hidden', o !== id);
  });
  if (!id) {
    ['overlay-start', 'overlay-jobs', 'overlay-debrief', 'overlay-end', 'overlay-routes',
     'overlay-guestbook', 'overlay-how'].forEach(function (o) {
      var el = document.getElementById(o);
      if (el) el.classList.add('hidden');
    });
  }
  // HUD hanya bermakna saat terbang: sembunyikan di balik overlay apa pun.
  // Menghilangkan artefak hantu di shot debrief: teks HUD (timer, radio bar)
  // tembus lewat overlay debrief yang semi-transparan.
  var hideHud = !!id;
  document.querySelectorAll('.hud').forEach(function (el) { el.style.display = hideHud ? 'none' : ''; });
  // Label pulau 3D juga disembunyikan saat overlay tampil — dengan depthTest
  // mati label jadi terang dan makin tembus overlay semi-transparan.
  if (typeof WORLD !== 'undefined') WORLD.labelsHidden = hideHud;
}

function projectToScreen(p) {
  var v = p.clone().project(WORLD.camera);
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
}
