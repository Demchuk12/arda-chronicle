# White Tower material — light atlas interface

The light interface is inspired by the White Tower of Ecthelion at Minas Tirith.
The tower's white, pearl-like and silvery appearance in sunlight is described in
J. R. R. Tolkien, _The Lord of the Rings_, _The Return of the King_, Book V,
chapter 1, “Minas Tirith”. [Tower of Ecthelion, Tolkien Gateway](https://tolkiengateway.net/wiki/Tower_of_Ecthelion)
indexes the description and relevant textual references.

The **honed ivory stone**, sparse mineral-grey lines and restrained terracotta
ink accents are deliberate interface design interpretations; the text does not
establish a particular geological stone, marble quarry, exact color swatch, or
historic building treatment. No film or game reference image has been used.

The original 512×512 transparent periodic texture is baked by
`tools/bake-white-tower-texture.py`. Its varying alpha keeps controls' different
background colors, text contrast and boundaries readable. The header, map
cartouche and selected-place pane use veined stone; small controls, catalog
rows and reading surfaces stay calm and matte. The map, plans, historical
cinematics and 3D assets do not receive the texture. The persisted theme ID `parchment` is retained for
compatibility.
