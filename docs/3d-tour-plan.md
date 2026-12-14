# 3D tour in Word order, with every slide built into the room

Advisor plan for the builder (and readable by the group). Only `build/*` and `build.mjs` change, then `node build.mjs`
regenerates `vangogh/index.html`. The slide deck `index.html` and `content/` must not change.

Companion files (all in `/tmp/claude-0/s/414063244392/scratchpad/`):

| File | What it is |
|---|---|
| `script-readable.md` | The whole tour, scene by scene and step by step, in plain words: what appears in the room, what Van Gogh does and what he says. Start here for review. |
| `script-additions.js` | The builder's version of the same script: a full replacement for `build/script.js` (71 beats, Word order, every part aimed at an exhibit). |
| `exhibits-spec.js` | All 103 exhibit elements: name, position, which step and spoken line reveals it, animation, description, the exact words painted on it. This is the starting data for the new `build/exhibits.js`. |
| `airtype-additions.js` | The floating words and reader text for the new and changed scenes, the new order and titles, plus a list of deletions. |
| `gen/readable.cjs` | Rebuilds `script-readable.md` from the two `.js` files: `node gen/readable.cjs`. |
| `gen/coverage.cjs` | Content check: every number and name on every slide must show up in that scene's words, script or exhibits. It passes on the draft. |

---

## 0. The experience in one page (plain language)

You walk up a lane to a painted Cheriyal workshop. Van Gogh is your guide and presents every scene in the order
of the Word document. Each press of **Next** reveals one thing. Something is built or moves in the room, Van Gogh
points at it and says his line, and short words float beside it. Nothing from the slides is lost: big words are
painted on the objects, and every exact figure, hedge and citation also floats in the air or appears in the reader (**R**).

1. **Opening** (outside). A signboard reads "CHERIYAL · Scrolls, masks and the people behind them". A slate on the veranda asks "How many families still make Cheriyal masks?". Four tally boards swing down on the cloth rack, each with a different count (3 · 3–4 · 16 · 7), stamped "No two counts agree". A banner unrolls over the door: "The culture is not missing. The credit is."
2. **Material and non-material culture** (the painting bench). A finished mask comes apart in mid-air into its four layers: shell, cloth, primer, paint, each labelled. On a storyteller's tray, a cloth calendar unfolds 42 day-marks (the Katamaraju epic), a red cord ties a bard to a patron (mirasi rights), a worn scroll sinks into a bowl of water, and a veiled scroll stands for the taboo. A price tag then swings onto the mask.
3. **Imagined communities** (the storyteller's stage). Three painted figures stand up (painter, bard, patron) and red cords link them. Five pairs of name-tags drop from the stage rail, with two blank "?" tags for the unconfirmed pairings. The scroll on the stage unrolls ("the only archive"), and an old scroll sinks into a basin of river water.
4. **Syncretism** (back at the bench). A painted cloth on the wall shows five coloured rivers flowing into one mask. Each river lifts out as he names it. The Golconda river is dashed and stamped "not documented".
5. **Symbolism** (the mask in his hands). He turns the mask to show the crown, eyes, red ground and dot rows. Then a wall board opens with the framed GI certificate (no. 142) and two award medals (1983, 2004). It flips to "Lore vs evidence": the popular colour code is crossed with "UNVERIFIED", and beside it is a list of what is documented.
6. **Family as deep root** (the family-tree scroll). A travel trunk labelled "Cheriyal → Boduppal, Hyderabad · 2013" is tied by a thread to the tree. An apprentice's board has 25 notches beside a crossed-out "4–5 day workshop" flyer. A scroll of women drawn only in outline unrolls, with an empty name tag.
7. **Cultural iceberg** (the stage, low view). A blue waterline is painted along the stage. Below it hang four tags (pride, devotion, patience, consent). On top, the mask turns away and a plate and key chain turn in: "the surface moves, the base stays".
8. **Three kinds of cultural diffusion** (the map wall). A legend card shows three thread colours. A ladder in the corner carries three plaques (national, state and legal, artisans) that light from the top down. The red routes draw out across the map from Cheriyal. Under the map a row of objects pops up (scroll → mask → key chain → décor), followed by three brass levers and a cut grey thread ("contagious: not supported").
9. **Glocalization** (the shelves). Shelf plaques flip down tier by tier. A licensed print and an opening DIY kit appear. Finally all tiers glow: "Same craft. New object. New channel."
10. **Status symbols and reverse status** (by the door). A painted staircase on the wall holds four lots with wax-sealed tags. Each seal breaks to show its price (Rs 2,400 · Rs 10,000 · Rs 85,000 · no price). The counter scales tip toward the handmade mask ("up to 17%"), and three place plaques appear.
11. **Cross-cultural ethics** (the counter). A brass seal stamps "GI 142" and the scales settle level. A cord ring encloses one family of peg figures and leaves the trainees outside. Two price tags lie on a design sheet. Three ritual objects follow, then a tray of 100 tiles in which more than 60 turn grey.
12. **Deep-dive: reel series and verified maker card** (the counter from the other side; NEW). A phone on a stand shows a reel. A film strip of five painted frames unrolls on the wall, and the **verified maker card** stands at the counter front: named family, GI application 190, certificate 142, the holder trust, "valid to 19 Nov 2029". Tags for the three weaknesses, the two studies, a sand-timer (slow and fast shoppers), the Kolhapuri, Kashmir and IIT Madras checks, consent forms and a before/after logbook appear in turn.
13. **Five recommendations and future plan** (the back wall). A header board drops, then five cloth banners unroll one by one over the hanging scrolls, each with its first step, concepts and sources. A red ribbon underlines all five: "hypotheses, none tested yet".
14. **Close and questions** (the middle of the room; NEW). The camera pulls back to show the whole workshop. Four "real assets" glow in turn around the room. A long banner unrolls across a ceiling beam ("The culture is not missing. The credit is."), a small cloth drops beneath it with "Questions?", and Van Gogh bows.
- **Appendix: Sources** (outside again). A notice board beside the door holds one slip per source. **R** opens the full linked list.

---

## 1. Decisions

**D1. Act dividers are dropped** (s01z, s05z, s07z, s11z). Why:
1. The Word map has 14 scenes and no acts. Following it "exactly" means the progress counter can read "Scene 3 of 14", the same numbers the group uses in the document.
2. With imagined communities moved to scene 3, the deck's act groupings no longer hold. Act I "The craft" would contain a people concept, and the deck's own recap (s13: "Act II The people: families and patron communities") would contradict it. Regrouping would need act wording that exists in neither source, so it would be invented.
3. The dividers were 0-step stops. Their only technical job was as camera corridor points, and the VIAS below take that over.

The act wording disappears from the tour only. The deck keeps it. `gen/coverage.cjs` allow-lists this one deliberate omission.

**D2. Ids.** Existing ids keep their content. The new scenes are `s12` (scene 12, deep-dive) and `s13c` (scene 14, close). `s14` (Sources) stays last. Old act hashes redirect: `#s01z`→`s02`, `#s05z`→`s03`, `#s07z`→`s08`, `#s11z`→`s13`.

**D3. Speakers.** They follow the Word concept headings: C10=1, C2=2, C18=3, C1=4, C15=5, C6=6, C17=7, C8=8, C14=9, C20=10.
- Scenes 1, 13 and 14 are labelled "All 10 speakers". The deck already shows them that way, and the Word map says "To be assigned", so the deck is the only precedent.
- Scene 12 is labelled **"Speaker to be assigned"**. The deck has no scene 12, so there is no precedent, and the Word document says exactly "To be assigned" (L113-114). Inventing a number would state something false.

**D4. Titles use the Word map.**
- Concept scenes: "Material and non-material culture", "Imagined communities", "Syncretism", "Symbolism", "Family as deep root", "Cultural iceberg" (no "The"), "Three kinds of cultural diffusion", "Glocalization", "Status symbols and reverse status", "Cross-cultural ethics".
- Other scenes: "Opening", "Deep-dive: reel series and verified maker card", "Five recommendations and future plan", "Close and questions". "Sources" stays as the appendix.
- The kicker under each title also comes from the Word map or headings (table in A3).

**D5. Scene 13 is re-cut to fit the Word document.**
- Its step 0 was the deck's "Summary, four acts". It becomes the Word introduction to the recommendations (docx L475).
- The maker-card prototype moves to scene 12. Rec 1 keeps a one-line reference to it.
- Rec 3 uses the Word title "Turn the hierarchical halo into assets" (L495).
- The final "The culture is not missing… Questions?" moves to scene 14. Scene 14 is built from the Word Conclusion (L523), the "Not yet done" note (L55) and the thesis line (L124).
- s13 goes from 8 beats to 7, s12 has 8 and s13c has 4. Total: **71 beats** (was 64).

**D6. Hedges kept, unusable numbers left out.**
- Scene 12 says every Word limit: one sample, a mug and not Cheriyal, self-reported reach, "in development", no measured effect, the card does not claim every object is GI-certified.
- It does not quote the Socinova "89%" or the "20 million views" figure, because the Word document says not to use them on stage (L420, L422).

---

## A. Order, ids and steps: every place that encodes them

New order (id, steps = beats − 1): `s01 3 · s02 4 · s03 3 · s04 5 · s05 3 · s06 3 · s07 3 · s08 4 · s09 4 · s10 4 · s11 4 · s12 7 · s13 6 · s13c 3 · s14 0`.

**A1. `build/engine.js`**
- L44 comment: change "(s01, s01z, s14)" to "(s01, s14)".
- L50 STEPS: replace with the list above as an object `{ s01: 3, s02: 4, … s14: 0 }`.
- L51-71 STOPS: replace with this ordered list. The existing eye, target and fov values are unchanged. Two rows are new; the s05 comment line is kept:
  ```
  ['s01',[0.75,1.64,15.7],[-0.15,1.45,6.0],42], ['s02',[1.05,1.58,3.05],[-1.0,0.86,2.8],44],
  ['s03',[-0.6,1.55,-1.8],[-1.8,1.30,-5.0],44], ['s04',[0.52,1.60,1.91],[-1.25,0.98,2.85],44],
  ['s05',[-0.5523,1.3234,3.1631],[-1.1255,1.0835,2.9254],36], ['s06',[-1.2,1.50,-3.0],[-1.4,1.80,-5.95],40],
  ['s07',[-0.4,0.95,-2.4],[-1.8,0.25,-4.2],44], ['s08',[1.4,1.60,-3.2],[3.45,1.6,-4.3],42],
  ['s09',[1.2,1.50,-0.6],[3.4,1.15,-1.6],42], ['s10',[0.6,1.60,2.6],[2.0,1.0,4.4],44], ['s11',[1.6,1.45,3.2],[2.5,1.05,4.4],38],
  ['s12',[3.1,1.60,2.6],[1.8,1.25,4.6],46],      // NEW: counter from the east, front wall (film strip) behind
  ['s13',[0.6,1.60,-2.6],[0.6,1.7,-6.0],46],
  ['s13c',[0.4,1.65,3.5],[0.3,1.5,-5.0],52],     // NEW: the old Act IV view, the whole room behind him
  ['s14',[0.35,1.62,11.15],[-0.15,1.5,0.0],46]
  ```
- L73-78 VIAS: replace with:
  ```
  s01: [[0.3,1.63,12.6],[0.04,1.61,10.2],[0.0,1.6,6.9],[0.0,1.6,5.4]],   // absorbs s01z's eye + via: through the door centre
  s04: [[0.45,1.55,2.4]],
  s05: [[0.5,1.5,3.3],[0.55,1.58,1.6]],                                 // NEW: out of the close-up round the bench's east end, not over it
  s13c: [[0.06,1.61,5.2],[0.03,1.62,6.7],[0.15,1.62,9.0]]               // was s13's exit corridor, minus the two aisle points
  ```
  The other new adjacencies need no via; each was checked against OBSTACLES:
  - s02→s03 stays ≥0.6 m east of the worktable.
  - s03→s04 ends north of the table.
  - s07→s08, s11→s12 and s13→s13c all run straight down the open aisle.
  - s12→s13 passes x≈1.6 at the shelves' z.
- L79 `OUTSIDE_STOPS = ['s01', 's14']`.
- L88-97 OBSTACLES: add three front-wall boxes so `room.clearance()` also reports any eye that strays into the wall:
  - `['front-wall-l',[-3.5,0,5.88],[-0.62,3.4,6.12]]`
  - `['front-wall-r',[0.62,0,5.88],[3.5,3.4,6.12]]`
  - `['door-head',[-0.62,2.2,5.88],[0.62,3.4,6.12]]`

**A2. `build/exterior.js` L341:** change to `var w = Math.max(S.at('s01').w, S.at('s14').w);`. `S.at` returns `{w:0}` for unknown ids, so the old line would not crash, but it is dead code.

**A3. `build/presenter.js`**
- L28-49 META: replace with `[scene label, kicker, speaker]`. The title comes from `AT.title(id)`, a single source of truth.
  ```
  var META = {
    s01:['Scene 1 of 14','Front matter · Executive summary and verified facts','all'],
    s02:['Scene 2 of 14','Concept 10 · Material and non-material culture',1], s03:['Scene 3 of 14','Concept 2 · Imagined communities',2],
    s04:['Scene 4 of 14','Concept 18 · Syncretism',3], s05:['Scene 5 of 14','Concept 1 · Symbolism',4],
    s06:['Scene 6 of 14','Concept 15 · Family as deep root',5], s07:['Scene 7 of 14','Concept 6 · Cultural iceberg',6],
    s08:['Scene 8 of 14','Concept 17 · Three kinds of cultural diffusion',7], s09:['Scene 9 of 14','Concept 8 · Glocalization',8],
    s10:['Scene 10 of 14','Concept 14 · Status symbols and reverse status',9], s11:['Scene 11 of 14','Concept 20 · Cross-cultural ethics',10],
    s12:['Scene 12 of 14','Deep-dive and future plan','tba'],
    s13:['Scene 13 of 14','Recommendations drawn from concepts 1, 6, 8, 14, 15, 17, 18, 20','all'],
    s13c:['Scene 14 of 14','Conclusion','all'], s14:['Appendix','Appendices · Sources',0] };
  function titleOf(id){ return AT && AT.title ? AT.title(id) : id; }
  ```
  Delete A1..A4 (L29).
- L138-151 `updateCard`:
  - `nm = num ? names[num-1] : all ? 'All 10 speakers' : sv === 'tba' ? 'Speaker to be assigned' : ''`
  - `actEl.textContent = meta[0]`
  - `titleEl.textContent = titleOf(id)`
  - `spnameEl.textContent = nm || meta[0]`
  - `mobAct.textContent = meta[0].replace('Scene ','').replace(' of ','/')`
  - Every `meta[2]` becomes `titleOf(id)`. In L188 and L190 the handoff reads "Speaker 7's part: Three kinds of cultural diffusion.".
- L3-6 header comment: the speaker list.

**A4. `build/tour.js`**
- L18 STOPS: `[['s01',3],['s02',4],['s03',3],['s04',5],['s05',3],['s06',3],['s07',3],['s08',4],['s09',4],['s10',4],['s11',4],['s12',7],['s13',6],['s13c',3],['s14',0]]`
- L13-14 comment and L32: `SEATED = { s02:1, s04:1, s05:1 }`.
- L34-38 BENCH: drop s01z and add `s05: [['present',26],['present',20],['present',30],['hold',12]]`. Today step 0 of s05 falls back to 'work' while he talks about the mask's signals.
- L42-45: add `var FIXED = { s13c: [0.15, 0.6] };` (an aisle spot, ~3 m in front of the s13c camera, left of centre, clear of the worktable). In `chooseSpot` (L154), before the cache: `if (FIXED[id]) { var E=eyeOf(id,0); return {x:FIXED[id][0], z:FIXED[id][1], face:Math.atan2(E[0]-FIXED[id][0], E[2]-FIXED[id][1]), score:0}; }`.
- L48-55 SHOTS: add three entries.
  - `s03: { steps: { 3: { eye:[-0.6,1.5,-2.0], target:[-1.1,0.6,-4.2], fov:44 } } }` tilts down to the basin.
  - `s05: { steps: { 2: { eye:[0.1,1.5,3.6], target:[-2.6,1.35,2.3], fov:50 }, 3: { eye:[0.1,1.5,3.6], target:[-2.6,1.35,2.3], fov:50 } } }` pulls back to the painter and the board. The held-mask shot still drives steps 0-1, because `stepShot` checks `ov.steps` first and the s05 rig shot only applies when `ov.eye/target/fov` are unset.
  - `s10: { eye:[0.75,1.6,2.0], target:[2.9,1.3,3.9], fov:48 }` frames the price-ladder wall and the scales.
  - Tune all three until check E3 passes.
- L384-390 `indexOfHash`: add the alias map from D2.
- `chooseSpotWith` L166-167: also push `window.Exhibits.pointsFor(id)` into `feats`, so the spot keeps every aimed exhibit in frame.
- `Nav.grid` L61: build the floor with every exhibit in its revealed pose: `F = Exhibits && Exhibits.withAllShown ? Exhibits.withAllShown(function(){ return room.floor({force:true}); }) : room.floor()`.

**A5. `build/airtype.js`.** Apply `airtype-additions.js` in the order given in its header:
- deletions;
- the `X` points;
- the s05 re-alignment (fixes defect D2);
- s12, s13 and s13c beats;
- STOP_ORDER, STOP_TITLE and ZONES (L152-166);
- DECK edits;
- re-pointing existing beats at exhibits.

New API (presenter and leaders use it):
- `point(name)`: P or Exhibits.P.
- `part(k)`: if `cur.parts[k]`, merge it over the beat's words. Rebuild the block with the usual fade, update `feature/wide/tall/ceremony`, set `cur.key = id+'.'+step+':'+k` (leaders.js caches its route by key, L249) and update the live region.
- `aim(p)`: retarget `cur.feature` to p and bump the key.
- `enter()`: when `parts[0]` exists, show `parts[0]` at once, not the beat-level words.
- `readerHTML` `beatsOf`: list `parts` as sub-items.

**A6. `build/script.js`:** replace the whole file with `script-additions.js`.

**A7. `build.mjs` L5 ORDER:** insert `'exhibits.js'` after `'dressing.js'`. Exhibits must load before airtype.js, which reads `Exhibits.P` at load.

**A8. Other places checked.**
- `leaders.js` has no ids or order (s05 is mentioned in comments only).
- `masks.js` and `dressing.js` have no order. `dressing.js` L1089 uses `S.at('s11')`, which still exists.
- The engine's s05 special cases (L1510, L2132) keep id 's05'.
- BUILD-BRIEF.md and NEXT-WORK.md list the stops: update their stop tables to the new order.

---

## B. Staging: new stops, changed shots, camera continuity, guide spots

- **s12 Deep-dive.** Camera eye [3.1,1.6,2.6] → target [1.8,1.25,4.6], fov 46. It looks west-north-west across the dispatch counter, with the front wall (film strip at y≈2.4) and the door edge behind. The view differs clearly from s10/s11, which look east and south from the aisle.
  - **Props.** None existed for this scene (no card, phone or reel props in dressing.js or engine.js), so exhibits.js adds them.
  - **Counter front row** (z≈4.22, top y 0.95, west to east): maker card x 1.2 · design sheet 1.49 (existing cloth) · ring 1.78 · GI seal 2.0 · dolls 2.2 (existing) · scales 2.39 (existing) · tile tray 2.72.
  - **Counter back row** (z≈4.55): phone 1.28 · consent 1.15 · logbook 1.45 · parcels 1.76 (existing) · study 2.45 · timer 2.65 · check-label rack 2.62–2.82.
  - To make room, `A.hide()` the loose keychains and coasters on the front row (dressing.js L613-620, L660+). Keep the keychain stand: it is reel 4's "second life".
  - **Guide.** `chooseSpot` decides; expect him behind the counter (z 4.8–5.5) or at its west end (x≈0.9). Both are open floor.
- **s13c Close.** Camera eye [0.4,1.65,3.5] → [0.3,1.5,-5.0], fov 52: the whole workshop.
  - Guide FIXED at (0.15, 0.6), facing the camera.
  - The banner hangs from a beam at z −1.0, y 2.55–2.95, x −1.2…2.0, about 14° above the view centre (inside the 26° half-fov). It also clears every camera path, all of which run at y≈1.6.
  - s13 → s13c is a straight dolly back down the aisle (a reveal). s13c → s14 leaves through the door on the old s13 corridor.
- **Changed shots:** s03 step 3, s05 steps 2–3 and s10 (A4). E3 checks each one.
- **Walking.** The new order makes him walk bench → stage → bench → bench → back wall for scenes 2-6, about 6 m each way. The existing A* planner, the seat and rise logic and the 30 s arrival cap handle this. Expected waits are 6–9 s; check with `__guide.debug().log` len/ms.

---

## X. Exhibits: `build/exhibits.js` (new module; owner: builder)

**X1. Structure.**
```
(function (root) {
  var EX = [...];                 // from exhibits-spec.js; add per-element build(A, mats) functions
  var P = {}; EX.forEach(e => P[e.n] = e.at);
  root.Exhibits = { P, EX, setPart, pointsFor, withAllShown, glow, debug };   // set at eval time (airtype reads P on load)
  if (root.ArtisanRoom) ArtisanRoom.define(function (A) { /* build groups */ A.onFrame(update); });
})(window);
```
- Each element is one `A.group({ name: 'ex-' + n, static: false, pos, rot })`. Its geometry should be merged (`A.merge`) into one mesh per material.
- Mounts that never move (easels, rods, the ladder, the stage-skirt band, wall hooks) are separate `static: true` nodes, so the engine batches them.
- Painted text uses `A.mat({ color:'#ffffff', paint(ctx,w,h,P), texSize:[w,h], outline })` and the room's lettering style:
  - cream `#fbf0d8` on red `#a9291d` with an ink `#261710` contour, or ink on cream; Georgia bold;
  - a 1–2 px ink border and the red-ground and register bands from dressing.js's `panel()`.
  - Either export dressing.js's paint kit with one line (`root.CheriyalPaint = {panel, …}`) or copy the two helpers.
- **Legibility rule.** A lead word must have a cap height ≥ 4 cm when the camera is ≤ 3.5 m away (about 20 px at 1080p). Source tags may be smaller, because the floating words and the reader carry them verbatim.

**X2. Reveal state and timing.** For element e, let `g(e)` be the index in `Tour.beats` of `[e.id, e.step]`, `cur = Tour.index()`, `arrived` the index of the last `reveal` event, and `part` the last `setPart` for the current beat. Then:
```
target = g < cur ? 1 : g > cur ? 0 : (arrived === cur && part >= e.part ? 1 : 0)
v += (target - v) * (1 - exp(-dt * 4))      // reduced motion: v = target
```
- Hook `Tour.on('beat')` and `Tour.on('reveal')` lazily from `update`, because tour.js loads after exhibits.js.
- The presenter calls `Exhibits.setPart(id, step, k)` just before each spoken part (k counts script parts; the handoff line does not count). If the presenter is hidden (H), treat `part = 99` 1.2 s after `reveal`.
- Backward navigation retracts elements whose `g > cur`.
- Outside elements (s01*, s14Board) set `group.visible = S.outside > 0.001`, as exterior.js does. Every element sets `visible = false` while `v < 0.01`, unless its animation has a visible rest pose (see X3).

**X3. Animations (rest pose → revealed).**
- **swing:** folded 90° on its hinge, visible → hangs.
- **rise:** scale y 0, hidden → 1, overshoot 4%.
- **unroll:** cloth scale y 0 under a visible roll → 1, with the roll translating down.
- **lift:** layers nested in one mask → offsets 0.12 m apart (s02).
- **sink:** above water → 6 cm down and out of sight below the rim.
- **draw:** a tube re-generated for t∈[0,1] along its path (≤ 24 segments; rebuild only while v changes).
- **seal:** wax disc whole → two halves rotate ±35°, then the tag drops 8 cm.
- **flip:** rotate 180° about its vertical axis.
- **swap:** object A turns 180° away, then B turns in.
- **glow:** scale 1 → 1.06 → 1 over 0.6 s, plus a swap to a brighter material twin.

**X4. Where things go.** `exhibits-spec.js` holds first placements and avoids the four wall openings (engine.js L1010-1011): west shrine niche z 4.27–4.73, west cloth niche z −1.8…−1.4, east window z 0.5–1.9, east lota niche z 2.81–3.19. Areas used:
- outside: facade, veranda and cloth rack;
- bench east end;
- floor tray between the bench and the mask wall, at (−2.2, 1.3);
- west wall z 1.8–4.15;
- stage back edge, stage rail and the basin at the stage front;
- back wall left of the lineage scroll;
- stage skirt;
- map board, its ledge and the back-east corner (ladder);
- shelf edges;
- east wall z 2.2–3.95 (price ladder);
- counter;
- front wall above the hanging rail;
- the scroll-rail banners;
- a mid-room beam.

**X5. Physics of the visit.**
- The floor grid is built with everything shown (A4), so the guide never walks through an exhibit.
- Floor exhibits are only the s01 slate easel (veranda, east) and the s02 tray (corner): no aisle object.
- Cameras: any exhibit within 0.3 m of a route shows up in `room.clearance()`.

**X6. Budget.**
- At most **+110 draw calls** (roughly one per element, the rest batched).
- At most **+60k triangles**: use lathe and cyl LODs, ≤ 12 segments for small round things.
- Painted textures: ≤ [512,256] per label and ≤ [512,1024] for banners and cloths, at most 12 M texels in total. The engine atlases them; low quality scales them by 0.6.
- No per-frame allocation in `update`. Only elements whose v is changing are touched; `draw` tubes are rebuilt only while animating.
- Everything is built at define time, so the engine's warm-up covers its shaders. No lazy creation.

**X7. Pointing sync** (presenter.js `perform`, L198-208).
```
function aimPoint(a){ if(!a) return null; var k=a.slice(0,2), n=a.slice(2);
  return k==='x:' ? (root.Exhibits && Exhibits.P[n]) || null : k==='p:' ? (AT && AT.point ? AT.point(n) : null) : null; }
// in runBeat before perform: var pi = i - (pr.parts[0] && pr.parts[0].handoff ? 1 : 0);
//   if (pi >= 0) { AT && AT.part && AT.part(pi); root.Exhibits && Exhibits.setPart(b[0], b[1], pi); }
// perform: var p = aimPoint(part.aim);
//   seated:   'm:' → existing mask point pose;  p → VG.pose('indicate', {at:p, toward:FACING_VIEWER}) + G.forgetPose();
//   standing: 'point' → VG.gesture('point', p || beatPoint(b));  'open'/'wave'/'bow' unchanged
//   if (p && AT.aim) AT.aim(p);      // the leader line goes where his hand goes
```

**X8. Order of work.** Each scene is followed by screenshots at 1920x1080 and 390x844 and the E3 check. Priority: s12, s13c, s13, s01, s05, s10, s11, s02, s03, s08, s06, s07, s04, s09, s14.

---

## C. Script and words

- **Script.** `script-additions.js` is the whole new `build/script.js`: 71 beats, Word order.
  - Scenes 1–11 keep the content-checked deck lines verbatim (same step = same slide reveal). Only aims are added: s05 gains one split part at step 0 and the s13 rec-1 line points at the card.
  - The lines of s12, s13.0 and s13c carry docx line numbers in comments. Every claim traces to L55, L124, L134 or L413-523.
- **Readable version.** `script-readable.md` is generated from the script and the exhibit spec, so it never drifts. Re-run `node gen/readable.cjs` after any edit.
- **Floating words and reader.** `airtype-additions.js` holds:
  - the s05 re-cut with per-part words;
  - s12, with per-part reel words;
  - the s13 re-cut, s13c, DECK s12 and DECK s13c.
  - Source URLs are given only where the Word source list has them (L561-634). Fan et al. 2024 has no clear URL match, so it is marked "URL to be matched by the group".

---

## D. Polish defects (prioritised, concrete)

1. **P1 · Air words out of step with his line** (s05.1 showed "02 · Eyes" while he talked about the crown). The cause: airtype's s05 beats were offset by one step from the script (airtype 0 = crown; script 0 = "what a piece signals"). Two fixes:
   - realign the beats (airtype-additions A);
   - per-part words: `AirType.part(k)`, called from `runBeat`.
   Check every other stop the same way (E6). Its leads already match the script's step 0 line.
2. **P1 · Multi-target beats point at one spot.** Every script part now carries its own aim (`x:`/`p:`/`m:`). The presenter resolves it, his hand follows it, and `AirType.aim` moves the leader line with it.
   - The arm cannot reach targets far to his left: vangogh.js L1692-1693 clamps the arm direction. This is why at s13.3 he points at the wrong scroll.
   - Fix: in `gesture('point', target)`, if the target's yaw relative to his facing exceeds 40°, turn him in place (BODY turn, same mechanism as arrival) to `targetYaw − 25°·sign` before pointing, never turning more than 60° away from the visitor.
3. **P1 · Pole through Van Gogh at s03.0.** The right stage post is at (−0.7, −4.7): 9 cm thick, 2.62 m tall. It passes the spot test because `occluded()` samples every 4 cm on a thin ray, and one visible head sample is enough (tour.js L133-142, L184-185). Fixes:
   - **(a)** For the head and chest samples, use a "fat" ray: step 0.02 m and test the 3×3 cells around each sample point.
   - **(b)** Require both head samples (y 1.6 and 1.8) to be visible, plus two new samples at ±0.12 m perpendicular to the view at y 1.7.
   - **(c)** If no spot survives strictly, the relaxed pass keeps today's behaviour.
4. **P2 · Talking barely visible in wide shots.** vangogh.js changes:
   - **(a)** A speech-beat phase: `TALK.ph += dt*(1.15+0.35*sin(0.7*now))` and `TALK.beat = TALK.amp*pow(max(0,sin(TAU*TALK.ph)),3)`.
   - **(b)** Head (L1846-1849): nod `pitch += ta*(4.0*beat + 1.2*sin(TAU*1.7*now))` and sway `yaw += ta*3*sin(TAU*0.45*now+1)`, up from 1.7°/1.5°.
   - **(c)** Torso (L1682): `lean += 2.2*TALK.beat`, `twist += 3*TALK.amp*sin(TAU*0.3*t)`.
   - **(d)** Standing left-hand baton (bodySet, after the wave block): wrist target `SL + Fw*0.30 − 0.33·up + Lw*0.06 + up*0.05*beat + Fw*0.03*beat`, palm up, blended by `0.8*TALK.amp*(1-GEST.bow)*(1-GEST.wave)`. While `GEST.open` is active, the right hand bobs on the same beat.
   - **(e)** Reduced motion: none of these, only the mouth (as today).
   - **(f)** Caption indicator in presenter.js:
     - CSS `.pv-cap-l::after{content:'';display:inline-block;width:.55em;height:.55em;margin-left:.45em;border-radius:50%;background:#e3b34d;opacity:.25}`
     - CSS `#hud.talking .pv-cap-l::after{animation:pv-talk .9s ease-in-out infinite}`
     - CSS `@keyframes pv-talk{50%{opacity:1;transform:scale(1.2)}}`
     - Reduced motion: a static opacity of 1.
     - `perform()` adds `hud.classList.add('talking')`; `silence()` removes it.
5. **P2 · No gestures at the bench** (s02, s04, s05).
   - **(a)** While `TALK.amp>0.3` in the 'work' pose: freeze the stroke phase, lift the brush 1.5 cm off the mask, and blend the look to the visitor (`lookW` 0.9 → gaze `present`). He looks up and talks between strokes.
   - **(b)** In 'hold'/'present', the mask tilts ±4° on the speech beat.
   - **(c)** New pose `indicate {at}`: the mask stays in the cradle and the brush rests. The right arm opens toward `at` (the standing gesture maths, L1690-1699, with the seated shoulder), the head looks at `at` for 1.2 s and then returns to the visitor. If the brush hand-off is too costly in the rig, a fallback is acceptable: `present` with the mask turned toward `at`.
   - **(d)** BENCH s05 (A4).
6. **P3 · Leader-line route cache keyed only by beat:** fixed by the part/aim key in A5.

---

## E. Acceptance checks (builder runs; report numbers)

1. **Build and boundaries.**
   - `node build.mjs` succeeds.
   - `git diff --stat -- index.html content/` is empty (the deck is untouched).
   - No console errors at load (`lib.js` `errs`, ignoring GL driver noise).
2. **Order and labels.**
   - `Tour.count === 71`.
   - `Deck.scenes.map(s=>s.id)` equals the new order, and `AirType.allStops()` lists the same 15.
   - `walk.js` over all beats gives `BAD 0` and `ERRS []`.
   - In the log: the head reads "Speaker N · Concept …" with N per D3; s12 reads "Speaker to be assigned · Deep-dive and future plan"; s13 and s13c light all 10; titles are exactly STOP_TITLE; the step counters match A.
3. **Framing.**
   - For every script part with an aim, and every exhibit at its reveal beat: `room.projectStop(id, step, p)` is inside 3–97 % of the viewport at 1920x1080 and at 390x844, and `__guide.nav.occluded(q.eye, p)` is false. Zero failures, or a listed and justified exception.
   - The guide's head is in frame at every beat (`__spotWhy` shows no relaxed fallback except s11).
4. **Camera.** `room.clearance(0.005).under30cm` lists nothing new against the baseline. That includes the three front-wall boxes, so no eye goes through a wall.
5. **Guide.**
   - `__guide.debug().fails` is empty after a full walk.
   - Arrival within 30 s at every beat; the bench → stage → bench legs are under 12 s each.
   - s03.0: both head samples and the chest samples pass the fat-ray test (no post across him). Attach a screenshot.
6. **Sync.**
   - At every part of s05.1 and s12.6, `AirType.current().lead` equals that part's lead.
   - The leaders' `info.target` moves to the aimed point.
   - `Exhibits.debug()` shows the revealed set equals the X2 rule after forward, backward and deep-link jumps (`#s10.3`, then `#s02`).
   - Reduced motion snaps everything.
7. **Content.**
   - `node gen/coverage.cjs content/deck-content.txt build/airtype.js build/script.js <spec-or-exhibits>` prints `COVERAGE OK`.
   - `grep -E "89%|20 million" vangogh/index.html` finds nothing in the tour text.
   - Each s12, s13.0 and s13c script line has its docx comment.
   - DECK s14 still holds every source link, and R opens it.
8. **Talk visibility.** At 1280x720 on s06.0 and s13c.0, while a line is on, over 2 s:
   - head-top screen motion ≥ 3 px peak-to-peak;
   - left-hand motion ≥ 6 px (projection of `vg-head` / `vg-hand-l` positions);
   - `#hud.talking` toggles with each part.
   - Seated (s02.2): the hand moves ≥ 40 px toward the projection of the `indicate` target.
9. **Performance.** `room.stats()` before and after, on the same machine, at default and low quality:
   - draws ≤ +110;
   - triangles ≤ +60k;
   - median frame time ≤ 1.25× baseline;
   - no long tasks > 100 ms when an exhibit reveals.
10. **Review pack for the user.** Screenshots of every step of s01, s02, s05, s10, s12, s13 and s13c, plus one step of every other scene, at 1920x1080 and 390x844. Name them by beat key, and attach `script-readable.md`.

## Phases

1. **Order, titles, speakers, new stops and script (A, B, C).** Exhibits.js ships as a stub holding only `P`, `EX` and no-op functions, so aims resolve. This phase alone delivers the Word order.
2. **Polish (D1-D6).**
3. **Exhibits** scene by scene in the X8 priority order. Each scene is closed with E3, E7 and screenshots before the next starts.
