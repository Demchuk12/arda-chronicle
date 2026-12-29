# Model-catalog loading boundary

The ordinary atlas needs only the availability of models and the existence
of historical views. The poster catalog additionally needs the dated
poster and period label. The full model camera descriptions, viewer and
mesh loader are not needed until opening a detail page or descending to a
city. The old public model-viewer export names continue to point to the
same registry; the lightweight entity is now the single source of truth.
The list and detail routes have separate lazy entry points.

## Reproducible production import-graph audit

Build the baseline and candidate with the same production configuration,
then run:

```sh
node tools/check-model-lazy.mjs <candidate/browser> <baseline/browser>
```

The script parses emitted JavaScript import declarations and follows
static dependencies. It finds each route through the actual compiled
component selector, includes the main shell, and calculates raw and
gzip (level 9) sizes without counting a shared file twice. The atlas-ready
row additionally includes the relief entry and emitted terrain worker.
It fails if the full model-viewer selector or a unique full city camera
description enters a normal atlas or catalog graph, or disappears from
the detail/deferred-city graph.

Measured from exact production builds of baseline `d9ff618` and this
candidate (bytes, not a timed physical-device or network benchmark):

| JS import closure          | Raw before | Raw after | Gzip before | Gzip after |
| -------------------------- | ---------: | --------: | ----------: | ---------: |
| Initial main shell         |    276,732 |   276,732 |      85,017 |     85,021 |
| Ordinary atlas             |  1,573,577 | 1,381,123 |     450,645 |    398,537 |
| Atlas with relief + worker |  2,551,001 | 2,358,547 |     727,628 |    675,516 |
| Place/poster catalog       |  1,349,165 |   657,400 |     384,693 |    187,193 |
| Place detail               |  1,349,165 | 1,332,356 |     384,693 |    379,886 |

The atlas static JS closure sheds 52,108 gzip bytes (11.6%); the catalog
sheds 197,500 gzip bytes (51.3%). These figures exclude CSS, PNGs, WebP
posters, GLB assets and browser caching. The original full camera
descriptions, 3D meshes, historical states and model posters are not
removed or resized. The initial main file is unchanged in raw size;
small gzip differences reflect rebuilt content hashes.

The registry consistency test checks every full-city slug in both
directions against the lightweight registry and confirms compatibility
exports point to the same functions. Browser regressions inspect actual
delivered JavaScript and use the WebGL-unavailable fallback for a dated
map descent, dated gallery/detail navigation, and absence of GLB
downloads before a viewer can render.

## Integrated atlas measurement

After integrating the two Noldor routes, the same script compared the exact
pre-split and post-split production builds. The ordinary atlas closure is
454,779 → 403,474 gzip bytes (−51,305 / −11.28%); with relief and terrain worker,
731,826 → 680,517 (−51,309 / −7.01%). The place catalog is 386,301 → 189,053
(−197,248 / −51.06%). The initial shell is unchanged in raw bytes.
