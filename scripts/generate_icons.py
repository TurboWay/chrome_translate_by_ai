"""
Generate extension icons in 16, 48, 128 sizes.
Requires: pip install Pillow
"""
import os

try:
    from PIL import Image, ImageDraw
except ImportError:
    print('Please install Pillow: pip install Pillow')
    exit(1)

ICON_SIZES = [16, 48, 128]
ICONS_DIR = os.path.join(os.path.dirname(__file__), '..', 'icons')
BG_COLOR = (26, 115, 232)  # Google blue
FG_COLOR = (255, 255, 255)

os.makedirs(ICONS_DIR, exist_ok=True)

for size in ICON_SIZES:
    img = Image.new('RGBA', (size, size), (*BG_COLOR, 255))
    draw = ImageDraw.Draw(img)
    margin = max(2, size // 6)
    draw.rectangle(
        [margin, margin, size - margin, size - margin],
        outline=FG_COLOR,
        width=max(1, size // 16)
    )
    path = os.path.join(ICONS_DIR, f'icon{size}.png')
    img.save(path)
    print(f'Created {path}')
