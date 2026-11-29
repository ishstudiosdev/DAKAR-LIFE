# Second separate city: Topoexport 0E170D

This second export is imported independently of Original Dakar and Topographic
Dakar 9FF156. Saved scene: `public/maps/topoexport-0e170d-city.json`. Reproducible
seed: `public/maps/topoexport-0e170d-city.default.json`. Building source IDs use
`topo2:building:b0001`, independently from the first export's `topo:` sources.

```text
python scripts/import-topo-city.py --source "C:/Users/mabaj/Desktop/Dakar Life Game/DL REFERENCE ASSETS/topoexport-0E170D" --city topoexport-0e170d
node scripts/test-topo-second-import.cjs
```

The frame is 985.910 by 922.460 metres in EPSG:32628. Of 664 source buildings,
663 intersect the frame with usable footprint area. Of 1,841 source tree points,
1,810 lie within the frame. The 173 road features produce 174 clipped pieces.
Sixty-two editable lamps/poles are authored additions. Forty original branch
business identities are assigned artistically; their geographic placement is
not supplied by the export. The 648 six-metre building heights are estimates.

Terrain comes from the supplied GLB's labelled `TPX_Ground_0` mesh: 9,405 measured
source vertices, XY relative to the southwest frame corner and Z elevation.
The importer reads uncompressed position accessors directly and resamples the
regular grid bilinearly to 41 by 38 vertices at approximately 25-metre spacing.
This preserves the underlying approximately 30-metre EDTM source's limits; it is
not a surveyed terrain model. Rendered sample elevations span -0.414 to 16.166
metres. The source GLB's actual terrain range is -0.484 to 16.303 metres.

Sixty-seven clipped water polygons and twenty-two green polygons are preserved.
Three linear water features without channel widths are omitted rather than
assigned invented widths. Source files remain unmodified. Their SHA256 hashes,
dataset credits and license are retained alongside this document and at the
public `/maps/topoexport-0e170d-LICENSE.txt` URL. The original geographic sources
remain in the supplied folder.

Regeneration preserves any existing editable second-city save and never writes
either earlier city's files. Tests verify this isolation and full-map duplication.

Integrated editor /dev/map/topo-0e170d and street/overview preview /game/topo-0e170d. Production build and actual browser checks passed; independent saves and all40branchbusiness identities verified. Shared integration evidence: ../topo-city/city-integration-evidence.md.
