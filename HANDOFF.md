# Handoff

State on 2026-12-17. Read `CLAUDE.md` (working agreement, content rules), `ROADMAP.md` (milestones,
MVP lists) and `DECISIONS.md` (why things are as they are) before changing anything.

## Where things stand

- **Done:** M0 (skeleton, deploy), design round (direction В "atlas" chosen), M1 (map engine),
  M2 (typed data model, names dictionary, Third Age content, integrity test), M3 (figure, artifact,
  place, era, battle pages, filters, place side panel, "show on map"), M4 (interactive tactical SVG
  battle maps for all 8 Third Age battles).
- **Branches:** M0–M1 are on `main`. M2–M4 are committed on branch `m2-data-model` (unmerged; ask
  the owner before merging to `main`). Vercel deploys `main` to production
  (https://arda-chronicle.vercel.app) and every branch to a preview
  (`arda-chronicle-git-<branch>-demchuk12s-projects.vercel.app`). Vercel project
  `prj_VxX6q0xlR5OBqpbaROuwPXu6mP2z`, team `team_1FCcWYyJLZUg7U9Xbz4bc4d8`.
- **Design reference:** mockups of the three directions on a claude.ai canvas,
  https://claude.ai/artifact/HznCj9UQMi6uzL8TkKqFpo — direction В (rows "В · Карта", "В · Арагорн")
  is the spec: letterspaced capitals (`.small-caps`), ruled fact tables, figure/artifact pages put
  text and dated tables beside a route map.

## How the code is laid out (M1–M4)

- `src/shared/lib/arda-time/` — `ArdaDate`, `Interval`, `Existence`, `ERAS`, URL form `TA-3019`,
  formatting (`ТЕ 3019`, `рік 3019 Третьої епохи`), scale mapping.
- `src/shared/lib/links/` — `extractSlugLinks` and `parseChronicleText` for `[[slug]]` and
  `[[slug|label]]` prose links. Import both from `@shared/lib`.
- `src/shared/model/` — `Point`, `LabelSide`, `NameEntry`, `BookId`, `BOOK_TITLES`, `SourceRef`,
  `Heraldry`. Import from `@shared/model`.
- `src/shared/config/names.ts` — single canonical dictionary (`NAMES`) for all eras, places,
  battles, events, figures, artifacts, and referenced secondary persons. Import from `@shared/config`.
- `src/entities/` — independent FSD slices (no cross-entity imports):
  - `atlas/` — map types, `existsAt` / `battleShownAt`, `PLACEHOLDER_ATLAS` contours.
  - `era/` — 6 eras (`ERA_ENTRIES`, `eraEntryBySlug`).
  - `place/` — 29 Third Age places (`PLACES`, `placeBySlug`) with sourced dates (Bree SA 1, Fornost
    fell TA 1974, etc.).
  - `event/` — 11 key Third Age events (`EVENTS`, `eventBySlug`).
  - `battle/` — 8 full Third Age battles (`BATTLES`) with 4-phase tactical maps
    (`config/tactical-maps.ts`) + 2 map-only markers (`BATTLE_MARKERS`: Fords of Isen, Bywater).
  - `figure/` — 27 Third Age figures split across `fellowship.ts`, `realms.ts`,
    `elders-and-foes.ts` (`FIGURES`, `figureBySlug`).
  - `artifact/` — 10 Third Age artifacts with owner histories (`ARTIFACTS`, `artifactBySlug`).
- `src/widgets/`:
  - `atlas-map/` — main SVG map with d3-zoom, existence fading, legend, place selection.
  - `time-scale/` — "Лік років" scale bar on Vadem `vdSlider`.
  - `chronicle-text/` — resolves `[[slug]]` / `[[slug|label]]` into `<a routerLink>` + original
    name tooltip.
  - `route-map/` — compact SVG inset route map with "Показати на карті →" link.
  - `place-panel/` — side panel (desktop) / bottom sheet (mobile) when a place is selected on the
    atlas.
  - `battle-map/` — interactive SVG tactical battle map (CSS `transform`/`opacity` transitions by
    stable unit ID, keyboard arrows/Home/End/Space, touch swipe, autoplay, `prefers-reduced-motion`).
- `src/pages/`:
  - `atlas/` — `/` route; composes `buildAtlas()` (placeholder contours + sourced `PLACES` and
    `BATTLES` + `BATTLE_MARKERS`) and opens `ac-place-panel` on `?place=...`.
  - `figures/` (`/postati`, `/postati/:slug`), `artifacts/` (`/artefakty`, `/artefakty/:slug`),
    `places/` (`/mistsia/:slug`), `eras/` (`/epokhy/:slug`), `battles/` (`/bytvy`, `/bytvy/:slug`).
  - `placeholder/` — no longer routed; can be removed in M5 cleanup.
- `src/app/data-integrity.spec.ts` — validates MVP counts, global slug uniqueness, all `[[slug]]`
  and typed references, valid `ArdaDate`s (`parseDate`), ordered `Interval[]`, and tactical unit
  IDs/bounds.
- `src/styles.scss` — `--ac-*` palette pinned onto `--vd-*`, `.small-caps`, and shared `.ac-*`
  editorial primitives (ruled tables, fact lists, filter chips).

## Next: M5 — Finish (ornaments, heraldry, final contours)

1. Draw original SVG woodcut heraldry emblems from the textual `Heraldry.blazon` descriptions in
   `src/entities/figure/` (Elendil's banner, White Tree, Stewards' white banner, House of Eorl,
   House of Durin, White Hand, Red Eye) and render them on figure detail pages.
2. Add restrained pen-and-ink archive ornaments (corner ticks/dividers, Tengwar-like decorative SVG
   flourishes — never a Tengwar font).
3. Replace `PLACEHOLDER_ATLAS` rough contours (`coasts`, `realms`, `rivers`, `ranges`, `forests`)
   with final original contours (drawn in Figma or original SVG paths; never trace Tolkien/Fonstad).
4. Remove the unused `src/pages/placeholder/` slice and verify bundle/a11y.
5. **M6+ (after M5):** add content for Second Age, First Age, Lamps & Trees, and Fourth Age one era
   at a time.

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
