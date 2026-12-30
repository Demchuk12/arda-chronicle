# Rivendell: the Loudwater and wooded valley

This focused hydrology pass retains the existing original interpretation of
the Last Homely House, council, terraces, narrow stone bridge, plantings,
model cameras and separate Ford of Bruinen scene. It does not claim to
reconstruct a surveyed map of the valley or a film set.

## Text and interpretation

- J.R.R. Tolkien, _The Hobbit_, chapter 3, describes the hidden valley and
  steep zig-zag approach, forest and narrow stone bridge without a parapet.
- _The Lord of the Rings: The Fellowship of the Ring_, Book II, chapter 1,
  describes Elrond's house and Frodo's view across the Bruinen's ravine and
  terraces above its loud-flowing water. Book I, chapter 12 describes the
  distinct Ford scene, which remains an independent viewpoint.
- Secondary orientation: [Rivendell](https://tolkiengateway.net/wiki/Rivendell),
  [Bruinen](https://tolkiengateway.net/wiki/Bruinen), and
  [Ford of Bruinen](https://tolkiengateway.net/wiki/Ford_of_Bruinen).
  The precise tributary plan, stream widths, levels, exposed gravel, rocks
  and cascade breaks are this project's interpretation, not textual facts.

## What changed

The earlier model rendered almost uniform ribbons of water with repetitive
paired white streaks. Two of its hillside falls drew white water over
undercut or uncarved slopes, and its terrain contact interpolated bilinear
quads even though the model's ground is triangulated.

The main watercourse now has an irregular width profile, shallow shingle
margins and banks which rise beyond the actual channel. Short whitewater
patches are placed near narrower reaches and exposed stones instead of
tracing the whole river with bright lines. Smaller stones on the bank have
actual ground contact.

Two garden brooks, two hillside feeders, two garden outflows and two outer
tributaries share exactly matched surface elevations at their eight joins.
The outer fall formerly following the main river is now an independent
hillside course, with its descent into the receiving river calculated from
the carved riverbank. The waterfalls have a continuous underlying flow and
foaming portions only where their grade warrants it. All geometry is
procedurally authored for the model.

A shallow gravel-to-earth contact strip on both sides of each garden brook
now meets the actual underlying triangles, so the narrow visible channel
does not appear perched over a broad cut in the coarse ground. Deep pools
and wet shallow edges are subtly differentiated by depth-aware water tint.

The model preserves the narrow unrailed main bridge and its existing
camera. Its outside approach is an earth track rather than a uniformly pale
paved strip. The shared ground is sampled from its actual two-triangle
cells. Critical rocky triangles beside the waterways are kept by the
phone mesh simplifier; small stream cross-sections have only five sample
rows, and distant forest details remain optional on compact devices.

## Validation and reproducibility

```sh
TOOLS=~/gltf-tools python3 tools/cities/build.py rivendell
TOOLS=~/gltf-tools node tools/cities/lighten.mjs rivendell
CHROMIUM=/path/to/chromium node tools/cities/posters.mjs rivendell
PYTHONPATH=tools/cities python3 -m unittest places.test_rivendell -v
```

Offline tests verify the exact triangle interpolation, descending grades,
shared endpoints and levels, a varied main-channel width and raised banks,
and actual mesh clearance at every watercourse sample and segment midpoint.
They check both extremes: water must not disappear into the ground or hover
far above it. Bilateral garden-bank tests also verify both shoulders rise
above the same water level and their outer edges meet the underlying
terrain. Browser tests and same-camera WebGL images are also used to
review the opening valley, waterfalls, bridge and independent Ford.

The final assets use the standard 48-sample Blender Cycles ambient
occlusion and meshopt mobile pipeline.

| Model   | Previous triangles | New triangles | Previous compressed bytes | New compressed bytes |
| ------- | -----------------: | ------------: | ------------------------: | -------------------: |
| Desktop |            388,116 |       389,466 |                 3,062,287 |            3,084,632 |
| Phone   |            230,546 |       229,568 |                 1,877,376 |            1,853,447 |

The desktop's protected contact banks add 0.35% triangles and 0.73% file
size. The phone model has 0.42% fewer triangles and weighs 1.27% less.
No real-device performance or literal surveyed reconstruction is asserted.
