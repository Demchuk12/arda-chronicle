# Minas Ithil and Minas Morgul: two states of one valley

The atlas keeps a single place key, `minas-morgul`. Its earlier reconstruction
uses a separate mesh, `public/models/minas-ithil.glb.gz`, so opening either era
does not download the other reconstruction until the visitor chooses it.

## Textual evidence and the limits of the reconstruction

- **The Silmarillion, “Of the Rings of Power and the Third Age”**, and **The
  Lord of the Rings, Appendix B**, establish Minas Ithil as Isildur's city,
  its first capture in S.A. 3429 (and the loss of his original White Tree),
  and its later capture by the Nazgûl in T.A. 2002.
- **The Two Towers, Book IV, chapter 8, “The Stairs of Cirith Ungol”** describes
  the dead city on a rock-seat beneath the Ephel Dúath, the white bridge,
  the gate, pale flowers and uncanny light, and the tower with its moving
  upper course. The late model retains these landmarks.
- **The Two Towers, IV.7**, and **The Return of the King, VI.1**, provide the
  descriptions for the separate Cross-roads and Tower of Cirith Ungol views.
- **The Return of the King, VI.5** establishes why a later inhabited city
  cannot be assumed. Neither a Fourth Age rebuilt model nor the earlier
  Sauron occupation itself is asserted here.

Both states deliberately share their terrain, rock-seat, bridge alignment,
major terraces and matched opening camera. The crescent walls, number of
terraces, exact heights, intact tower crown, slate roofs, road-side houses,
groves and masonry changes are **interpretive choices**, not coordinates or
measurements supplied by Tolkien. The intact model represents a plausible
restored, occupied Gondorian city before T.A. 2002, not an exact snapshot of
Isildur's house; his original White Tree is intentionally absent so the
model is not misleading for the later pre-capture years. At S.A. 3429 and
later Second Age years, the UI explicitly says that the first occupation
is not reconstructed. In T.A. 2002 the UI invites a before/after comparison
rather than assigning the whole year to a particular day.

The daylight reconstruction has ordinary masonry, a roofed tower and
guard-towers, trees and houses. The late reconstruction has damaged and
altered architecture, bright window openings, a pale dead-light grade and
the cursed flower meadow. Both use updated broken buttresses and a lower
approach ridge; the river and road lie against actual terrain.

## Rebuilding

Use the same Blender AO-bake and meshopt pipeline as the other city models:

```sh
python tools/cities/build.py minas-ithil minas-morgul
node tools/cities/lighten.mjs minas-morgul
node tools/cities/posters.mjs minas-morgul
node tools/cities/posters.mjs --view=ithil minas-morgul
```

The intact asset has fewer than 175,000 triangles and one shared desktop/
phone file. The late city retains a lighter phone mesh. Both poster files
are captures from the actual application renderer, not painted concept art.
