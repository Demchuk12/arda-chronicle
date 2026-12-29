# Isengard and the Treegarth of Orthanc

The reconstruction has three independently loaded states of the same landscape,
rather than three unrelated fortress models. The overall, southern gateway and
Orthanc cameras are identical in position and focal distance across the states.
The green/restored scenes use brighter daylight; the active industrial scene is
overcast. Terrain and the black tower retain the same scale and position.

## Textual basis

- _The Two Towers_, book III, chapter 8, **The Road to Isengard**: a stone ring
  worked out of the mountainside, roughly a mile across; one southern tunnel
  with iron doors; the bowl-shaped interior; pavements, pillars, shafts, domes
  and hollowed rock in Saruman's period; Orthanc's four joined stone pillars, the
  platform approximately five hundred feet above the plain and the 27 steps to
  its door. The valley outside had lost its groves.
- _The Fellowship of the Ring_, book II, chapter 2, **The Council of Elrond**:
  Gandalf observes the replacement of gardens with Saruman's pits and forges.
- _The Two Towers_, book III, chapters 9–10, **Flotsam and Jetsam** and **The
  Voice of Saruman**, and Appendix B: the Ents' assault and flooding in T.A.
  3019; Orthanc remains standing.
- _The Return of the King_, book VI, chapter 6, **Many Partings**: by the
  return visit on 22 August 3019 the ring is gone, the gardens and orchards
  have returned, a clear lake surrounds Orthanc and two trees mark the former
  gateway. This last model is the restored Treegarth, **not** the transient
  March inundation across the entire bowl.
- _Appendix B_: Saruman resides at Isengard from 2759, claims and fortifies it
  in 2953, and the industrial war-state is documented by Gandalf in 3018. The
  dates of individual excavations or the pace of destruction cannot be known.

For convenient independent cross-checks, see the secondary summaries
[Isengard](https://tolkiengateway.net/wiki/Isengard),
[Orthanc](https://tolkiengateway.net/wiki/Orthanc),
[Ring of Isengard](https://tolkiengateway.net/wiki/Ring_of_Isengard), and
[Treegarth of Orthanc](https://tolkiengateway.net/wiki/Treegarth_of_Orthanc).

## What is reconstructed

The bowl is modelled in metres with a nominal 800 m radius, varied modestly
around the natural rock formation. Orthanc's viewing platform is about 152 m
above the central plain. The exact ridge cross-sections, workshop arrangement,
pit dimensions, width of the tunnel, surface paving, black stone carving,
lake shorelines, early causeway, orchard placement and tree species/size are
our own interpretations. The two later trees replace the old gate rather than
standing beside an intact wall. Isen runs outside, east of the fortress; the
unnamed stream feeding the lake emerges from the northern slope. We make no
claim about the stream's exact underground source or outflow. The low rubble
near the former ring footing in the late scene is illustrative.

The industrial state now excavates the actual ground at selected open shafts
and lines each interior down to the darker bottom. The southern arch remains
geometrically traversable below its roof, instead of being a decorative image
on a solid face. Darkened ash, rough spoil and shafts replace the farmland
shader inside the fortress; the few meagre cultivated fields remain outside.
The tower uses identical geometry in all three states. The early and late
lakes use terrain-clipped depth, and the entire bowl does not turn into a
permanent lake.

## Regenerating the model

Run from the project root using the existing model toolchain:

```sh
TOOLS=~/gltf-tools python3 tools/cities/build.py isengard isengard-green isengard-flooded
TOOLS=~/gltf-tools node tools/cities/lighten.mjs isengard isengard-green isengard-flooded
node tools/cities/posters.mjs isengard
node tools/cities/posters.mjs --view=green isengard
node tools/cities/posters.mjs --view=flooded isengard
PYTHONPATH=tools/cities python3 -m unittest places.test_isengard
```

All three meshes are baked using the existing ambient-occlusion tool and use
meshopt compression. The phone variants preserve the same camera coordinates
and the actual geometry of the tower, tunnel and central water. They are
loaded independently, and do not increase the initial map bundle.
