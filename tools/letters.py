"""Joins the pieces of every letter of a font, once and for all, and changes nothing else: the same shapes, widths and names.
Handjet builds each letter from up to 55 little squares. A browser joins them whenever a letter is first seen in a size, and that made painting signs thirty times slower (docs/tech.md).
Only needed when public/fonts/handjet-*.woff2 are fetched again. test/letters.test.js says so then.

    python3 -m venv /tmp/letters && /tmp/letters/bin/pip install fonttools brotli skia-pathops
    /tmp/letters/bin/python tools/letters.py public/fonts/handjet-greek.woff2 public/fonts/handjet-latin.woff2
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps

for name in sys.argv[1:]:
    font = TTFont(name)
    widths = dict(font["hmtx"].metrics)
    removeOverlaps(font, removeHinting=False)
    assert all(font["hmtx"][g][0] == w for g, (w, _) in widths.items()), "a letter has another width now"
    font.flavor = "woff2"
    font.save(name)
    print(name, len(widths), "letters")
