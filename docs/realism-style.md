# Visual realism and historical reconstruction

The goal is a readable historical atlas, not a reproduction of a film, game or published
illustration. A viewer should see how topography, routes, water and architecture shape a place,
and how that place changes over time. The parchment frame remains the editorial language.

## Reconstruction contract

- **Text first.** Record the book and section, and keep facts explicitly described by Tolkien
  separate from uncertain dimensions, inferred layouts and artistic additions. Relative
  relationships (gates, mountains, rivers, the approach, the location of important buildings)
  matter more than unrecorded exact measurements.
- **One coherent site.** Start from the land, not the monument. Gradual foothills, coherent
  drainage, erosion, wet valleys and planted areas should explain why settlement is where it
  is. Natural terrain should not look like a uniform cliff surrounding a flat model base.
- **Human scale.** Give buildings credible doors, stairs, roads and court widths; vary
  footprints, roof lines and relative densities. Judge an overview against close camera
  stops, so a distant city does not merely look like repeated blocks. Keep actual units in
  the model and expose the approximate scale at the camera's target depth, not a surveyed
  distance across perspective ground.
- **Regional architecture.** Use motifs intentionally. The white stone of Gondor, the
  planned courts and towers of hidden Gondolin and the lighter domestic stonework, roofs,
  bridges and gardens of Rivendell should read differently without repeating a single kit
  of buildings or copying a film silhouette. Choose materials, colours and major forms from
  textual references and original interpretation.
- **Materials and atmosphere.** Prefer a few shared, reasoned physical material refinements
  (stone courses with uneven wear and restrained colour differences, plaster dampness,
  mineral bands on rock, sky colour in water at shallow angles, depth-dependent air) over
  detailed textures that are unrelated to the geometry. Fine-scale shading must fade with
  distance; keep mobile shaders and payloads viable.
- **Historical state.** Reuse dated alternate reconstructions when the model contains them.
  Fornost and Amon Sûl have intact/ruined views; Utumno has pre- and post-siege views. The
  calendar chooses the starting camera only where the existing timeline supports that
  state. Do not invent a different model for an uncovered year. The year of a fall is not
  an exact day, and the Years of the Lamps and Trees use the atlas's nominal chronology.
- **Respect access and performance.** Preserve keyboard navigation, reduced motion and a
  meaningful illustration when WebGL is unavailable. The scale is in reconstructed model
  metres. Keep heavy models gated behind an explicit open, and phone copies separately
  budgeted. Record desktop/phone triangles and compressed bytes, test both, and disclose that
  software-rendered mobile emulation is not a physical device benchmark.

## Review protocol

Before committing changes, capture the old and new scene at the same camera and aspect ratio;
inspect the released poster and additional stops, including close approaches where paths,
building foundations and vegetation overlap. Test atlas transitions, direct page links,
dated historical state selection and fallback. For map changes, test both painted relief and
engraved SVG modes, keyboard, narrow display, layer visibility and restoration of the atlas
URL. Do not claim more source accuracy or device performance than those checks establish.
