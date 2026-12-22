# Arda geography tools

The interactive atlas reads its TypeScript geography and the optional regional height tiles.
QGIS and GDAL run offline. The website does not need a GIS server.

## Editing the atlas

Use the Arda-GIS archive for this revision. Keep an untouched copy of Arda.gpkg as
original.gpkg, open Arda.qgz in QGIS and save geometry edits in Arda.gpkg.
The project uses local coordinates with no Earth CRS. North is positive Y in QGIS
and negative Y on the screen. Each group represents one date.

Run from the repository root with the web dependencies installed and GDAL's
ogr2ogr on PATH. Use a clean working tree and review the preview before writing.

```sh
node tools/import-arda.mjs original.gpkg Arda.gpkg
node tools/import-arda.mjs original.gpkg Arda.gpkg --write
git diff -- src/entities/atlas/config
```

The importer supports moving straight labels and editing existing river and road
paths. IDs, attributes, feature counts, curved labels and other layers must stay
unchanged. An edit applies at all dates where that ID exists. Divergent edits
to the same feature and stale source coordinates are rejected. Changed lines
become SVG polylines, while untouched paths retain their original curves.
Use a fresh matching snapshot before a new editing cycle.

## Misty Mountains

Use Python with NumPy, SciPy, Pillow and fastscapelib (GPL-3.0, used offline only, the site ships just the PNG).

```sh
node tools/export-geography.mjs TA-3019 > /tmp/geography.json
python3 tools/bake-misty.py /tmp/geography.json
```

The script raises the ground along the mapped ranges while streams cut it down, so ridges branch and
valleys drain into the rivers of the atlas. It takes about 40 seconds and has a fixed random seed. Height
values are relative, with two samples per map unit. The shader decodes the PNG as red / 2 + green / 512
using byte values. Keep the origin, bounds and encoding aligned with landscape.ts. Rebuild the tile when
local range or river paths change. The terrain uses the same spine across epochs after the Lamps. The
broader world terrain remains the fallback outside the tile or if loading fails.

## Regional relief

Run the generator with Python, GDAL bindings, SciPy, NumPy and Pillow from the repository root.
The second example rebuilds only the named regions.

```sh
python3 tools/bake-regions.py Arda.gpkg
python3 tools/bake-regions.py Arda.gpkg gondor mordor
```

Each region uses one source era and synthetic heights derived from mountain and
river paths. Shared ranges keep the same shape across eras. Keep bounds and
draw order in regional-heights.ts aligned with the generator. Numenor must be
drawn over the ocean margin of Aman. The worker uses half a sample per atlas
unit for overviews and one or two samples per unit for detailed tiles.
Red + green / 256 gives relative height in byte units. Blue / 255 blends
the elevation with the procedural terrain across the outer 40 units.

## Settlements

`tools/render-settlements.py` renders every settlement on the atlas. It needs NumPy, SciPy and Pillow.

```sh
python3 tools/render-settlements.py
python3 tools/render-settlements.py edoras pelennor
```

Each place is a function that shapes the ground, paints roads and fields, then adds walls, houses,
towers and trees. Seeds are fixed, so a rebuild gives the same picture. Coordinates run from -250 to
250 around the place marker with south pointing down, and roads leave where the atlas roads arrive.
Pelennor and Rammas share the window 1216, 914, 64 x 60 of the atlas, enlarged eight times. Keep `SUN`
aligned with the diffuse light in landscape.ts. Output is WebP with alpha in `public/settlements`: a plan of 1200
pixels and, for the towns, a small symbol for regional zoom.

The farms of Rohan share the window 862, 832, 312 x 76. Moria and Erebor are cutaways: `delve` lifts the
roof off a mountain and sinks halls and passages into it.
The plans are schematic reconstructions and do not describe distances in the GeoPackage.

For an additional town, add its function to `PLACES` and register its slug in `SETTLEMENTS` in the map
component. A place with `showOnMap: 'near'` gets its marker only in a close view. Existing place dates control whether the artwork and plan button appear.
