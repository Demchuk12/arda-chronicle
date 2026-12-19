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

Use Python with GDAL bindings, SciPy, NumPy and Pillow. The checked-in tile
can be regenerated independently of the web build.

```sh
python3 tools/bake-misty.py Arda.gpkg --tiff Misty.tif
```

The generator reads TA_ranges and TA_rivers. It constructs synthetic terrain
with a fixed random seed and three downhill erosion passes. Do not reproject
the source layers. Load the optional TIFF in QGIS for inspection. Its height
values are relative, with two samples per map unit. The shader decodes the PNG
as red / 2 + green / 512 using byte values. Keep the origin, bounds and encoding
aligned with landscape.ts. Rebuild the tile when local river paths change.
The terrain uses the same spine across epochs after the Lamps. The broader
world terrain remains the fallback outside the tile or if loading fails.

## Regional relief

Run the generator with the same Python dependencies from the repository root.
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

## Settlement plans

Run `node tools/city-plans.mjs` from the repository root to rebuild the seven
detailed SVGs in `public/settlements`. The script uses a fixed seed for each
town. Edit the generator to change walls, buildings, roads or underground halls.
The plans are schematic reconstructions. They use a common viewBox centred at
the place marker and do not describe distances in the GeoPackage.

For an additional town, supply both `slug.svg` and `slug-plan.svg` and register
its slug in `SETTLEMENTS` in the map component. Existing place dates control
whether the artwork and plan button appear.
