#!/usr/bin/env python3
"""Build ANTAR standalone: inline all 11 external <script src> tags of
game/index.html into one self-contained HTML file.

Reads ONLY from the competition repo (never writes there).
Order is exactly the order in index.html:
  three.min.js, data, world, plane, flight, jobs, market, radio, hud, audio, main
The final inline <script>initGame();</script> is kept as-is.
No gameplay, tuning or logic changes — pure inlining.
"""
import hashlib
import re
import sys
from pathlib import Path

REPO = Path('/home/hatch/workspace/makefun/flight-game-20261126/game')
OUT_DIR = Path('/home/hatch/workspace/makefun/antar-standalone')
OUT = OUT_DIR / 'antar-standalone.html'

ORDER = [
    'vendor/three.min.js',
    'src/data.js',
    'src/world.js',
    'src/plane.js',
    'src/flight.js',
    'src/jobs.js',
    'src/market.js',
    'src/radio.js',
    'src/hud.js',
    'src/audio.js',
    'src/main.js',
]

def main():
    html = (REPO / 'index.html').read_text(encoding='utf-8')
    src_tags = re.findall(r'<script src="([^"]+)"></script>', html)
    assert src_tags == ORDER, f'Urutan <script src> berubah! Ditemukan: {src_tags}'
    total_inlined = 0
    for rel in ORDER:
        content = (REPO / rel).read_text(encoding='utf-8')
        assert '</script' not in content.lower(), f'{rel} mengandung </script — tidak aman di-inline'
        tag = f'<script src="{rel}"></script>'
        assert html.count(tag) == 1, f'tag {tag} tidak ditemukan tepat 1x'
        replacement = '<script>\n' + content + '\n</script>'
        html = html.replace(tag, replacement)
        total_inlined += len(content.encode('utf-8'))
        print(f'inlined {rel}: {len(content.encode("utf-8"))} byte, '
              f'sha256 {hashlib.sha256(content.encode("utf-8")).hexdigest()[:12]}')
    assert '<script src=' not in html, 'masih ada <script src= tersisa'
    assert re.search(r'src="https?://', html) is None, 'masih ada referensi http(s)'
    assert html.count('<script>initGame();</script>') == 1, 'initGame inline hilang/berubah'
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html, encoding='utf-8')
    size = OUT.stat().st_size
    print(f'WROTE {OUT} : {size} byte, sha256 {hashlib.sha256(OUT.read_bytes()).hexdigest()}')
    print(f'total inlined JS: {total_inlined} byte')
    return 0

if __name__ == '__main__':
    sys.exit(main())
