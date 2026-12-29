# Gondolin: drained Tumladen and the western approach

## Sources and interpretation

- J. R. R. Tolkien, _The Silmarillion_, Quenta chapter 15, “Of the Noldor in Beleriand”: Tumladen is the
  former bed of a lake, with a green plain and Amon Gwareth as its stone island-hill.
- _The Silmarillion_, Quenta chapter 16: retain Caragdûr, the northern precipice.
- The early _Fall of Gondolin_ (also collected in _The Fall of Gondolin_): open, level turf with scattered
  smooth boulders and pools, and the winding approach to the western gate. This early version also
  describes the streets and squares retained by the model.
- _Unfinished Tales_, Part I, chapter 1, “Of Tuor and His Coming to Gondolin”: preserve the separate
  Orfalch Echor ravine and the last gate. The exact known route beyond the gates, dimensions, and
  appearance of its road are not given by a survey.

Secondary bibliographic checks: [Tumladen](https://tolkiengateway.net/wiki/Tumladen),
[Gondolin](https://tolkiengateway.net/wiki/Gondolin), [Amon Gwareth](https://tolkiengateway.net/wiki/Amon_Gwareth).
No artwork, film designs or quoted prose were used as mesh inputs.

The former continuous ring of water was a speculative reconstruction and looked like a manufactured
moat around Amon Gwareth. Replace it with separated shallow basins, wet grass, narrow descending spring
courses with dark wet-rock margins, continuous shallow currents and foam confined to short steep lips,
and local rounded stones. The approach is a grounded graded road across turf to the existing
winding stair. Spring count, course, basin geometry, constructed road, surrounding fields and scales
are interpretive. No claim is made that every spring, pool or exact alignment occurs in Tolkien. The
white city, king's tower, gate and stair structures, original camera IDs and all camera poses are kept.

## Evidence

Rebuilt the mesh with the existing NumPy generator and Blender's CPU Cycles AO bake at the established
48 samples, then packed and simplified with the existing tooling. This is not a quick/unlit preview.

| Asset   | Previous triangles | Updated triangles | Previous gzip bytes | Updated gzip bytes |
| ------- | -----------------: | ----------------: | ------------------: | -----------------: |
| Desktop |          1,017,896 |         1,005,552 |           7,673,163 |          7,656,257 |
| Mobile  |            486,422 |           470,405 |           4,704,458 |          4,663,956 |

Both exact compressed files decode with finite positions; sky occlusion remains non-flat (11–255
byte range in both before and after). The decoded tower summit differs by approximately 0.014
reconstructed unit due to mesh quantization; the building silhouette stays fixed.

The geometry regression samples the real meshed bed, not an idealized equation: all seven selected
spring pool centers remain wet; at least 70% of radial paths are dry with a broad uninterrupted
sector; center and edges of the approach remain dry, and its original stair landing is retained;
each visible spring descends to its wet margin with bounded separation from the terrain; the local
spring mesh contains continuous water and wet-rock margins while limiting foam to less than 22% of
water corner count.

Run `PYTHONPATH=tools/cities python -m unittest places.test_gondolin -v`. The same city-stage
rendered previous and updated meshes from the fixed desktop opening and western-stair cameras and
the compact portrait opening. All six actual WebGL captures used the expected compressed GLB, with
no console or page errors. Desktop and portrait default posters were regenerated from the updated
model. Physical-phone performance was not measured; compact geometry and its appearance were
verified in Chromium's 480×800 viewport.

Open the historical location at `/mistsia/gondolin?t=FA-450` and use its existing “Роздивитися у 3D”
control, or select the unchanged camera views “Місто й рівнина” and “Західна брама”. To regenerate
the assets where Python has bpy, the documented pipeline is:

```sh
TOOLS=~/gltf-tools python3 tools/cities/build.py gondolin
TOOLS=~/gltf-tools node tools/cities/lighten.mjs gondolin
CHROMIUM=/path/to/chromium node tools/cities/posters.mjs gondolin
CHROMIUM=/path/to/chromium node tools/cities/posters.mjs --portrait gondolin
```

On the generation computer, Blender's bundled Python (4.3.2) provided bpy; the same `build` and
`pack` functions ran unchanged at the normal AO settings. The verification used actual model
variants named `before-whole.webp`, `before-stair.webp`, `before-whole-phone.webp`,
`after-whole.webp`, `after-stair.webp` and `after-whole-phone.webp`; the evidence boards are
`desktop-comparison.jpg`, `mobile-comparison.jpg`, and `spring-v1-v2-comparison.jpg`.
