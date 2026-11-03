"""Check the local NPC sport textures preserve skin outside the clothes mask."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
import argparse
from PIL import Image, ImageChops

parser=argparse.ArgumentParser(description='Verify locally generated sport textures.')
parser.add_argument('--pack',type=Path,default=Path('C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable_basemesh_addon.zip'))
args=parser.parse_args()
out=Path('.local-data/vertex-pack')
for variant,folder in [('shirt','Gym Clothes Shirt'),('sleeveless','Gym Clothes')]:
    entry=f'customisable_basemesh_addon/Textures/Clothes/{folder}/{folder}_D.png'
    local=out/entry
    if args.pack.exists():
        with ZipFile(args.pack) as pack: source=Image.open(BytesIO(pack.read(entry))).convert('RGBA')
    elif local.exists(): source=Image.open(local).convert('RGBA')
    else: raise SystemExit(f'Missing purchased texture: {entry}')
    for tone in range(5):
        skin=Image.open(out/f'skin-Body-{tone}.png').convert('RGBA')
        mask=source.resize(skin.size,Image.Resampling.LANCZOS).getchannel('A').point(lambda alpha: 255 if alpha==0 else 0)
        rgb_mask=Image.merge('RGB',(mask,mask,mask))
        for palette in (('study','teal','indigo','purple') if variant=='shirt' else ('teal','indigo','purple')):
            prefix='gym' if variant=='shirt' else 'gym-sleeveless'
            texture=Image.open(out/f'{prefix}-{palette}-Body-{tone}.png').convert('RGBA')
            assert texture.size==skin.size,(variant,tone,palette,'size mismatch')
            diff=ImageChops.difference(skin,texture).convert('RGB')
            assert ImageChops.multiply(diff,rgb_mask).getbbox() is None,(variant,tone,palette,'uncovered skin changed')
            assert diff.getbbox() is not None,(variant,tone,palette,'clothing missing')
print('PASS: 35 sport textures preserve uncovered skin and include clothing')
