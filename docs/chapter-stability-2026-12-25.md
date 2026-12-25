# Production V1 — stability release, 25 December 2026

**Snapshot:** `snapshot-production-2026-12-25`, commit `1f9b2d5ff7410172ba28fd1fa2273951c8acd565`. Preserve that branch. V2/V2.1 stay untouched.

## Root cause reproduced in the live site
At 1363 × 936, Russian, the home and quote ended at y=824; services at y=876 with 49px document overflow; plans at y=908 with 81px overflow; contact ended at y=669 with 80px document overflow because the footer was outside the chapter. The fixed dock began at y=864. Chapter transitions previously positioned the incoming chapter relative to the window but kept the outgoing one in document flow. The wheel/touch scrub could settle backwards after a short gesture and could reveal the bare document near the bottom.

## Fix
- One viewport-local stage between measured header/dock, same grid cell for both panels. Content overflow stays inside the active panel; no whole-page scrolling or extra black strip. Full text, forms, footer and legal details remain accessible on narrow or short screens.
- Deliberate edge scroll/swipe advances one section only; momentum is consumed during a transition. No partial scrub and snap-back. Navigation, browser back/forward, service/plan tabs and SLA deep link remain native and supported.
- Original V1 layered crossfade, text/layer motion, palettes, logo, service assets and business copy preserved. No new video, geometric page wipe, dependencies, paid services, tracker or CSP changes.
- Compact spacing on laptop-height viewports, no scalable raster text. Accessibility settings still respected. Legal footer now follows contact inside the same scrollable stage; no-JS keeps normal document.
- `depth-motion.js` now reads local chapter scroll instead of window scroll; `site.js` preserves local position on language changes.

## Acceptance
Run `node --test tests/*.cjs`. In a real browser check all 5 panels with RU/HE/EN, both directions, multiple rapid wheel events, browser back/forward, SLA link, service tabs, quote controls without submitting, footer, different viewport heights, narrow touch screens and reduced motion. Active/incoming panels should have the same stage geometry; document scroll height must equal viewport. Tall chapter content may still scroll internally, by design.

Preview measurement (Chromium, 1363 × 936): every chapter shared y=94..854, dock started at y=864, 0 document overflow for all 15 language/chapter combinations. Home↔Services wheel gestures, all three service tabs, SLA anchor, Back/Forward and quote field editing were verified without sending a message. First preview retained 26px of local EN plan overflow (5px RU); a second revision rebalances the plan columns and caption to remove those small leftovers.
