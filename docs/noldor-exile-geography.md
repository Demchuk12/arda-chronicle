# Flight of the Noldor: two separate itineraries

The atlas uses the published _Quenta Silmarillion_ (ch. 9, 11, 13 and 14)
and _Morgoth's Ring_, II, _Annals of Aman_. Later revisions differ in the
length of the crossing and chronology; the routes intentionally use one
consistent Annals convention. Coordinates and intermediate bends are original
interpretations, not copied maps, exact ancient trails or sailing courses.

| Atlas route     | Stops and dates                                                                                                                                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feanor-exile`  | Tirion (oath, YT1495), Alqualondë (Kinslaying, YT1495), Araman (Doom, YT1496), Losgar (landing and burning ships, YT1497), northern Mithrim camp (YT1497).                                                                             |
| `fingolfin-ice` | Alqualondë (rear host, YT1495), Araman (Doom, YT1496; abandoned by Fëanor in YT1497), representative Helcaraxë ice field (YT1497–1500), northern Middle-earth through Lammoth (first Moon, YT1500), northern Mithrim (first Sun, FA1). |

Fëanor's final leg proceeds inland from the northern outlet of Drengist,
not by the ships already burned. Fingolfin does not cross the sea on those
ships or land at Losgar. The lines over Helcaraxë represent changing ice
and narrow waterways, not a continuous land bridge. Elenwë perished on the
crossing; her exact location and the chronology of later variant accounts of
the Lammoth battle are not assigned to an atlas point.

The existing YT1497 coast paths already support the reconstruction. Verified
against exported path fill (and covered by the browser regression):

- Araman `[-800,237]`: existing dry coastal strip outside the Pelóri, rather
  than the previous label closer to the mountains.
- Helcaraxë `[-333,42]`: one existing ice floe; the region label lies above it
  over water and is not a point of crossing.
- Lammoth `[-389,255]`, Losgar `[-421,294]`: dry northern coast and headland
  next to the outlet, respectively.
- Drengist `[-375,323]`: water in the firth (old label position was on land).
- Northern Mithrim `[-126,264]`: dry bank; the original lake marker remains
  `[-126,274]` within the lake.

Ice follows the existing YT1–FA587 atlas interval, disappearing with the
post-drowning map; Araman follows Aman through SA3319. These are map-state
conventions, not precise geographical creation/disappearance claims. Losgar
and the camp are first shown at their dated witnesses. No coast, ice or baked
terrain binary has changed. The guided annual transition YT1500→FA1 uses the
existing independent itinerary update, not a replay of the Two Trees event.

Source-check indexes used to locate the primary passages:
[Araman](https://tolkiengateway.net/wiki/Araman),
[Helcaraxë](https://tolkiengateway.net/wiki/Helcarax%C3%AB),
[Losgar](https://tolkiengateway.net/wiki/Losgar),
[Lammoth](https://tolkiengateway.net/wiki/Lammoth),
[Drengist](https://tolkiengateway.net/wiki/Drengist),
[YT1495](https://tolkiengateway.net/wiki/Year_of_the_Trees_1495),
[YT1496](https://tolkiengateway.net/wiki/Year_of_the_Trees_1496),
[YT1497](https://tolkiengateway.net/wiki/Year_of_the_Trees_1497),
[YT1500](https://tolkiengateway.net/wiki/Year_of_the_Trees_1500),
[FA1](https://tolkiengateway.net/wiki/First_Age_1).

## Grinding ice material

The earlier relief rendered the authored floe polygons as green terrestrial
islets. Their existing vertices are now the single source for both the exact
original SVG path and a compact shader mask. The material replaces the
green/rock pigment with bluish compact ice, pale snow crust and subtle,
scale-filtered irregular fracture seams. A narrow cold-water tint reaches at
most 2.4 atlas units beyond the nearby floe edge and only affects water.
No shoreline, elevation, continent, historical stage, additional floe,
texture asset or tile is changed. The shader skips the entire localized
material outside a small bounding rectangle; its activation follows the
existing ice coast's date interval and fades only at established world
transitions. The engraving has a distinct cool fill for the same polygons.

The regression checks exact path equality, convex mask boundaries, distant
mainland exclusion and date boundaries. The browser test samples the actual
relief canvas at the three floes and an adjacent unfrozen gap, rather than
only checking a CSS class or shader uniform.
