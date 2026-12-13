// ANTAR — dunia: langit Nusantara prosedural (laut, pulau, gunung, sawah, kota, awan).
// Semua geometri dibangun dari primitif three.js — tanpa file eksternal, tanpa tekstur unduhan.
var WORLD = {
  scene: null, camera: null, renderer: null,
  clouds: [], rings: [], dropColumn: null, waterLane: null,
  sun: null, sea: null, windsock: null, islandMeshes: {},
  labelsHidden: false // true saat overlay tampil — label dunia tidak boleh tembus overlay
};

function makeGlowTexture() {
  var c = document.createElement('canvas'); c.width = 128; c.height = 128;
  var x = c.getContext('2d');
  var g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
var GLOW_TEX = null;

function buildWorld(container) {
  GLOW_TEX = makeGlowTexture();
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);
  WORLD.renderer = renderer;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87bfe8);
  scene.fog = new THREE.Fog(0x9fc8e8, 180, 620);
  WORLD.scene = scene;

  var camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 900);
  camera.position.set(-300, 26, 60);
  camera.lookAt(-200, 8, -60);
  WORLD.camera = camera;

  scene.add(new THREE.AmbientLight(0xfff2d8, 0.85));
  var sun = new THREE.DirectionalLight(0xffe9b0, 1.15);
  sun.position.set(120, 180, 60);
  scene.add(sun);
  WORLD.sun = sun;

  // Matahari + halo (senja hangat Nusantara)
  var sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfff0b8,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95 }));
  sunSprite.scale.set(46, 46, 1); sunSprite.position.set(260, 150, -320);
  scene.add(sunSprite);

  // Laut: bidang besar biru kehijauan + garis ombak (cincin tipis bergerak)
  var sea = new THREE.Mesh(new THREE.PlaneGeometry(1100, 700),
    new THREE.MeshLambertMaterial({ color: 0x1e6f8e }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0;
  scene.add(sea);
  WORLD.sea = sea;

  // Awan: gumpalan sprite putih yang hanyut searah monsun
  for (var ci = 0; ci < 34; ci++) {
    var cl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xffffff,
      transparent: true, opacity: 0.55 + Math.random() * 0.3, depthWrite: false }));
    var cs = 22 + Math.random() * 30;
    cl.scale.set(cs, cs * 0.42, 1);
    cl.position.set((Math.random() - 0.5) * 760, 42 + Math.random() * 34, (Math.random() - 0.5) * 420);
    cl.userData.speed = 1.5 + Math.random() * 2.5;
    scene.add(cl);
    WORLD.clouds.push(cl);
  }

  // Pulau-pulau
  ANTAR_DATA.islands.forEach(function (isl) { buildIsland(isl); });

  // Bendera angin (windsock) di tiap pulau tujuan kampanye — panah angin yang terlihat
  ANTAR_DATA.legs.forEach(function (leg) {
    var isl = islandByName(leg.to);
    buildWindsock(isl.x + isl.r * 0.55, isl.z + 6, leg.windDir);
  });

  window.addEventListener('resize', function () {
    WORLD.camera.aspect = window.innerWidth / window.innerHeight;
    WORLD.camera.updateProjectionMatrix();
    WORLD.renderer.setSize(window.innerWidth, window.innerHeight);
  });
  return WORLD;
}

function buildIsland(isl) {
  var g = new THREE.Group();
  var palette = { kota: 0x8a7a5a, kebun: 0x4d8a3f, sawah: 0x5da244, gunung: 0x6b7c5e, rempah: 0x7a9a4a, garam: 0xd8cba8, tenun: 0x9a7a4a }[isl.theme] || 0x5da244;

  // Daratan: kerucut landai (bukit) + alas pasir
  var base = new THREE.Mesh(new THREE.CylinderGeometry(isl.r * 0.98, isl.r * 1.25, 3, 24),
    new THREE.MeshLambertMaterial({ color: 0xe8d9a0 }));
  base.position.y = 0.4; g.add(base);
  var hill = new THREE.Mesh(new THREE.ConeGeometry(isl.r * 0.92, isl.h, 18),
    new THREE.MeshLambertMaterial({ color: palette }));
  hill.position.y = 1.5 + isl.h / 2; g.add(hill);

  // Gunung berapi di pulau bergunung: kerucut gelap + asap
  if (isl.theme === 'gunung') {
    var cone = new THREE.Mesh(new THREE.ConeGeometry(isl.r * 0.42, isl.h + 9, 12),
      new THREE.MeshLambertMaterial({ color: 0x5a4a42 }));
    cone.position.y = 1.5 + (isl.h + 9) / 2; g.add(cone);
    var smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xf0f0f0,
      transparent: true, opacity: 0.5, depthWrite: false }));
    smoke.scale.set(14, 9, 1); smoke.position.set(0, isl.h + 13, 0); g.add(smoke);
  }
  // Sawah: terasering kotak-kotak hijau-kuning di lereng
  if (isl.theme === 'sawah' || isl.theme === 'kebun') {
    for (var ti = 0; ti < 9; ti++) {
      var a = (ti / 9) * Math.PI * 2, rr = isl.r * (0.35 + (ti % 3) * 0.2);
      var terrace = new THREE.Mesh(new THREE.BoxGeometry(7, 0.7, 5),
        new THREE.MeshLambertMaterial({ color: ti % 2 ? 0x7ec850 : 0xc8b84a }));
      terrace.position.set(Math.cos(a) * rr, 3.2 + (ti % 3) * 1.6, Math.sin(a) * rr);
      terrace.rotation.y = a;
      g.add(terrace);
    }
  }
  // Kota: balok-balok warna warni (rumah + pasar) di puncak datar
  if (isl.theme === 'kota' || isl.theme === 'rempah') {
    var houseColors = [0xd84a4a, 0xe8a83c, 0x4a90d8, 0x58b368, 0xf0e0c0, 0xc86ab0];
    for (var hi = 0; hi < 12; hi++) {
      var a2 = (hi / 12) * Math.PI * 2, r2 = isl.r * 0.42;
      var house = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2 + (hi % 3), 3.4),
        new THREE.MeshLambertMaterial({ color: houseColors[hi % houseColors.length] }));
      house.position.set(Math.cos(a2) * r2, 3.4 + (hi % 3) * 0.5, Math.sin(a2) * r2);
      house.rotation.y = a2;
      g.add(house);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.6, 4),
        new THREE.MeshLambertMaterial({ color: 0x8a3a2a }));
      roof.position.copy(house.position); roof.position.y += 1.6 + (hi % 3) * 0.5; roof.rotation.y = Math.PI / 4;
      g.add(roof);
    }
  }
  // Pohon palem di tepi pantai
  for (var pi = 0; pi < 7; pi++) {
    var pa = (pi / 7) * Math.PI * 2 + 0.4, pr = isl.r * 0.95;
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 5, 6),
      new THREE.MeshLambertMaterial({ color: 0x7a5a34 }));
    trunk.position.set(Math.cos(pa) * pr, 3.4, Math.sin(pa) * pr);
    trunk.rotation.z = 0.22; g.add(trunk);
    var crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 6),
      new THREE.MeshLambertMaterial({ color: 0x2e8a3a }));
    crown.position.set(Math.cos(pa) * pr + 1, 6.4, Math.sin(pa) * pr);
    g.add(crown);
  }
  // Dermaga kayu + jalur air bercahaya (tempat pendaratan) — di sisi BARAT pulau,
  // menghadap pesawat yang datang, supaya pendekatan pendaratan lewat laut terbuka
  var dock = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 4),
    new THREE.MeshLambertMaterial({ color: 0x8a6a42 }));
  dock.position.set(-(isl.r + 6), 0.8, 0); dock.rotation.y = 0; g.add(dock);
  var lane = new THREE.Mesh(new THREE.PlaneGeometry(26, 7),
    new THREE.MeshBasicMaterial({ color: 0x7df0ff, transparent: true, opacity: 0.5 }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(-(isl.r + 20), 0.25, 0); g.add(lane);
  isl.laneX = isl.x - isl.r - 20; isl.laneZ = isl.z;
  // Titik drop parasut: pantai di sisi timur pulau (bukan puncak bukit)
  isl.dropX = isl.x + isl.r * 0.55; isl.dropZ = isl.z + isl.r * 0.35;
  // Papan nama pulau (sprite teks dari canvas — terbaca di screenshot)
  var label = makeTextSprite(isl.name.toUpperCase(), '#fff8e0', 44);
  label.scale.set(26, 6.5, 1); label.position.set(0, isl.h + 12, 0); g.add(label);
  g.userData.label = label;

  g.position.set(isl.x, 0, isl.z);
  WORLD.scene.add(g);
  WORLD.islandMeshes[isl.name] = g;
}

function makeTextSprite(text, color, fontPx) {
  var c = document.createElement('canvas'); c.width = 512; c.height = 128;
  var x = c.getContext('2d');
  x.font = 'bold ' + fontPx + 'px Georgia, serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 10;
  x.fillStyle = color; x.fillText(text, 256, 64);
  var tex = new THREE.CanvasTexture(c);
  // Papan nama harus selalu terbaca di screenshot: gambar di atas geometri 3D
  // (depthTest mati — kolom drop translusen tidak boleh menutupi teks) dan
  // tidak ikut kabut jarak jauh (fog mati — label pulau jauh tetap tegas).
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true,
    depthWrite: false, depthTest: false, fog: false }));
}

function buildWindsock(x, z, windDirDeg) {
  var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 9, 6),
    new THREE.MeshLambertMaterial({ color: 0xd8d8d8 }));
  pole.position.set(x, 5.5, z); WORLD.scene.add(pole);
  var sock = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.5, 8),
    new THREE.MeshLambertMaterial({ color: 0xff5a3c }));
  var rad = windDirDeg * Math.PI / 180;
  sock.rotation.z = Math.PI / 2; sock.rotation.y = -rad;
  sock.position.set(x + Math.cos(rad) * 2.2, 9.6, z - Math.sin(rad) * 2.2);
  WORLD.scene.add(sock);
  WORLD.windsock = sock;
}

// Ring target bercahaya (terbang melaluinya) — dibuat per leg
function buildRings(fromIsl, toIsl) {
  clearRings();
  for (var i = 1; i <= 3; i++) {
    var t = i / 4;
    var x = fromIsl.x + (toIsl.x - fromIsl.x) * t;
    var z = fromIsl.z + (toIsl.z - fromIsl.z) * t + Math.sin(t * Math.PI) * 26;
    var ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.55, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd23c }));
    ring.position.set(x, 24, z);
    ring.userData = { passed: false, index: i };
    WORLD.scene.add(ring);
    WORLD.rings.push(ring);
  }
}
function clearRings() {
  WORLD.rings.forEach(function (r) { WORLD.scene.remove(r); });
  WORLD.rings = [];
}

// Kolom drop hijau di atas pantai tujuan (parasut ke sini)
function buildDropColumn(toIsl) {
  if (WORLD.dropColumn) WORLD.scene.remove(WORLD.dropColumn);
  var col = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 46, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x4dff7a, transparent: true, opacity: 0.30,
      side: THREE.DoubleSide, depthWrite: false }));
  col.position.set(toIsl.dropX, 23, toIsl.dropZ);
  WORLD.scene.add(col);
  WORLD.dropColumn = col;
  var target = new THREE.Mesh(new THREE.RingGeometry(3.2, 7, 32),
    new THREE.MeshBasicMaterial({ color: 0x4dff7a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  target.rotation.x = -Math.PI / 2; target.position.set(toIsl.dropX, 3.4, toIsl.dropZ);
  WORLD.scene.add(target);
  col.userData.targetRing = target;
}
function clearDropColumn() {
  if (WORLD.dropColumn) {
    if (WORLD.dropColumn.userData.targetRing) WORLD.scene.remove(WORLD.dropColumn.userData.targetRing);
    WORLD.scene.remove(WORLD.dropColumn); WORLD.dropColumn = null;
  }
}

// Awan hanyut searah monsun + ring berdenyut + kolom berputar pelan
function updateWorld(dt, t, windVec) {
  for (var i = 0; i < WORLD.clouds.length; i++) {
    var c = WORLD.clouds[i];
    c.position.x += (windVec.x * 0.9 + c.userData.speed) * dt;
    c.position.z += windVec.z * 0.9 * dt;
    if (c.position.x > 420) c.position.x = -420;
    if (c.position.x < -420) c.position.x = 420;
    if (c.position.z > 260) c.position.z = -260;
    if (c.position.z < -260) c.position.z = 260;
  }
  WORLD.rings.forEach(function (r, i) {
    var s = 1 + 0.08 * Math.sin(t * 2.4 + i * 1.7);
    r.scale.set(s, s, 1);
    r.rotation.y = t * 0.3;
  });
  if (WORLD.dropColumn) WORLD.dropColumn.rotation.y = t * 0.5;
  // Papan nama pulau: sembunyikan bila posisinya dekat tepi layar — teks
  // terpotong di tepi = bug yang terlihat di screenshot. Margin 15% supaya
  // label yang setengah terpotong di tepi kiri/kanan tidak lolos. Visual saja.
  // Juga sembunyikan semua label saat overlay tampil (label tembus overlay
  // semi-transparan = artefak hantu di shot title/routes/debrief).
  // R4.1: sembunyikan juga label yang lebar layarnya < 85 px (tidak terbaca).
  // Terukur di framing cover: SUMBA 66–77 px (disembunyikan), MADURA 98–121 px
  // dan YOGYAKARTA 176–279 px (tetap tampil). Lebar dihitung dari proyeksi
  // setengah lebar sprite (13 unit sepanjang sumbu kanan kamera).
  if (WORLD.camera && WORLD.islandMeshes) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var wp = new THREE.Vector3(), wp2 = new THREE.Vector3(), right = new THREE.Vector3();
    for (var nm in WORLD.islandMeshes) {
      var grp = WORLD.islandMeshes[nm];
      var lab = grp.userData && grp.userData.label;
      if (!lab) continue;
      lab.getWorldPosition(wp);
      right.setFromMatrixColumn(WORLD.camera.matrixWorld, 0);
      wp2.set(wp.x + right.x * 13, wp.y + right.y * 13, wp.z + right.z * 13).project(WORLD.camera);
      var wPx = Math.abs(((wp2.x * 0.5 + 0.5) * vw) - ((wp.clone().project(WORLD.camera).x * 0.5 + 0.5) * vw)) * 2;
      wp.project(WORLD.camera);
      var sx = (wp.x * 0.5 + 0.5) * vw, sy = (-wp.y * 0.5 + 0.5) * vh;
      lab.visible = !WORLD.labelsHidden && (wp.z < 1) && sx > vw * 0.15 && sx < vw * 0.85 && sy > vh * 0.15 && sy < vh * 0.85 && wPx >= 85;
    }
  }
}
