# Handoff

State on 2026-12-28. Read `CLAUDE.md` (working agreement, content rules), `ROADMAP.md` (milestones,
content lists) and `DECISIONS.md` (why things are as they are) before changing anything.

## Where things stand

- **Done:** M0 (skeleton, deploy), design round (direction В "atlas" chosen), M1 (map engine),
  M2 (typed data model, names dictionary, Third Age content, integrity test), M3 (figure, artifact,
  place, era, battle pages, filters, place side panel, "show on map"), M4 (interactive tactical SVG
  battle maps for all 8 Third Age battles).
- **M5 to M11:** woodcut plates, the world atlas of all ages, First and Second Age content, 48 places and
  23 artifacts in 3D, painted ground under the 16 tactical maps. ROADMAP.md lists what each milestone holds.
- **Beleriand follow-up (2026-12-28):** three inland waters, the Rivil, Ringwil, six named tributaries of Gelion,
  the divided Adurant, hills, woods, seven place pages, and date-sensitive Ard-galen/Anfauglith. The
  Beleriand height tiles have been regenerated; the maps and positions remain original reconstructions.
  No 3D city meshes have been changed in this pass.
- **Tol Sirion (2026-12-28):** one original First Age watchtower model, four camera stops and a poster.
  The model is the fortress before Sauron took it, with its water, bridge and pine-clad pass.
- **Dimrill Dale follow-up (2026-12-28):** Mirrormere, the Redhorn Pass, the Dimrill Stair and
  the separate Silverlode spring have linked pages and atlas geometry. The Misty Mountains tile
  and Moria model reflect the separate spring; the viewer has a new close stop at its stone lip.
- **Himring (2026-12-28):** the broad bare hill and First Age stronghold of Maedhros, with four
  camera stops and a generated poster; the entire architectural plan is interpretive.
- **Nen Hithoel (2026-12-28):** the lake, solid Tol Brandir island, its two river arms, Argonath,
  Amon Hen, Amon Lhaw, Parth Galen and Rauros are now on the atlas with linked pages. The Emyn
  Muil tiles are rebuilt and Boromir's final event is linked to the correct location.
- **Vinyamar (2026-12-28):** sea terraces below Taras, abandoned hall, northern stair, roofless
  interior and arms left for Tuor. The original reconstruction represents the visit around FA 495.
- **Atlas geography (2026-12-28):** First Age passages and slopes east of Himring, Helevorn,
  Sarn Athrad and the Dwarf-road; the remnant islands after the inundation; Arnor and its successor
  kingdoms through the Third Age; the Hoarwell, Bruinen and Greyflood drainage; the nine named
  streams and Grey Company route in southern Gondor. These are original source-based reconstructions.
- **Armenelos (2026-12-28):** the Meneltarma model adds its five roots, separate Siril stream,
  southwestern ascent, Noirinan and rock-cut royal tomb entrances. Both desktop and phone meshes
  were regenerated, preserving the existing approximate scale.
- **Atlas interaction and rendering (2026-12-28):** opening the legend reflows map labels; the
  dated Ivrin waters and Dorthonion forests change with the First Age. The One Ring inscription
  texture composites glyphs before blurring once, rather than filtering a full canvas per glyph.
- **Argonath (2026-12-28):** a new source-backed model of the two stone kings, the northern
  canyon and lake opening, with five views, a baked GLB and poster. It is an original local
  scene; the southern lake is represented on the atlas, not miniaturised in the model.
- **Open:** the speed on a real phone was never measured, only with software rendering. The owner reported
  a slow map once, so compare a resting frame at phone size before adding load.
- **Branches:** `main` deploys to production (https://arda-chronicle.vercel.app), so a merge needs the owner's
  word. Every branch gets a preview (`arda-chronicle-git-<branch>-demchuk12s-projects.vercel.app`). Vercel
  project `prj_VxX6q0xlR5OBqpbaROuwPXu6mP2z`, team `team_1FCcWYyJLZUg7U9Xbz4bc4d8`.
- **Design reference:** mockups of the three directions on a claude.ai canvas,
  https://claude.ai/artifact/HznCj9UQMi6uzL8TkKqFpo — direction В (rows "В · Карта", "В · Арагорн")
  is the spec: letterspaced capitals (`.small-caps`), ruled fact tables, figure/artifact pages put
  text and dated tables beside a route map.

## How the code is laid out

- `src/shared/lib/arda-time/` — `ArdaDate`, `Interval`, `Existence`, `ERAS`, URL form `TA-3019`,
  formatting (`ТЕ 3019`, `рік 3019 Третьої епохи`), scale mapping.
- `src/shared/lib/links/` — `extractSlugLinks` and `parseChronicleText` for `[[slug]]` and
  `[[slug|label]]` prose links. Import both from `@shared/lib`.
- `src/shared/model/` — `Point`, `LabelSide`, `NameEntry`, `BookId`, `BOOK_TITLES`, `SourceRef`,
  `Heraldry`. Import from `@shared/model`.
- `src/shared/config/names.ts` — single canonical dictionary (`NAMES`) for all eras, places,
  battles, events, figures, artifacts, and referenced secondary persons. Import from `@shared/config`.
- `src/entities/` — independent FSD slices (no cross-entity imports):
  - `atlas/` — map types, `existsAt` / `battleShownAt`, `ATLAS_GEOGRAPHY` contours.
  - `era/` — 6 eras (`ERA_ENTRIES`, `eraEntryBySlug`).
  - `place/`, `event/`, `battle/`, `figure/`, `artifact/` — content by age in `config/`, each with a list and
    a `…BySlug` function. Tactical maps of the battles are in `battle/config/*tactical*.ts`.
- `src/widgets/`:
  - `atlas-map/` — Three.js relief and SVG map with d3-zoom, existence fading, legend, place selection.
  - `time-scale/` — "Лік років" scale bar on Vadem `vdSlider`.
  - `chronicle-text/` — resolves `[[slug]]` / `[[slug|label]]` into `<a routerLink>` + original
    name tooltip.
  - `route-map/` — compact SVG inset route map with "Показати на карті →" link.
  - `place-panel/` — side panel (desktop) / bottom sheet (mobile) when a place is selected on the
    atlas.
  - `model-viewer/` — 3D models on artifact and place pages. `lib/open-stage.ts` picks the stage:
    `relic-stage.ts` for an exhibit built in code, `city-stage.ts`
    with `city-material.ts` for a city from `public/models` (`config/cities.ts` holds light, stops and
    captions). Three.js loads only with a model, a city only after a tap on its poster. To add a city: a
    module in `tools/cities/places`, its slug in `config/modelled-places.ts`, an entry in `CITIES`, a poster.
    `foliage.ts` draws the leaves, grass, fire and smoke of all cities; `sprays` in `kit.py` places them.
    `tools/cities/elven.py` and `arnor.py` hold the building parts of those two peoples, `harbour.py` the quays,
    ships and terrace fronts, `ruins.py` broken walls and shells of houses. To add an artifact: a builder in `lib` from `shapes.ts` and `metals.ts`, its line in
    `MODELS` of `relic-stage.ts`, an entry in one of the `config/exhibits-*.ts` files.
  - `battle-map/` — interactive SVG tactical battle map (CSS `transform`/`opacity` transitions by
    stable unit ID, keyboard arrows/Home/End/Space, touch swipe, autoplay, `prefers-reduced-motion`). `tools/battles/ground.mjs` paints
    the ground under it, so run it for a battle whose terrain changed.
- `src/pages/`:
  - `atlas/` — `/` route; composes `buildAtlas()` (original contours + sourced `PLACES` and
    `BATTLES` + `BATTLE_MARKERS`) and opens `ac-place-panel` on `?place=...`.
  - `figures/` (`/postati`, `/postati/:slug`), `artifacts/` (`/artefakty`, `/artefakty/:slug`),
    `places/` (`/mistsia/:slug`), `eras/` (`/epokhy/:slug`), `battles/` (`/bytvy`, `/bytvy/:slug`).
- `src/app/data-integrity.spec.ts` — validates MVP counts, global slug uniqueness, all `[[slug]]`
  and typed references, valid `ArdaDate`s (`parseDate`), ordered `Interval[]`, and tactical unit
  IDs/bounds.
- `src/styles.scss` — `--ac-*` palette pinned onto `--vd-*`, `.small-caps`, and shared `.ac-*`
  editorial primitives (ruled tables, fact lists, filter chips, and page-head flourish).
- `public/heraldry/` — seven original SVG plates selected by `Heraldry.emblem` on figure pages.

## The atlas

`entities/atlas/model/world-history.ts` defines the states of the world and the reversible crossings between them.
`widgets/atlas-map/lib/journey.ts` controls playback, `relief.ts` manages GPU resources, `landscape.ts` holds the
shaders and `terrain.worker.ts` generates fields off the main thread. Labels of `entities/atlas/config` have a `kind`
that says at which zoom they appear.

Realism pass (2026-12-22): shadows and valley shade are baked in `lib/sunlight.ts`, all settlements,
the farms of Rohan and the cutaways of Moria and Erebor are rendered by `tools/render-settlements.py`.
All mountain ranges are cut by simulated rivers (`tools/bake-terrain.py`). Rivers up close are
water of the relief with banks and gravel. The scenes between eras were rebuilt: `atmosphere.ts` (weather and light by phase), `flight.ts` (camera),
`cataclysm.ts` (land and sea), `plumes.ts` (smoke, spray, leaves, lights), `two-trees.ts` and `lamps.ts`.
First Age (2026-12-23): `entities/place/config/beleriand.ts` and `entities/event/config/first-age.ts` hold its
places and events. `pages/atlas/ui/city-flight` shows a 3D city over the map after `AtlasMap.approach()`.

Years of the Lamps and the Trees (2026-12-26): `entities/atlas/config/spring.ts` holds the invented woods and rivers of the Spring
of Arda, `state-dates.ts` the year that stands for each state of the world. `tools/cities/lamps.py` has the parts that the models of both
eras share. A view set far from the city (`after`, `uttermost`, `chamber`) needs a large `radius` on its place, since the camera sees `distance + radius * 6`.

Use https://lotrproject.com/family-tree/ as a secondary reference for relationships between figures. Keep the book
sources and original artwork rules.

## Things that will bite

- UI text is Ukrainian; code, comments, commits and docs are English. Talk to the owner in
  Ukrainian. Commits carry no Claude/AI attribution.
- FSD imports are enforced by ESLint: a layer imports only from layers below, through a slice's
  `index.ts` (`@shared/lib`, not `@shared/lib/arda-time`). Entities cannot import other entities;
  widgets cannot import other widgets.
- Components keep `.ts`, `.html`, `.scss` apart; no `.scss` without styles. Logical CSS properties
  only. Ask before adding a dependency. Missing UI components belong in sibling `vadem-ui-angular`.
- EB Garamond has no Cyrillic small caps: never use `font-variant-caps`; use `.small-caps`.
- Never copy or trace Tolkien's, Fonstad's or the films' maps and art; no film branding; "The Lord
  of the Rings" stays out of the site's name.
- Banned look (no AI slop): shadowed card grids, glow and gradients, photo textures, Cinzel/Trajan,
  gold on black, emoji or generic icons as decor, centered hero with a call to action.
- Every e2e test runs axe in light and dark. Run before every push:
  `npm run lint && npm run format:check && npm test && npm run build && npm run e2e`.

### Númenor geography follow-up

Nísinen, the Nunduinë valley, the five Tarmasundar ridges, Noirinan, Sorontil, Ondosto and Tol Uinen
are represented from the descriptions in _Unfinished Tales_. Exact coordinates and shapes remain
interpretive. The Númenor height tiles are regenerated; the important relationships are covered by
a coast/road regression in e2e/atlas.spec.ts. No new 3D city model was introduced.

### Realism and exploration phase

See [visual realism and historical reconstruction](docs/realism-style.md). The place catalog,
search, era timeline, partial genealogy and map layer controls are linked in the UI.
Every reconstructed city has a camera-centred approximate metric reference, and failed
WebGL leaves an illustration rather than an empty viewer. Three sites already included
separate time states in the GLB: the date now selects a matching opening view for those
states. The additional posters are produced from the selected camera by
`node tools/cities/posters.mjs --view=dike fornost` (likewise `tower weathertop` and
`after utumno`). These are artistic reconstructions, not new historical sources.
