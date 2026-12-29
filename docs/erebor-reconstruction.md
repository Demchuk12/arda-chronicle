# Erebor reconstruction

This location is an original procedural interpretation of Tolkien's text and
map, not a reproduction of a film design or another artist's illustration.
Positions are metres in a local model, with north along +Y.

## Textual anchors

- J. R. R. Tolkien, _The Hobbit_, chapter 1, and Thrór's Map: Erebor is an
  isolated mountain with radial spurs. Chapter 11 ("On the Doorstep") places
  the Front Gate in the southern valley between the two great arms; Ravenhill
  is at the end of the south-western spur. The reopened western Back Door
  belongs to the late 2941 expedition. The Door is in a grassy bay at the end
  of a steep path and ledge, with a smooth rock face and thrush's stone.
- Chapter 11 places the swiftly flowing Running River below the opening in
  the cliff, with rocky banks and boulders. The rebuilt surface shows a
  winding watercourse, a descending waterfall and a distinct paved approach.
- Chapter 13 ("Not at Home"): Thrór's Great Chamber was used for feasting and
  council. The Company passes a damaged interior into a place where the
  Running River emerges from rock, and a stone road beside the cut channel
  leads towards the Front Gate.
- Chapters 12 and 13 distinguish the deepest treasure room and the Great Chamber
  above it. The treasure-room stop shows the hoard at the time of the
  expedition, not the post-2941 restored kingdom.

Source index for cross-checking chapter references:
[Front Gate](https://tolkiengateway.net/wiki/Front_Gate),
[Lonely Mountain](https://tolkiengateway.net/wiki/Lonely_Mountain),
[Great Chamber of Thrór](https://tolkiengateway.net/wiki/Great_Chamber_of_Thr%C3%B3r).

## Reconstruction choices

- The six spurs have asymmetric relative heights and lengths; the rock,
  snowline, talus, incision of the valley, dimensions of the stream and
  waterfall, and the placement of terraces are inferred.
- The gate is represented by a monumental but plausible dressed stone
  opening integrated with the cliff, an inner vault, and stepped angular
  buttresses. No exact dimensions or carving pattern are attested. The
  geometric bronze and stone details and the scale-reference figures are invented.
- The Great Chamber is a possible inhabited state before destruction,
  with feasting tables, stone piers, a dais, side aisles and arches,
  supported by the room's stated use. The architectural order, furniture
  arrangement, throne and heights are illustrative. The roof is deliberately
  shown in partial cutaway so the viewer can inspect the structure.
- The source passage is a distinct interior stop depicting a documented
  hydrological feature, not a literal survey of the underground routes.
  The three interior stops are separate cutaways, and the viewer does not
  simulate a tunnel connecting them to the exterior. These scenes represent
  different known historical moments and are not automatically selected as
  year-specific assets.
- Human-scale ground views use the actual loaded mesh elevation, falling back
  to the safe orbit if the reconstructed standing surface is absent.

## Assets and build

The source is `tools/cities/places/erebor.py`. Rebuild with Blender AO baking,
then run `tools/cities/lighten.mjs erebor` and
`tools/cities/posters.mjs erebor`. Desktop and phone use the existing lazy
GLB bundle selection and mesh compression. No additional model transfer is
required when moving between the nine views.
