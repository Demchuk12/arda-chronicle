# Free atlas flight

The optional **3D-політ** action opens a separate perspective mode of the existing atlas at the selected location (if one is visible), otherwise at the current map camera. It does not start a cinematic, change the selected historical date, recreate the relief renderer or claim a real geographic altitude.

- Desktop: WASD or arrows pan relative to the heading; Q/E rotate; R/F pitch; +/- and the mouse wheel zoom. Dragging pans the target. Touch/keyboard users have the same labeled 44px controls.
- The compass reports conventional degrees, pitch is measured from the vertical, and zoom is a relative factor (1000 divided by horizontal span in the reconstructed atlas units).
- The mode has separately bounded target, pitch and span, a damped user-controlled camera, and an independent reconstruction lens. Reduced motion applies discrete camera changes directly.
- The flat SVG labels, scale and ordinary map controls are hidden while perspective is active because their top-down projection would be misleading. The real relief canvas remains the only renderer.
- Exiting restores the previous 2D D3 camera and selection. If WebGL is unavailable, ordinary engraving remains usable; no blank flight screen. A supported nearby landmark can open its existing detailed 3D model as a distinct view.
- An explicit URL `?t=TA-3019&place=minas-tirith&view=flight` opens exploration when the browser has usable relief. The share control also adds the exact current camera; see [Historical snapshots and shared cameras](historical-snapshots.md).

The movement and terrain are illustrative reconstructions. Authored catastrophe scenes, their timings and event identifiers remain separate.
