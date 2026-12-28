# Roadmap

Each milestone ends with a working deploy.

- [x] **M0 — Skeleton.** Angular 22, `@vadem/ui`, parchment / night-ink themes, EB Garamond,
      routes with placeholder pages, lint, unit and e2e (axe) tests, GitHub repo, Vercel.
- [x] **D — Design direction.** Three static mockups (main screen + Aragorn page, light and
      dark) in the Gondor scribes' archive style; the chosen one becomes the spec for M1–M5.
- [x] **M1 — Map engine.** Inline SVG layers (land, rivers, mountains, borders, places, labels) in
      a ~2000×1400 coordinate system, pan/zoom with `d3-zoom`, time slider snapping to eras with
      years inside, objects fading by their `[from, to]` interval, coastline layer per geological
      period, map state in the URL (`?t=TA-3019&place=…`). Placeholder contours.
- [x] **M2 — Data.** Typed TS entities (era, event, place, battle, figure, artifact) linked by
      slug, `[[slug]]` links in texts, date model `{ era, year }`, names dictionary `names.ts`,
      integrity test. Third Age content: 8 battles, 27 figures, 10 artifacts.
- [x] **M3 — Pages.** Figure, artifact, place and era pages; lists with filters; place side panel
      on the map (bottom sheet on mobile); "show on map".
- [x] **M4 — Battles.** Tactical maps for the 8 battles, 3–6 phases each, CSS transitions,
      keyboard and swipe, autoplay, reduced motion.
- [x] **M5 — Finish.** Archive ornaments, seven woodcut SVG plates, original atlas contours,
      and placeholder page removal.
- [ ] **M6 — Detailed world atlas and Second Age.** Build out the western world first, then
      complete the continental geography and the Second Age archive.
- [x] **M7 — First Age.** Plan: https://claude.ai/artifact/U27tT1CtLrS7q67iRn6KrW
  - [x] Places of Beleriand on the map with pages, key events of the era.
  - [x] Lighter city models for phones.
  - [x] Flight from the map into a 3D city.
  - [x] Elvish and Arnorian building styles for Rivendell, the Grey Havens, Lórien and Fornost.
  - [x] 3D model of Gondolin.
  - [x] 3D models of Menegroth, Nargothrond and Angband.
  - [x] 3D models of Tirion, Alqualondë and Armenelos, map pages of the first two.
  - [x] Figures (14) and artifacts (7) of the First Age, 3D models of the Silmarils and Gurthang.
  - [x] Tactical maps of the great battles of Beleriand.
- [x] **M8+ — Other eras**
  - [x] Lamps and Trees: Almaren, the two Lamps, Utumno, Cuiviénen, 12 events.
  - [x] Fourth Age: Aglarond, Emyn Arnen, the Tower Hills, 10 events.
  - [x] Places of Aman and Númenor, Near Harad, Khand, the Poros and the Sea of Rhûn.
- [x] **M9 — An outline of its own for every city**: no two models share a ring wall round one tower.
  - [x] Fornost, Armenelos, Dale.
  - [x] Gondolin, Tirion, Umbar, Osgiliath.
  - [x] Minas Morgul, Dol Guldur, Barad-dûr.
  - [x] Bree, Edoras, Esgaroth.
- [x] **M10 — Realism of the city models**
  - [x] Shared rock, turf, fields, stone, sky with clouds and stars.
  - [x] Trees with a natural shape.
  - [x] Water with depth, shores and foam; falls with drops.
  - [x] Gondolin rebuilt after the references of the owner, then widened after the books and the early tale.
  - [x] Every other city checked against the books and Tolkien's notes, widened and detailed where it falls short.
        Done: Moria (the lake before the doors, a new great hall, Dimrill Dale with the Mirrormere and the Great Gates),
        Helm's Deep (a new Hornburg, the dike, the rear gate, a hall of Aglarond), Minas Tirith (the Pelennor, the Rammas
        Echor, the Harlond, Rath Dinen, the Houses of Healing), Hobbiton (Bagshot Row, Bywater with its pool and the Green
        Dragon), Edoras (more houses, paddocks, Meduseld from within),
        Erebor (the hidden door, Ravenhill), Grey Havens (the southern haven, the White Towers), Minas Morgul (the
        Cross-roads, the Tower of Cirith Ungol), Barad-dur (Orodruin and the Sammath Naur), Isengard (the wasted valley,
        the pillar of the White Hand), Fornost (Deadmen's Dike), Pelargir (the Sirith, the black fleet), Esgaroth (the
        cape and the mouth of the Forest River).
        Lorien (Cerin Amroth), Rivendell (the Ford of Bruinen), Bree (the common room of the Pony), Dol Guldur (the
        pits) and Armenelos (the Temple). Read again and left as they are: Dale, Osgiliath, Umbar, Menegroth,
        Nargothrond, Angband, Tirion, Alqualonde.
  - [x] People, guards and feasts in the cities of the First Age; Angband, Tirion and Alqualondë half as large again.
  - [x] First Age strongholds larger than any later one (2026-12-26): Gondolin, Angband, Utumno, Menegroth, Nargothrond, Tirion and Alqualondë.
  - [x] The first Elves and Men at the two Awakenings; people, markets, the prayer of spring and the forge of Annatar in the Second Age.
  - [x] The story in six places of the Third Age: Hobbiton, Rivendell, Moria, Lothlórien, Edoras, the Grey Havens.
  - [x] Seven more: the siege of Helm's Deep, the host at the Black Gate, the Prancing Pony, Dale, Osgiliath, the Elvenking's halls, the Crack of Doom.
  - [x] People in Pelargir, with the Dead crossing to the black ships, in Umbar and in Fornost.

- [x] **M11 — Global round of improvements.** Plan: https://claude.ai/artifact/313AKwd8os5ixCXoXcZJKW
  - [x] Names of the elder West on the map
  - [x] Even spacing of the sections on every page
  - [x] Painted ground under the 16 tactical maps
  - [x] Twenty more artifacts in 3D, so all 23 have a model
  - [x] Cities of the Second Age in 3D: Ost-in-Edhil, Annúminas, Rómenna, Andúnië
  - [x] Audit of all pages (2026-12-23) and its fixes, Osgiliath and the ships of Umbar rebuilt
  - [x] Orodruin, the Black Gate, Weathertop and the halls of the Elvenking in 3D
  - [x] Cuiviénen and Hildórien, where Elves and Men awoke: map, event, pages and 3D
  - [x] Weight and speed at phone size, documentation
  - [x] Trees with leaves, long grass, fire and smoke in every model; swells and thickets on the plains of the map
  - [x] Audit against the text and well-known illustrations (2026-12-26): Isengard, Minas Tirith, Helm's Deep, the Black Gate, Angband and Erebor rebuilt to a larger scale
  - [x] Second part of that audit (2026-12-26): Barad-dûr, Osgiliath, the Grey Havens, Edoras, Nargothrond, the Great Gates of Moria, Rómenna and Dale enlarged or filled in
  - [x] Years of the Lamps and the Trees (2026-12-26): models of Utumno, Illuin, Ormal, Almaren, Valmar, Taniquetil and Formenos; woods, rivers, the Iron Mountains and the blight of Utumno on the map; seven more events
  - [x] Downs and streambeds under the plains, stands in the forests and shoals in the rivers of the map (2026-12-26)

## M12 — Realism and atlas exploration (2026-12-28)

- [x] Search across original, Ukrainian and alternative place names and a mobile-friendly
      location catalog with a lazy-loaded 3D poster gallery; jump to a valid historical date
      and keep shareable URL state.
- [x] Flagship realism pass: Minas Tirith, Gondolin and Rivendell rebuilt with more coherent
      terrain, distinctive quarters and scale cues; shared material weathering and atmosphere.
      Gondolin includes a portrait opening camera.
- [x] Independent cartographic overlay controls, engraved/relief mode, reset and schematic
      reference scale without implying surveyed distances.
- [x] Timeline of dated events with primary-source notes and map links, figure crosslinks,
      source-cited partial genealogies of Finwë, the Half-elven and Númenor/Elendil.
- [x] Date-selected camera states for Fornost, Amon Sûl and Utumno; comparison controls,
      illustrated fallbacks and scale in reconstructed model metres.
- [ ] Add continuous camera-distance model LOD and animated daily life; keep existing
      static city figures and phone meshes as the baseline.
- [ ] Extend date-specific model geometry to cities without both states (for example
      Ost-in-Edhil before and after the sack).
- [ ] Continue regional style and practical-scale improvements across other locations;
      see [realism and reconstruction guidelines](docs/realism-style.md).
- [ ] Validate legibility, memory and FPS on physical low/mid-range phones and desktop GPUs.

## M6 atlas progress

- [x] Original world and regional path layers including a dedicated Beleriand view.
- [x] Date boundaries, reversible events and a combined montage.
- [x] Worker-built terrain, lazy Three.js rendering, SVG interaction and fallback.
- [x] Camera movement, water, clouds, scene lighting, skip and reduced motion.
- [x] Beleriand pilot with Andram and Sirion detail, a local elevation window and
      sea-connected inundation timing. Initial collision avoidance and mobile framing.
- [x] Review other regions at close zoom and compare before/after at fixed landmarks.
- [x] Names of the lands, hills and marshes of Middle-earth, in three steps of zoom.
- [x] Beleriand water and terrain pass: Mithrim, Ivrin, Aeluin, Rivil, Ringwil, named tributaries of Gelion, Tol Galen, seven place pages and the changing surface of Ard-galen (2026-12-28).
- [x] Dimrill Dale and Moria follow-up: four place pages, lake and source hydrology, local routes and labels, updated Misty Mountains tile and Moria spring view (2026-12-28).
- [x] Nen Hithoel: lake and outlet, island, two Edges of Emyn Muil, eight linked pages, Breaking of the Fellowship and Boromir location fix (2026-12-28).
- [x] Argonath: two original stone sculptures, the channel and northern lake slopes in a new 3D scene (2026-12-28).
- [ ] Validate labels on physical devices.
- [ ] Cartographic review against the books, especially the scale of the West, the
      conjectural coastlines and local detail at high zoom.
- [ ] Profile 60 fps on desktop and 30 fps on mobile hardware. Check label collisions.
- [x] Complete the Second Age archive.

## World atlas acceptance criteria

- The map itself must read as a detailed geographical atlas at world, regional and local scales.
  Use https://middle-earth-interactive-map.web.app/ as a reference for cartographic density,
  winding rivers, coast detail, relief and lettering only. Draw all paths independently.
- Show the outline of the world and its continents for each period. Include Aman with Valinor
  west of the Pelóri, the Bay of Eldamar and Tol Eressëa, the Great Sea, Númenor, Beleriand,
  Middle-earth including its eastern and southern reaches, and the other lands described for
  that period. Document gaps in the books and label conjectural reconstructions.
- Check relative positions, distances and directions against book descriptions. Draw peninsulas,
  capes, inlets, islands, drainage basins, lakes, ridges, passes and irregular forest edges.
  A schematic arrangement of markers and repeated terrain symbols is insufficient.
- At closer zoom reveal local names, settlements, roads, tributaries and terrain detail. Verify
  legibility and hit targets on desktop and phone, including areas under the legend and cartouche.
- The First Age needs a dedicated, clearly drawn Beleriand. Show its coastline from the north
  through the Falas to the Bay and Isle of Balar, the Sirion and Gelion basins, Doriath,
  Ossiriand, the northern mountain belts and the land lost in the War of Wrath. Open that era
  focused on Beleriand with the wider world accessible by zooming out.
- Review before and after the drowning of Beleriand and the Downfall of Númenor. Check coast,
  relief, labels, routes and visible places together. Preserve access to the historical West
  through the time scale.

## MVP content (Third Age)

**Battles:** Gladden Fields (TA 2), Fornost (1975), Field of Celebrant (2510), Azanulbizar (2799),
Five Armies (2941), Hornburg (3019), Pelennor Fields (3019), Morannon (3019). Fords of Isen and
Bywater are map markers only.

**Figures:** Frodo, Sam, Merry, Pippin, Bilbo, Gandalf, Aragorn, Boromir, Faramir, Denethor,
Théoden, Éowyn, Éomer, Legolas, Gimli, Gollum, Thorin, Dáin, Bard, Elrond, Galadriel, Saruman,
Sauron, the Witch-king, Isildur, Eärnur, Eorl.

**Artifacts:** the One Ring, Narsil/Andúril, the Orthanc palantír, the Phial of Galadriel, Sting,
the mithril coat, the Horn of Boromir, the Arkenstone, the Elessar, Narya.

## MVP content (Second Age)

**Battles:** Sack of Eregion (SA 1697), Gwathló (1700–1701), Dagorlad (3434), Siege of Barad-dûr
(3434–3441).

**Figures:** Elros, Tar-Aldarion, Gil-galad, Celebrimbor, Círdan, Ar-Pharazôn, Tar-Míriel, Amandil,
Elendil, Anárion.

**Artifacts:** Nenya, Vilya, the Seven Rings, the Nine Rings, Aiglos, the Elendilmir.

**Places:** Ost-in-Edhil, Armenelos, Rómenna, Andúnië, Meneltarma, Pelargir, Umbar, Dagorlad,
Annúminas.
