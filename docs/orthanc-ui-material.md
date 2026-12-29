# Orthanc material — night atlas interface

The night interface is inspired by the seemingly natural, dark and lustrous
stone of Orthanc, the tower erected by the Dúnedain at Isengard. Its appearance
is described in J. R. R. Tolkien, _The Lord of the Rings_, _The Two Towers_,
Book III, chapter 8, “The Road to Isengard”.
[Orthanc, Tolkien Gateway](https://tolkiengateway.net/wiki/Orthanc) indexes the
description and textual references.

The **honed graphite-black stone** and bronze controls are original visual
interpretations, not claims that Tolkien specified basalt, obsidian, a quarry,
or bronze fittings on the tower. No film, game, or book illustration was used
as a texture source.

The original periodic 512×512 transparent texture is reproducible with
`tools/textures/orthanc_stone.py`. Its limited luminance variation keeps text
and control boundaries legible. The texture is reserved for the header, map cartouche and place pane; compact
controls, catalog rows and reading surfaces use plain honed graphite. The atlas
geography, drawn labels, 3D assets and historical cinematics retain their own
materials and rendering.

See [White Tower material](white-tower-ui-material.md) for the complementary
light interface.
