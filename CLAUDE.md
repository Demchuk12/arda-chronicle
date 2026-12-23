# Хроніки Арди (arda-chronicle)

Personal Ukrainian-language site on the history of Tolkien's Middle-earth: a Three.js atlas with SVG overlays with a time
slider across all eras, step-by-step battle maps, figures and artifacts, all linked. Angular 22 +
`@vadem/ui`, static SPA on Vercel, data in typed TS files. Plan: `ROADMAP.md`. Current state and next steps: `HANDOFF.md`. Reasons for choices:
`DECISIONS.md`.

## Working agreement

- Talk to the owner in **Ukrainian**. Code, comments, commits, docs: **English**. UI text:
  Ukrainian only.
- Ask before adding a dependency, feature or abstraction that was not requested.
- A missing UI component goes into `vadem-ui-angular` (sibling folder), not into this app. Styles are
  page layout on `--vd-*` tokens with logical properties only.
- Components keep `<name>.ts`, `<name>.html` and `<name>.scss` apart, no inline templates or styles.
  No `.scss` file for a component without styles.
- Record non-obvious choices in `DECISIONS.md`.
- Commits and PRs carry no Claude attribution.

## Content rules

- Canon is the books only (The Silmarillion, The Hobbit, The Lord of the Rings, Unfinished Tales).
  The owner also permits _Ambarkanta_ as a supplementary geographical reference for
  conjectural world outlines. Keep this separate from narrative canon.
  For the 3D cities the owner also permits Tolkien's drafts and notes where the books are silent; name them in the view.
  Conflicting versions are noted, not resolved silently. Films, series and games are not sources.
  The owner permits _The Battle for Middle-earth II_ as a reference for the style of the 3D cities only.
- Texts are retellings in our own words with a book/chapter reference; quotes stay short.
- Maps, heraldry and ornaments are our own. Never copy or trace Tolkien's, Fonstad's or the films'
  maps and art; no film logos or fonts; "The Lord of the Rings" stays out of the site's name.
- Names: Elvish names transliterated from the original, "English" names in their most common
  Ukrainian form, the original in a tooltip; one dictionary for all of them.

## Layout

Feature-Sliced Design, enforced by `no-restricted-imports` in `eslint.config.js`: a layer imports only
from layers below it, and from a slice only through its `index.ts`.
`src/app` → `src/pages` → `src/widgets` → `src/features` → `src/entities` → `src/shared`.

## Commands

`npm start` (:4200) · `npm test` · `npm run lint` · `npm run e2e` (Playwright + axe, light and dark)
· `npm run build`.
