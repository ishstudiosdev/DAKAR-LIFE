"""Download and normalize CC0 Poly Haven surfaces; source files stay traceable."""
import concurrent.futures
import json
import urllib.request
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/materials/dakar'
EVIDENCE = ROOT / 'artifacts/dakar-city/materials'
OUT.mkdir(parents=True, exist_ok=True)
EVIDENCE.mkdir(parents=True, exist_ok=True)
SPECS = {
    'plaster': ('plastered_wall_02', 2.2),
    'roof': ('clay_roof_tiles_02', 2.0),
    'asphalt': ('clean_asphalt', 3.0),
    'paving': ('concrete_pavement', 2.0),
    'wood': ('oak_wood_planks', 2.0),
    'fabric': ('fabric_pattern_05', .7),
    'stone': ('sandstone_cracks', 2.0),
}

def get(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'DakarLife-CC0-Material-Importer/1.0'})
    with urllib.request.urlopen(request, timeout=90) as response:
        return response.read()

def material(item):
    role, (asset, metres) = item
    files = json.loads(get('https://api.polyhaven.com/files/' + asset))
    manifest = {'role': role, 'asset': asset, 'source': 'https://polyhaven.com/a/' + asset, 'license': 'CC0', 'tileMetres': metres, 'maps': {}}
    for name, key in [('color', 'Diffuse'), ('normal', 'nor_gl'), ('roughness', 'Rough')]:
        target = OUT / f'{role}-{name}.jpg'
        if key == 'Diffuse' and key not in files:
            key = next((candidate for candidate in ('col_01', 'diff', 'color', 'Color') if candidate in files), key)
        choices = files.get(key, {}).get('1k', {})
        entry = choices.get('jpg') or choices.get('png')
        if not entry:
            raise RuntimeError(f'{asset}: no 1k {key} JPG or PNG')
        if not target.exists():
            source = EVIDENCE / f'{asset}-{name}.source'
            source.write_bytes(get(entry['url']))
            with Image.open(source) as image:
                image = image.convert('RGB')
                image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
                image.save(target, quality=90 if name == 'normal' else 88, optimize=True)
            source.unlink()
        manifest['maps'][name] = {'file': '/materials/dakar/' + target.name, 'source': entry['url'], 'bytes': target.stat().st_size}
    print(f"READY {role}: {asset}", flush=True)
    return manifest

if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        entries = list(pool.map(material, SPECS.items()))
    (OUT / 'manifest.json').write_text(json.dumps(entries, indent=2), encoding='utf-8')
    (EVIDENCE / 'manifest.json').write_text(json.dumps(entries, indent=2), encoding='utf-8')
    sheet = Image.new('RGB', (len(entries)*256, 320), '#d1cbc0')
    draw = ImageDraw.Draw(sheet)
    for i, entry in enumerate(entries):
        with Image.open(OUT / (entry['role'] + '-color.jpg')) as image:
            image = ImageOps.fit(image, (248, 248))
            sheet.paste(image, (i*256+4, 4))
        draw.text((i*256+8, 264), entry['role'], fill='#222222')
        draw.text((i*256+8, 287), entry['asset'], fill='#333333')
    sheet.save(EVIDENCE / 'surface-contact-sheet.jpg', quality=92)
    print('All material color/normal/roughness maps normalized, manifest and sheet written.', flush=True)
