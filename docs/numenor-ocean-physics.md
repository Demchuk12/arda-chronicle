# Númenor: coupled local water — visual reconstruction

The local scenes remain original interpretive reconstructions, not a claim
about Tolkien's measured wave heights, speed, waterfall locations, or
physical mechanisms. This pass does not change the atlas timeline, coastlines,
or world-scale geographic transition following either local stage.

- **Downfall:** the existing incoming swells sample the island's sinking terrain
  and shallow shelf. Their front slows and grows on a shallow bed, folds
  around Meneltarma, and leaves directionally advected foam and sediment in
  its wake. The narrow contact surf no longer turns an entire flooded
  harbour into an opaque white slab. The nine vessels and spray sample the
  same bilinear seabed raster and moving height function as the ocean.
- **Rising:** ocean displacement follows the rising terrain's local shoreline
  and its instantaneous upward speed. Radial waves retain their irregular
  shape, including angular normal derivatives. Drainage follows the five
  promontories' sampled routes; droplets and low marine mist now meet the
  displaced water surface. The effect vanishes as uplift stops. There are no
  settlements or ships during the island's founding.
- Both use one existing height texture (its unused green and blue channels
  now encode signed seabed slope) and no extra ocean geometry or draw calls.
  Data and temporal sampling remain deterministic across seeks. This is a
  bounded analytic visual approximation, not a hydrodynamic/Navier–Stokes
  simulation.

Regression checks cover quantised texture sampling, direction of wave
refraction, crest amplification, deep/dry attenuation, uplift and settling,
actual moving-surface runoff, and the submitted local WebGL uplift uniform.
The global terrain presentation remains the responsibility of the separate
wide-geography regression tests.
