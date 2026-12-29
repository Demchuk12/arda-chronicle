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
