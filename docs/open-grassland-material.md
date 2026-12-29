# Open temperate lowland material

The original seamless synthetic erosion tile `public/terrain/downs.png` stores
east/south slope and drainage channels in RGB. It is not the atlas's geographic
water mask. Drawing dense wood along nearly every small synthetic drainage bed
created a prominent dark branching pattern through Eriador pastures, as if the
land were cracked or covered in tiny unnamed rivers.

The fragment shader now lowers that one procedural woodland contribution on
open, low, temperate, non-floodplain grass. The gain and threshold blend back to
the original values where authored woodland, wet ground, arid or high terrain
dominates. Existing terrain heights, real waterways, named forest placement,
noise/erosion textures, lowland slope shading and damp-bed material are unchanged.
The adjustment uses scalar arithmetic only, with no new texture lookups.

## Matched-camera visual check

Actual production Angular builds, software Chromium WebGL, 1440×900 desktop,
parchment theme, canvas 1800×970. Exact same camera transform and route before
and after. Both builds rendered with no page or console errors.

- `/?t=TA-3018&journey=frodo-sam&stop=frodo-shire`
- `/?t=TA-3019&journey=frodo-sam&stop=frodo-lorien`

Qualitative result: fewer dark artificial branches, broad terrain rolls still
present, distinct Blue/Misty Mountain relief, Old Forest, Lórien and Mirkwood
canopies, and visible real river channels. No second attenuation of the slope
or damp-bed terms was necessary.

As a diagnostic rather than a universal GPU-dependent test threshold, the
Shire 1440×777 composed map screenshot was sampled in matched crops, computing
linear weighted RGB luminance and subtracting a Gaussian blur (σ=2.5 pixels).
The proportion below −12 decreased from 12.84% to 6.65% in the north crop
(540,100)-(715,248), and from 11.47% to 7.00% in the southern pasture
(485,538)-(700,637). Blue Mountains high-frequency RMS remained 26.65 before and
after; the Old Forest crop (775,450)-(900,494) was byte-identical. These are
same-camera visual diagnostics, not physical-device render benchmarks.

Scoped unit suites for river channels, terrain field/noise, woodland and frame
budget passed alongside type checking, lint, formatting and the production build.
