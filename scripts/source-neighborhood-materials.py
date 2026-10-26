"""Import five CC0 Poly Haven albedos at a small browser-friendly resolution.

Powered by Poly Haven API. Run from any directory with Python + Pillow.
"""
import concurrent.futures
import hashlib
import io
import json
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/materials/dakar-neighborhoods'
EVIDENCE = ROOT / 'artifacts/dakar-districts'
SPECS = {
    'sand': ('sandy_gravel', 4),
    'paving-warm': ('brick_floor_003', 3),
    'paving-cool': ('concrete_pavement', 3),
    'grass': ('aerial_grass_rock', 6),
    'asphalt': ('clean_asphalt', 5),
}


def get(url):
    request = urllib.request.Request(url, headers={
        'User-Agent': 'DakarLife-Neighborhood-CC0-Importer/1.0',
    })
    with urllib.request.urlopen(request, timeout=90) as response:
        return response.read()


def material(item):
    role, (asset, metres) = item
    files = json.loads(get('https://api.polyhaven.com/files/' + asset))
    key = next((key for key in ('Diffuse', 'diff', 'col_01', 'color', 'Color') if key in files), None)
    choices = files.get(key, {}).get('1k', {})
    entry = choices.get('jpg') or choices.get('png')
    if not entry:
        raise RuntimeError(f'{asset}: no 1k color JPG or PNG; keys={list(files)}')
    source = get(entry['url'])
    target = OUT / f'{role}-color.jpg'
    with Image.open(io.BytesIO(source)) as image:
        image = ImageOps.fit(image.convert('RGB'), (512, 512), method=Image.Resampling.LANCZOS)
        image.save(target, quality=84, optimize=True)
    result = {
        'role': role, 'asset': asset, 'provider': 'Poly Haven',
        'source': 'https://polyhaven.com/a/' + asset,
        'api': 'https://api.polyhaven.com/files/' + asset,
        'license': 'CC0-1.0', 'licenseUrl': 'https://polyhaven.com/license',
        'downloadUrl': entry['url'], 'sourceBytes': len(source),
        'sourceSha256': hashlib.sha256(source).hexdigest(),
        'file': '/materials/dakar-neighborhoods/' + target.name,
        'width': 512, 'height': 512, 'format': 'JPEG', 'quality': 84,
        'tileMetres': metres, 'bytes': target.stat().st_size,
        'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
        'processing': 'Albedo only, resized to 512x512 with Lanczos and encoded as optimized JPEG; no baked lighting or recoloring.',
    }
    print(f"READY {role}: {asset} ({result['bytes']} bytes)", flush=True)
    return result


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        entries = list(pool.map(material, SPECS.items()))
    manifest = {'credit': 'Powered by Poly Haven API', 'license': 'CC0-1.0', 'textures': entries}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    lines = [
        '# Dakar neighborhood surface textures', '',
        'Powered by Poly Haven API.', '',
        'These texture assets are from [Poly Haven](https://polyhaven.com/). '
        'Poly Haven releases its texture assets under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), '
        'allowing commercial use, modification and redistribution. '
        'See the [provider license](https://polyhaven.com/license).', '',
        'Only albedo maps are included. Each is resized to 512 × 512 and encoded as an optimized JPEG at quality 84. '
        'Material colors in the game provide the neighborhood palette.', '',
        '| File | Original asset |', '| --- | --- |',
    ]
    lines += [f"| `{entry['role']}-color.jpg` | [{entry['asset']}]({entry['source']}) |" for entry in entries]
    lines += ['', 'The adjacent `manifest.json` records source downloads, dimensions, sizes and SHA-256 hashes.', '']
    (OUT / 'LICENSE.md').write_text('\n'.join(lines), encoding='utf-8')
    sheet = Image.new('RGB', (1280, 320), '#d1cbc0')
    draw = ImageDraw.Draw(sheet)
    for i, entry in enumerate(entries):
        with Image.open(OUT / (entry['role'] + '-color.jpg')) as image:
            sheet.paste(ImageOps.fit(image, (248, 248)), (i * 256 + 4, 4))
        draw.text((i * 256 + 8, 264), entry['role'], fill='#222222')
        draw.text((i * 256 + 8, 286), entry['asset'], fill='#333333')
        draw.text((i * 256 + 8, 302), f"512x512 / {entry['bytes']:,} B / CC0", fill='#333333')
    sheet.save(EVIDENCE / 'materials.jpg', quality=92)
    print(f"All five textures ready: {sum(e['bytes'] for e in entries):,} bytes total.", flush=True)
