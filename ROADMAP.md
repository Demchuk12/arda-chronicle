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
- [ ] **M6+ — Other eras**, one at a time: Second Age, First Age, Lamps and Trees, Fourth Age.

## MVP content (Third Age)

**Battles:** Gladden Fields (TA 2), Fornost (1975), Field of Celebrant (2510), Azanulbizar (2799),
Five Armies (2941), Hornburg (3019), Pelennor Fields (3019), Morannon (3019). Fords of Isen and
Bywater are map markers only.

**Figures:** Frodo, Sam, Merry, Pippin, Bilbo, Gandalf, Aragorn, Boromir, Faramir, Denethor,
Théoden, Éowyn, Éomer, Legolas, Gimli, Gollum, Thorin, Dáin, Bard, Elrond, Galadriel, Saruman,
Sauron, the Witch-king, Isildur, Eärnur, Eorl.

**Artifacts:** the One Ring, Narsil/Andúril, the Orthanc palantír, the Phial of Galadriel, Sting,
the mithril coat, the Horn of Boromir, the Arkenstone, the Elessar, Narya.
