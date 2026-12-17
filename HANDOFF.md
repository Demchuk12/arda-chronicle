# Handoff

State on 2026-12-17. Read `CLAUDE.md` (working agreement, content rules), `ROADMAP.md` (milestones,
MVP lists) and `DECISIONS.md` (why things are as they are) before changing anything.

## Where things stand

- **Done:** M0 (skeleton, deploy), design round (direction В "atlas" chosen), M1 (map engine).
- **Branches:** `main` has M0 and the design docs. `m1-map-engine` has M1, pushed, **not merged**;
  ask the owner before opening a PR or merging. Vercel deploys `main` to production
  (https://arda-chronicle.vercel.app) and every branch to a preview
  (`arda-chronicle-git-<branch>-demchuk12s-projects.vercel.app`). Vercel project
  `prj_VxX6q0xlR5OBqpbaROuwPXu6mP2z`, team `team_1FCcWYyJLZUg7U9Xbz4bc4d8`.
- **Design reference:** mockups of the three directions on a claude.ai canvas,
  https://claude.ai/artifact/HznCj9UQMi6uzL8TkKqFpo — direction В (rows "В · Карта", "В · Арагорн")
  is the spec for every page still to build: letterspaced capitals for headings, ruled fact tables,
  figure page = text and a dated table beside a route map.

## How the code is laid out (M1)

- `src/shared/lib/arda-time/` — dates `{ era, year }`, eras table (`eras.ts`), URL form `TA-3019`,
  formatting (`ТЕ 3019`, `рік 3019 Третьої епохи`), mapping to the time scale. Import from
  `@shared/lib`.
- `src/entities/atlas/` — map data types, `existsAt` / `battleShownAt`, and
  `config/placeholder-atlas.ts`: rough contours in a 2000×1400 system plus placeholder dates.
- `src/widgets/atlas-map/` — the SVG map: layers, fading by existence, d3-zoom, legend, place
  selection (`placeSelect` output). `lib/glyphs.ts` draws mountains and forests.
- `src/widgets/time-scale/` — the "Лік років" scale bar: a Vadem `vdSlider` range over era cells.
- `src/pages/atlas/` — route `/`: map, cartouche, scale; state in query params `t` and `place`.
- `src/pages/placeholder/` — every other route until its milestone replaces it.
- Colours: `src/styles.scss` defines `--ac-*` (paper, ink, muted, rule, cinnabar, water, sea, ochre)
  and pins Vadem's semantic colours to them. Use `.small-caps` for spaced capitals.

## Next: M2 — data model and Third Age content

1. Typed entities in `src/entities/`, one slice each: era, event, place, battle, figure, artifact.
   Linked by slug; long texts as strings with `[[slug]]` links; dates as `ArdaDate`; existence as
   `Interval[]` (see `entities/atlas`). Fields per page are listed in the owner's spec below.
2. `src/shared/config/names.ts` (or similar): one dictionary of names — Elvish names transliterated
   from the original, "English" names in their most common Ukrainian form, original kept for the
   tooltip. Every entity takes its names from it.
3. A unit test that every `[[slug]]` and every slug reference resolves, intervals are ordered, and
   dates are valid (`parseDate`).
4. Third Age content (lists in `ROADMAP.md`): 8 battles, 27 figures, 10 artifacts, their places.
   Retellings in our own words, short quotes only, each with book/chapter references. Canon is the
   books only; conflicting versions get a note.
5. Feed the map from the new places and battles instead of the placeholder ones, keeping the
   placeholder contours. Fix the dates guessed in M1 (Bree, Fornost and others) from sources.

Owner's spec for pages (used in M2 fields, built in M3): figure — names with originals, race, life
dates, allegiance, heraldry, retelling, timeline of events and battles, artifacts, "show on map",
sources. Artifact — the same, with a history of owners. Battle — sides, commanders, losses if known,
3–6 phases, sources. Place click on the map opens a side panel (bottom sheet on phones) linking to
the full page.

## Things that will bite

- UI text is Ukrainian; code, comments, commits and docs are English. Talk to the owner in
  Ukrainian. Commits carry no Claude attribution.
- FSD imports are enforced by ESLint: a layer imports only from layers below, through a slice's
  `index.ts` (`@shared/lib`, not `@shared/lib/arda-time`).
- Components keep `.ts`, `.html`, `.scss` apart; no `.scss` without styles. Ask before adding a
  dependency. Missing UI components belong in the sibling `vadem-ui-angular`, not here.
- EB Garamond has no Cyrillic small caps: never use `font-variant-caps`; use `.small-caps`.
- Never copy or trace Tolkien's, Fonstad's or the films' maps and art; no film branding; "The Lord of
  the Rings" stays out of the site's name. Heraldry is drawn by us from textual descriptions.
- Banned look (no AI slop): shadowed card grids, glow and gradients, photo textures, Cinzel/Trajan,
  gold on black, emoji or generic icons as decor, centered hero with a call to action.
- Every e2e test runs axe in light and dark. Run before every push:
  `npm run lint && npm test && npm run build && npm run e2e`.
