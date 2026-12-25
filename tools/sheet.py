"""Many pictures on one sheet, small enough to be sent over a slow line: look at one sheet instead of six pictures.
     python3 -I tools/sheet.py sheet.png a.png b.png … [--cols=2] [--width=640]      each picture gets its name in the corner
   640 is what the game draws: a picture of 1280 x 720 loses nothing but the sharpness of the text over it. For the text: --width=960, fewer pictures."""
import os, sys
from PIL import Image, ImageDraw
words = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
if len(words) < 2: sys.exit(__doc__)
out, names = words[0], words[1:]; cols = min(int(opt.get('cols', 2)), len(names)); width = int(opt.get('width', 640))
shots = [Image.open(n).convert('RGB') for n in names]; shots = [s.resize((width, round(s.height * width / s.width)), Image.BOX if s.width >= width else Image.NEAREST) for s in shots]
rows = [shots[i:i + cols] for i in range(0, len(shots), cols)]; tall = [max(s.height for s in r) for r in rows]
sheet = Image.new('RGB', (cols * width + (cols - 1) * 4, sum(tall) + 4 * (len(rows) - 1)), 'white'); draw = ImageDraw.Draw(sheet); y = 0; k = 0
for r, h in zip(rows, tall):
    for i, s in enumerate(r):
        x = i * (width + 4); sheet.paste(s, (x, y)); label = os.path.splitext(os.path.basename(names[k]))[0]; k += 1
        w = draw.textlength(label); draw.rectangle((x, y + s.height - 14, x + w + 6, y + s.height), fill='white'); draw.text((x + 3, y + s.height - 13), label, fill='black')
    y += h + 4
sheet.quantize(256, dither=Image.Dither.NONE).save(out, optimize=True); print(out, sheet.size, f'{os.path.getsize(out) // 1024} KB')
