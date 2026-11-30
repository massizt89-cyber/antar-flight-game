# ANTAR — Kurir Udara Nusantara

Game penerbangan 3D (three.js + WebGL): jadi kurir udara antar-pulau di langit
Nusantara — ambil job di papan tawaran, terbang menembus ring, lepas parasut
ke kolom hijau, mendarat pelan di dermaga. Ada pasar rempah (beli-jual muatan),
investasi desa, upgrade hangar, radio warung, dan monsun yang mengubah angin.

Entri kompetisi make.fun — bounty flight game $500, ronde 1–3 (versi final
ronde 3 disubmit 27 Nov 2026).

## Mainkan

Satu file HTML yang bisa dimainkan dengan **dobel-klik di komputer mana pun** —
tanpa server, tanpa install, tanpa internet.

Buka `antar-standalone.html` di browser (Chrome/Edge/Firefox). Klik **✈ TERBANG**,
pilih job di papan tawaran, lalu terbang.

- **W/S** throttle · **A/D** belok · **Shift** naik / **Ctrl** turun
- **Spasi** (atau klik) = lepas parasut ke kolom hijau
- Mendarat pelan di jalur air dermaga untuk muatan rapuh · **R** = ulangi
- WebGL harus aktif di browser (kalau layar hitam, nyalakan akselerasi
  perangkat keras di pengaturan browser).

## Isi repo

- `antar-standalone.html` — 687.896 byte, game lengkap dalam satu file
- `screenshots/1-cover.jpg` — cover: pesawat menembus ring hijau (KOMBO ×2),
  HUD ALT/SPD/HDG + compass strip
- `screenshots/2-play.jpg` — layar hasil delivery "SEMPURNA!" 3 bintang +
  pasar rempah Bandung
- `build_standalone.py` — skrip pembangun (reproducible)
- `LICENSE` — MIT

## Asal file

Dibangun 27 Nov 2026 dari entri kompetisi
(`~/workspace/makefun/flight-game-20261126/`, commit `0b9ab83` — ronde 3,
versi final yang disubmit).
**Bukan bagian dari entri** — repo entri tidak diubah sama sekali.

Isinya = `game/index.html` persis, dengan 11 script eksternalnya di-inline
dalam urutan yang sama: three.min.js, data, world, plane, flight, jobs,
market, radio, hud, audio, main. Nol perubahan gameplay/tuning.
Dibangun ulang oleh `build_standalone.py` (baca repo saja, tulis ke sini).

## Verifikasi (headless Chrome + SwiftShader, via file://)

Self-test `?selftest=1` — angka IDENTIK dengan repo:

| job | steps | delivered | bintang | skor | dompet | ring | fuel | err |
|-----|-------|-----------|---------|------|--------|------|------|-----|
| hop | 864 | ya | ★★ | 568 | Rp60rb | 3/3 | 81 | none |
| haul | 2192 | ya | ★★ | 567 | Rp95rb | 3/3 | 44 | none |
| storm | 864 | ya | ★★ | 568 | Rp120rb | 3/3 | 81 | none |

Perubahan ronde 2–3 hanya cover/HUD/dossier (index.html, hud.js, main.js,
world.js); logika flight/jobs tidak berubah, jadi angka self-test di atas
tetap berlaku untuk build ini.

Screenshot (dilihat langsung): cover mid-flight + layar hasil delivery
SEMPURNA 3 bintang (pasar rempah, investasi desa, hangar — tanpa teks debug).
