# Harbor atlas reconstruction

The three ports have different geography: river confluence (Pelargir), naturally
sheltered marine harbor (Umbar), and harbor system at the head of a sea arm
(Mithlond). All coordinates, small bays, channels, hills and scale are original
schematic reconstructions, not traced from a commercial map or film adaptation.

| Harbor   | Attested geography/history                                                                                                                                                                                                                                                 | Atlas interpretation                                                                                                                                                                                                                                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mithlond | Tolkien's unfinished index, published in Hammond and Scull's _The Lord of the Rings: A Reader's Companion_, entry Grey Havens (p. 28), describes harbors on both sides of the gulf's head; UT's map shows Lhûn. Appendix B SA 1, UT II.1 SA 600, Appendix A I(iv) TA 1975. | Preserve the existing Lhûn and main Mithlond marker; separate linked northern/southern shore entries without duplicate markers. Add Forlond's unnamed stream and Harlond's small inlet. Forlond and Lindon Harlond are first displayed in the explicitly attested TA 1975, not asserted as founded that year.                                                                                              |
| Pelargir | Appendix B SA 2350; southern map, Sirith/Anduin junction; _The Peoples of Middle-earth_ VI, The Tale of Years of the Second Age, describes coastline retreat from Pelargir at Númenor's fall; RotK V.9 and Appendix B March 3019.                                          | Maintain the late-age multi-channel delta and existing Pelargir/Sirith junction. Correct the lower Poros join by splitting the original Anduin cubic exactly, preserving the original main river geometry. Link Sirith, Poros, Ethir Anduin, Tolfalas and Gondor's Harlond, distinct from Lindon's Harlond. No separate pre-3319 coastline geometry is claimed; the encyclopedia explains that limitation. |
| Umbar    | LOTR map shows city at the eastern end of the narrow-mouthed bay; Appendix B SA 2280; Appendix A I(iv) TA 933, TA 1448 and the white pillar on the highest headland hill.                                                                                                  | Extend the western cape south, keeping a narrow open channel; move city marker and its road approach to the dry eastern head. A low procedural ridge represents the cape's hill; precise form and height are interpretive. The historical monument is described, not incorrectly asserted to survive the late Third Age.                                                                                   |

The source-check references consulted were Tolkien Gateway's entries
[Grey Havens](https://tolkiengateway.net/wiki/Grey_Havens),
[Forlond](https://tolkiengateway.net/wiki/Forlond),
[Harlond (Lindon)](<https://tolkiengateway.net/wiki/Harlond_(Lindon)>),
[Pelargir](https://tolkiengateway.net/wiki/Pelargir),
[Ethir Anduin](https://tolkiengateway.net/wiki/Ethir_Anduin),
[Tolfalas](https://tolkiengateway.net/wiki/Tolfalas),
[Umbar](https://tolkiengateway.net/wiki/Umbar), and
[White pillar](https://tolkiengateway.net/wiki/White_pillar). The linked app
entries cite the underlying book chapters, map, appendix or Tolkien index.

Relief was rebaked with the stock deterministic terrain baker for Gondor, Lindon,
and Harad, then blended over only the edited neighborhoods using
`tools/blend-harbor-relief.py` against the previous release.
Lindon's fine raster changed 2.330% of pixels and its overview changed 2.294%.
The final Gondor and Harad rasters are identical to their prior versions; the
minor channels there cross flat terrain and the exact live land/water outline
is authoritative. The Umbar cape west of the Harad tile uses the existing
procedural terrain field, not an invented baked raster. Distant terrain and
the pre-existing catastrophe transitions remain unchanged.
