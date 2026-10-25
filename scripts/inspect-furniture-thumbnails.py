"""Validate actual-model catalog previews and make a small visual review sheet."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageStat

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / 'lib/furniture-catalog.json').read_text(encoding='utf-8'))
directory = root / 'public/models/furniture/thumbnails'
items = []
for entry in catalog:
    source = directory / (entry['id'] + '.png')
    with Image.open(source) as image:
        assert image.size == (160, 160), entry['id']
        assert sum(ImageStat.Stat(image.convert('RGB')).var) > 15, 'Empty preview: ' + entry['id']
    items.append({'id': entry['id'], 'url': '/models/furniture/thumbnails/' + source.name,
                  'bytes': source.stat().st_size, 'sha256': hashlib.sha256(source.read_bytes()).hexdigest()})
assert len(items) == len(catalog)
assert len({entry['sha256'] for entry in items}) >= 70, 'Unexpected repeated catalog previews'
chosen = ['teranga-family-sofa', 'courtyard-draped-armchair', 'apartment-storage-double-bed',
          'apartment-open-wardrobe', 'cotton-shade-floor-lamp', 'paper-lantern-floor-lamp',
          'teranga-low-coffee-table', 'living-room-rubber-plant', 'reading-books-and-candle',
          'family-drinking-cup', 'apartment-standing-mirror', 'woven-sand-family-rug']
sheet = Image.new('RGB', (800, 600), '#f4f2eb')
draw = ImageDraw.Draw(sheet)
for index, key in enumerate(chosen):
    x, y = index % 4 * 200, index // 4 * 200
    with Image.open(directory / (key + '.png')) as image:
        sheet.paste(image.convert('RGB'), (x + 20, y + 5))
    name = next(entry['name'] for entry in catalog if entry['id'] == key)
    words, lines, line = name.split(), [], ''
    for word in words:
        if len(line + word) > 27:
            lines.append(line.strip()); line = ''
        line += word + ' '
    lines.append(line.strip())
    draw.multiline_text((x + 12, y + 167), '\n'.join(lines), fill='#34382f', spacing=3)
output = root / 'artifacts/furniture'
sheet.save(output / 'thumbnail-review.png')
report = {'passed': True, 'items': items, 'totalBytes': sum(item['bytes'] for item in items),
          'distinctImages': len({item['sha256'] for item in items}), 'size': [160, 160],
          'source': 'Three.js renders of the original Dakar Life furniture catalog.'}
(output / 'thumbnail-report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps({key: value for key, value in report.items() if key != 'items'}))
