"""Draws the SkillUp Academy icons (three steps + a climber). Run: python3 scripts/make-icons.py
Needs Pillow. Output PNGs are committed, so this is only needed to change the artwork."""
from PIL import Image, ImageDraw

TEAL, AMBER, INK, MINT, WHITE = '#0f766e', '#f2a900', '#12263a', '#bfe6e1', '#ffffff'

def art(size, scale, rounded):
    S = size * 4                                   # draw 4x bigger, then shrink for smooth edges
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22) if rounded else 0, fill=TEAL)
    box = S * scale; ox = oy = (S - box) / 2
    X = lambda v: ox + v * box
    Y = lambda v: oy + v * box
    r = box * 0.05
    for (x0, x1, top, col) in [(0.00, 0.30, 0.60, WHITE), (0.35, 0.65, 0.35, MINT), (0.70, 1.00, 0.10, AMBER)]:
        d.rounded_rectangle([X(x0), Y(top), X(x1), Y(1.0)], radius=r, fill=col)
    cx, cy, cr = X(0.15), Y(0.60) - box * 0.10, box * 0.095
    d.ellipse([cx - cr - box * .02, cy - cr - box * .02, cx + cr + box * .02, cy + cr + box * .02], fill=WHITE)
    d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=INK)
    return img.resize((size, size), Image.LANCZOS)

art(192, 0.56, True).save('icon-192.png', optimize=True)
art(512, 0.56, True).save('icon-512.png', optimize=True)
art(512, 0.50, False).save('icon-maskable-512.png', optimize=True)      # full-bleed, art kept inside the safe zone
art(180, 0.56, False).convert('RGB').save('apple-touch-icon.png', optimize=True)   # iOS rounds the corners itself
art(32, 0.62, True).save('favicon-32.png', optimize=True)
print('icons written')
