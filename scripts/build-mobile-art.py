"""Build lower-memory city sprites for narrow-screen rendering.

Source art stays untouched. This is a mechanical resize, not an art edit.
"""

from pathlib import Path
from PIL import Image


ART = Path(__file__).resolve().parents[1] / "public" / "art"
MOBILE = ART / "mobile"
MOBILE.mkdir(exist_ok=True)

for source in sorted(ART.glob("*.webp")):
    target = MOBILE / source.name
    with Image.open(source) as image:
        image = image.convert("RGBA")
        image.thumbnail((256, 256), Image.Resampling.LANCZOS)
        image.save(target, "WEBP", quality=80, method=6)

print(f"Built {len(list(MOBILE.glob('*.webp')))} mobile city sprites.")
