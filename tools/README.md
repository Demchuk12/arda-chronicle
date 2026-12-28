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

## Mountain relief

Use Python with NumPy, SciPy, Pillow and fastscapelib (GPL-3.0, used offline only, the site ships just the PNGs).
Run it from the repository root after `npm ci`. The second example rebuilds only the named tiles.

```sh
python3 tools/bake-terrain.py
python3 tools/bake-terrain.py gondor mordor
python3 tools/bake-downs.py
```

The script reads coasts, ranges and rivers of the atlas through export-geography.mjs. It raises the ground
along the ranges while streams cut it down, so ridges branch and valleys drain into the mapped rivers. Short
trial runs find the uplift behind each crest height. A tile takes up to 90 seconds and has a fixed random
seed. Rebuild a tile when its ranges, rivers or coast change. `VALES` keeps level ground for Tumladen, Edoras,
Helm's Deep and Dale.

Each region uses one source era. Shared ranges keep the same shape across eras. Keep bounds and draw order in
regional-heights.ts aligned with the script. Numenor must be drawn over the ocean margin of Aman. The worker
uses half a sample per atlas unit for overviews and one or two samples per unit for detailed tiles. Red +
green / 256 gives relative height in byte units. Blue / 255 blends the elevation with the procedural terrain
or a tile below it across the outer 40 units.

The Misty Mountains are drawn by the shader itself, which decodes red / 2 + green / 512. Keep their origin,
bounds and encoding aligned with landscape.ts. The procedural terrain remains the fallback outside the tiles
or if loading fails.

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

## City models

`tools/cities` builds the 3D models of the place pages. Each module in `places` is a script that lays out
ground, walls and houses in metres with the parts of `kit.py`. `build.py` bakes the light of the open sky
into every corner with Blender, `pack.mjs` compresses the mesh, and the result goes to `public/models`.

Python needs NumPy and `bpy` (Blender as a module, GPL, about 1 GB, used offline only). The packing needs
`@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` and `meshoptimizer` in a
folder outside the repository, named by `TOOLS`.

```sh
TOOLS=~/gltf-tools python3 tools/cities/build.py edoras --quick
TOOLS=~/gltf-tools python3 tools/cities/build.py edoras
TOOLS=~/gltf-tools node tools/cities/lighten.mjs edoras
node tools/cities/posters.mjs edoras
# With portraitPoster: true in the city config, also render its portrait opening.
node tools/cities/posters.mjs --portrait argonath
```

`--quick` skips the baked light, which takes up to a minute per city. Seeds are fixed. Faces carry only a
colour, a surface kind and a position in metres. The stone, tiles, planks, windows and waves are drawn by
`city-material.ts`, so keep the kinds there in step with `kit.py`. Posters use the browser of Playwright, or
the one named by `CHROMIUM`. The halls of Moria and Erebor stand apart from the open ground and have no roof.

Leaves, needles, long grass, flames and smoke are sprays: squares whose corners share one point and that
`foliage.ts` opens towards the eye. `tree`, `crown`, `sward`, `flame` and `smoke` in `kit.py` place them. The pictures
on the sheet stand in the order of `BROAD` to `SMOKE`, so keep both files in step. For many points on a meshed ground, take
the height from `sounding`: `at` walks over every hill and is slow. `lighten.mjs` does nothing for a model of up to
175,000 triangles. A slug belongs in `LIGHTENED` only if it has a phone copy.

## Ground of the tactical maps

`tools/battles/ground.mjs` paints the land under every battle map from the outlines in `src/entities/battle/config`
and the additions in `lands.ts`. Run it again after a change of terrain. It takes about a minute for all 16.

```sh
node tools/battles/ground.mjs
node tools/battles/ground.mjs hornburg
```

It draws in the browser of Playwright, or the one named by `CHROMIUM`, and writes WebP files to `public/battles`.
