# V1 Cinematic — route continuity and fixed-time assembly

## Approved baseline
Owner approved V1 Enhanced preview at `cdf58e0bbac115914f1dd73ad27f71813631088e` on 26 December 2026. Preserve `snapshot-approved-v1-enhanced-2026-12-26` and all previous snapshots. This branch is an independent review candidate; no production merge without owner approval.

## Findings
- The five primary chapters shared one fixed viewport stage, but "More details" and the logo-menu service links navigated to three independent HTML documents. Those documents had no chapter/depth controller. Consequently the experience became a normal scrolling page.
- The previous 860ms transition faded the incoming panel over its whole duration. Distinct layer offsets existed, but appeared late and were visually compressed by the fade.
- Browser history and language/layout mutation could complete or interrupt a pending transition before its physical layers had settled.
- Browser QA revealed a further header overlay bug: the fixed-stage document root/body were only 86px tall (the in-flow header), so body overflow clipped the logo dropdown. The root now has a definite full viewport height; menu overflow is local, never a page scroll. Nested detail sections explicitly cancel the generic 84px section padding.

## New architecture
- `chapter-story.js`: pure allow-listed service-route recognition, primary order/branch navigation, one timeline (normal 1580ms, subtle 280ms). Four smoothstep rest windows: rear .025–.57, middle .14–.74, late .29–.91 and foreground .43–1. The base plate becomes fully visible at .26, then stays static. All normal incoming cuts rise from below even on Back.
- `chapter-deck.js`: routes canonical service links to `#detail-business`, `#detail-equipment`, `#detail-home` on the main document. The canonical hrefs still work with JavaScript off, a new tab or a direct visit; modified/external/mail/phone/WhatsApp links are never intercepted. Branches are not added as surprise wheel stops; previous returns to Services, next proceeds to Plans, and the dock highlights Services. Shared request CTA chooses the correct existing category. History restores the latest intent without prematurely stopping the timed assembly. Rapid explicit links queue; wheel momentum cannot queue or increment the clock. Language changes wait until assembly is idle. Motion off/reduced/hidden retains safe immediate behavior.
- `detail-scenes.js/css`: drill-downs use the original existing translations, FAQ and service process; single existing quote form; same registered transparent images. No fetch, new data fields, duplicated form, backend or SEO canonical changes. Canonical standalone service pages retain their original document and direct-entry graphics; their real cut layers animate on load, and a link back to a main hash assembles that target in place. These separate canonical pages still have natural document scrolling when opened directly. In-page branch scenes may have intentional local vertical overflow on short screens or expanded FAQs.
- `depth-motion.js/css`: construct the same real cuts for the overview and details; pointer parallax is paused during assembly. Larger travel and staged service tabs complement the new clock. Existing visual base, palette, registered final transforms, contact controls and 21 prepared templates are retained.

## Release gates
1. All automated checks and syntax pass; no CSP, DNS, billing, analytics, editor/api or user-data changes.
2. Test the fixed main stage in all languages and on real desktop/mobile, wheel in both directions (including repeated motion), direct click, detailed-service CTA, logo menu and browser Back/Forward. Check mid-flight separate transforms and final exact registration; confirm no blank/black frame or document scroll.
3. Test direct canonical pages, deep-linked hashes, same-tab navigation and all three categories; no actual WhatsApp/email submission. Check reduced motion and keyboard controls.
4. Preview and separate PR; keep previous approved version restorable.
