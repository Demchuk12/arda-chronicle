# Handoff

State on 2026-12-22. Read `CLAUDE.md` (working agreement, content rules), `ROADMAP.md` (milestones,
MVP lists) and `DECISIONS.md` (why things are as they are) before changing anything.

## Where things stand

- **Done:** M0 (skeleton, deploy), design round (direction В "atlas" chosen), M1 (map engine),
  M2 (typed data model, names dictionary, Third Age content, integrity test), M3 (figure, artifact,
  place, era, battle pages, filters, place side panel, "show on map"), M4 (interactive tactical SVG
  battle maps for all 8 Third Age battles).
- **M5:** Seven woodcut SVG plates, archive ornament, original atlas contours, and placeholder
  slice removal.
- **Branches:** PR #1 merged M2–M5 into `main`. Vercel deploys `main` to production
  (https://arda-chronicle.vercel.app) and every branch to a preview
  (`arda-chronicle-git-<branch>-demchuk12s-projects.vercel.app`). Vercel project
  `prj_VxX6q0xlR5OBqpbaROuwPXu6mP2z`, team `team_1FCcWYyJLZUg7U9Xbz4bc4d8`.
- **Design reference:** mockups of the three directions on a claude.ai canvas,
  https://claude.ai/artifact/HznCj9UQMi6uzL8TkKqFpo — direction В (rows "В · Карта", "В · Арагорн")
  is the spec: letterspaced capitals (`.small-caps`), ruled fact tables, figure/artifact pages put
  text and dated tables beside a route map.

## How the code is laid out (M1–M5)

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
  - `place/` — 29 Third Age places (`PLACES`, `placeBySlug`) with sourced dates (Bree SA 1, Fornost
    fell TA 1974, etc.).
  - `event/` — 6 Second Age and 11 Third Age events (`EVENTS`, `eventBySlug`).
  - `battle/` — 8 full Third Age battles (`BATTLES`) with 4-phase tactical maps
    (`config/tactical-maps.ts`) + 2 map-only markers (`BATTLE_MARKERS`: Fords of Isen, Bywater).
  - `figure/` — 27 Third Age figures split across `fellowship.ts`, `realms.ts`,
    `elders-and-foes.ts` (`FIGURES`, `figureBySlug`).
  - `artifact/` — 10 Third Age artifacts with owner histories (`ARTIFACTS`, `artifactBySlug`).
- `src/widgets/`:
  - `atlas-map/` — Three.js relief and SVG map with d3-zoom, existence fading, legend, place selection.
  - `time-scale/` — "Лік років" scale bar on Vadem `vdSlider`.
  - `chronicle-text/` — resolves `[[slug]]` / `[[slug|label]]` into `<a routerLink>` + original
    name tooltip.
  - `route-map/` — compact SVG inset route map with "Показати на карті →" link.
  - `place-panel/` — side panel (desktop) / bottom sheet (mobile) when a place is selected on the
    atlas.
  - `model-viewer/` — 3D models on artifact and place pages. `lib/open-stage.ts` picks the stage:
    `relic-stage.ts` for an exhibit built in code (`lib/anduril.ts`, `config/exhibits.ts`), `city-stage.ts`
    with `city-material.ts` for a city from `public/models` (`config/cities.ts` holds light, stops and
    captions). Three.js loads only with a model, a city only after a tap on its poster. To add a city: a
    module in `tools/cities/places`, its slug in `config/modelled-places.ts`, an entry in `CITIES`, a poster.
    `tools/cities/elven.py` and `arnor.py` hold the building parts of those two peoples.
  - `battle-map/` — interactive SVG tactical battle map (CSS `transform`/`opacity` transitions by
    stable unit ID, keyboard arrows/Home/End/Space, touch swipe, autoplay, `prefers-reduced-motion`).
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

## In progress: M6 — Detailed world atlas and Second Age

Local development on `codex/arda-west`. The production branch remains at M5.
`entities/atlas/model/world-history.ts` defines seven states and six reversible crossings.
`widgets/atlas-map/lib/journey.ts` controls playback, `relief.ts` manages GPU resources,
`landscape.ts` holds the shaders and `terrain.worker.ts` generates fields off the main thread.
The Beleriand pilot includes a rolling regional field, flood arrival timing in
`lib/flood.ts`, and SVG label placement in `lib/labels.ts`. Review the Meres and Andram
near (55, 655) at close zoom. Check the island framing on a phone at SA 3300.
The source paths live in the atlas configs including `world.ts`. To review, open `/?t=FA-472`,
compare FA 587/588, SA 3319/3320 and TA 3019/3020, then jump between Lamps and Fourth Age.
Profile on physical mobile and desktop GPUs before signing off performance. The visual
recording uses sampled browser frames and cannot establish real-time frame rates.

Realism pass (2026-12-22): shadows and valley shade are baked in `lib/sunlight.ts`, all settlements,
the farms of Rohan and the cutaways of Moria and Erebor are rendered by `tools/render-settlements.py`.
All mountain ranges are cut by simulated rivers (`tools/bake-terrain.py`). Rivers up close are
water of the relief with banks and gravel. The scenes between eras were rebuilt: `atmosphere.ts` (weather and light by phase), `flight.ts` (camera),
`cataclysm.ts` (land and sea), `plumes.ts` (smoke, spray, leaves, lights), `two-trees.ts` and `lamps.ts`.
The six stages of the realism plan are done, including close ground detail, sea and coast, colour and labels.
A second pass added hills, forest edges, Mordor, six more plans (Hobbiton, Weathertop, Dol Guldur, Fornost,
Pelargir, Umbar) and labels that avoid markers. The new shading has only been
checked with software rendering, so measure it on a real phone.

First Age (2026-12-23): `entities/place/config/beleriand.ts` and `entities/event/config/first-age.ts` hold its
places and events. `pages/atlas/ui/city-flight` shows a 3D city over the map after `AtlasMap.approach()`.
The next stages are listed under M7 in ROADMAP.md.

Read the world atlas acceptance criteria in ROADMAP.md. The M5 sheet is a starting point.
The owner requires a detailed map with credible continental silhouettes including Aman and
Valinor. The reference applies only to the map. Continue the regional detail, eastern and
southern coastlines and Second Age content. The First Age opens on Beleriand.
`config/beleriand.ts` and `config/west.ts` in the atlas entity hold the historical layers.
At SA 3300 the wider sheet includes Aman, Valinor, Tol Eressëa and Númenor. Review its
regional layer against _The Silmarillion_, chapter 14, before adding local settlements.
Use https://lotrproject.com/family-tree/ as a secondary reference for navigating relationships
between figures. Keep the book sources and original artwork rules.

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
