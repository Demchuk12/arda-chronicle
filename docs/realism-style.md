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

## Dedicated Númenor passage

The forward Downfall chapter now uses a separate local scene between two opaque atmospheric
cuts. The five unequal headlands, Meneltarma and the relative locations of Armenelos, Rómenna
and Tol Uinen follow the geography recorded in _Unfinished Tales_, Part II, chapter 1, and the
project's place index. The royal capital, late Second Age temple, harbour light and the nine
escaping ships draw on _Unfinished Tales_, Part II, chapters 1–3, and _The Silmarillion_,
“Akallabêth.” These are original interpretive reconstructions, not surveyed positions,
canonical building plans or exact ship dimensions.

The water and island displacement use a deterministic story clock: three asymmetric swell
fronts travel across the local terrain, shallow-water foam follows the moving coastline,
and the terrain and masonry share one continuous subsidence curve. Exposed tower shafts hinge and shed small fragments before inundation, while their foundations
remain connected to the moving terrain; this specific failure motion is artistic. The vessels
remain on the sea surface using the same height function. The chronology depicts the narrated
catastrophe, not a physical simulation of the world's transformation, and does not claim
a canonical wave direction, crest count, height or velocity.

Local geometry is lazy and uses the existing atlas renderer. If the asset misses its
approach deadline or its draw fails, the global terrain animation remains available.
Reverse, reduced-motion, pause and skip must keep their original meaning; the local scene
never adds a second canvas or WebGL context.

## Dedicated Ezellohar passage

Ezellohar is a grassy hill west of Valimar in the project's place index
(_The Silmarillion_, “Of the Beginning of Days” and “Of the Darkening of
Valinor”). The local reconstruction adds the two rooted trees, a low meadow,
distant Pelóri, a west-facing gate and a restrained interpretation of
Máhanaxar; exact dimensions and the palace plans are invented for this atlas.

The opening uses a mingling of silver and golden illumination, not sunlight
or moonlight. Distinct tree forms and individually animated leaves express
the wounding and consumption of their light, with restrained abstract shadow
rather than a reproduction of Ungoliant's appearance. Their roots stay
planted. The later Sun and Moon are left to the world-scale chronology;
the local scene does not invent the timing or exact appearance of their
creation. The drain order, illumination, camera poses and leaf motion are
authored for legibility and are explicitly interpretive.

## Dedicated War of Wrath passage

The northern local prologue interprets Thangorodrim, the slag peaks above Angband,
and the fall of Ancalagon described in _The Silmarillion_, “Of the Voyage of
Eärendil and the War of Wrath.” The fortress gate, peaks, distant dragon
silhouette, fractures and precise movements are original artistic models; their
scale, silhouette and timing are not claimed as Tolkien's exact dimensions.

The visible collapse is staggered, with grounded falling ridge slabs and
separately fractured masonry. After the local destruction, the stage returns
early to the atlas to preserve its existing continental flood, coastal recession
and the surviving islands of Himling, Tol Fuin and Tol Morwen. The local scenery
does not replace or alter that historical geography.

## Dedicated rising of Númenor

The geographic chapter at the beginning of the Second Age depicts the island
being raised. It reuses the same original coastline and Meneltarma terrain
as the Downfall, not a reversed disaster film. The island rises continuously
through a gentler sea, water drains along sampled slopes, and wet natural
rock and meadow become visible under clearing maritime light.

The atlas records the people's arrival after the island's formation. The local
reconstruction therefore excludes the late royal capital, harbour works,
cultivated fields and fleets. Geometry, dawn-like lighting, runoff and the
uplift curve are artistic interpretations of the narrated raising, not claims
about physical geologic rates or exact appearance.

## Dedicated Fall of the Lamps passage

The separate northern Illuin and southern Ormal locations are inspired by
_The Silmarillion_, “Of the Beginning of Days,” and the project's place
entries. They stand amid the primeval Spring of Arda, without later human
settlements, flowering gardens, birds or solar illumination. The column
and vessel forms are original interpretations of the project's existing
Lamp designs.

Each vessel's light follows its falling structure. Independently moving
rigid lengths, localized masonry, rupture, spilled illumination and
settling dust give the impact weight. The two sites do not share a
geographic landscape: an opaque internal dust cut conceals the edit
between their separate coordinates in the same renderer. The original
atlas handles the world-scale aftermath.
