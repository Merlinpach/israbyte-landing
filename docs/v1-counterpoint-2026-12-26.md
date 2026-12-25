# V1 Counterpoint — 26 December 2026

Production rollback baseline: 9bc2ede479f18126bf7aa6720a2de9bf5b37541f. Review branch: preview. Production promotion requires owner approval after human visual review.

## Choreography

- Single fixed registered stage, with no translating page, circle, geometric wipe or scroll-distance scrub.
- Outgoing content fades during 0–16% of the 1580 ms timeline. Stationary scene plates exchange at 12–29%. Incoming text enters from 17%, so old and new text never coexist visibly.
- Title and service selectors descend; copy, brand, lower cards rise. Plan cards have different signed paths and staggered timing. The B2B image aperture stays fixed; the two real server-door cuts travel in opposite directions, distant lamps travel less, and nearest cut travel is restrained to avoid uncovering unreconstructed areas. Paired shadows and LED masks stay attached to the corresponding artwork.
- Pointer parallax and old entry animations are suspended during a chapter exchange, then the light is restored on the active scene. There is no new animation dependency.
- Reduced motion bypasses the deck animation; subtle mode uses 280 ms without translated content; narrow/short screens reduce travel to 42%.

## Input and layout

One intentional gesture begins one 1580 ms independent timeline. A deliberate reverse changes the destination of the same rendered progress, not a second queued animation. Only other explicit destinations queue. A reverse restores the previously active panel and its local reading position. The dock indicates arriving selection before commitment without changing aria-current until commitment. Freeze transition panels; preserve local native scroll for real overflowing content. Tiny overflow (up to 12 px) is ignored only when actual content boxes all fit. Stable gutters avoid reflow when overflow is locked.

## Verification

Run `node --test tests/*.cjs` and JS syntax checks. The tests cover timeline alpha exclusion, actual signed layer paths, exact rest, reversal, gesture threshold, native reading, canonical routes, form presets, security and responsive contracts. Desktop real-browser preview review plus owner's manual visual acceptance are required; automated contracts are not a substitute for physical phone/Safari and visual testing.
