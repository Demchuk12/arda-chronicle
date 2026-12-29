# Helm's Deep: rock, water and the Hornburg

This revision reconstructs the existing T.A. 3019 model, rather than replacing
its history, camera positions or battle figures. It is an original interpretation
of the book descriptions, not a reconstruction of a film set.

## Textual grounding

- J.R.R. Tolkien, _The Lord of the Rings: The Two Towers_, Book III, chapter 7,
  establishes the gorge in the White Mountains, the dark projecting Hornrock
  under the Hornburg, the wall across the mouth, the stream's culvert, the
  raised approach to the great gate, and the old Dike lower in the coomb.
- The same chapter gives a wall height around twenty feet, a wide walk on
  top, and an overhanging outer parapet. As the existing city-view note
  explains, the model exaggerates this wall height for legibility; the visual
  width, height and masonry courses are not claimed to be a surveyed plan.
- Book III, chapter 8 describes the Glittering Caves. The present open-roof
  interior cutaway and independent camera view are retained.
- For secondary orientation: [Hornrock](https://tolkiengateway.net/wiki/Hornrock),
  [Helm's Gate](https://tolkiengateway.net/wiki/Helm%27s_Gate),
  [Deeping Wall](https://tolkiengateway.net/wiki/Deeping_Wall),
  [Deeping-stream](https://tolkiengateway.net/wiki/Deeping-stream),
  [Helm's Dike](https://tolkiengateway.net/wiki/Helm%27s_Dike), and
  [Hornburg](https://tolkiengateway.net/wiki/Hornburg).

## Reconstruction choices

- The broad upper rock ribs, lower steep faces and weathered talus shoulders
  rely on coherent geographical terrain functions. The northern spur remains
  attached to the White Mountains. Its narrower fortress crest is distinct
  from its lower dark rock; the ramp and masonry bases follow the terrain.
- A longitudinal gradient and a carved channel connect the cave reach,
  Deeping Wall opening, lower valley and Dike. The culvert is now a genuine
  vaulted opening in the wall geometry, rather than a black window applied
  to a closed wall. Grating details, water widths and exact elevations are
  interpretative, not measurements in the book.
- The causeway meets a real arch and closed timber gate at a continuous
  threshold. The timber strips, ironwork, internal foundations, road wheel
  ruts, dike palisade and all fine-scale construction are artistic choices.
  The Dike keeps the book's common opening for the stream and road.
- The exposed stone bands, grassy shelves, mountain vegetation and loose
  boulders are an interpretation of the setting, not newly asserted canon.
  The known oversized tower, castle plan, separate cutaway and daylight
  staging are inherited from this project, not film designs.
- The web app's existing model viewer, cameras, lazy loading and reduced
  geometry phone fallback are unchanged.

## Reproduction and validation

```sh
TOOLS=~/gltf-tools python3 tools/cities/build.py helms-deep
TOOLS=~/gltf-tools node tools/cities/lighten.mjs helms-deep
CHROMIUM=/path/to/chromium node tools/cities/posters.mjs helms-deep
PYTHONPATH=tools/cities python3 -m unittest places.test_helms_deep -v
npx playwright test e2e/helms-deep-model.spec.ts
```

Offline checks verify the orthogonal gorge coordinates, triangular ground
contact, a descending and clear river centreline, the actual culvert crossing
and wall anchors, open passage through the actual masonry triangles below the
vault, the Hornrock's crest and lower shoulder, and the common Dike breach.
They also enforce the original desktop and phone mesh and file size limits. Browser tests open the shipped app route, load the proper GLB for
desktop or phone-width viewports, switch the original cameras, and confirm
the rebuilt illustration remains available without WebGL.

The final assets were generated with a 48-sample Blender Cycles ambient
occlusion bake and the existing meshopt phone simplification; the same
camera positions were used for direct before/after WebGL renders.

| Model   | Previous triangles | New triangles | Previous compressed bytes | New compressed bytes |
| ------- | -----------------: | ------------: | ------------------------: | -------------------: |
| Desktop |          1,052,164 |     1,043,050 |                 4,545,854 |            4,149,417 |
| Phone   |            379,202 |       373,459 |                 2,967,100 |            2,756,110 |

The mobile mesh has 1.51% fewer triangles and weighs 7.11% less. The desktop
mesh has 0.87% fewer triangles and weighs 8.72% less. No real-device
performance or exact historical dimensions are asserted.
