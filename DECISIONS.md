# Decisions

- **Inline SVG, not Leaflet/MapLibre.** The world is fictional: no projection or tiles are needed,
  and SVG elements can be clicked, styled with tokens and animated with CSS. Pan/zoom via `d3-zoom`.
- **Map objects carry a `[from, to]` interval** instead of one map per era, so the slider can show any
  year. Coastlines are the exception: one layer per geological period, crossfaded.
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
  era and the first of the next never share a position. The range input has 10,000 steps (about a
  year per step in the Third Age); era buttons jump to each era's default year.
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
  atlas page composes the map from placeholder contours plus `PLACES` and `BATTLES` +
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
- **Final atlas contours share the original coordinate system.** The coastlines, borders,
  tributaries, ridges and individual groves are drawn for this sheet using the existing locations
  as anchors. The late coastline and rivers are shared with the inset route maps.
