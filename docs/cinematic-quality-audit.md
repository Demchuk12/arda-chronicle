# Cinematic quality audit

All six historical transitions now have dedicated, independently lazy-loaded
local scenes. The atlas remains the shared geographical overview and provides
the fallback when a scene cannot load. The short local War of Wrath sequence
returns before the geographic flood has finished; the Lamps switch between
their separate sites through a fully opaque internal cut.

## Reliability and delivery

- Guard asynchronous initialisation by WebGL lifetime so a stale import or
  callback cannot replace a recovered renderer.
- Select compact scene geometry from the current full-cinema surface / viewport,
  not a width recorded when the atlas first mounted. Do not rebuild a scene
  that is already playing.
- Cancel a city model load when its viewer is destroyed or superseded. The
  GLB parser itself cannot be interrupted once it starts; dispose the resulting
  geometry, materials and textures on cancellation before allocating a renderer.
- Keep the existing skip/return, keyboard focus and archival/reduced-motion
  paths, and use the actual app entry points for verification.

These changes concern resource life cycles and visual budgets, not a measured
frame-rate improvement on any physical phone.

## Geographic continuity follow-up (29 December)

The local reconstruction once hid much of the atlas terrain morph. Each
forward chapter now gives its geographical consequences a separate panoramic
act, preserving the authored close-up timings and reserving 6.5 seconds
(including the short cloud reveal; 4.5 in montages) after the local edit.
The renderer resumes the actual heightfield change at an intermediate
historically relevant phase and paints multiple intermediate checkpoints.
The camera holds almost overhead so the moving coastlines can be compared
directly. The panoramic weather grade keeps cloud cover light and the framing
reserves room for the caption so the changing contours are legible. The fallback still uses the continuous global transition without
an optional local reconstruction. Reverse and reduced-motion navigation
retain their existing behavior.

The changes visible on the map are the restructuring after the Lamps,
the drowning of Beleriand, Númenor's emergence, and its Downfall and world
curvature. The Trees and Barad-dûr chapters show the lighting and regional
aftermath rather than inventing new continental borders.

The Lamps' local impact now expands across a regional fault network, with
displaced terrain shelves, a basin, a dust/compression front and grounded
vegetation and debris. The local site cut still uses a fully opaque frame
between Illuin and Ormal. These are interpretive terrain dimensions in the
reconstruction, not measurements quoted from Tolkien.

## Visual priorities for the next cycle

1. **Near-field material and terrain realism.** The original shapes and
   silhouettes are now more legible. The foreground of Mordor and Thangorodrim
   still has repetitive low-frequency ridges, and the island cliffs are
   comparatively smooth. Add local erosion-stratified geometry, crevice shading,
   variable roughness and more grounded vegetation clusters only around camera
   stops; avoid globally increasing atlas texture resolution.
2. **Portrait storytelling.** Whole-landmark shots preserve the full island,
   crowns and pillars. On narrow screens the Trees can still occupy a small
   part of the height and the fleet can sit near the right edge. Explore an
   additional portrait-specific close beat (individual crown or escaping
   ship) and test caption overlap before accepting it. Retain the panoramic
   desktop composition.
3. **Contact-driven motion.** Grounded tumbling pieces and rising / falling
   water read more clearly than the first prototypes. More convincing rock
   slide trails, low dust moving along slopes, localized whitewater and
   material contact would add weight. Prioritize visible causes and effects
   rather than more floating particles.

Original assets remain interpretive rather than attempts to reproduce film
or game models. Keep alternate visual proposals on separate previews;
compare matched real frames and respect the source and accessibility
constraints in [realism-style.md](realism-style.md).

## Contact and portrait refinement (29 December, second pass)

The atlas identifies its revealed panoramic act with a consequence-specific
caption (rather than another generic reconstruction label). The terrain
renderer returns that beat only after it has painted the actual map and the
local optical exit has cleared. The regular fallback, reverse archive,
reduced-motion path and selected-date caption continue unchanged.

- The two Lamp sites now have narrower, terrain-contact dust and sliding
  fragments on the opening scar, with ground light spill fading with each
  vessel. A transient instanced talus draw adds bounded compact detail.
- The Númenor stages couple their analytic ocean and shoreline to a sampled
  seabed; lifting land displaces water, while the sinking coast bends the
  breaking crests and leaves surf and sediment. The ships share this water
  sample. See [Númenor water](numenor-ocean-physics.md).
- The portrait Trees camera makes the tall silver and gold crowns legible
  in relation to each other and Valimar without moving the desktop camera.
  Compact foliage also gains finer detail within the existing scene budget.

All effects remain visual interpretations, not a real hydrodynamic or
geological simulation. No physical-phone performance measurement is implied.

## Northern and volcanic collapse refinement (29 December, third pass)

Barad-dûr's debris now uses contact sites on the actual changing volcanic terrain;
its dust follows downhill surfaces and the darker cooled crust reveals moving
incandescent gaps. The War of Wrath replaces regular peak shapes with irregular
buttresses and erosion gullies; falling fragments move down sampled, deforming
slopes, leaving grounded slide trails instead of disconnected particles.

The global geography regression now samples separate regions in the actual
rendered desktop and portrait frames. During the War of Wrath, the lowland
becomes open sea before the northern basin; a surviving Lindon region and an
open-ocean reference must retain their visual identities. This supplements
the submitted heightfield and phase assertions rather than inferring actual
shore movement from unrelated pixel differences. Numeric colour thresholds
are deliberately broad to tolerate ordinary GPU colour rounding.
