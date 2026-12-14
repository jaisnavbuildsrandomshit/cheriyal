# Studio rebuild — build brief

**Worktree:** `C:\Users\icg50\cheriyal-studio` (branch `studio`, from the published `main`).
**Local preview:** `http://127.0.0.1:8811/` (serve this worktree).
**Publish:** not until the owner approves. Do not touch `studio.html`, the `cheriyal-workshop` worktree, or `main`.

## Pipeline

The shipped page is one self-contained `index.html`, but **nobody edits it by hand**.
Sources live in `build/`, one file per owner. After changing your file run:

```
node build.mjs
```

That concatenates `build/` modules in this order into `index.html`:
`engine.js → masks.js → dressing.js → exterior.js → vangogh.js → airtype.js → tour.js`.
No external libraries, no network requests at runtime, no build tooling beyond Node.

**Never edit `index.html`, `shell.html` or another owner's file.**

## Content source of truth

`content/deck-content.txt` is the extracted text of the original 17-scene deck: on-slide copy, speaker notes and every citation with its URL. **All presentation copy must come from that file.** Do not invent a claim, number, date or name. Regenerate it with `node content/extract-deck.mjs` if the source deck changes.

## What this is

A single continuous 3D tour of a Cheriyal mask workshop, presented as one room you walk through. There are no slides, no panels, no text boxes.

The room is painted Cheriyal: flat vermilion grounds, bold black ink contours, gold and cream borders, warm lamplight, dense physical clutter.

**Inside it sits one deliberate outsider: a Van Gogh-style painter, working on a Cheriyal mask.** He is the only impasto figure in the room — thick directional paint, no ink outline, cooler light, cobalt and chrome yellow that appear nowhere else. He must look *out of place on purpose*, and it must read as intent, not as a mistake.

## Required experience

1. **One continuous camera.** Street → courtyard → doorway → workbench → mask wall → stage → map → shelves → counter → back out. No cuts, no cross-fades, no background swaps. Advancing starts from the camera's current pose and velocity; reversing retraces it; rapid presses queue instead of thrashing.
2. **Completely smooth.** 60 fps target at 1920×1080 on this machine. The current build drops to 13–16 fps during some transitions; that is the bar to beat. No hitches on first use of a scene: pre-warm shaders, geometry, textures and fonts.
3. **The explanation ceremony.** At concept beats the painter lifts the mask, the camera moves in until the frame holds only his hands and the mask, then he turns it and points with his index finger at one feature at a time. Words appear in the air beside that feature — crisp type, no box, no panel — then retract before he moves on.
4. **No particles.** No dust, no speckle, no stipple, no fuzzy halos, no animated dot fields. Van Gogh's brushwork is *static painted texture* with directional strokes that catch light — that is allowed and expected. Anything that reads as noise on screen gets cut.
5. **Content integrity.** All concepts, claims, notes and sources from the original 17 scenes must survive in some form. Long prose belongs in notes/reader text, not floating in the room.

## Ownership

| Owner | File | Scope |
|---|---|---|
| Opus (xhigh) | `build/engine.js` | Renderer, room shell, courtyard and street geometry, lighting, continuous camera, performance and pre-warm |
| Opus (xhigh) | `build/vangogh.js` | The painter: body, rig, hero hand, pose library, mask-lift and pointing animation, brushwork materials |
| Sonnet A (medium) | `build/dressing.js` | Bench clutter, jars, brushes, scrolls, cloth, counter, shelves, storage, tools |
| Sonnet B (medium) | `build/airtype.js`, `build/tour.js` | Words-in-air layer, beat data, ceremony state machine, navigation, accessibility/reader |
| Terra 1 (medium) | `build/exterior.js` | Street facades, shopfront, courtyard props, vegetation, distant roofs, sky |
| Terra 2 (low) | `build/textures.js` (optional) | Repetitive variants, wear/decal textures, documentation |
| Sol (medium) | none | Independent review: renders, frame times, console, legibility, collisions. Reports only |

## Engine API contract (keep backward compatible)

Existing modules call these; do not break them:

```
ArtisanRoom.define(function (A) { ... })
A.box / A.cyl / A.lathe / A.ellipsoid / A.tube / A.extrude / A.relief / A.sheet / A.mesh / A.merge
A.mat({ color, rough, metal, paint(ctx,w,h,P), texSize, outline, side, emissive })
A.add(geom, mat, opts) / A.group(opts)      // opts: at, pos, rot, scale, parent, name, static, shadow
A.on(anchor, u, v) / A.anchor(name) / A.hide(name)
A.onFrame(function (S) { ... })              // S: time, reduced, G, id, step, at(id) -> {w, k}
A.stop(id, { eye, target, fov, steps })

ArtisanRoom.mount({ canvas, inset, reduced, quality, onFallback, initial })
room.seek(id, step, animate) / pause / resume / resize / destroy / check() / stats() / fallback
```

Additive changes are fine (new anchors, new options, new helpers). Renaming or removing is not.

## Scene stops

`s01 s01z s02 s04 s05 s05z s03 s06 s07 s07z s08 s09 s10 s11 s11z s13 s14`

`s01`/`s01z`/`s14` are outside-facing and now need real exterior geometry.
`s02`/`s04` are the workbench. `s05` is the mask wall and the showcase for the ceremony.
The rest are stage, scroll wall, under-stage store, map wall, shelves, counter, closing panorama.

## Verifying your own work

- `node --check build/<yourfile>.js` — syntax.
- `node build.mjs` — assemble.
- Serve: `py -3 -m http.server 8811 --bind 127.0.0.1 --directory C:\Users\icg50\cheriyal-studio`
- Screenshots / rehearsal: `node C:\Users\icg50\AppData\Local\Temp\opencode\cdp.mjs --url http://127.0.0.1:8811/ --w 1920 --h 1080 --wait 3000 --port 9390 --rehearse`
- Console must be clean. Check 1920×1080 and 390×844.
- Report: what changed, measurements (fps, triangles, file size), screenshot paths, known limits.

## Tone of the art

Dense, warm, handmade, slightly worn — a room where work happens. Not a museum diorama, not a game level, not stock 3D. Every object should be recognizable as itself at arm's length and hold up close.
