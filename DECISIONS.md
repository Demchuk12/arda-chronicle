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
