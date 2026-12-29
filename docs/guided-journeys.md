# Guided historical journeys

The atlas has an optional guided itinerary alongside its ordinary map and independent catastrophe cinematics. Open “Подорожі” in the map cartouche, choose a route, then advance manually or press Play. Each stop has a sourced, original Ukrainian retelling, an atlas date, an existing place-registry anchor and (where warranted) a reconstruction note. The schematic connections between stops are **not** surveyed roads, precise walking routes or coordinates taken from another atlas.

## Included itineraries

- **Frodo and Sam** (Third Age 3018–3019): 22 stops from the Shire through Buckland, the Old Forest and Barrow-downs to Mordor and back. The day-level labels follow _The Lord of the Rings_, Appendix B, where attested; map state is yearly. Chapters are recorded per episode, including the five stops of 25–28 September 3018.
- **Bilbo** (Third Age 2941–2942): 11 stops on the Quest of Erebor and return. _The Hobbit_, relevant chapters and Appendix B. Dates such as Durin's Day are deliberately not converted to invented modern calendar days.
- **The Great Journey** (Years of the Trees 1105–1140): five representative anchors for the first arrival of the Vanyar and Noldor. _The Silmarillion_, Quenta chapters 3–5 and _Morgoth's Ring_, “Annals of Aman”. Tolkien's chronology evolved; this is a selected earlier account, not the later _March of the Quendi_ chronology or a single route for all Elves. The Teleri's distinct migration and the Avari's remaining in the east are noted.

Useful secondary chronology checks (facts only; no map or prose copied): [Great Journey](https://tolkiengateway.net/wiki/Great_Journey), [Timeline of Frodo Baggins](https://tolkiengateway.net/wiki/Timeline_of_Frodo_Baggins), [Quest of Erebor](https://tolkiengateway.net/wiki/Quest_of_Erebor).

## Navigation and controls

A stop is shareable via its stable IDs, e.g. `/?t=TA-3018&journey=frodo-sam&stop=frodo-shire`. Its date is authoritative for the atlas. Invalid stop IDs fall back to the first stop; an unknown route leaves the ordinary atlas visible. Opening the itinerary creates a history entry, while stop movement replaces that entry, rather than flooding browser history. On reload, no tour autoplays. Manual steps, map exploration, leaving the route and tab visibility changes pause playback. Reduced-motion preference skips the camera glide. All map interactions operate on the existing renderer and SVG; guided dates never request a catastrophe animation.

The feature composes the canonical place entity, preventing a second coordinate registry; the panel is a separate widget; the page owns routing and playback; the atlas map owns only the overlay and its camera. The ordinary map, existing time scale and disaster scenes remain independent.
