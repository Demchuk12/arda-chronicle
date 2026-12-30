# Decisions

- **Three.js relief with an SVG overlay.** The atlas loads the renderer on demand. SVG owns
  accessible controls, labels and the flat fallback. Both use the same atlas coordinates and
  d3-zoom transform. The camera tilts only during a transition, with map labels hidden.
- **Annual visibility and geological changes.** Objects carry inclusive date intervals. A worker
  rasterizes original paths into elevation, forest and river fields per distinct landscape.
  Interpolating height against sea level exposes or floods terrain. The removal of Aman uses
  a separate cut late in the Downfall. Trees and Beleriand share a field, as do the two
  post-Downfall states. Light and vegetation can change independently of the coast.
- **Dates are `{ era, year }`**, converted to one number only for comparison; the Years of the Lamps
  and of the Trees get a nominal span marked as approximate.
- **Data in typed TS files**, not Markdown: the compiler and an integrity test catch broken slugs
  without a content build step.
- **SPA without SSR**: a personal project, search ranking is not a goal. Vercel rewrites every
  non-file path to `index.html`.
- **Themes on Vadem's knobs.** Accent hue 75 (gold) in M0; the design round replaces it with cinnabar. Neutral hue is overridden per color scheme
  (80 parchment, 255 night ink) because Vadem derives it from the accent by default. `data-theme`
  is `auto`; a manual switch can come later.
- **EB Garamond from `@fontsource`** (OFL, Cyrillic) replaces Vadem's Manrope via `--vd-font-sans`.
  No Tengwar font: none has a clear license; Tengwar-like decoration is drawn as SVG.
- **One placeholder page for every route in M0**; real pages replace it milestone by milestone.
- **Design: the archive of Gondor's scribes.** Ruled pages, red rubrics, marginalia and catalogue
  numbers; the map is an atlas sheet drawn in pen and ink. Chosen over the usual parchment-and-gold
  fantasy look, which is what every fan site and AI-generated page already has. Banned: shadowed
  card grids, glow and gradients, photo textures, Cinzel/Trajan, gold-on-black, emoji or generic
  icons as decor, centered hero with a call to action. Palette: paper, ink, cinnabar, grey-blue
  water, ochre borders; no paper texture.
- **Direction В, "atlas", chosen over "restrained" and "rubricated"** (mockups:
  https://claude.ai/artifact/HznCj9UQMi6uzL8TkKqFpo). Map in a ticked double frame with a corner
  cartouche ("Аркуш ІІІ") and a legend of map symbols; the time slider is a striped scale bar;
  the site name and headings in letterspaced small caps; facts in ruled tables; a figure page puts
  the text and a dated table beside a map of the figure's route.
- **Small caps are spaced capitals** (`.small-caps`: uppercase, 0.8em, wide tracking), not
  `font-variant-caps`: EB Garamond has small caps for Latin only, so Cyrillic stayed lowercase.
- **The map's visible area is computed from the sheet's proportions** and given to d3-zoom as its
  extent; the map is fitted whole (`meet`), and land and sea run past the sheet so the margins show
  country, not the drawing's edge. A sheet narrower than the map (a phone) starts zoomed to fill
  its height and pans sideways.
- **Each year owns a slice `[start, end)` of its era on the time scale**, so the last year of one
  era and the first of the next never share a position. The range input has 20,000 steps for
  annual navigation and era buttons jump to each era's default year.
- **Battles stay marked from their year to the end of their era**; other map objects follow their
  existence spans, several spans for a thing destroyed and rebuilt (Barad-dûr).
- **Palette**: Vadem's semantic colours (`--vd-color-bg`, `-text`, `-text-muted`, `-text-accent`,
  `-border`) are pinned to the atlas palette; the map reads `--ac-*` custom properties.
- **Globally unique slugs and `[[slug|label]]` prose links.** Every entity across `era`, `event`,
  `place`, `battle`, `figure`, and `artifact` owns a unique slug (e.g., city `fornost` vs battle
  `battle-of-fornost`), so inline `[[slug]]` links resolve unambiguously without type prefixes.
  Links also accept `[[slug|label]]` so Ukrainian prose can inflect linked nouns naturally by case.
- **Shared chronicle types and cross-entity integrity.** `Interval` and `Existence` live in
  `@shared/lib`, `NameEntry` and `SourceRef` in `@shared/model`, and the single canonical names
  dictionary in `@shared/config` (`NAMES`). Each entity slice stays independent under FSD; the
  atlas page composes the map from atlas contours plus `PLACES` and `BATTLES` +
  `BATTLE_MARKERS`, and `src/app/data-integrity.spec.ts` validates all cross-entity references.
- **Tactical battle maps use stable unit IDs with CSS `transform` transitions.** Each of the 8
  battles defines original pen-and-ink SVG terrain (`800×480`) and unit positions per phase;
  tracking units by ID lets CSS animate movement and opacity between phases, with transitions
  disabled under `prefers-reduced-motion: reduce`. Sides use both color and fill/stroke contrast
  (cinnabar outline vs solid ink) plus standard military unit symbols.
- **Engraved heraldry beside the blazon.** Figure data names an emblem independently of its caption,
  so figures can share a drawing even when their descriptions differ. The seven SVG plates use
  fixed print colours for their heraldic fields in both themes. The adjacent blazon describes
  each plate in text. The drawn page ornament is decorative and has no written meaning.
- **M5 regional contours share the original coordinate system.** The coastlines, borders,
  tributaries, ridges and individual groves are drawn for this sheet using the existing locations
  as anchors. The late coastline and rivers are shared with the inset route maps.

- **World reconstruction.** M5 is a regional baseline. The atlas must include the changing
  continental outlines of Arda. Follow the geographical descriptions in _The Silmarillion_
  (Of Valinor and the Two Trees, Of Eldamar and the Princes of the Eldalië, Akallabêth)
  and _Unfinished Tales_ (A Description of the Island of Númenor). The exact western coastline
  and distances across the Great Sea are interpretive. Keep Valinor inside Aman and distinguish
  the removal of the West from the drowning of Númenor. Annual layers include the year of
  the event, so the changed world first appears in SA 3320.

- **Geographical uncertainty.** The owner approved _Ambarkanta_ as a supplementary reference
  for early Arda. Use _The Silmarillion_ (Of Beleriand and Its Realms) for regional review.
  Continental distances, early coastlines, the far East and South and all elevations are
  artistic estimates. The atlas is an original reconstruction. No source maps were traced.
- **Event boundaries.** Use FA 588 for the aftermath of the War of Wrath, SA 1 for the
  emergence of Númenor (settlement follows in SA 32), SA 3320 for the aftermath of the
  Downfall and TA 3020 for the aftermath of the fall of Barad-dûr. The two earliest
  transitions use era boundaries on the approximate scale.
- **Playback.** Preview dates while dragging and play on commit. A single crossing takes
  5–8 seconds. Multiple crossings share eight seconds in traversal order. Escape, skip and
  reduced motion resolve to the chosen date. Direct links open at rest.
- **Shoreline review.** Map V in the [Ambarkanta overview](https://tolkiengateway.net/wiki/Ambarkanta_maps)
  informs the relative position of the Dark Land and the Lands of the Sun. Their appearance
  on the pre-Downfall sheet is an editorial reconstruction. The later sheet omits them
  because their later outlines are uncertain. Check the enclosed [Icebay of Forochel](https://www.encyclopedia-of-arda.com/c/capeofforochel.php),
  the west-facing [Bay of Eldanna](https://www.encyclopedia-of-arda.com/a/andustar.html) and the
  narrow inlet north of [Hyarrostar](https://www.encyclopedia-of-arda.com/s/southeastlands.php)
  when revising the paths. The same paths feed the SVG and terrain worker. Alpha coverage
  preserves partially filled edge pixels. Rivers use SVG at rest and the terrain field during
  tilted shots. The browser test samples land and water on both sides of the Downfall.
- **Beleriand as the regional pilot.** The Andram ridge crosses the break between the Falls
  and the Gates of Sirion. The [Meres of Sirion](https://www.encyclopedia-of-arda.com/m/meresofsirion.html)
  follow the confluence with Aros, upstream of the [Gates](https://www.encyclopedia-of-arda.com/g/gatesofsirion.html).
  The high point at (251, 336) stays on land as Himring becomes Himling. Preserve the
  First Age viewport across FA 587/588 for direct comparison. The channels, relief and order
  of inundation are an artistic reconstruction.
- **Local terrain.** Keep one replaceable high-resolution window over the world field.
  Generate it after pan or zoom settles, using the same coordinates and geometry as SVG.
  Blend the window at its edges. During flight the renderer uses the whole-world fields.
  At rest software WebGL redraws in response to changes, without continuous ambient motion.
- **Flood timing.** The worker starts at the open sea, excludes land that survives and
  calculates arrival costs using local elevation, channels and travel distance. Only the
  source fields for Beleriand and Númenor need an arrival texture. Reverse playback samples
  the same progression. This is a visual model with no physical time or depth units.
- **Montage selection.** For more than three crossings, prioritize the two inundations
  and the fall of the Lamps. Preserve chronological ordering and resolve all geography
  and markers to the exact requested year on completion or skip. Clouds cover a cut between
  events that do not follow one another.
- **Scenes of the transitions.** Each scene shows what the books tell, with our own staging:
  - _Lamps_ (_Of the Beginning of Days_): the pillars topple, flame spreads over the lands and
    the seas rise behind it. The order of the two falls is ours.
  - _Two Trees_ (_Of the Darkening of Valinor_, _Of the Sun and Moon_): the Unlight of Ungoliant,
    darkness, then the Moon and after it the Sun, both first rising in the West.
  - _Beleriand_ (_Of the Voyage of Eärendil_): Thangorodrim breaks, the sea enters through chasms.
  - _Númenor raised_ (_Akallabêth_): bare seabed first, green later.
  - _Downfall_ (_Akallabêth_): a chasm opens between Númenor and Aman, fire breaks from
    Meneltarma, the wave covers the island from the west, Aman passes into light and the
    world is made round. The globe covers the known map only and is no claim about the far side.
  - _Barad-dûr_ (_The Return of the King_, _Mount Doom_ and _The Field of Cormallen_): eruption, the
    fall of the tower, the shadow that leans out over the land and is blown away by the wind.
- **Everything follows from the phase.** Land, water, light, smoke and camera are pure functions of
  the phase of a transition (`atmosphere.ts`, `flight.ts`, `cataclysm.ts`, `plumes.ts`), with no
  particle simulation. Scenes run backwards, stop anywhere and meet the resting map exactly at
  both ends. Lightning stays at two soft flashes a scene. Reduced motion skips scenes altogether.
- **Sharpness in flight.** Every scene but the Lamps has a stage: a detailed terrain window baked
  by the worker for both of its end states. It fades in when ready and never delays the start. The
  mesh is laid out by screen orientation, so upright phones get square cells, and edges are
  antialiased. The first `getContext` call in `atlas-map.ts` decides that, the renderer's own option
  comes too late. The canvas has up to 2 pixels per CSS pixel. While the picture moves it drops to
  1.5 at the lowest, and only when frames take longer than 38 ms: a soft picture bothered the owner more than a slower one. Terrain normals use two
  samples instead of four, none on the seabed. The resting map keeps its own close-up window.
- **The resting map stays light.** The resting map has its own shader program (`RESTING`), without
  any scene code, and a coarser mesh, because every vertex runs the whole terrain function. With
  the dense flight mesh and 2.5 pixels per CSS pixel it lagged on the owner's Android phone. The
  flight program is compiled in the background after the first still frame.
- **Natural zones.** Colour follows place as well as noise: grassland of the Mark, steppe in Rhûn,
  dunes and gravel plains in Harad, moors in the north-west, the withered Brown Lands and the Dead
  Marshes. The books name these landscapes, while their exact outlines and all field patterns are
  artistic reconstructions. Fields appear only while their settlement stands (`tilled`), so the
  Shire is wild before TA 1601. Costly parts run only inside their own zone.
- **Ground beside a town plan.** Below about 130 map units across, the shader adds tufts, clods,
  herbs and loose stones, all procedural, so nothing extra is downloaded and nothing is borrowed.
  Turf also gets duller there to meet the palette of the plans. The farms of the Westfold fade out
  beside an open plan (`--country`), because their one wide image is too coarse for that scale and
  a sharper one would be too large for a phone.
- **Sandy and rocky shores.** One noise field decides which stretches of coast are sand and which
  are rock, on land and under water. The books rarely say, so this is an artistic reconstruction.
  Surf stays faint from afar and grows as the view comes down.
- **Low hills and rolling ground.** The downs, the Weather Hills, the mountains of Mirkwood and the
  Morgai are listed in `terrain.worker.ts` rather than baked into tiles, since they are small. The
  books name them, their outlines are an artistic reconstruction. Open country also rolls by a few
  units of height, so the light has something to fall on.
- **Mordor in two parts.** Gorgoroth is ash, slag and dry cracks. Nurn, round its lake, is dry
  steppe with fields, after the slave-worked fields of _The Return of the King_, VI 2.
- **Ruins stay on the map.** Weathertop and Fornost keep a marker and a ruined plan after their
  fall, because Frodo is wounded on one and Bree remembers the other as Deadmen's Dike. Pelargir and
  Umbar moved a few units to the water their harbours need.
- **Fornost east of the lake.** It stood west of Lake Evendim by mistake. The books put it at the end
  of the North-South Road, on the south end of the North Downs and about a hundred miles north of
  Bree, with a plain between the Downs and Nenuial, where the battle of TA 1975 was fought.
- **Lamps and Trees lean on a resting map.** A resting view looks straight down, where a pillar is a
  dot and a tree is a round crown. There these four models are turned back by about 50 degrees
  (`poised` in `cataclysm.ts`). In a scene they stand upright.
- **Models are written in code.** The Trees, the Lamps and Andúril are built from curves and
  profiles instead of files. They cost a few kilobytes, stay our own work and need no loader.
- **Andúril.** The book gives only the signs on the blade: seven stars between the crescent Moon and
  the rayed Sun, and many runes. Hilt and proportions are our own and do not follow the films. The
  runes spell nothing, because the book does not quote them. The viewer says so.
- **The viewer turns the model, not the camera.** Light stays in place, so reflections run along the
  steel. It draws only while something moves, to spare a phone. In the page a vertical swipe still
  scrolls; full screen gives every gesture to the model.
- **One colour grade.** The last step of the shader applies the same grade in every era. All map
  labels are light with a dark halo, since dark region names disappeared over mountains and woods.
- **Woods in flight.** Tree models show only in the tilted view of a scene. Each scene plants the
  forests around its own stage, because every vertex of a tree looks up the terrain.
- **Smoke meets the ground.** Smoke cards fade by their height above the terrain, because a card
  that cuts into a slope shows a hard straight line.
- **Aman, Eldamar and Tol Eressëa.** Canonical placements follow _The Silmarillion_ (_Of Valinor
  and the Two Trees_, _Of Eldamar and the Princes of the Eldalië_, _Akallabêth_): the Pelóri
  wall with Taniquetil, the pass of Calacirya with Tirion on Túna, the sheltered swan-haven of
  Alqualondë north of Calacirya on Eldamar's pearl-lit shore, and Tol Eressëa in the Bay of
  Eldamar with Avallónë on its eastern coast. The exact cove shapes, harbour arms, coastal
  foothill terraces, Calacirya stream, Valinor–Tirion–Alqualondë road, groves and bay shallows
  are artistic reconstructions.
- **Wilderland, Long Lake and the Sea of Rhûn.** Canonical placements follow _The Hobbit_ and
  _The Lord of the Rings_: Erebor, Dale (ruined in TA 2770 and rebuilt in TA 2941), Esgaroth on
  Long Lake at the confluence of the Forest River and Running River (Celduin), the Iron Hills
  and Carnen (Redwater), and Dorwinion along the western shore of the Sea of Rhûn. The exact
  lake shoreline, Celduin delta channels, Long Marshes reedbeds, Dorwinion hills and connecting
  trade roads are artistic reconstructions.
- **Eriador, the North, Belfalas and Umbar.** Canonical placements follow _The Lord of the Rings_
  and its Appendices: Lake Evendim (Nenuial) with Annúminas (SA 3320–TA 861), the Baranduin and
  the Water in the Shire, the Hills of Evendim, Weather Hills (Amon Sûl), Barrow-downs, Angmar
  and Carn Dûm (TA 1300–1975), the Icebay of Forochel, Pelargir (founded SA 2350), Dol Amroth on
  the Bay of Belfalas, Tolfalas off Ethir Anduin, the Harnen and the Haven of Umbar. Lake and
  harbour curves, coastal shallows, Harnen delta branches and regional hill relief are artistic
  reconstructions.
- **Beleriand interior and Erebor plan.** Canonical placements follow _The Silmarillion_ and _The
  Hobbit_: Thangorodrim above Angband, Anfauglith, Hithlum, Tumladen and Amon Gwareth inside the
  Echoriath, Tol Sirion, Menegroth in Doriath, Amon Rûdh, Brithombar and Eglarest, and the
  Kingdom under the Mountain at Erebor (from TA 1999). First Age roads, valley carving, coastal
  shallows and the cutaway plan of Erebor's halls and Front Gate are artistic reconstructions.
- **Second Age archive.** The MVP list (4 battles, 10 figures, 6 artifacts, 9 places, 10 new
  events) follows _LotR_ Appendices A and B, _The Silmarillion_ ("Akallabêth", "Of the Rings of
  Power") and _Unfinished Tales_. Years come from Appendix B or, where it is silent, from _Unfinished
  Tales_ (Elendil born SA 3119, Tar-Aldarion's reign, Gwathló campaign). Elros has no canonical birth
  year in the four books, so none is shown. The existing `event-last-alliance` marks the overthrow in
  SA 3441; the forming of the alliance in 3430 is the separate `event-alliance-formed`.
  Conflicting versions are noted on the entities, not resolved: Celebrimbor as Curufin's son or a
  smith of Gondolin, Durin III receiving his ring from Sauron or the Elven-smiths, the keeping of the
  Nine, when Vilya passed to Elrond, and the spelling Aiglos / Aeglos. Ar-Pharazôn has no death date:
  he lies under the fallen hills of Aman. Second Age places in Númenor lie west of the original
  2000×1400 sheet, so the integrity test checks place coordinates against the world bounds.
- **Baked sunlight.** The terrain worker derives cast shadows and height above the surroundings from
  each elevation field (`lib/sunlight.ts`) and passes them as a second texture. One sweep down the
  light costs far less than marching rays per pixel on a phone. The shader uses the same
  west-northwest sun, damp hollows, bleached crests and a snow line that rises to the south. Colours
  are muted towards satellite imagery. Below a span of about 300 map units separate procedural trees
  replace the crown texture, which blurred when enlarged.
- **Rendered settlements.** `tools/render-settlements.py` builds each surface settlement as a height
  field with colours and renders it from straight above with the sun of the map, transparent at the
  edges. This replaces the flat SVG plans for every place, the farms of Rohan, the Pelennor and the Rammas. The result is our
  own procedural work, not a photo texture, so the ban on photo textures in the interface stands. Moria and
  Erebor are cutaways of the same kind: the roof is lifted off and the halls are lit as a model would be.
- **Settlement details.** Canonical, from _The Lord of the Rings_: the dark outer wall, seven
  circles, alternating gates and dividing pier of Minas Tirith, the golden thatch of Meduseld, the
  ring of Isengard with Orthanc's four piers, the hedge and dyke of Bree beside its hill, the
  parapetless bridge of Rivendell and the dome of Osgiliath. Street patterns, house counts, field
  layouts, the harbour of Mithlond and the stepped plan of Barad-dûr are artistic reconstructions.
- **River shape.** Rivers and brooks taper from a thin spring and carry small meanders that vanish at
  both ends. Anduin, Sirion and the Snowbourn keep their exact centrelines because crossings, towns and
  confluences are drawn on them, and so do the other rivers that receive drawn tributaries.
- **Close-view places.** Helm's Deep, Minas Morgul, Esgaroth and Dale use `showOnMap: 'near'`. Their
  markers would crowd larger neighbours on the overview, so they appear with the artwork or when opened
  from a link. Lettering for the same place then gives way to the marker.
- **New settlement plans.** Canonical, from _The Lord of the Rings_ and _The Hobbit_: the Hornburg on its
  heel of rock by the northern cliff, the Deeping Wall with its culvert, Helm's Dike and the caves; the
  bridge, pale flowers and corpse-light of Minas Morgul; the fosse, white road, green wall and southern
  gate of Caras Galadhon; Lake-town on piles round a market pool with a bridge to the western shore; Dale
  in the loop of the Running River; the spurs, Front Gate and side door of Erebor; the narrow bridge and
  both gates of Moria. Orientation of the Deep, street patterns, hall layouts and the whole plan of Minas
  Ithil are artistic reconstructions.
- **Dated variants.** The city in the Morgul Vale is named and drawn as Minas Ithil until TA 2002. Caras
  Galadhon is drawn from TA 1981, when Celeborn and Galadriel took up the rule of Lórien (_Unfinished
  Tales_). The books give no founding year for the city, so the date is a convention.
- **Running River.** It now leaves the Front Gate itself and bends east of Dale, as _The Hobbit_ describes a
  loop round the town. The exact course is ours.
- **River-cut mountains.** `tools/bake-terrain.py` simulates uplift along the mapped ranges against stream and
  slope erosion with fastscapelib. Noise around a line gave even ripples with no drainage. The mapped rivers
  and the sea hold the base level, so valleys lead to them. It replaces the GeoPackage script for all tiles.
  Minor ridges and valleys are our reconstruction, only the ranges, rivers and named vales come from the atlas.
- **Tile heights are decoded before scaling.** Letting the canvas resize the packed bytes rounded the high one
  and drew worm-like steps on plains. The worker interpolates the decoded heights and lays tiles over each
  other by their margin, which also removed the seam between Beleriand and Lindon.
- **Rivers belong to the relief.** Up close the shader draws the water and the SVG strokes fade out, they had
  looked like painted tubes. Detailed tiles pack the distance from the bank into the river byte, so depth, gravel
  and wet banks follow the channel. Dry distance is packed by its square root, finest at the bank. It is too
  coarse for heights, so the worker cuts the valley walls. The coast and height distortion fades near rivers to
  keep valleys under them.
- **City models are scripts, not hand-made scenes.** Twenty places are modelled in Python and baked in
  Blender, so every wall can be changed and rebuilt in text. The site gets one mesh and one material per city.
  Detail comes from the shader instead of textures, which keeps most cities near one megabyte and sharp up
  close. Files are gzipped by us because the host does not compress GLB, and the browser unpacks them.
- **A city waits for a tap.** The page shows a poster first. The model is one to two megabytes and needs the
  graphics chip, so a reader on a phone chooses it. Frames are drawn only while something moves.
- **What the city models take from the books.** Canonical: the cliff faces, circles and gates of Minas Tirith,
  the ring and four piers of Isengard, the wall and culvert of Helm's Deep, the mounds of Edoras, Lake-town on
  piles, the hedge, dike and three-storeyed inn of Bree, the round doors of Bag End, the black windows and
  bridge of Minas Morgul, the Doors of Durin, the tomb, the pillars like trees and the kerbless bridge of
  Moria, the six spurs, Front Gate and hoard of Erebor. Dale, Fornost, Pelargir, Umbar, Dol Guldur and the
  Grey Havens are hardly described, so their towns are ours, and the captions say so. No layout or design was
  taken from illustrations or films. There is no flaming eye on Barad-dûr.
- **The flat plans stay on the atlas.** Views of the models from straight above were tried in their place. Real
  shadows of the cliffs hid half of Isengard and Minas Tirith, and the drawn plans read better at that size.
- **First Age places.** Twenty-one places and twelve events open the archive of Beleriand. Canonical, from _The
  Silmarillion_ and _Unfinished Tales_: positions relative to rivers, ranges and each other, the reasons for
  each fall, the year 455 of the Dagor Bragollach, the birth of Eärendil in 503 and the fall of Gondolin seven
  years later. The books give no year for most foundings and falls. Those are estimates that keep the told
  order, and a note or the word "близько" says so. Belegost, Nogrod and the Hill of the Slain stand where we
  reconstruct them. Events name people without links until the figures of the First Age are written.
- **Ard-galen before Anfauglith.** The plain changes its name on the map in 455, when it burns.
- **Lighter cities for phones.** Nine models above 175,000 triangles have a `.phone` copy with 21 to 37 % fewer triangles. Only
  leaves, rock and, if needed, walls lose corners. Windows, paving, water, grass and lamps stay whole, because a
  first try that simplified everything erased the windows of Minas Tirith and cut the paths of Lórien. Minas
  Tirith keeps 221,000 triangles, fewer would cost it the battlements. A narrow or low window picks the copy.
- **From the map into a city.** The map dives straight down until the drawn plan fills the sheet, mist covers the
  change, and the eye in the 3D scene starts above the same place with north at the top before it sinks to the
  first view. Both pictures are seen from above, so they join without a tilted map, which the SVG layer cannot
  follow. The city is a dialog over the atlas with its own address (`&view=3d`), so the back button of a phone
  returns to the map. With reduced motion both flights are cuts.
- **Style of the cities.** The owner chose the look of _The Battle for Middle-earth II_ as the benchmark for
  architecture, first of all for Elves and Arnor. We take general traits only. Elves: ivory stone, pointed
  arches, hollow roofs with raised corners, leaf shapes, slender towers with open galleries, gilded finials.
  Arnor: massive pale stone, piers, deep crowns on corbels, steep blue slate, silver stars. Every shape is our
  own code. No model, texture or building plan of the game was copied, and the game is no source of facts.
- **Gondolin in 3D.** Canonical: the level green valley, the hill of stone in its midst, the ring of mountains,
  high white walls, the king's tower above the city, fountains, the gold and silver images of the Two Trees and
  the black precipice of Caragdûr in the north. The gate, the great stair, the streets and the palace are ours.
  _The Book of Lost Tales_ describes more, but it is outside our canon, so nothing was taken from it. The ring
  of mountains stands far closer than a real valley would allow, so that one view holds both.
- **Menegroth and Nargothrond in 3D.** Canonical for Menegroth: the rocky hill with Esgalduin at its feet, the
  stone bridge as the only way to the gates, pillars like beeches, lanterns of gold, fountains of silver, floors
  of many-coloured stones, carven beasts and birds, woven hangings, and Hírilorn with the wooden house. The gates
  face north, because the bridge crosses from the side of Neldoreth. Canonical for Nargothrond: the steep western
  shore of Narog under the High Faroth, the falling Ringwil, halls and armouries after the fashion of Menegroth,
  Finrod's silver crown, the Nauglamír and the bridge. The model shows the last years, when the bridge stood.
  The carved fronts, terraces, balconies and all plans of the halls are ours, and so are the devices on the
  hangings and shields. The halls stand apart without a roof, as in Moria.
- **Angband in 3D.** Canonical: the gate south of the Iron Mountains, the three smoking peaks of ash and slag
  above it, pits and broken rocks before the doors, stairs within, Húrin's chair of stone, the nethermost hall
  lit by fire and filled with weapons, the Iron Crown with the Silmarils and Grond. The model shows the plain
  after the fires of 455. Walls, bastions, the lit openings in the cliff and the plan of the hall are ours. The
  crown lies on the throne, because the models hold no figures. Real distances would hide the peaks behind the
  gate, so they are drawn together. The serpent columns of _The Lay of Leithian_ are outside our canon.
- **Tirion, Alqualondë and Armenelos in 3D.** Canonical for Tirion: the pass of the Calacirya in the Pelóri, a deep
  valley open to the sea, the high green hill of Túna, white walls and terraces, long white stairs, the Mindon
  Eldaliéva with its silver lamp and Galathilion in the courts beneath it. The light comes from
  the south, because from the west, where the Two Trees stood, it left the seaward side of the city black. Canonical for Alqualondë: the arch of living rock at the gate of the harbour, swan
  ships with beaks of gold and eyes of gold and jet, the mansions of Olwë made of pearl, many lamps, jewels
  strewn on the shore, clear starlight. Canonical for Armenelos: the hill, the tower and citadel of Elros,
  Nimloth in the king's courts, and the Meneltarma with five ridges, a spiral road and a flat hollow summit. The
  model shows the city before Sauron's temple stood there. Plans, gates, statues, domes and golden roofs are
  ours, the last after the name "Armenelos the Golden". The mountain stands closer than it should.
- **Rooms on a tall screen.** The camera steps back in a tall frame so that a city still fits. Inside a hall that
  put it behind the wall, so indoor views keep their distance and lose the sides instead.
- **Loose leaves in the phone copies.** The simplifier drops separate small faces first and left the white trees
  bare, so `kit.py` marks them and `lighten.mjs` keeps them.
- **Figures and artifacts of the First Age.** A new race, Vala, holds Morgoth. The published books date little, so
  years of life follow from ages in the story or carry a note that they are estimates. Eärendil counts as an Elf,
  because that is the kindred he was given. The Dragon-helm before Hador comes from _Unfinished Tales_ only.
- **Silmarils and Gurthang in 3D.** Canonical: crystal like diamond with the living light of the Two Trees, black
  iron from a fallen star, edges that shine with pale fire. The cut and size of the stones, the outline of the
  sword and its hilt are ours. The bands on the blade follow real meteoric iron. The light inside the stones is
  computed in one shader without a second render pass, so it stays cheap for phones.
- **Years of Tirion and Alqualondë.** _The Silmarillion_ gives none. 1140 and 1165 of the Trees only keep the
  order of the story, and the pages say that they are estimates.
- **Great battles of Beleriand.** Four battles use the same step-by-step maps as the later ages. The published
  _Silmarillion_ gives the order of events and the side each host came from, not a battle plan, so the positions
  are our reconstruction and every page says so. The early long version of the fall of Gondolin stays out, as it
  is not in the canon list. Events of the same name link to the battle page through `battleSlug`.
- **Bigger names on battle maps for phones.** The drawing shrinks to the screen, which left its names near 6px.
  Below 600px they are drawn larger for all battles instead of making the map scroll, since a swipe changes the step.
- **Places of Aman, Númenor, Harad and Rhûn.** Names that were bare map labels (Andúnië, Rómenna, Avallónë,
  Taniquetil and others) are places with pages now. A third marker level, `showOnMap: 'local'`, shows them once a
  region fills the view, as those labels did; `'near'` would hide them until a much closer zoom. The books name no
  towns in Harad, Khand or Rhûn, so there are none. The Poros is drawn from the text: it runs from the Ephel Dúath
  to the Anduin along the south of Ithilien, and the Harad Road crosses it.
- **Years before the Sun.** _The Silmarillion_ gives the order of the Lamps, the Trees and the early Elves, not
  years, so their dates only place events on the approximate scale. The spots of Utumno, Cuiviénen and the Sea of
  Helcar are conjecture, and the pages say so. The sea is drawn until Beleriand sinks.
- **Fourth Age.** Only facts from the Prologue and appendices A and B: Annúminas is restored, because appendix A
  says so. No text says that Osgiliath was rebuilt, so the era page no longer claims it. Aglarond and Emyn Arnen
  existed before, but the map shows them as the new realms of Gimli and Faramir.
- **An outline of its own for every city.** Ten models shared a ring of walls round one tower and are laid out
  anew. The ring stays only where the books describe one: Minas Tirith, Isengard, Caras Galadhon. What the texts
  give: the river in Dale's streets, the northern precipice of Caragdur, the green hill and white stairs of
  Tirion, the haven of Umbar with the white pillar on its headland that Sauron's servants threw down, Osgiliath
  on both banks with houses on its bridge, the northward gate and the bridge of Minas Morgul, the bald hill of Dol
  Guldur, the many walls and towers of Barad-dûr. All else is ours: Fornost as three wards on a ridge, Armenelos
  as five terraces, the horseshoe of Tirion, the island under the Dome of Stars,
  the crescent of Minas Morgul (after its old name, the Tower of the Moon), the cloven hill of Dol Guldur.
  Stops of the 3D view say which is which.
- **Bree, Edoras and Esgaroth.** These three looked round too. Bree now follows the text more closely: dike and hedge
  run in more than half a circle from the hill and back to it, so no hedge crosses the hill. The spur that carries
  Edoras from the gate up to the hall and the five unequal quarters of Esgaroth round its pool are ours.
- **One realism pass for all city models.** The shared shader and sky carry most of it.
  Rock and turf meet in a ragged edge: the height of the rock runs on under the turf, since a step between two
  height patterns showed as dark specks. Relief fades before colour does with distance, because slopes under a few
  pixels turn into squares. Clouds and stars are drawn in the sky shader, and the shadows of clouds lie on the
  land. In software rendering at phone size a moving frame costs 8 to 15% more; a resting view draws nothing.
  Trees got crowns of boughs in place of balls. A tree takes its shape from random numbers of its own and a fixed
  count from the city's, so the 22 rebuilt cities kept every house in place. The Shire passed 175k triangles and
  has a lighter copy for phones now.
- **Water of the city models knows its depth.** The model scripts write the depth over the meshed ground into the
  spare bytes of `_KIND`, finer along the shores, so the shader can show the bed, foam and calm shallows without
  a depth pass, which phones would pay for in every frame. White water carries its thickness there and parts into
  threads at the edges. Clouds of drops at the foot of a fall are the one see-through part, drawn from an index
  of their own. The water does not move: a resting view would then draw all the time and drain phones.
- **Gondolin after two illustrations.** The owner chose two pictures as style references, one of them by Ted Nasmith.
  We took their shared traits: a dense white city that climbs a rocky hill, one tall slender tower on top, many
  spires, high walls, a gate over a bridge, a plain of fields. Plan, buildings and proportions are ours, and no view
  repeats a picture.
- **Drafts and notes of Tolkien for the 3D cities.** The owner asked to check every city against Tolkien's descriptions
  and notes and to widen it where needed. The four books stay first. Where they are silent, a model may follow a draft
  or a note, and the stop of the 3D view names it. Gondolin takes its western and northern gates, the winding stairs,
  the squares, the named streets and the height of the King's fountain from the early tale "The Fall of Gondolin".
  The Gate of Steel follows Unfinished Tales. Distances and shapes are ours.
- **A larger Gondolin and marks for phones.** The city is twice as wide, with about 1,500 houses, and the ring of
  mountains stands further out. To keep the phone copy near 350,000 triangles, `kit.py` marks small details that
  `lighten.mjs` leaves out (`SPARE`) and open ground that it may coarsen (`LOOSE`). In software rendering at phone size
  the whole view costs no more than before, and near views up to 38 % more.
- **Lands apart in one model.** A stop of the 3D view may name a land `apart` from the heart of the place, with its own
  weather, sun, haze and reach of the shadows: Dimrill Dale lies in the morning while the western doors of Moria keep
  their moonlight, and the Pelennor needs shadows over 1,500 m. The way between such lands is a cut, as with halls.
- **Distances drawn together.** The Rammas Echor stood leagues from Minas Tirith and Bywater a mile from Hobbiton.
  At true scale the space between would be empty, so both are drawn nearer and the stop says so.
- **Halls without their roofs.** Aglarond and Meduseld follow the halls of Moria and Erebor: they stand far from the
  open land and have no roof, so that the eye can move about. Fire and light come from the lamps of the halls.
- **Two ages of one place.** Fornost stands twice in its model: whole before 1974 and as Deadmen's Dike a thousand years
  later. Both use one height function, so the spur is the same and only the works of men change.
- **The Temple beside the city.** The kings' palace and the Temple held the same hill at different times, so Armenelos of
  the last years stands apart with a round of streets only. The measures of the Temple are those of the Akallabêth.
- **Orodruin apart from Barad-dur.** At its book height the mountain dwarfs the tower and coarsens the 16-bit grid that
  all corners of a model share, so it has a model of its own at about 1,370 m. The road, the pits and the lava streams
  are ours. Molten rock and smoke are marks on the existing surface kinds, not new ones.
- **Names in three steps of zoom.** About fifty lands, hills, marshes and rivers of the books are lettered on the map
  (`lands.ts`). Broad ones show in a regional view (`detail`), smaller ones closer in (`local`), and those the size of the
  Old Forest only close by (`near`), so that a phone is not crowded. Their positions are ours, after the text.
- **A mark inside the Rammas.** The battle of the Pelennor is marked on the drawn fields, which lie nearer to the city
  than in the book. At true distance the mark stood in the Anduin.
- **Painted ground under the battles.** `tools/battles/ground.mjs` draws the land of every tactical map once, from the
  same outlines that the page holds, and saves a picture of 45 to 200 KB in `public/battles`. `lands.ts` adds what the
  outlines leave out: roads, fields, snow, fire. So the phone draws one image, and a change of an outline asks for a new
  run. The plain outlines stay under the picture for the time before it loads. The lie of the land follows the plan,
  its details are ours.
- **Every artifact of the books' twenty-three has a model in code.** The viewer builds rings, gems,
  weapons and gear from a few shape functions (`shapes.ts`), metals (`metals.ts`) and one gem shader,
  so all of them add 32 kB before compression and no files. The view notes separate what a book
  describes from what we made up. Letters and runes on them spell nothing, because the books give
  the inscription of the One Ring as a drawing by Tolkien and we do not copy his art.
- **Cities of the Second Age in 3D.** Each one follows the little that the books say and takes a shape of its own.
  Canonical for Andúnië: a bay open to the west, the town by the shore and dwellings on the steep slopes behind it,
  ships of the Eldar, the palantíri of its lords. For Rómenna: the head of a long firth, Tol Uinen with the light-tower
  Calmindon, the guild ship Eämbar, the nine ships of Elendil as four, three and two. For Annúminas: the lake shore,
  the palantír, the rebuilding by King Elessar. For Ost-in-Edhil: the House of the Mírdain with its steps, holly and
  the road to Moria. Ours are the terraced ring, the fan of streets and moles, the straight royal axis with a tower
  on an isle, and the holly leaf outline. The notes of the 3D views say so.
- **Where Elves and Men awoke.** Cuiviénen follows chapter 3 of the Quenta and takes the cliff, the three dells, the
  birches and the fir-wood from the legend in _The War of the Jewels_, drawn close together though the legend spreads
  them. Its sky is from before the Moon: no disc, more stars, and Menelmacar and Valacirca in their places, since the
  book names both. Hildórien stands on the eastern shore within the Mountains of the Wind after the _Ambarkanta_ map,
  with the first Sun rising in the west. Its valley of sleep comes from _The Book of Lost Tales_. Every view says which
  part is a draft and which is ours. On the map both are shown until the end of the First Age.
- **Stars in still water.** The environment map blurs the sky too much to keep a star, so the water shader asks the same
  star function for the mirrored direction. It runs only at night.
- **Tab titles.** Detail pages name the browser tab after their entry through `nameTab`, because a static route title
  made all of them look the same in the history of a phone.
- **Leaves, grass, fire and smoke are squares that face the eye.** Balls of leaves looked like sweets on sticks from
  close by. A crown is now a dark heart under sprays: squares whose four corners share one place in the file and open
  in the vertex shader, towards the eye in the picture and towards the sun in the shadow map. `foliage.ts` draws
  their one sheet of leaves, needles, blades, flames and puffs in code when a model opens, so there is no picture to
  load. A tree has about as many triangles as before and one texture read in place of several noises. Smoke goes
  through the see-through material of the drops. `lighten.mjs` keeps every second spray or fewer for phones and widens them.
- **What keeps the leaves cheap.** Sprays on the far side of a crown shrink to a point, because layers of leaves cost
  more than their triangles. Without it Lórien took half as long again to draw as before. In software rendering
  at phone size the forests of Lórien and Cuiviénen still take about a quarter longer than with the balls. Places
  with few trees take as long as before.
- **Smooth outlines without blending.** Leaves, foam and window heads are cut out of flat faces, which left stairs of
  pixels. The material now hands the share of each pixel to the samples of the canvas (alpha to coverage), so no
  sorting is needed. The canvas itself is opaque, or the page would shine through those outlines.
- **Relief of rock fades by its thinnest line.** Cracks narrower than a pixel turned far cliffs into black and white
  specks. Each layer of the relief now goes out before its own finest part gets thinner than about three pixels.
  Ribs and gullies some twenty to fifty metres wide take their place, since bare mountains looked like cloth.
- **Corners inside walls take the light of their neighbours.** The baked shade called a corner that lies within
  another part black, and the dark ran along the whole face, most visibly over the decks of bridges.
- **Plains with swells and thickets.** Up close the plains of the map were a wash of colour. They now have low swells
  that catch the light and thickets along the damp hollows, except in the Brown Lands and the Field of Celebrant.
  Neither is in the texts of the books; they only show the scale.
- **Meduseld and Isengard.** The gilded crests, carved serpents and painted shields of Meduseld are ours after the
  book's golden roof and carved, gilded pillars. The vapour over the vents of Isengard follows _The Two Towers_, book
  III, chapter 8.
- **Fortresses to the measures of the text.** An audit on 2026-12-26 set the models against the books and, for mood and
  proportion only, against what well-known illustrations show. Where a measure exists the model now keeps it: the
  Ring of Isengard is a mile from rim to rim, the citadel of Minas Tirith stands seven hundred feet over the Gate and
  its banner a thousand, Helm's Dike runs near a mile, two furlongs below the Gate, and a thousand feet of
  precipice rise over the gate of Angband, which now lies in a dale between cliffs with chasms along the road. The
  Deeping Wall stays nearly twice as tall as the twenty feet of the book, because at true height it vanishes under
  the Hornburg; the view says so. Thangorodrim, the Black Gate with the Teeth, the Hornburg and the gate of Erebor have no
  measures. Their size is ours, chosen so that they rule the view as the text says. No outline was taken from a
  picture.
- **`grown` in the city kit.** It enlarges everything built inside it about one point, while courses of stone keep
  their size, so that a bigger tower does not get bigger bricks.
- **The second half of the audit against the text.** Barad-dûr is "immeasurably strong" and gets no measure in the book;
  the model now rises some 1200 m, our own guess, over a chasm widened with it. Osgiliath, once the chief city of
  Gondor, runs for 1.3 km along both banks; its outer wards are low walls, since they were left first and since full
  houses there would double the cost of a frame. Mithlond has havens on both shores of the firth, one of them the
  other turned half round (`turned` in the city kit). Edoras has the dike, the mighty wall and the thorny fence of
  The Two Towers. The Doors of Felagund are an arch cut in the rock under a harp and a torch, the device
  Tolkien drew for Finrod, redrawn as our own carving; before, they looked like Menegroth. Rómenna, the great eastern haven of Númenor, grew by three rings of streets.
- **Trees stand on the drawn ground.** The far ground of a model is a coarse grid, so a tree placed by the exact
  height could hang over a ridge. `annuminas.py` and `romenna.py` read the height from the grid, as other places do.
- **The Years of the Lamps and of the Trees in 3D.** Utumno, Illuin, Ormal, Almaren, Valmar, Taniquetil and Formenos got models.
  The books give almost no measures here. Taniquetil is the highest mountain of Arda, so it stands 4150 m over the sea; the
  pillars of the Lamps are said to be taller than any later mountain, which would leave the vessel out of any view that
  shows the foot, so they are 2600 m high and the view says that the height is ours. Utumno follows chapters 1 and 3 of the Quenta Silmarillion: deep pits under dark
  mountains, a gate, and a second scene with the roof torn off after the siege. Formenos has the strong place, the hoard
  and the chamber of iron. Rooms and later states stand far away in the same model, out of sight of the main views.
- **Woods, rivers and mountains of the Spring of Arda are our own.** The books say that great forests grew and that
  the rivers were choked when the blight came, but name and place none. `spring.ts` holds invented outlines that run
  down to the Great Lake or the seas and keep clear of the pillars. The one range is the Iron Mountains, which Melkor raised as a fence
  for Utumno "in a great curve from east to west" (chapter 14). Only what has dates in `exists` is drawn in that era, so
  the map of later ages never leaks into it.
- **The blight follows the marker of Utumno.** The `shadow` uniform is on while the place exists, YL 900 to YT 1100: the
  dead ground, the fire of the pits and the fumes appear with its delving and are gone after the siege.
- **Wide models keep their corners on a 4 cm grid.** Sixteen bits over the 33 km of Almaren leave half a metre between
  two places a corner can take, which crushed people, rails and petals. When such a step would exceed 8 cm, `build.py` writes the
  same whole numbers as floats. That adds a tenth or so to the file and nothing to the triangles.
- **People and beasts in the models.** Small figures give the scale and show what the chapter tells: Nessa dancing among
  her deer, the two princes joining hands at the feast, the council in the Ring of Doom, the host of Utumno. No birds sing and no
  flowers grow on Almaren except round the house of Vána and those she brought to the feast, because in the Spring of Arda their time had not come. The
  two Balrogs have shadow like wings, as in the chapter on the Bridge of Khazad-dûm; the crowned face over the gate is our own.
- **The first ages are the largest.** The owner wants the places of the Lamps and the Trees to be the most epochal, and the
  books give the Trees no height, only a light that filled Valinor and dews gathered in vats like lakes. Telperion now stands
  410 m and Laurelin 375 m, and the greatest trees of the Spring of Arda reach 700 to 800 m, because their tops were clothed
  with clouds. Valmar, the halls on Taniquetil, the dwellings on Almaren, Formenos and the gate of Utumno are drawn from the same plans at
  1.35 to 1.6 times the size, while people and houses stay small so that the scale shows. All these sizes are ours.
- **Life in the cities of the First Age.** Angband shows its host, Glaurung, Carcharoth and Balrogs together, although the
  chapters set years between them; the captions name the chapter of each. Its gate grew 1.5 times and the middle peak stands 3500 m. Tirion
  and Alqualondë are drawn from the same plans at 1.5 and 1.45 times the size. In Menegroth Lúthien dances in the hall, while in
  the book she dances under the open sky, and the caption says so. Guards, stalls, tables and carts live in `tools/cities/lamps.py`
  beside the people, so that every city can use them.
- **Life at the two Awakenings and in the Second Age.** The cliff of Cuiviénen is 1.55 times as high as before; the mountains
  behind it stay low enough for Menelmacar to rise over them. The book does not say how Oromë looked, only that Nahar was with him.
  Armenelos shows the city of the good years, with the prayer of spring on the Meneltarma and the eagles of the King's tower, so its Temple still stands apart.
  Annatar teaches openly in the court of the Mírdain, where the book gives no place. Markets, carts and clothes are ours in all of them.
- **Moments of the story in the Third Age models.** One model shows scenes that lie days or years apart: Bilbo's party and Gandalf's cart in
  Hobbiton, the Council and the Ford at Rivendell, the Doors, the Chamber of Mazarbul and the Bridge in Moria. So the Company stands in several
  places at once, and each view names its chapter. Seats at the Council, the tables of the party and the order of the riders are ours.
  The Party Field is levelled below the Hill, because the tables would not stand on its slope. The figures live in `tools/cities/folk.py`.
- **Hosts in arms.** `tools/cities/war.py` holds Orcs, spearmen, ladders, rams, Trolls and the winged beasts. Over ten thousand Orcs stand before
  Helm's Deep, as many as the book gives; a far one costs 36 triangles, and the copy for phones keeps every third. The battle was fought by night, and the
  caption says that we show it by day. At the Black Gate the parley, the rings on the hills, the Nazgûl and the Eagles are shown together. At Osgiliath the
  four on the bridge (June 3018) and the crossing (March 3019) are nine months apart. Orders of battle, boats and places by the fires are ours.
- **Furniture of the Elvenking's halls** was twice too large for its users; it is now drawn at 0.56 to 0.62 of the old size.
- **Windows inside `grown`.** Their shape is counted in the UV and the marks, so like leaves they are left alone when a part is
  enlarged; before, the opening shrank inside its frame. Models built earlier with `grown` get this with their next build.
- **Downs worn by streams.** The plains used to be shaded by plain noise and looked like crumpled cloth up close. `tools/bake-downs.py`
  wears one seamless tile with the same river model as the mountains; the shader lays it twice, bent and turned, so that the repeat
  is not seen. It gives slopes and streambeds, trees follow the beds, and Gorgoroth gets ravines instead of cracks. The tile
  (330 KB) replaces six noise lookups with two, so a frame costs the same. These hills are ours and carry no names.
  Emyn Muil has a height tile of its own (`muil`), low and bare, without snow.
- **Strongholds of the First Age are larger than any later one.** The owner asked for it, and the books compare
  Gondolin with Tirion itself (chapter 15) and give the strongholds of Morgoth years of delving. Minas Tirith stays at the measure of its book, 800 m across.
  Gondolin now covers a hill of 2.2 by 1.5 km, the gate of Angband grew 1.7 times and has a citadel of three walls over it, Utumno grew
  1.55 times and has towers and barracks round its shaft, Menegroth and Nargothrond 1.8 times with tiers of galleries in the rock,
  Tirion and Alqualondë are at 2.1 and 2.0 times their first plans. Houses, trees and tables grow less or not at all and people keep
  their height, so there are more of them. Citadel, towers, galleries, lesser doors and all sizes are ours, and the captions say so.
- **Fire, smoke and water inside `grown`.** Flames and smoke grow with the part that carries them. Water is sounded over the
  enlarged ground; before, a river built inside read the depth in the wrong place and showed its bed instead of its colour.

- **Beleriand atlas detail (2026-12-28).** Based on the geography and events in _The Silmarillion_,
  especially chapters 13–14 and 18–23, and _Unfinished Tales_, “Of Tuor and His Coming to Gondolin”:
  Mithrim has an east–west lake and a mountain divide from Dor-lómin; the Pools of Ivrin feed Narog;
  Rivil meets Sirion at the Fen of Serech; Ginglith joins Narog from the west, above the west-bank
  Nargothrond, with Ringwil coming out of the wooded High Faroth immediately north of the city.
  The six tributaries of Gelion are distinguished and Adurant divides around Tol Galen.
  The Falas rivers are Brithon and Nenning, and Barad Nimras watches the cape between their havens.
  Nan-tathren has willow groves and eastern Dorthonion includes its mountain lake of Aeluin.
  Text references cross-checked against the chapter citations in
  [Mithrim](https://tolkiengateway.net/wiki/Mithrim),
  [Ivrin](https://tolkiengateway.net/wiki/Pools_of_Ivrin),
  [Rivil](https://tolkiengateway.net/wiki/Rivil),
  [Narog](https://tolkiengateway.net/wiki/Narog),
  [Ginglith](https://tolkiengateway.net/wiki/Ginglith),
  [Ossiriand](https://tolkiengateway.net/wiki/Ossiriand),
  [Adurant](https://tolkiengateway.net/wiki/Adurant) and
  [Tarn Aeluin](https://tolkiengateway.net/wiki/Tarn_Aeluin).
  The exact shorelines, lake sizes and water heights, river bends, forest boundaries and placement of
  minor features remain interpretive and are original drawings. As with the atlas's other inland
  waters, lake masks are not a physically accurate elevation model.
  The two relief programs now use the actual date of the resting map for the burning of Ard-galen
  in FA 455 and the green mound after FA 472; the War of Wrath transition uses its pre-flood
  surface. See _The Silmarillion_ chapters 18 and 20. The name Taur-nu-Fuin replaces Dorthonion on
  the atlas after FA 455; its pine groves darken into a forest of dread while still representing the geographical woodland.

- **Map legend layout.** Opening or closing the native details control changes the space available
  to the atlas labels even when the map itself has not moved. Re-run the same collision layout after
  its toggle event, rather than allowing the enlarged legend to obscure the western settlements.

## Númenor: waters, northern peak and central ridges (28 December 2026)

The island geography is an original schematic reconstruction, not a traced map. We retain the
existing outline and its scale but make local relationships described in **Unfinished Tales** more
legible:

- Part II, chapter 1, _A Description of the Island of Númenor_: Nísinen is a narrow inland lake
  through which the lower Nunduinë flows before reaching Eldalondë. Nísimaldar borders the haven.
  Its exact outline, coordinates and the distribution of the scented trees are interpretive.
- The Meneltarma has five grassy roots, the Tarmasundar, and Noirinan, the valley of the royal
  tombs, opens south between the two southern roots. The Siril begins there. The relief is
  therefore rebuilt with five lower branches and a valley; no height is asserted as canonical.
- Sorontil rises near the northern cape in rocky Forostar, where eagles lived. Meneldur's
  observatory was in the vicinity, but its exact site is unknown (also Part II, chapter 2,
  _Aldarion and Erendis: The Mariner's Wife_). The new mountain and woodland are approximate.
- The main road passes Andúnië, Ondosto in southern Forostar, Meneltarma, Armenelos and Rómenna
  in that order. The minor road network, exact curves and settlement coordinates remain conjectural.
  The road is absent before the assumed first settlement in S.A. 32.
- Part II, chapter 2: Tol Uinen is a small detached island within the Bay of Rómenna and not a
  peninsula. Aldarion later raised the light-tower Calmindon there. Its exact position and shape
  are unknown; the place description distinguishes the island from the later tower, and does
  not invent a date for the original islet.
- The geographic features end in S.A. 3319, with the island destroyed in the Downfall
  (_The Silmarillion_, _Akallabêth_). We do not depict a surviving island of Meneltarma as fact.

The material changes require regenerating both Númenor height tiles from tools/bake-terrain.py.

- **Ivrin and Tol Galen follow the story, not just the outline.** Adurant's two arms must follow
  the fixed centreline at both shared junctions, since even a slight meander can disconnect the
  island's enclosing river. Ivrin's wooded hollow is visible before FA 495; when Glaurung defiles
  the pools (_Unfinished Tales_, Part I, “Of Tuor and His Coming to Gondolin”), the relief suppresses
  the grove and shades the same schematic basin as mud and reedy mire. The height-field outline
  remains shared across this age; the changed water condition is a visual interpretation.

- **Rivers of Eriador (2026-12-28).** From _The Fellowship of the Ring_ I.12 and II.1, and
  _Unfinished Tales_ Part II.4, appendix D (“The Port of Lond Daer”), the Last Bridge is on
  Mitheithel between Amon Sûl and Imladris; the road later crosses the Bruinen before Imladris.
  Mitheithel rises in the Ettenmoors, meets the Bruinen and then the Glanduin just north-east of
  Tharbad. We name the downstream watercourse Gwathló after the latter junction, following the
  account in _Unfinished Tales_, despite less precise use of the name in the narrative and
  Appendix A. Glanduin leaves the western slopes south of Moria and spreads into the fenland
  Nîn-in-Eilph; the new banks and reedbeds are original and approximate. Cross-checked the citations
  in [Hoarwell](https://tolkiengateway.net/wiki/Hoarwell),
  [Last Bridge](https://tolkiengateway.net/wiki/Last_Bridge),
  [Bruinen](https://tolkiengateway.net/wiki/Bruinen),
  [Glanduin](https://tolkiengateway.net/wiki/Glanduin),
  [Swanfleet](https://tolkiengateway.net/wiki/Swanfleet) and
  [Gwathló](https://tolkiengateway.net/wiki/Gwathl%C3%B3).
  The east road, river junctions and Tharbad pin share the same coordinates.

## Northern kingdoms of the Dúnedain

The atlas now has political overlays for the unified northern kingdom (SA 3320 through TA 860), Arthedain, Cardolan and Rhudaur (from the division in TA 861), and Angmar (approximately TA 1300 through its fall in TA 1975). The annual timeline shows the successor realms until their effective defeat (Cardolan and Rhudaur through TA 1409; Arthedain through TA 1974); this is the end of their independent polities, not a claim that their lands became uninhabited immediately. After Amon Sûl falls, the atlas does not assign all the former lands of Cardolan or Rhudaur to Angmar: occupation and surviving inhabitants fluctuated. Arnor returns as a broad northern region in FO 1, representing restoration under Elessar rather than a surveyed boundary in the coronation year TA 3019.

The original SVG outlines use the atlas's own Lhûn, Brandywine, East Road, Coast of Minhiriath and Greyflood geometry, with shared edges for the divided realms and an approximate disputed Amon Sûl / Weather Hills line. The northeastern limits remain approximate; the shared Cardolan/Rhudaur edge now follows the reconstructed Mitheithel from the Last Bridge, and the eastern edge follows Bruinen, enclosing the Angle while leaving Imladris and the Grey Havens outside. Angmar extends across the northern mountains without a claim to exact extent. No Tolkien, Fonstad or third-party map or artwork was copied. The generic dashed realm style communicates political areas, and the six new location pages explicitly describe the conjectural boundaries and dates.

Source basis: _The Lord of the Rings_, Appendix A, I (iii), "Eriador, Arnor, and the Heirs of Isildur"; Appendix A, I (iv), "Gondor"; Appendix B, TA 861, c. 1300, 1409, 1636, 1974–1975 and fourth-age chronology. For the Barrow-downs and Bree-region history see _The Fellowship of the Ring_, I.8, I.11 and I.12. Geographic and chronological cross-checks (secondary references, not geometry): [Arnor](https://tolkiengateway.net/wiki/Arnor), [Arthedain](https://tolkiengateway.net/wiki/Arthedain), [Cardolan](https://tolkiengateway.net/wiki/Cardolan), [Rhudaur](https://tolkiengateway.net/wiki/Rhudaur), [Angmar](https://tolkiengateway.net/wiki/Angmar), [Carn Dûm](https://tolkiengateway.net/wiki/Carn_D%C3%BBm), [Hoarwell](https://tolkiengateway.net/wiki/Hoarwell), [Last Bridge](https://tolkiengateway.net/wiki/Last_Bridge). No terrain or model assets changed in this political overlay pass.

## Tol Sirion model (2026-12-28)

The original watchtower of Minas Tirith on Tol Sirion is shown before Sauron
took it. _The Silmarillion_, chapters 14, 18 and 19, places it on the river
island in a steep pine-clad vale and describes its capture and the bridge
visited by Lúthien. The narrow road on the west bank is an additional
geographical detail from _The Children of Húrin_, “The Battle of Unnumbered
Tears.” [Tol Sirion](https://www.encyclopedia-of-arda.com/t/tolsirion.html),
[Minas Tirith](<https://tolkiengateway.net/wiki/Minas_Tirith_(Beleriand)>), and
[the Pass of Sirion](https://tolkiengateway.net/wiki/Pass_of_Sirion) provide
cross-references to these passages. No illustration or map was traced.

The modest oblong island splits the river into two courses, with one dominant
tower and a low defensive ward. The size, materials, bridge position and
architectural plan, including all its outbuildings, are artistic estimates.
The four stops and place note mark them as such. The model uses the shared
procedural city kit, baked ambient occlusion, mesh compression and generated
poster, without downloading third-party geometry or adding dependencies.

- **Dimrill Dale hydrology (2026-12-28).** The old atlas omitted Mirrormere and placed the
  start of the Silverlode high in the Misty Mountains. The lake now sits below the Great Gates,
  with its narrow northern tip receiving the Dimrill Stair torrent. The Silverlode rises
  separately south of the lake; the Nimrodel still flows in from the western foothills and
  joins it near Lothlórien. The pass of the Redhorn, the stair, the lake and the source have
  linked place pages and the reconstructed pass route is dated by the existing Moria convention.
  The three peaks have distinct labels, with Caradhras north and Celebdil south. Based on
  _The Fellowship of the Ring_, Book II, chapters 3, 4 and 6; chapter references cross-checked in
  [Dimrill Dale](https://tolkiengateway.net/wiki/Dimrill_Dale),
  [Mirrormere](https://tolkiengateway.net/wiki/Mirrormere),
  [Dimrill Stair](https://tolkiengateway.net/wiki/Dimrill_Stair),
  [Celebrant](https://tolkiengateway.net/wiki/Celebrant) and
  [Nimrodel](https://tolkiengateway.net/wiki/Nimrodel_%28river%29).
  Lake and stream widths are interpretive and exaggerated at atlas scale to remain legible.
  The rebuilt Misty Mountains height tile includes the new water mask and valleys.
  The existing Moria model also now has a separate natural source, deliberately below the
  level of Mirrormere, and a continuous descending stream in its channel. Its outline, sizes and
  stone lip are artistic reconstruction. A separate camera stop makes the spring visible without
  adding a new mesh loader or shader. The closed oval water surface ends at the spillway; the
  adjacent ground and stones use existing WHOLE marks so phone mesh simplification cannot flatten
  the source.

- **One Ring inscription texture.** Compose the hundreds of red glyph strokes into one transparent
  mask first, then blur that entire mask once onto the emissive texture. The sharp gold strokes
  are still drawn on top with the same seed, shape and texture resolution. Applying a canvas blur
  to each stroke made the inspection and accessibility scan of the ring especially slow in a
  software renderer; this retains the same original decorative script without the repeated filter
  passes.

- **The island of Tol Sirion on the timeline.** The map names it Tol-in-Gaurhoth only during
  Sauron's occupation, approximately FA 457–464, then returns to Tol Sirion in the year of its
  liberation (FA 465). The published _Silmarillion_ chapters 18–19 place the capture after the
  Dagor Bragollach; dates are conventions, since the earlier annalistic versions vary. The
  location's 3D view remains explicitly a reconstruction of Finrod's original watchtower,
  not a model of the fortress during Sauron's occupation or a claim about its later state.

- **Surviving islands of Beleriand.** The original atlas already drew the three remnants after
  FA 587. They now have separate, linked location pages: Himling, Tol Fuin and Tol Morwen.
  The introduction to _Unfinished Tales_ explains the first two in relation to Himring and
  Dorthonion, while _The Silmarillion_ chapter 21 gives the survival of Morwen's memorial.
  The exact island shores, especially the uncharted Tol Morwen position, remain conjectural;
  no claim is made that structures of the old fortress survived.

## Himring model (2026-12-28)

The stronghold of Maedhros is represented on a broad, flat, treeless hill,
surrounded by lesser hills with open foothills east and north. The shape and
regional relationship come from _The Silmarillion_, chapter 14; the fortress
survives the Dagor Bragollach (chapter 18), and the model represents its
First Age appearance before that battle (not the later island of Himling).
See the chapter references collected in
[Himring](https://tolkiengateway.net/wiki/Himring),
[the Pass of Aglon](https://tolkiengateway.net/wiki/Pass_of_Aglon), and
[Maglor's Gap](https://tolkiengateway.net/wiki/Maglor%27s_Gap).
The defeat in chapter 20 supplies the subsequent historical context.
No illustration or game model was copied.

The broad summit, conspicuous angular curtain, compact towers, great hall
and guard quarters are original interpretations. The wall layout, local hill
heights and distances, road, roofs and well are not given in the books. The
local mesh does not purport to depict the distant Aglon pass or Maglor's
Gap itself. The four stops mark the artistic choices. It uses the shared
procedural geometry, compressed mesh, baked AO and its own generated poster.

## Southern Gondor: named drainage and the Grey Company's crossings

The old `gondor-rivers` feature was five disconnected, unnamed symbolic paths. Nine original named SVG courses now differentiate Lefnui, the linked Morthond–Ringló–Ciril basin, Gilrain–Serni and all five rivers of Lebennin, including Celos, Sirith and Erui. The Ciril meets Ringló before Ringló enters Morthond; Morthond reaches Cobas Haven north of the Dol Amroth promontory. Celos enters Sirith from the **west** (the large-scale map and Tolkien's later geographic description, correcting the smaller-scale map). Serni retains its own name downstream of the Gilrain junction, following Tolkien's later account instead of the small-scale map's label. Sirith and Erui use the existing Anduin centerline at Pelargir and upstream respectively. Lefnui stays west of Pinnath Gelin. Every shared junction is a literal common coordinate rather than a visually near miss. The rendered channels of receiving rivers keep the source centerline so the optional decorative SVG meander does not disconnect small tributaries.

The eastern road toward Osgiliath and the main Anduin/Pelargir coordinates are unchanged. The former straight-through generic road over the southern fiefs is replaced with the route Erech → Ciril/Calembel → Ringló/Ethring → Gilrain/Serni/Linhir → Pelargir, with a schematic branch toward Dol Amroth. The precise paths, river meanders and positions of crossings are editorial estimates within the project's existing projection, not surveyed measurements or traced Tolkien/Fonstad/third-party maps. The source of Ciril is shown as a minor isolated summit, the Green Hills (Pinnath Gelin) lie east of Lefnui and west of Morthond, and a modest coastal ridge shapes the Belfalas promontory. These ridges prevent the expanded tile from flattening the documented hilly regions; their heights and individual peaks are not canon. The Gondor relief tile now extends south to y=1352 (808 + 544), keeping those junctions and the coast within the baked region. Detail and overview dimensions match the same bounds.

The six new places describe their source chronology. Erech is represented from Gondor's founding; Calembel, Ethring and Linhir use the beginning of the Third Age as an explicit provisional display date, not a foundation date. Edhellond is displayed as a historical site from SA 1 (alternative late First Age/early Second Age origins), not an occupied port after TA 1981. The name Dol Amroth is displayed from TA 1981, acknowledging that the stronghold and its ruling family predated the name.

Source basis: _The Return of the King_, V.2 “The Passing of the Grey Company,” V.4 “The Siege of Gondor,” V.9 “The Last Debate,” Appendix A (I.iv) and Appendix B (TA 1981 and 8–13 March 3019), and geographic relationships described in the accompanying maps; _Unfinished Tales_, II.4, “The History of Galadriel and Celeborn” (Amroth and Nimrodel), and the index entries Gilrain and Serni; Tolkien's later “The Rivers and Beacon-hills of Gondor” (Vinyar Tengwar 42) for the river nomenclature. Secondary cross-checks (no geometry copied): [Morthond](https://tolkiengateway.net/wiki/Morthond), [Ringló](https://tolkiengateway.net/wiki/Ringl%C3%B3), [Ciril](https://tolkiengateway.net/wiki/Ciril), [Cobas Haven](https://tolkiengateway.net/wiki/Cobas_Haven), [Gilrain](https://tolkiengateway.net/wiki/Gilrain), [Serni](https://tolkiengateway.net/wiki/Serni), [Celos](https://tolkiengateway.net/wiki/Celos), [Sirith](https://tolkiengateway.net/wiki/Sirith), [Erui](https://tolkiengateway.net/wiki/Erui), [Rivers of Gondor](https://tolkiengateway.net/wiki/Rivers_of_Gondor), [Erech](https://tolkiengateway.net/wiki/Erech), [Calembel](https://tolkiengateway.net/wiki/Calembel), [Ethring](https://tolkiengateway.net/wiki/Ethring), [Linhir](https://tolkiengateway.net/wiki/Linhir), [Edhellond](https://tolkiengateway.net/wiki/Edhellond), [Dol Amroth](https://tolkiengateway.net/wiki/Dol_Amroth), [Pinnath Gelin](https://tolkiengateway.net/wiki/Pinnath_Gelin), [Belfalas](https://tolkiengateway.net/wiki/Belfalas), [Dor-en-Ernil](https://tolkiengateway.net/wiki/Dor-en-Ernil).

- **Ring texture measurement.** In one isolated software Canvas2D benchmark at 4096×512, building and reading back the same inscription texture went from 18,331 ms to 84 ms. The glyph positions and sharp strokes are unchanged, with a slightly different blended halo. This is a measurement of one texture operation, not the whole page or an actual phone.

- **Nen Hithoel and the Rauros reach (2026-12-28).** Restore the approximately 2:1
  north–south lake, its upstream gorge at Argonath and its two southern arms around
  Tol Brandir. The original even-odd outline keeps the island land and the banks dry.
  The Anduin has separate upstream and downstream reaches, with its inlet and outlet
  clipped at the lake boundary. Bank width is continuous across the lake; downstream
  tributary junctions remain in their original places. Split the Emyn Muil spine into
  two shores and give the island its own summit. The close-zoom SVG fallback now scales
  engraved strokes and hides the broad continental ripples that obscured small waters.
  Rebuild the muil height tiles (the
  Gondor tile starts below the modified lake outline, and its lower river remains
  unchanged). The atlas's geography is interpretive, not a traced map or a hydraulic
  simulation of the waterfall's elevation. Eight source-backed linked place entries
  and a new Breaking of the Fellowship event make the region navigable. Boromir's
  death now points to Amon Hen rather than Osgiliath. The sources are _The Fellowship
  of the Ring_, Book II chapters 9–10, _The Two Towers_, Book III chapter 1 and Book
  IV chapter 1, and Appendices A–B. Cross-checked chapter references:
  [Nen Hithoel](https://tolkiengateway.net/wiki/Nen_Hithoel),
  [Argonath](https://tolkiengateway.net/wiki/Argonath),
  [Emyn Muil](https://tolkiengateway.net/wiki/Emyn_Muil),
  [Amon Hen](https://tolkiengateway.net/wiki/Amon_Hen),
  [Amon Lhaw](https://tolkiengateway.net/wiki/Amon_Lhaw),
  [Tol Brandir](https://tolkiengateway.net/wiki/Tol_Brandir),
  [Parth Galen](https://tolkiengateway.net/wiki/Parth_Galen),
  [Rauros](https://tolkiengateway.net/wiki/Rauros).

## Vinyamar model (2026-12-28)

The model represents Vinyamar around the arrival of Tuor (FA 495), after
Turgon led his people away around FA 116. The account in _Unfinished Tales_,
Part I, “Of Tuor and His Coming to Gondolin” describes the high sea-facing
terraces beneath Mount Taras, the intact but deserted shingled hall covered
in grey-green plants, broad steps to its west door, its pillared aisles and
eastern stone high seat. Turgon's abandoned arms include a silver-coloured
hauberk, a helm and sword, and a long blue shield with a white wing. Seven
swans guide Tuor to the hall, and the north stair leads to the shore where
Ulmo appears to him. _The Silmarillion_ chapters 15 and 23 supply the history
of Turgon's dwelling and Tuor's journey. Cross-references:
[Vinyamar](https://tolkiengateway.net/wiki/Vinyamar),
[Taras](https://tolkiengateway.net/wiki/Taras),
[Of Tuor and His Coming to Gondolin](https://tolkiengateway.net/wiki/Of_Tuor_and_his_Coming_to_Gondolin)
and [Heraldry](https://tolkiengateway.net/wiki/Heraldry#Unfinished_Tales).
The hall is not represented as destroyed; the atlas retains its marker through
its last narrated appearance (FA 495), not just the end of habitation.

The exact plan, height and measurements of the mountain, terraces, hall and
seawall, materials, design of the arms, and other ornaments are original
interpretations, not copied from book illustrations or adaptations. A
separate full-scale roofless interior makes the pillared hall and the four
arms inspectable. No scene depicts the appearance of Ulmo. The asset uses
the existing geometry, compression, baked AO and poster pipeline.

- **Argonath model (2026-12-28).** The northern gorge of Nen Hithoel has an original
  3D scene, rather than a copy of a film or illustration. _The Fellowship of the Ring_,
  Book II, chapter 9 describes two weathered kings (Isildur and Anárion) facing north on
  pedestals in the river, both with raised left palms, right-hand axes, crowned helms
  and stern faces; the chasm beyond bends west and opens onto a lake between wooded
  slopes and bare grey summits. Cross-checked the source references in
  [Tolkien Gateway](https://tolkiengateway.net/wiki/Argonath) and
  [The Encyclopedia of Arda](https://www.encyclopedia-of-arda.com/a/argonath.php);
  Appendix A (I, iv) identifies Rómendacil II as the builder.
  The separate 58 and 60 m figure heights, their placement and exact carving are
  interpretive. The helmets, crowns, faces, joined hands, drapery and patina are
  original procedural meshes. The three small river boats supply scale. The
  northern lake opening is a local scene, not the whole twenty-mile lake in
  miniature. Five views (gateway, two statues, canyon and lake shore) keep the
  important features readable; the model uses the existing engine, material
  and foliage system with no new dependencies. The single lightweight model is
  shared by desktop and phone, with a separate portrait render of the opening
  poster so neither king is cropped out. The distant canopy sprites each have a
  lightweight trunk rooted on the triangulated terrain.

- **Historical cinema is a temporary atlas view, not a replacement for the archive.** Epoch
  buttons can open an in-app film-like sequence; reduced-motion and exact-year lookup retain
  immediate map navigation. Pause, skip, Escape, keyboard focus and scroll restoration return
  to the selected atlas date. The event date is distinct from the destination date. Reverse
  travel compares archival before/after landscapes through a veil instead of replaying physical
  destruction backwards. Long jumps keep the first and last chapter and favor major geographic changes.
- **Scale and perspective.** Regional cinematic shots can use a perspective lens and atmospheric
  horizon before returning to the orthographic atlas or the schematic globe. The terrain, ocean
  and original place coordinates remain the same geography. The distances, waves, fractures, tower
  dimensions, camera, and timing in the films are original artistic interpretations, not measured
  historical dimensions. The Downfall follows the drowning and changing world in _Akallabêth_;
  the War of Wrath and the surviving islands follow _The Silmarillion_; the Dark Tower's original
  basalt miniature and collapsing masonry follow _The Return of the King_, VI.3, without film
  imagery. Meneltarma is not depicted as an erupting volcano.
- **Cinematic performance.** First-scene terrain is prioritized; optional fine scenery and later
  landscapes are staged independently and discarded when superseded. Motion-only resolution
  budgeting leaves the resting atlas crisp. Software-browser timing is useful for regressions,
  but is not a measurement of physical-phone performance.
- **Planar resting terrain (2026-12-30).** For a level, settled atlas after the Years of the
  Trees, the orthographic projection sees XY only; depth cannot affect the visible ground
  because no 3D monuments or plumes are submitted. Reuse its existing per-fragment relief
  material and world coordinates on a two-triangle plane instead of evaluating the elevation
  at thousands of vertices. Preserve the displaced grid for the early eras, archival tilts,
  free exploration and historical scenes; the SVG overlay and engraving fallback are unchanged.
- **Due-frame ambient scheduling (2026-12-30).** Settled terrain still paints animated water
  and clouds on a 65 ms cadence, but waits for the next due paint rather than polling every
  display RAF. Explicit camera, texture, theme and viewport invalidations preempt that wait
  and coalesce into the next RAF even when ambient motion is off. Cinematic playback retains
  its continuous frame loop. Hidden, engraved, replaced and disposed views cancel both handles.
