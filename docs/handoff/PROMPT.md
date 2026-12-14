# Prompt: build the Cheriyal 3D Van Gogh tour

Copy everything below the line into the model. Attach or point it at the files listed in "Files you have".

---

You are a senior WebGL and front-end engineer. You are finishing an interactive 3D presentation about **Cheriyal art** (painted scrolls and masks from Telangana, India), made by a student group for a World Cultures course. In a painted 3D Cheriyal workshop, a Van Gogh-inspired painter acts as the guide. He presents the group's whole talk: he walks to each exhibit, points at it and "speaks" his lines as captions.

## Goal

Make the 3D tour at `vangogh/index.html` present **all** the content of the group's slides and Word research document, **in the Word document's order**. Every piece of slide content should be built creatively as a physical object in the 3D room (103 objects are specified). Van Gogh presents each one with gestures and captions.

## Repository

- GitHub: `jaisnavbuildsrandomshit/cheriyal`, branch `claude/affectionate-goodall-3xclm7`. Work on that branch or a branch made from it.
- Live site (GitHub Pages from `main`): `https://jaisnavbuildsrandomshit.github.io/cheriyal/`
  - `/` is the **slide deck**: `index.html`, about 1.2 MB, one self-contained file.
  - `/vangogh/` is the **3D tour**: `vangogh/index.html`, generated.
  - `/studio.html` is a separate Mask Studio. Don't touch it.

## Hard rules

1. **Never edit `index.html` (the slide deck) or `content/`.** The slides must stay exactly as they are. Check with `git diff --stat index.html`, which must be empty.
2. The 3D page is generated. Edit only `build/*.js`, `build/shell.html` and `build.mjs`, then run `node build.mjs`. That writes `vangogh/index.html`. Never hand-edit the generated file.
3. No external libraries, no network requests at runtime, no WebGL frameworks. The engine is a custom dependency-free WebGL2 renderer in `build/engine.js`.
4. **Content integrity:** every spoken line, painted word and floating word must come from the slide deck's text, its speaker notes, or the Word research document. Do not invent claims, numbers, names, dates or sources. Keep every hedge exactly ("unverified", "attributed claim", "hypotheses, none tested yet", "illustrative, not counts", "not documented"). The Word document says not to use the "89%" and "20 million" figures on stage, so leave them out.
5. Captions only: no speech or audio. The viewer clicks **Next** to advance, and **Play** is an optional auto-tour that starts paused.
6. No particles, dust or noise effects. The art style is painted Cheriyal: flat vermilion grounds, bold black ink outlines, gold and cream borders, warm light. Van Gogh is the one deliberate outsider, with impasto cobalt and chrome yellow.
7. Respect `prefers-reduced-motion`. Keep the console clean. Target 60 fps at 1920×1080 on a normal laptop GPU, and it must work at 390×844 (phone).

## Structure of the 3D build

`build.mjs` joins these modules in this order into `vangogh/index.html` (shell: `build/shell.html`):
`engine.js → masks.js → dressing.js → [exhibits.js, new] → exterior.js → vangogh.js → airtype.js → leaders.js → script.js → presenter.js → tour.js`

| Module | Role |
|---|---|
| `engine.js` | `ArtisanRoom` renderer, room shell, camera `STOPS` and `VIAS` (corridor points), lighting, performance, pre-warm. API in `BUILD-BRIEF.md`: `A.box/cyl/lathe/ellipsoid/tube/extrude/relief/sheet/mesh/merge`, `A.mat({color, rough, paint(ctx,w,h,P), texSize, outline})`, `A.add/group`, `A.on/anchor/hide`, `A.onFrame(fn(S))`, `A.stop(id,{eye,target,fov,steps})`, `A.keepOut`, `A.project`. |
| `masks.js`, `dressing.js`, `exterior.js` | Props, clutter, street and courtyard. |
| `vangogh.js` | The painter: rig, walking, fixed chair, mask ceremony, `VanGogh.guide({path,yaw,point,look})`, plus a talk layer `VanGogh.talk(on)` and `VanGogh.gesture(name,target)`. |
| `airtype.js` | Floating words for every beat, plus the plain reader (key R) with all sources. |
| `leaders.js` | Ink leader lines from a word or hand to a feature. |
| `script.js` | Van Gogh's narration: `SCRIPT[sceneId][step] = {handoff?, parts:[[gesture, line, aim?]]}`. |
| `presenter.js` | Info card (scene N of 14, speaker, topic, 1–10 speaker strip, step), caption bar, controls (Back, Play (K), Next, Replay, Read (R), Hide (H)), `SPEAKER_NAMES` and `?speakers=a,b,…`. |
| `tour.js` | Beat list `STOPS`, navigation, guide spots and paths per stop, arrival gate (he speaks only after he arrives), `window.Tour` API. |

## Current state

- **Done** (commit `ae9bce7` and earlier): Van Gogh presents all 64 steps in the *slide* order (17 stops including 4 act dividers). It has captions, the speaker card and strip, and the controls. The 2D prototype was removed.
- **In progress** on the branch (WIP checkpoint commits `664e25b` and later): someone else started phase 1 below. Check `git log`. Finish it or redo it, whichever is cleaner.
- **To do:** the three phases in the plan.

## What to build: follow the plan exactly

The plan is `docs/VAN-GOGH-3D-TOUR.md`, section 4. It has the experience overview, decisions D1–D6, sections A–E with file:line edits, the exhibits module, and acceptance checks E1–E10. Read the whole file first. Summary:

**Phase 1: Word order and script**
- 14 Word scenes plus the Sources appendix makes **15 stops and 71 beats**: Opening · Material and non-material culture (Speaker 1) · Imagined communities (2) · Syncretism (3) · Symbolism (4) · Family as deep root (5) · Cultural iceberg (6) · Three kinds of cultural diffusion (7) · Glocalization (8) · Status symbols and reverse status (9) · Cross-cultural ethics (10) · **Deep-dive: reel series and verified maker card (new, `s12`)** · Five recommendations and future plan · **Close and questions (new, `s13c`)** · Sources.
- Drop the act-divider stops `s01z/s05z/s07z/s11z` and redirect their hashes (`#s01z→s02`, `#s05z→s03`, `#s07z→s08`, `#s11z→s13`).
- Speaker labels: concepts 1–10 as above. Scenes 1, 13 and 14 read "All 10 speakers". Scene 12 reads "Speaker to be assigned".
- Replace `build/script.js` with `docs/handoff/script-additions.js`. Apply `docs/handoff/airtype-additions.js` to `build/airtype.js`.
- Add cameras and guide spots for the new stops, and fix camera corridors (VIAS) so no move passes through a wall.

**Phase 2: polish**
- At s03 a wooden pole slices through Van Gogh. Use a stricter visibility test for his spot.
- At s05 the floating words say "Eyes" while he talks about the crown. Sync the floating words per spoken part.
- Make talking visible at wide shots (head nod, torso, left-hand gesture, a speaking dot in the caption).
- Add a seated "indicate" gesture at the bench.
- Give each spoken part its own pointing target, with a turn in place when the target is far to one side.

**Phase 3: the 103 exhibits**
- Build them from `docs/handoff/exhibits-spec.js` into a new `build/exhibits.js`. Each record has a name, position (metres), the beat and part that reveals it, an animation (rise, unroll, swing, flip, lift, seal, sink, draw, glow, swap), a description, and the exact painted text.
- Van Gogh points at each exhibit as it appears.
- Re-check every position: clear of furniture, wall niches and the guide paths, and inside the camera frame of its step.
- Keep within the budget of about +110 draw calls and +60k triangles. Pre-warm textures and shaders.
- Build complete scenes one at a time.

## Files you have

- `docs/VAN-GOGH-3D-TOUR.md`: everything in one file (status, readable script, the table of 103 objects, the full plan).
- `docs/van-gogh-script.md`: the readable script.
- `docs/handoff/script-additions.js`: the new `build/script.js`, 71 beats.
- `docs/handoff/exhibits-spec.js`: the 103 exhibits.
- `docs/handoff/airtype-additions.js`: floating words and reader changes.
- `docs/handoff/word-research-document.txt`: the text of the Word research document. This is the source of truth for order, titles and the new scenes.
- `docs/handoff/gen/coverage.cjs`: the content check. Run `node docs/handoff/gen/coverage.cjs index.html build/airtype.js build/script.js build/exhibits.js`. It must print `COVERAGE OK`.
- `docs/handoff/gen/readable.cjs`: regenerates the readable script.
- `BUILD-BRIEF.md` and `NEXT-WORK.md` in the repo root: engine API and history. Their old note that `build.mjs` writes `index.html` is outdated: it now writes `vangogh/index.html`.

## How to verify

1. `node --check build/*.js` on each file, then `node build.mjs`, then `git diff --stat index.html` (must be empty).
2. Serve the repo (`python3 -m http.server 8000`) and open `http://127.0.0.1:8000/vangogh/`.
3. Walk all 71 beats forward and back, with fast repeated Next presses and deep links (`#s05`). Check that:
   - the console has no errors;
   - every beat shows its lines;
   - Van Gogh arrives before he speaks, points at the right exhibit, and never walks through or stands behind props;
   - exhibits are legible and in frame;
   - the card and caption never cover him.
4. Run `coverage.cjs` (must print COVERAGE OK).
5. Take screenshots of every stop at 1920×1080 and some at 390×844, and look at them.
6. Measure fps on the heaviest stops.

## Deliverable

Commits on the branch, one per phase, with clear messages. Then a short report:
- what was done;
- the checks run and their results;
- screenshots;
- anything from the plan that wasn't done, and why.

Don't merge to `main` without the owner's approval.
