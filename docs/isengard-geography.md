# Isengard, the Isen and the road to the Gap

This atlas extension uses the relative relationships in Tolkien's accounts rather
than copying a film set or presenting a precise survey. Map positions and the
width of small rivers/roads are reconstructive. In particular the small Fords eyot
and the bridge are enlarged enough to be selectable; they do not represent a
scale drawing in miles.

## Sources and geography

- _The Two Towers_, Book III, ch. 8, “The Road to Isengard”: northern road from
  the Fords alongside the river, turning toward the south gate of the fortress
  on the western side of the valley; ancient circular stone ring joined to the
  hillside; four-pier Orthanc in its centre. The southern valley opens toward
  the Gap.
- Book III, ch. 9, “Flotsam and Jetsam”: Isen diversion and the destruction of
  Isengard, rather than a permanent change to the river's route. The actual
  temporary dams and channels are not asserted as surviving terrain on the
  annual atlas. The river bridge east of the gate is shown as a short crossing
  in its attested year, without making up a distant destination.
- Book III, ch. 11, “The Palantír” and Appendix B: Dol Baran is the southernmost
  rounded hill of the range southwest of the valley, west of the road. The
  company's March 5 campsite is on its southern side.
- _Unfinished Tales_, Part III, ch. 3, “Cirion and Eorl”, ch. 5, “The Battles of
  the Fords of Isen”, and its late-Third-Age map: the Isen rises in the southern
  Misty Mountains, passes through the Gap, then heads west toward the Sea. The
  Adorn rises in the White Mountains and joins it downstream. The West-march
  lies between the Isen, Adorn and mountains. The polygon shows nominal
  Rohirric territory, not the full shifting history of actual control.
- Both the North-South Road (later Greenway) and Great West Road cross the
  shallow branching Isen around an eyot at the Fords. The exact join is
  represented by a two-arm river geometry and dry central point.
- _The Return of the King_, Book VI, ch. 6, “Many Partings”: by August 3019
  the Ents had planted orchards and trees in the reworked ring; a stream and
  lake surround the unbroken tower.

Supplementary reference indexes: [Isen](https://tolkiengateway.net/wiki/Isen),
[Fords of Isen](https://tolkiengateway.net/wiki/Fords_of_Isen),
[Adorn](https://tolkiengateway.net/wiki/Adorn),
[Methedras](https://tolkiengateway.net/wiki/Methedras),
[Dol Baran](https://tolkiengateway.net/wiki/Dol_Baran),
[Isengard](https://tolkiengateway.net/wiki/Isengard),
[Treegarth of Orthanc](https://tolkiengateway.net/wiki/Treegarth_of_Orthanc).

## Dates and rendering

The atlas uses annual dates. The road and fortress start at the foundation
of the Realms in Exile (SA 3320) as a conservative display convention, not
a known exact construction year. Nan Curunír is shown from Saruman's arrival
in TA 2759 as a naming convention. Rohan and the West-march begin at TA 2510.
The bridge and restored gardens use TA 3019, an attested year. The Ring and
south gate remain in the catalog for 3019, since part of that year predates their
destruction, and are absent in the Fourth Age. Orthanc persists. Old woodland
is shown until the TA 2953 fortification milestone to approximate the loss of
trees, not to date every individual felling. The restored woodland shows the
late-3019 garden as an interpretive footprint, not its surveyed borders.

The river geometry is baked with the existing deterministic terrain pipeline
for the affected Misty and Gondor relief regions. Because full-region erosion
also recalibrates distant heights, the release then blends the new and previous
packed-height fields only inside a 54-map-unit neighborhood of both the
old and new Isen paths and the new Adorn. Full replacement is used within
14 units; a forty-unit cubic feather restores the original relief seamlessly.
The far-away height pixels are byte-identical to the previous release. The
Gondor overview is re-averaged from the localized detail in affected blocks,
preserving its far-away pixels as well.

To reproduce, from the repository root with the terrain Python dependencies:

```sh
python tools/bake-terrain.py misty gondor
python tools/blend-isengard-relief.py --base 79c15d393cee0328ac0dc7874cb4315a026e500f
```

The base commit must be present locally (fetch it if the checkout is shallow).
Do not run the blend repeatedly without first rebaking. The Isen follows the eastern
side of the fortress, both ford branches share the same endpoints, and Adorn
terminates exactly on the main river. The earlier Deeping-road junction is
retained.
