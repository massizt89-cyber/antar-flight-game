// ANTAR — pesawat: seaplane kecil "Garuda Kecil" dari primitif three.js.
// Terlihat "dibangun" (badan + sayap + ekor + baling-baling + pelampung), bukan segitiga datar.
var PLANE = { mesh: null, prop: null, group: null };

function buildPlane() {
  var g = new THREE.Group();
  var paint = new THREE.MeshLambertMaterial({ color: 0xe8492f });   // merah garuda
  var cream = new THREE.MeshLambertMaterial({ color: 0xfff2d8 });
  var dark = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
  var metal = new THREE.MeshLambertMaterial({ color: 0xb8c4cc });

  // Badan: silinder memanjang + hidung kerucut
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 4.2, 12), paint);
  body.rotation.x = Math.PI / 2; body.position.z = 0.2; g.add(body);
  var nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 12), cream);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -2.8; g.add(nose);
  // Kokpit: kubah kaca biru mengilap di atas badan
  var cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10),
    new THREE.MeshLambertMaterial({ color: 0x7ec8f0, emissive: 0x2a6a8a }));
  cockpit.scale.set(1, 0.62, 1.5); cockpit.position.set(0, 0.48, -0.9); g.add(cockpit);
  // Sayap utama + sayap ekor
  var wing = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 1.5), cream);
  wing.position.set(0, 0.05, -0.4); g.add(wing);
  var wingStripe = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 0.3), paint);
  wingStripe.position.set(0, 0.05, -1.0); g.add(wingStripe);
  var tail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.0), paint);
  tail.position.set(0, 0.18, 2.1); g.add(tail);
  var fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 1.1), paint);
  fin.position.set(0, 0.75, 2.1); g.add(fin);
  // Baling-baling: hub + 2 bilah, berputar kencang saat throttle naik
  var prop = new THREE.Group();
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10), dark);
  hub.rotation.x = Math.PI / 2; prop.add(hub);
  var bladeMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
  var b1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.08), bladeMat); prop.add(b1);
  var b2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.08), bladeMat);
  b2.rotation.z = Math.PI / 2; prop.add(b2);
  prop.position.set(0, 0, -3.4); g.add(prop);
  // Pelampung seaplane (2 ponton) — pesawat ini mendarat di air
  [-1.15, 1.15].forEach(function (sx) {
    var float = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.4, 8), metal);
    float.rotation.x = Math.PI / 2; float.position.set(sx, -0.85, -0.2); g.add(float);
    var strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), dark);
    strut.position.set(sx, -0.45, -0.2); g.add(strut);
  });
  // Lampu navigasi: merah kiri, hijau kanan, putih ekor (instrumen "menyala")
  var navL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
  navL.position.set(-3.8, 0.05, -0.4); g.add(navL);
  var navR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x2aff5a }));
  navR.position.set(3.8, 0.05, -0.4); g.add(navR);
  var navT = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }));
  navT.position.set(0, 0.2, 2.6); g.add(navT);

  g.position.set(-280, 24, 0);
  WORLD.scene.add(g);
  PLANE.group = g; PLANE.prop = prop; PLANE.mesh = g;
  return g;
}

// Visual pesawat mengikuti bank (miring saat belok) + baling-baling berputar
function updatePlaneVisual(bank, throttle, t) {
  if (!PLANE.group) return;
  PLANE.group.rotation.z = bank * 0.9;
  PLANE.group.rotation.x = 0;
  PLANE.prop.rotation.z += (4 + throttle * 26) * 0.016;
  // Lampu navigasi berkedip pelan
  var blink = 0.6 + 0.4 * Math.sin(t * 4);
  PLANE.group.children.forEach(function (ch) {
    if (ch.material && ch.material.color && ch.material.color.getHex() === 0xff2a2a)
      ch.material.color.setHex(blink > 0.8 ? 0xff2a2a : 0x881111);
  });
}

// Paket parasut: peti + kanopi, jatuh pelan, mendarat di kolom hijau
function spawnParcel(dropPos, goodName) {
  var g = new THREE.Group();
  var box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1),
    new THREE.MeshLambertMaterial({ color: 0xc8903c }));
  box.position.y = -1.6; g.add(box);
  var canopy = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0xff5a3c, side: THREE.DoubleSide }));
  canopy.position.y = 0.4; g.add(canopy);
  var label = makeTextSprite(goodName, '#ffffff', 40);
  label.scale.set(10, 2.5, 1); label.position.y = -3.2; g.add(label);
  g.position.copy(dropPos);
  WORLD.scene.add(g);
  return { group: g, vy: 0, landed: false };
}
function stepParcel(parcel, dt) {
  if (parcel.landed) return;
  parcel.vy = Math.min(parcel.vy + 9 * dt, 4.5); // parasut: jatuh pelan, maks 4.5
  parcel.group.position.y -= parcel.vy * dt;
  parcel.group.rotation.y += dt * 0.8;
  if (parcel.group.position.y <= 3.6) {
    parcel.group.position.y = 3.6;
    parcel.landed = true;
  }
}
