# Historical snapshots and shared cameras

Open **Історичні зрізи** in the atlas cartouche to compare six pivotal changes: the Lamps, the Two Trees, the flooding of Beleriand, the rise and fall of Númenor, and the fall of Barad-dûr.

Each preset is a pair of annual atlas states around a renderer transition. Its references establish the historical event; the panel explicitly explains when the atlas boundary differs from its dating in the sources. The terrain, reconstructed shorelines and camera positions are illustrative, not measurements provided by Tolkien.

- **До / Після** toggles the date without replaying a catastrophe or allocating a second WebGL context. Both sides include the same western map extent where applicable.
- The first selection applies a curated geographic camera. A subsequent switch preserves your live, world-space pan and zoom rather than returning to the preset.
- **Поділитися** captures the current date and actual world-space camera. Atlas links restore target and horizontal span; flight links also restore pitch and bearing. Guided links restore the selected journey stop, not a manually altered temporary camera.
- All numeric camera parameters are checked against finite, bounded world values. Invalid parameters fall back to the ordinary view. A link does not change another viewer's stored theme or enable unsupported WebGL.
- The same date and camera are retained when a shared link is opened in a different viewport, although the visible vertical span necessarily differs with the aspect ratio.

Example: `?t=SA-3319&snapshot=downfall-numenor&side=before`. The share control adds the exact current camera to the URL.
