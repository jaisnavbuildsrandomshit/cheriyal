# Resume note — Cheriyal workshop build

**Status (13 Dec 2026): PAUSED at the user's request. All Opus/Sonnet/Haiku agents have stopped. Do not start agents, build, commit, push or publish until the user resumes work.**

## User's requested priority/order
1. **Content fidelity first:** relate the entire guide to the 17 original slides from `https://github.com/jaisnavbuildsrandomshit/cheriyal` (local original checkout: `C:\Users\icg50\cheriyal-workshop`, branch `proof/workshop`). Preserve notes, sources, exact caveats/qualifiers, uncertain claims and contradictions. Do not invent claims.
2. **Tour and mask ceremony second:** Van Gogh begins seated at the mask table, picks up the mask, holds it out toward the camera during the ceremony, and points at the named features. He safely returns the mask and brush, stands, physically walks around the workshop, stops beside exhibits, gestures and explains the whole place, and eventually returns to sit at his own fixed chair. No chair sliding, teleporting or walking-in-place.
3. **Shadows third.**
4. Optional after core tasks: more room clutter and a cute black cat walking naturally through a safe floor path, if performance remains good.

The painter should look substantially more convincing and recognizably Van Gogh-inspired while remaining an original sculpted/impasto model (no photo or painting mapped onto the mesh). Hands remain warm human skin, distinct from mask/cuffs. Leader lines remain dark warm ink, not blue. No slide panels or particles.

## Stopped agents / saved work
- **Opus 5.5 Medium checkpoint completed** in `build/vangogh.js`, `build/tour.js`, `build/engine.js`, `build/leaders.js` plus a generated `index.html`.
  - Real articulated stand/walk with fixed chair, collision-aware paths and foot planting; mask/brush are returned before walking; S05 crown pointing arm now clears mask face; S11 has a guide position behind the counter; full-rate rendering while moving; arrival gate for explanations; ink leaders.
  - Every changed module passed `node --check` and an s10.4→s11 smoke test had no console errors.
  - Full-route proof run from before the latest corrections is stale. After corrections, full 64-beat forward/back/rapid/deep-link pass has NOT been rerun.
  - Remaining known risks from Opus report: travel to s05z takes ~15 sec and copy waits until he arrives; some stops previously lowered resolution to 72% (warmup/recovery adjustment improved s14; s02/s05/s10 may still drop); clearances can be as tight as 0.275 m; one intentional deep-link placement jump. Whole-room textures reported ~171 MB desktop / 48–59 MB mobile; painter textures ~65.7 MB. Last full-run GPU metrics are approximate and thermally noisy.
  - Evidence: `C:\Users\icg50\AppData\Local\Temp\claude\fc06e02d934e7700\bc58bf8e-07fb-48f5-9d98-5ea9e0b220c8\scratchpad\` (`f-s05.*`, `s11d-*`, `perf-d*.json`, `perf-m.json`, `proof2/`, `proofm/`).
- **Sonnet 5.5 Medium content-only pass completed** in `build/airtype.js`.
  - Keeps the existing beat count/order/leader targets; adds floating explanations/qualifiers and reader material, including missing s03 pairings, s05 color-code caveat, s07 source-confidence qualifier, s10 workshop/DIY tier and handmade-premium limitation, s11 “illustrative squares, not a count” and “Bose (as cited in the report)”. s14 reader includes 51 report links. `node --check build/airtype.js` passed.
  - IMPORTANT: Sonnet did NOT run `node build.mjs`; current `index.html` is stale relative to the final `airtype.js` changes. Visual checking at 390×844 is still needed for s03 beat 2, s05 beats 3–4, s10 beat 1.
  - Before content edits, `content/deck-content.txt` was outdated (missing some script/diagram text and some animated values). Sonnet did not edit it; use original `cheriyal-workshop/index.html` as authority for the next audit.
  - Pre-edit Sonnet snapshot: `C:\Users\icg50\AppData\Local\Temp\claude\fc06e02d934e7700\4da5de9b-9ef7-43aa-8718-8a4183b8cf12\scratchpad\airtype.before.js`.
- **Haiku source audit** is partial at `C:\Users\icg50\AppData\Local\Temp\opencode\haiku-source-audit-v2.txt`. It covered the original-vs-extract crosswalk for all 17 scenes and original hedges/contradictions, but its airtype findings predate Sonnet's final edit. It did not edit project code.
- Earlier audit (also pre-Sonnet) is at `C:\Users\icg50\AppData\Local\Temp\opencode\haiku-deck-audit.txt`.

## Exact next actions after user resumes
1. Read this note and current `git status`; preserve the dirty tree and screenshots. Do not clean/reset anything.
2. Have Haiku do the final read-only source audit of the post-Sonnet `build/airtype.js` against the original deck and report all missing/deviant text, qualifiers, notes, citations, scene count, without editing project files.
3. Verify `node --check build/airtype.js`; then run `node build.mjs` (the only allowed generated-page writer) to integrate it. Do not publish.
4. Inspect the local page at desktop and mobile, especially content layout stops above and the sit → lift/show mask → return mask → rise/walk route. Check the new floating copy still avoids mask/hands and all sources/reader content remains present.
5. After content is accepted, assign **Opus 5.5 (heavy pass)** to improve the model/tour as requested, using existing walking API (`VanGogh.guide({path, yaw, point, look, instant})`, `guide({seat:true,path})`, `VanGogh.body()/state()`, `room.floor()`, `room.projectStop()`, `Guide.set()/present()`). Preserve fixed chair and no-teleport walking. Optimize s05 path/hold toward camera and no-mask-blocking finger.
6. If tour passes, assign **Sonnet 5.5 (medium)** to optional workshop clutter/cat in `build/dressing.js` only, after coordinate ownership. Test cat never collides with human, props, route or ceremony; can omit if risky.
7. Upgrade shadows last (Opus owns `engine.js`), and measure clear before/after, console, GPU, scale and memory. Avoid shadow streaks, blur/noise, and avoid dropping sustained performance.
8. Haiku runs syntax/build/route verification chores after code freezes. Final full 64-beat forward/back/rapid queue/deep-link at desktop/mobile; record fps/GPU/render scale, console, path/clearance, text overlap and shadow measures. Open `C:\Users\icg50\cheriyal-studio\index.html` locally and get user approval.
9. User previously requested GitHub Pages publishing, but work is currently paused and additional features have since been added to scope. Confirm that publishing is still wanted after showing the final local build. Never publish without current go-ahead.

## Files and repo
- Project/worktree: `C:\Users\icg50\cheriyal-studio`, branch `studio`, remote `https://github.com/jaisnavbuildsrandomshit/cheriyal.git`.
- Source modules are in `build/`; generated `index.html` is assembled by `node build.mjs`.
- The current project has many uncommitted edits and untracked `content/`, `build/leaders.js`, and `shot-*.jpg` captures. Preserve all of them.
