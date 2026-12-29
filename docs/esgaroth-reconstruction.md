# Lake-town: three historical reconstructions

Sources are J. R. R. Tolkien, _The Hobbit_, chapters 10 (arrival and geography),
14 (the destruction of Lake-town), and 19 (the rebuilt town). Cross-reference:
[Tolkien Gateway: Lake-town](https://tolkiengateway.net/wiki/Lake-town),
[Long Lake](https://tolkiengateway.net/wiki/Long_Lake) and
[Smaug](https://tolkiengateway.net/wiki/Smaug).

- Before the attack in T.A. 2941: timber town resting on massive piles; wooden
  bridge; numerous quays, stairs, and ladders; protected bay; broad round pool
  surrounded by larger houses; great house; older piles visible at low water.
- Following the attack in T.A. 2941: the old town was destroyed, the bridge
  cut, and survivors escaped ashore. Burned stumps, partly submerged timber,
  scattered beams and the shore shelters are interpretive depictions, not an
  inventory from the book. No dragon skeleton or treasure is reconstructed.
- By the return journey the following year, a new Lake-town was being built
  farther north. The text does not establish an exact completion date or plan.
  The post-2941 scene represents the later settlement, not a claim that it
  stood complete at a precisely dated moment. Its four unequal timber
  districts, hall, warehouses, open harbor, pier network, and dimensions are
  original interpretive geometry. The previous site remains ruined.
- Shore and river placement, lake width, promontory shape, architectural forms
  and dimensions are reconstructions. The original and later settlements are
  on separate sites in one common landscape with consistent terrain and
  vegetation. The wide camera compares these states directly; the close
  viewpoints show the cut bridge and working quays. The lake represents a
  navigable local bay, not an exact survey of the entire Long Lake.

## Build and check

```sh
python3 tools/cities/build.py esgaroth esgaroth-ruins esgaroth-rebuilt
node tools/cities/lighten.mjs esgaroth esgaroth-ruins esgaroth-rebuilt
PYTHONPATH=tools/cities python3 -m unittest places.test_esgaroth -v
node tools/cities/posters.mjs esgaroth
node tools/cities/posters.mjs --portrait esgaroth
# For each historical overview ID: old-lake, ruins, rebuilt:
node tools/cities/posters.mjs --view=old-lake esgaroth
node tools/cities/posters.mjs --portrait --view=old-lake esgaroth
```

The ruins are below the normal triangle threshold for the separate phone
copy; the other models have simplified mobile variants. The portrait
renders use the same production stage and file selection as the viewer.
