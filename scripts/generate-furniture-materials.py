"""Generate original, deterministic seamless furniture surfaces from math only.

No reference photographs or game-package resources are used. UV periods are
0.12 m for linen and 0.9 m for timber; all channels wrap at the image boundary.
"""
from pathlib import Path
import math
from PIL import Image

SIZE = 512
TAU = math.tau
OUT = Path(__file__).resolve().parents[1] / 'public/materials/furniture'


def clamp(value):
    return max(0, min(255, round(value)))


def linen(u, v):
    # Fine crossing yarns, with gentle periodic variation rather than a broad
    # checker pattern. Neutral albedo lets the authored upholstery tint lead.
    warp = math.cos(TAU * (128 * u + .07 * math.sin(TAU * 3 * v)))
    weft = math.cos(TAU * (128 * v + .07 * math.sin(TAU * 5 * u)))
    soft = math.sin(TAU * (7 * u + 3 * v)) * math.sin(TAU * (5 * u - 11 * v))
    yarn = .5 * (warp + weft)
    value = 239 + 3.5 * yarn + 1.4 * soft
    return (value, value - .6, value - 1.8), .028 * yarn + .006 * soft, 247 + 3 * yarn


def timber(u, v):
    # Long, wavy grain without a large orange albedo cast or repeating planks.
    bend = .45 * math.sin(TAU * v) + .22 * math.sin(TAU * (2 * v + u))
    grain = math.sin(TAU * (19 * u + bend))
    fine = math.sin(TAU * (71 * u + .65 * bend + .08 * math.sin(TAU * 3 * v)))
    broad = math.sin(TAU * (3 * u + .15 * math.sin(TAU * v)))
    pores = max(0, fine) ** 9 * (.55 + .45 * math.sin(TAU * 13 * v))
    value = 239 + 3 * grain + 1.8 * fine + 2 * broad - 4 * pores
    return (value, value - 2, value - 5), .014 * grain + .009 * fine - .009 * pores, 239 + 5 * grain - 4 * pores


def generate(name, surface):
    color = Image.new('RGB', (SIZE, SIZE))
    roughness = Image.new('L', (SIZE, SIZE))
    heights = []
    colors, rough = [], []
    for y in range(SIZE):
        for x in range(SIZE):
            rgb, height, r = surface(x / SIZE, y / SIZE)
            colors.append(tuple(clamp(c) for c in rgb))
            rough.append(clamp(r))
            heights.append(height)
    color.putdata(colors)
    roughness.putdata(rough)
    normal = Image.new('RGB', (SIZE, SIZE))
    normals = []
    for y in range(SIZE):
        for x in range(SIZE):
            dx = heights[y * SIZE + (x + 1) % SIZE] - heights[y * SIZE + (x - 1) % SIZE]
            dy = heights[((y + 1) % SIZE) * SIZE + x] - heights[((y - 1) % SIZE) * SIZE + x]
            nx, ny, nz = -dx * 5, dy * 5, 1
            length = math.sqrt(nx * nx + ny * ny + nz * nz)
            normals.append(tuple(clamp(127.5 + 127.5 * n / length) for n in (nx, ny, nz)))
    normal.putdata(normals)
    for channel, image in [('color', color), ('normal', normal), ('roughness', roughness)]:
        target = OUT / f'{name}-{channel}.png'
        image.save(target, optimize=True)
        print(f'{target.relative_to(OUT.parent.parent.parent)}: {target.stat().st_size:,} bytes')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    generate('fabric', linen)
    generate('wood', timber)
