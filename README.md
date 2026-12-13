# ANTAR — Kurir Udara Nusantara

![ANTAR](screenshots/1-cover.jpg)

A 3D browser flight game (Three.js + WebGL): fly an inter-island courier
plane across the Nusantara sky — take jobs from the board, thread the rings,
drop cargo by parachute into the green column, and land gently at the dock.
Includes a spice market, village investment, hangar upgrades, warung radio,
and a monsoon that shifts the wind. The in-game text is Indonesian.

**Play it:** https://massizt89-cyber.github.io/antar-flight-game/antar-standalone.html
— one self-contained HTML file, no server or install needed. You can also
download `antar-standalone.html` and open it in any modern browser.

## Controls

- **W/S** throttle · **A/D** turn · **Shift** climb / **Ctrl** descend
- **Space** (or click) — drop the parachute into the green column
- Land slowly on the dock water lane for fragile cargo · **R** restart
- WebGL must be enabled.

## Run from source

```
node serve.ts        # serves game/ on http://localhost:8080
# or: python3 -m http.server -d game 8080
python3 build_standalone.py   # rebuild antar-standalone.html from game/
```

## About this archive

Entry for the make.fun "Make the best flight game" bounty, November 2026.
This repository now contains the **judged final version (round 4.1)**,
archived as judged: final rank **385**, judge score **60.61%**, $0 — it did
not reach a paid place. An earlier round 3 standalone lived here before;
the standalone file has been rebuilt from the final code by pure inlining
(`build_standalone.py`), so the play link above runs the final version.

Game code: MIT (see `LICENSE`). Three.js is MIT; see
`THIRD_PARTY_NOTICES.md`.
