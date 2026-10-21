# Dakar Life vehicle studies

Three original environment vehicles created for the two-block visual study:

| GLB | Role | Approximate dimensions including mirrors and bumpers |
| --- | --- | --- |
| `/models/city-study/vehicles/dakar-taxi.glb` | Warm yellow four-door taxi, roof sign, Dakar registration | 2.22 × 1.74 × 4.47 m |
| `/models/city-study/vehicles/dakar-car-rapide.glb` | Blue/yellow/red minibus, roof rack, painted side motifs | 2.50 × 2.67 × 5.68 m |
| `/models/city-study/vehicles/teranga-sedan.glb` | Sea-green four-door private car | 2.22 × 1.54 × 4.47 m |

Dimensions are width × height × length. Car rapide body length is approximately
5.3 m; the rear boarding step increases the full bounding length.

## Integration

- GLBs use meters, Y up and +Z forward; place their scene root at road height.
- Models are centered approximately on their footprint. Wheel contact is at Y=0
  with a tire-tread tolerance of less than 0.2 mm.
- Adjust heading with `scene.rotation.y`. No scale conversion is necessary.
- Use `GLTFLoader`; traverse meshes to enable cast/receive shadow as appropriate.
- Exported meshes are merged by material (11 sedan/taxi draws, 14 minibus draws,
  before shadows). Repeated cars should share geometry and material instances.
- Opaque cool glass is deliberate for this environment sample. There are no
  transparent-window sorting issues, texture dependencies or animation clips.
- Wheels remain named separate parts in the editable Blender sources. The
  browser assets are static scenery; merge-by-material is optimized for this use.
- Use a simple independent box/capsule for vehicle collision, rather than the
  detailed render geometry. The width including mirrors overstates body width.

## Authoring and verification

`scripts/create-city-study-vehicles.py` creates all source geometry and materials.
No downloaded model or paid generation service was used. The authored forms
include tapered shells, real boolean wheel wells, rounded tire profiles, spokes,
separate window panes, seam lines, trim, mirrors, lamps, windshield wipers and
registration plates. The bus additionally has a two-slope front windscreen,
split passenger windows, route lettering, painted diamonds, roof rack and step.

Editable `.blend` files preserve named individual functional parts. Adjacent JSON
files report exact geometry bounds, triangles, file sizes and material counts.
The decorated bus adds original four-color geometry, floral rosettes, window-pillar
paint, lower chevrons and transport/route lettering informed by the supplied
`Taxis-brousse2.jpg` reference. Its silver roof rack and overall bounds are retained.
Two embedded 128px images provide original subtle painted-metal normal and
roughness detail. Final bus budget: 26,040 triangles and 1,122,604 bytes.

The rendered front/rear/side views and assembled contact sheet are in
`output/city-study/vehicle-*`. Glazing placement was corrected after inspecting
the first renders; final artifacts are produced by the updated build script.
