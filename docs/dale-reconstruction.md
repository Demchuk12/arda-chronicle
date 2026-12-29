# Dale: rebuilding and the dragon's desolation

## What the sources establish

- **The Hobbit, chapter 1:** Dale was notable for its bells and toys; Smaug destroyed it after taking Erebor.
- **The Hobbit, chapter 11:** the Running River makes a broad loop in the valley between the Lonely Mountain's arms; the travellers encounter the remains of the former town, including its houses, walls, towers, and a ruined crossing. The land close to the Mountain during the desolation was barren.
- **The Hobbit, chapter 19:** Bard rebuilt Dale, population and trade returned, and the valley became cultivated again.
- **The Fellowship of the Ring, II.1:** Glóin reports the renewed prosperity of Dale and the Dwarves' craft contribution to its paved routes and fountains.
- **The Lord of the Rings, Appendix B, Third Age:** TA 2770 destruction, 2941 Smaug killed, 2944 reconstruction under Bard.

The active model is a representative reconstruction of rebuilt Dale. Reusing it before TA 2770 does not establish that the original layout or structures were identical; the arrow memorial is specifically an interpretive post-Smaug feature. The ruin model is the late desolation described in _The Hobbit_, not a depiction of the initial attack in 2770 or an exact year-by-year depiction of recovery from 2941 to 2944. Details of the canal, bridge sites, palatial compound, fountains, houses, terrain dimensions, crop parcels and street network are artistic reconstruction, not measured canon or film-derived assets.

## Implementation

Both states use one terrain and river geometry. The two arms have asymmetric profiles, a shared bed and an alluvial floor. The cultivated state has field parcels and settlement trade; the ruined state has open, fractured walled shells, missing roofs, absent markets and boats, fragmented crossing piers, cracked curtain walls, and a stark, sparsely vegetated desolation. The house layout generator shares its deterministic seed across both states. Ruin-specific debris uses independent seeds. On phones, the simplifier retains all ruined ASHLAR faces for this asset only; otherwise disconnected shells disappear. Barren ground uses the rock surface shader instead of the ploughed-field shader. The final asset re-packs only these kind bytes from the AO bake (positions and baked lighting unchanged).

The matching camera stations retain the original whole-town, square and southern bridge coordinates. The added valley station is broader and shows the Mountain context.

Validation: `PYTHONPATH=tools/cities python -m unittest discover -s tools/cities/tests -p 'test_dale.py'` tests the common terrain, river/canal centreline depth outside the mountain gate, roofless ruin and identical merchant layout RNG. These are geometric checks, not proof of canonical accuracy.
