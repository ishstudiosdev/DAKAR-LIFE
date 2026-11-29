# Separate Topographic Dakar city

This import uses `topoexport-9FF156`, supplied locally by the project owner. The
original Dakar scene is untouched. Its independently saved scene is
`public/maps/topoexport-city.json`; `topoexport-city.default.json` is the
regenerable seed. Every building and tree is an individual editable object.

Regenerate with Python 3 and the project's Node dependencies:

```text
python scripts/import-topo-city.py "C:/Users/mabaj/Desktop/Dakar Life Game/DL REFERENCE ASSETS/topoexport-9FF156"
node scripts/test-topo-import.cjs
```

The importer never overwrites an existing editable city. Building templates and
the immutable seed are deterministic. Inputs are not modified. The original
geographic files remain in their supplied folder; SHA256 digests are recorded in
`import-metadata.json` for verification.

The frame is 943.899 by 883.097 metres in EPSG:32628. World X runs east and Z
runs south around the frame centre. Source OBJ elevations become world Y without
invented terrain. The ground's 8,645 regularly spaced vertices are resampled
bilinearly to a 39 by 37 height grid. The underlying EDTM source has approximately
30-metre resolution; denser exported vertices do not imply survey accuracy.

The scene has 997 source footprints, 232 clipped road pieces from 231 source
features, and 1,772 source trees within the frame. Thirty tree points outside the
selected frame are excluded. Courtyard holes are retained. Six green areas and
twelve water polygons are clipped to the frame. Sixty-one editable lamps and
electrical poles are artistic additions rather than surveyed infrastructure.

All forty original branch business identities are assigned to distributed
footprints. These business placements are artistic; the export contains no shop
names. Likewise, 982 source footprints have the default estimated six-metre
height. Source tree heights above twenty metres are clamped to the existing
editor's scale limit. The source has no furnished interiors or finished surface
materials.

Attribution and licenses are preserved in `SOURCE-LICENSE.txt` and the public
`/maps/topoexport-LICENSE.txt`: Overture Maps Foundation (ODbL), Meta and World
Resources Institute canopy heights (CC BY 4.0), and OpenGeoHub EDTM by Ho, Hengl
and Parente (CC BY 4.0). See the supplied license for exact dataset details and
terrain DOI. This generated geographic database remains subject to those source
licenses.
