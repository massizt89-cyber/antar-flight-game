#!/usr/bin/env python3
"""Build ANTAR standalone: inline all external <script src> tags of
game/index.html into one self-contained HTML file (antar-standalone.html).
Pure inlining - no gameplay, tuning or logic changes.
Run from the repository root: python3 build_standalone.py
"""
import hashlib, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent
REPO = ROOT / 'game'
OUT = ROOT / 'antar-standalone.html'
ORDER = ['vendor/three.min.js','src/data.js','src/world.js','src/plane.js','src/flight.js','src/jobs.js','src/market.js','src/radio.js','src/hud.js','src/audio.js','src/main.js']
def main():
    html = (REPO/'index.html').read_text(encoding='utf-8')
    src_tags = re.findall(r'<script src="([^"]+)"></script>', html)
    assert src_tags == ORDER, f'script order changed: {src_tags}'
    for rel in ORDER:
        content = (REPO/rel).read_text(encoding='utf-8')
        assert '</script' not in content.lower(), rel
        tag = f'<script src="{rel}"></script>'
        assert html.count(tag) == 1, tag
        html = html.replace(tag, '<script>\n'+content+'\n</script>')
        print(f'inlined {rel}: {len(content.encode())} byte')
    assert '<script src=' not in html
    assert re.search(r'src="https?://', html) is None
    assert html.count('<script>initGame();</script>') == 1
    OUT.write_text(html, encoding='utf-8')
    print(f'WROTE {OUT.name}: {OUT.stat().st_size} byte, sha256 {hashlib.sha256(OUT.read_bytes()).hexdigest()}')
if __name__ == '__main__':
    sys.exit(main())
