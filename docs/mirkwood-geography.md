# Mirkwood, Amon Lanc and the restored woodland

Original schematic atlas work, not a traced edition of a commercial/fan map. The
map and source chapters establish relationships; the exact coordinates, forest
points, river meanders, elevation, political boundary curves and local scales are
interpretation. The same stable `dol-guldur` and `mirkwood` routes remain for all
named periods.

| Feature                              | Tolkien evidence                                                                                                  | Modelled atlas relationship                                                                                                                                                                                                                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Greenwood / Mirkwood / Eryn Lasgalen | Appendix B TA c.1050 and 6 April 3019; UT II.4 Appendix B                                                         | One forest, visible 1050–3019 under Mirkwood, from 3020 as Eryn Lasgalen. The annual 3019 map cannot resolve the specific day.                                                                                                                                                                                                |
| Amon Lanc / Dol Guldur               | UT II.4 Appendix B describes Oropher's departure; Appendix B TA 1100, 2063, 2460, 2850, 2941, 2951, 28 March 3019 | The same hill is selectable from SA1; no claim of an exact early foundation or date of construction. Generic atlas marker before/after shadow avoids displaying the active fortress in those eras. After TA3019 labelled the ruins of Amon Lanc.                                                                              |
| Forest River and Enchanted River     | The Hobbit, Wilderland map, chapters 8–9                                                                          | Forest River descends from Grey Mountains into Long Lake; the tributary runs north from the mountains. Shared junction, fixed rendered river centreline at the crossing, distinct ferry and king's bridge. Marsh side branches are representative.                                                                            |
| Elvenking's Halls                    | The Hobbit chapters 8–9; UT II.4 Appendix B                                                                       | Existing Woodland Realm model marker moved to the north bank of Forest River near the eastern eaves. This locates the later halls, not Oropher's early dwellings.                                                                                                                                                             |
| Elf-path and Old Forest Road         | The Hobbit map and chapters 7–8; UT III.2 appendix on Lorien's boundaries                                         | The Elf-path is north of the mountains, has a broken-bridge gap at the ferry and a distinct bridge near the halls. Its first display in 2941 is a witness, not its creation date. The old Dwarf-road runs south of the mountains across Anduin/River Running, as a route trace, not an assurance of traversability in TA2941. |
| Emyn Duir, East Bight, Narrows       | UT II.4 Appendix B; UT III.2 Northmen/Wainriders, UT late Third Age map                                           | East-west ridgeline within the forest; contrasting opposing indentations around a continuous narrow forest waist. Date and extent of gradual clearance unknown, so this is an approximation of later geography; no precise earlier canopy asserted.                                                                           |
| April 3019 division                  | Appendix B TA3019                                                                                                 | Shared schematic borders: Thranduil north to the mountains, Beornings/Woodmen in the middle, Celeborn's East Lórien south of the Narrows. Annual display from TA3020; not surveyed boundaries or a claim of uninterrupted political tenure.                                                                                   |

Source cross-checks: Tolkien Gateway entries [Mirkwood](https://tolkiengateway.net/wiki/Mirkwood),
[Mountains of Mirkwood](https://tolkiengateway.net/wiki/Mountains_of_Mirkwood),
[Forest River](https://tolkiengateway.net/wiki/Forest_River),
[Enchanted River](https://tolkiengateway.net/wiki/Enchanted_River),
[Elvenking's Halls](https://tolkiengateway.net/wiki/Elvenking%27s_Halls),
[Elf-path](https://tolkiengateway.net/wiki/Elf-path),
[Old Forest Road](https://tolkiengateway.net/wiki/Old_Forest_Road),
[East Bight](https://tolkiengateway.net/wiki/East_Bight),
[Narrows of the Forest](https://tolkiengateway.net/wiki/Narrows_of_the_Forest),
[Dol Guldur](https://tolkiengateway.net/wiki/Dol_Guldur),
[East Lórien](https://tolkiengateway.net/wiki/East_L%C3%B3rien).
The encyclopedia cites the underlying books/appendix sections.

The north elevation tile was regenerated deterministically by `tools/bake-terrain.py north`
then localized with `tools/blend-mirkwood-relief.py` against the harbor release.
Fine tile changed 4.630% of pixels and overview 4.594%; all untouched pixels are
byte-identical to the previous release. Other terrain tiles and all catastrophe
transition boundaries are unchanged. The SVG map gives authoritative date-specific
names, paths and borders; the 3D world retains its existing broad era geography.
