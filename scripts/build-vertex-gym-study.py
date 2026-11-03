"""Create a local-only preview texture using the purchased pack's gym layer."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
import argparse
from PIL import Image, ImageOps
parser=argparse.ArgumentParser(description='Build local NPC sport textures from the purchased character pack.')
parser.add_argument('--pack',type=Path,default=Path('C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable_basemesh_addon.zip'),help='Path to the purchased add-on ZIP')
args=parser.parse_args()
out=Path('.local-data/vertex-pack')
archive=args.pack
palettes={'teal':'#367a76','indigo':'#485982','purple':'#8b579f'}
for variant,folder in [('shirt','Gym Clothes Shirt'),('sleeveless','Gym Clothes')]:
    entry=f'customisable_basemesh_addon/Textures/Clothes/{folder}/{folder}_D.png'
    local=out/entry
    if archive.exists():
        with ZipFile(archive) as pack: layer=Image.open(BytesIO(pack.read(entry))).convert('RGBA')
    elif local.exists(): layer=Image.open(local).convert('RGBA')
    else: raise SystemExit(f'Missing {entry}; provide the purchased add-on ZIP with --pack.')
    for tone in range(5):
        skin=Image.open(out/f'skin-Body-{tone}.png').convert('RGBA')
        fitted=layer.resize(skin.size,Image.Resampling.LANCZOS) if layer.size!=skin.size else layer
        if variant=='shirt': Image.alpha_composite(skin,fitted).save(out/f'gym-study-Body-{tone}.png')
        for name,color in palettes.items():
            lightness=ImageOps.grayscale(fitted).point(lambda value:min(255,round(value*2.3)))
            tinted=ImageOps.colorize(lightness,black='#111315',white=color).convert('RGBA')
            tinted.putalpha(fitted.getchannel('A'))
            prefix='gym' if variant=='shirt' else 'gym-sleeveless'
            Image.alpha_composite(skin,tinted).save(out/f'{prefix}-{name}-Body-{tone}.png')
print('Saved local shirt and sleeveless sport textures for five skin tones')
