# Pull Proof · W-0036

Added 2026-12-19. Pull Proof brings a small print shop to the board. Start with a practice postcard, then print Type specimen, Koi garden, Alpine line and Night market. The final proof rolls out above a strip of all five prints. Browse the set or print again. Progress lasts until replay or reload.

## How to check it

Run `npm run build`, `node --test scripts/*.test.mjs`, `npm ci --prefix server` and `npm test --prefix server`. Start the board with `PORT=24422 npm run dev`. The optional browser test uses Playwright Core in the parent workspace and a running Chromium connection. Run `node scripts/pullproof.browser.mjs "$CDP_URL" http://127.0.0.1:24422`. It exercises mouse, keyboard and emulated touch, the local play counter, all five jobs in both tab orders, reset, gallery, replay and Home.

- Search the board for Pull Proof. Drag anywhere on the sheet. On the postcard, pull the cyan crosses left and down toward the black ones. Release early, then pick up from that spot or use Reset ink.
- Select any unprinted color by name. Drag until the two targets become check marks, then release. The plate seats and the next loose one is selected. A seated plate stays fixed. Interrupted touches restore their starting position.
- With the sheet focused, arrows move five sheet units, Shift with arrows moves one, and Enter or Space tries the drop. Tab reaches the other controls.
- Try the posters in turn. Watch the violet overlap against the fixed grain on the letters. The last poster should reveal a cat between two stalls. Pick each thumbnail and verify the picture and caption change together.

## Implementation choices

The existing Toy Box build supplies discovery, Home and counters. The toy uses browser APIs with zero additional runtime library bytes. The source is one folder and the tests live under scripts as for Pocket Atlas.

- The register in press.js stores each ink's offset from a fixed key. A single shared offset would lose a player's partial adjustments when changing tabs. The active plate identifies the next action. A circular release tolerance tightens from 17 to 8 units on a 500-unit sheet. Rule tests exercise all 17 plate orders across the five jobs. Adding rotation would require another control and tests for both ends of the plate.
- Native pointer capture in desk.js lets a drag leave the sheet. Native buttons select inks and navigate. A drag library such as interact.js (MIT, tens of kilobytes) would still need the same coordinate conversion and seating rules. Switching would replace the event handlers. Direct manipulation needs no simulation loop.
- Canvas 2D caches each ink and multiplies it over the paper before applying fixed grain. Precomposed pictures would hide the moving overlaps. PixiJS (MIT, hundreds of kilobytes depending on modules) would add a renderer for at most four layers. Moving to it would replace compositing and texture handling while keeping the model. Only the short paper animations run between inputs.
- All print drawings, paper grain and desk artwork are original code. Type uses local system fonts. The card is a source screenshot and the share image uses the repository's label template. No imported artwork, sound, remote services or persistent progress in the toy.
