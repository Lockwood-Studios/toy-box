# Pocket Atlas · W-0032

Added 2026-12-18. Fold a paper map to bring a hiker home. A practice fold leads to four walks, with trails printed on the reverse in the last one. The completed cover keeps all four walks until replay or reload.

Fixed 2026-12-18 (R-03672). An arrow now takes priority over any other crease underneath it. On Moonrise Peak, tapping the down arrow after folding right keeps the right flap in place and brings the top flap over it.

## Checking the toy

Run `node --test scripts/pocketatlas.test.mjs` from the repository root. The tests enumerate every ordered subset of the marked creases, including the unfolded sheet. They check one winning order per map and rule out a front-only solution on the last map.

For the browser regression test, use a running local dev server and the supplied Chromium connection. With `playwright-core` installed in the parent workspace, run `node scripts/pocketatlas.browser.mjs "$CDP_URL" "$DEV_URL"` from the repository root. Pass the browser WebSocket endpoint and the local site origin. The test plays from the board with mouse and emulated touch, aims at the painted arrows, checks the folded edges after every move and undoes a fold using the dashed line.

Open Pocket Atlas from the board. Tap a dashed line or arrow. Tap it again to undo, or reset the current map. The walker can be interrupted by another fold. At home, continue with the button below the map.

| Walk | Fold from these edges, in order | Check |
| --- | --- | --- |
| Pine Hollow | Left | The hiker braces at the raised edge, then crosses it again. |
| Otter Bend | Right | Left hides the hiker. Undo and recover. |
| Juniper Pass | Left, top | Top then left ends short. Unfold top and refold it. |
| Heron Marsh | Right, bottom | Top covers the cabin. |
| Moonrise Peak | Right, top, left | Blue marks replace red on all three flaps. |

Close the atlas to see the four routes, then walk again. Home returns to the board.

## Implementation choices

- **Paper and trails.** The board supplies discovery, Home and counting. There is no shared paper model in that interface. A full stack of two-sided cells at every coordinate could model arbitrary origami. For these fixed two-cell edge strips, replaying at most three folds gives the visible face and reflected directions directly. The last flap wins at an intersection. Removing any flap replays the others in order. Only adjacent reciprocal ends join. Arbitrary fold sizes or internal creases would require revisiting both the projection and strip drawing. The route tests give a baseline for that change.
- **Interaction and animation.** Native buttons handle touch, mouse and keyboard activation. The toy owns only the fold order and walk phases. Canvas 2D draws cached prints and projects the flap about its hinge. Elapsed time samples a predetermined walk, so no physics step or input polling is needed. A scene engine such as PixiJS (MIT, hundreds of kilobytes bundled depending on modules) adds a renderer and asset pipeline for two prints and one walker. Browser APIs cost zero extra library bytes. Switching renderers would replace the print, seam and cover drawing while retaining map data and route logic.
- **Art.** Original code in pocketatlas/print.js, atlas.js and index.html draws all scenery, props, lettering treatments and characters using browser primitives and system fonts. Board images derive from the toy and the repository's label template. No external assets, runtime packages, audio or saved progress.
