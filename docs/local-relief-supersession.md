# Superseding obsolete local relief requests

The relief worker remains serial. One optional local region could previously
be in progress while the camera moved a long way within the same terrain
state: the new view was ignored until the old response had been accepted.
The old response could allocate an unneeded terrain and light texture,
then start another 320 ms debounce.

The local request now records its own terrain state and padded region.
The same coverage policy is used for cached detail and pending bakes. A
new camera outside the requested coverage (including a different detail
level, state, or return to overview) drops queued local work and invalidates
the old response ID. It does **not** attempt to interrupt an already
executing worker call. That reply still advances the serial queue, but
cannot create a texture or schedule a stale refresh. The newly settled
camera can already have its own request queued when that happens.

The existing detail levels, padding, 320 ms debounce, texture resolution,
terrain assets and fallback remain unchanged. The draw loop also notices
a CSS viewport-size change when the flight camera itself is stationary.
Framebuffer rounding caused by adaptive resolution does not act as a
viewport resize. No renderer or WebGL context is replaced.

## Verification

- Unit tests cover every original detail-level boundary, the padded
  coverage edge, stationary-camera viewport expansion, historical-state
  changes, overview cancellation and serial supersession (including
  removal of an intermediate queued region).
- The browser regression holds a **real** completed worker field before
  renderer delivery, pans beyond its footprint and waits for the existing
  debounce. On releasing the old field, the replacement must already be
  dispatched in the same JavaScript turn, without a local-resolution
  texture allocation/upload. Releasing the replacement must cause genuine
  texture storage/upload calls. The audit verifies one active worker and
  the original canvas/context.
- A second browser test repeats the sequence while resizing a stationary
  perspective flight from desktop to portrait; the new region covers the
  larger viewport, without altering the course, pitch, zoom or centre.

A discarded desktop square (1344 × 1344 pixels, RGBA terrain plus RG
lighting) represents about 10.34 MiB of texture data; the phone square
(896 × 896) represents about 4.59 MiB. These are size calculations for an
obsolete pair of fields, not measured device memory, download savings or
increased frame rate. A started worker bake is still allowed to finish;
queued obsolete work and its renderer-side allocation are avoided.
