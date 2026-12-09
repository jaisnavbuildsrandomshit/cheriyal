# Cheriyal Studio Tour — Detailed Build Plan

**Status:** plan only. No implementation changes are authorized by this document.
**Working preview:** `http://127.0.0.1:8800/`
**Goal:** replace the sensation of advancing between separate slide cards with one continuous, carefully paced visit through a Cheriyal artisan's workshop. The room remains present; the camera, physical objects and object-linked annotations carry the presentation.

## 1. Experience principles

1. **One persistent place.** The audience stays inside the same workshop from the opening through Sources. The camera travels between real work areas; the room does not cross-fade into a new background for every topic.
2. **No camera cuts during ordinary navigation.** Moving to the next scene starts from the camera's actual current pose and velocity. The camera must never snap to a saved slide pose, restart an easing curve, or jump through furniture.
3. **Pauses are deliberate.** At a speaking stop, the camera eases to rest and holds so the presenter can speak. Advancing within that stop changes which object or detail is annotated; it does not shake or repeatedly reframe the camera.
4. **Content is tied to things.** A fine callout line grows from the physical feature being discussed to a small, readable in-world label. No large persistent right-hand slide panel.
5. **The artisan is part of the room.** The worker is present throughout the tour, painting at the bench. His motion is subtle in wide views and legible in the close workbench view.
6. **Keep the presentation, not just the spectacle.** Preserve the meaning and order of all 17 scenes, the speaking beats, speaker notes, source links, deep links, overview, presenter tools, and fallback. Recompose the content rather than silently deleting it.

## 2. Workshop-tour route and scene mapping

The existing scene sequence is the route order. The physical room already has the entry, worktable, mask wall, stage, scroll wall, under-stage storage, east-wall map/shelves and dispatch counter. Camera stops should be retuned only after a collision-tested graybox walk has been reviewed.

| Existing scene | Tour stop and physical focus | How the content becomes part of the room |
|---|---|---|
| `s01` — Opening | Just outside the open entrance, looking into the lit room | Establish the whole studio and its painted scrolls. A title inscription sits on a hanging scroll or small entry plaque; the camera begins the walk through the doorway. |
| `s01z` — Act I: The craft | Cross the threshold | The title is painted or carved on the door-side lintel. The camera turns toward the workbench instead of cutting to a divider slide. |
| `s02` — Material and non-material culture | First worktable view | Focus on the mask cross-section, wood, cloth, primer, paint, brush and ritual/story knowledge. Each speaking beat anchors one short callout to the relevant layer or tool. |
| `s04` — Syncretism | Move to the half-painted hero mask | Existing source streams become physical painted panels or ribbons around the mask. Callout lines terminate at the relevant motif or panel; the mask remains unobstructed. |
| `s05` — Symbolism | Glide to the mask wall | The camera approaches one hero mask, then moves its attention to specific sculpted features and their meanings. Use the existing research and sources; do not invent meanings to fill visual space. |
| `s05z` — Act II: The people | Turn from mask wall toward the stage | Use the room's existing sightline and a visible scroll edge to lead the turn. No separate act-title card. |
| `s03` — Imagined communities | Storytelling stage | The scroll and performer props become the focal point. Lines connect the explanation to figures, repeated forms, and the shared viewing space. |
| `s06` — Family as deep root | Close view of the genealogy scroll | A line traces the actual painted relationships on the scroll. Keep names/claims readable and only include what the original research supports. |
| `s07` — Cultural iceberg | Lower the camera to the under-stage store, then look back toward the performance space | The visible stage is the surface; the stored tools, scrolls and relationships below it support the performance. This is a physical reveal, not a literal iceberg inserted into the workshop. |
| `s07z` — Act III: The market | Rise and turn toward the east wall and dispatch area | The route follows the workbench/room edge toward exchange objects. The market-act label can be a small painted dispatch tag. |
| `s08` — Three diffusions | Approach the raised map board | Routes and place labels attach to the map. Every route and label must remain consistent with the original slide and its caveats. The line can physically follow the red thread on the map. |
| `s09` — Glocalization | Move along the craft shelves | Compare the local and adapted objects at close range. Callouts point to specific differences without hiding the craft objects. |
| `s10` — Status symbols | Turn to the dispatch counter and miniature goods | Object scale, placement and tags support the explanation. Existing wording and distinctions remain intact. |
| `s11` — Cross-cultural ethics | Settle on the counter's balance and objects | Use the balance as a visual metaphor only where it accurately supports the original point; do not imply that ethical questions have a simple numerical answer. |
| `s11z` — Act IV: The plan | Pull back into a whole-room view | Return to a high-level view with the artisan, bench, stage, map and counter visibly connected. A route/thread can connect next steps to the places where they would happen. |
| `s13` — Future plan and close | Travel toward the panorama scroll, then compose a final room-wide frame | The final view makes the whole studio read as one connected story. Future actions are attached to the appropriate scroll/object. |
| `s14` — Sources | Finish at a physical source/archive board or scroll rack | Keep every original citation and outgoing link. The board may be a world-space arrangement, but links remain real accessible HTML controls. |

**Navigation mapping:** the existing 17 scene IDs remain stable. Existing step numbers become annotation beats at a stop. A deep link such as `#s08.2` opens directly to the map stop and its third annotation; it must not force a full tour from the entrance. A normal next/previous press follows the room route and can be reversed.

## 3. Continuous camera-tour implementation

### Path construction

- Define a single ordered route through the room using camera eye positions, look targets, and safe intermediate points around the table, chair, stage and counter.
- Build the route as a centripetal Catmull–Rom or cubic Hermite spline with authored tangents. Use an arc-length lookup table per segment so travel speed depends on metres travelled, not the uneven spacing of control points.
- Add invisible collision volumes around walls, furniture, the artisan and hero masks. Validate the camera's near-plane volume—not only its center point—against them. Move a waypoint or control tangent if the camera clips or passes through a focal object.
- Keep camera eye height near a person's standing eye line for most of the tour. Lower only for the intentional under-stage reveal. Avoid artificial crane shots unless a composition requires one.

### Motion profile and orientation

- Use a time-step-independent trajectory. For a normal transition, ramp from rest to a comfortable walking pace, cruise along the path, then decelerate smoothly into the next stop. A minimum-jerk/quintic speed envelope is a suitable starting point; tune it by watching the actual tour, not by accepting a formula alone.
- At 60 Hz, camera position, look direction and field of view must change continuously. Interpolate orientation with sign-corrected quaternions or a stable look-ahead target; do not linearly interpolate wrapped Euler yaw angles.
- Keep the lens mostly constant. Use a gentle focal adjustment only when approaching a small detail; never substitute a sudden zoom for moving to it.
- Use at most a restrained, low-amplitude head/body motion. It must not shake text, make the painter wobble, or distract during speech.
- **Retargeting:** if the presenter reverses or advances during travel, re-plan from the current pose and velocity. Do not reset the camera to the previous stop. A short queue for rapid key presses is preferable to repeatedly cancelling and restarting the same move.
- **Arrival:** decelerate to zero, let the camera settle, then reveal the label. The room image itself does not fade or swap. During a spoken beat, hold the camera still unless a deliberate step calls for a small, smooth detail push-in.
- **Reduced motion:** bypass travel and land on the authored still composition. Do not leave the camera halfway between stops.

### Movement checks

The tour is not considered smooth merely because it looks smooth in one screenshot. Record the full forward and reverse route, rapid next/previous presses, mid-flight reversals, direct links, resizing, background-tab return, and reduced-motion behavior. There must be no visible position/orientation discontinuity at scene boundaries, no snap to a slide center, no lens jump, and no collision.

## 4. Object-linked text and annotation system

Each annotation is data, not hand-wired into a unique animation. A beat record should contain:

```text
sceneId, step, anchorObject, anchorPoint, labelText, sourceIds,
preferredLabelSide, maxWidth, revealStyle, optionalCameraShot
```

- **Leader line:** a smooth 3D curve/tube begins just outside the focal object's surface and travels to a clear label endpoint. Use a small set of consistent Cheriyal colors (ink, vermilion, turmeric/cream) and a fine stroke. Route it in front of the background but not across faces, hands, important mask features, or other text.
- **Label:** short type sits on a small ivory/cloth/paper tag at the endpoint. To stay readable, render the text as crisp HTML or a camera-facing tag while keeping the line and its anchor in world space. This is an annotation, not a replacement slide panel.
- **Reveal:** draw the leader line first, then reveal the label after the camera settles. On departure, retract it before or as the camera leaves. No full-screen transition overlays.
- **Density:** normally one primary annotation at a time; a second may remain only when comparison is essential. Labels should be readable at desktop and phone sizes, with a collision check against the face, controls, other labels and scene boundaries.
- **Content integrity:** migrate all meaningful claims from the existing 17 scenes into beats or linked notes. Do not force long paragraphs into tiny 3D text. The presenter/reader view retains the full explanatory wording, and sources stay clickable and attributable.
- **Accessibility:** world-space labels need equivalent DOM text, focus order and accessible names. Provide a control to show a clean text/reader view without the 3D layer.

## 5. The seated artisan: build specification

### Placement and silhouette

- Place the worker at the south/west side of the worktable, seated on a real chair with feet supported and weight aligned over the seat. Use a three-quarter pose: torso aimed toward the mask; head angled enough that the audience can read the face from the workbench shot.
- Keep the hero mask, brush tip, fingers and contact point visible as separate silhouettes. Test the camera stop from the actual presentation frame; do not judge only a close-up asset render.
- Keep the figure in the same position in every scene. Natural walls, furniture and occlusion determine when he is visible; do not teleport him between slides.

### Geometry and materials

Build the body from connected, jointed meshes rather than a stack of generic spheres/cylinders:

1. **Body blockout:** establish adult proportions and seated anatomy: pelvis, leaned torso, shoulders, neck, head, upper/lower arms, hands, thighs, bent knees, shins and feet. Check chair contact, floor contact, reach and silhouette before adding detail.
2. **Sculpted volumes:** use smooth custom meshes/ellipsoidal forms for torso and muscle transitions, tapered limb meshes between joints, distinct palms and thumbs, and separately shaped fingers. Avoid visible gaps at elbows, wrists, shoulders, collar and knees.
3. **Face and hair:** sculpt brow, eyelids, eye sockets, nose bridge/tip, nostrils, lips, ears and jaw. Add swept hair and restrained facial hair as shaped surfaces/curves, not random strand particles. The face is a fictional generic artisan; do not claim to depict a particular person or assume unsupported cultural identity.
4. **Clothing:** layer a work shirt/tunic, rolled cuffs, apron, waist cloth/trousers and footwear over the body. Add collars, hems, seams, folds, stitching, fasteners, pocket and brush wear. Use a restrained palette that belongs in the Cheriyal workshop without treating invented clothing as documentary evidence.
5. **Textures:** paint broad skin shading, cloth weave-like strokes, seams, dye variation and paint stains procedurally on UVs. No noise overlays, speckle or dot fields. Keep texture contrast and roughness believable under the room's fixed lighting.
6. **Chair and contact:** make a joined wooden chair with seat, legs, stretchers, back rails and a woven/wood seat surface. Add a small cushion only if the silhouette and posture need it. Feet, thighs and hands must visually contact their supports.

### Painting loop

- Use a parent/joint hierarchy: torso → shoulder → upper arm → elbow → forearm → wrist → hand → brush. Keep the opposite arm relaxed or braced on the table.
- Set the brush grip with thumb and fingers wrapping the handle. Put the bristle tip at the painted mask's surface on the opening pose.
- Animate one slow, short brush stroke across a specific mask area, a slight wrist follow-through, a tiny lift, and a controlled return to the start. Close the loop without an instantaneous reset. Keep the hand/brush within a few centimetres of the surface; it must never hover conspicuously or pass through the mask.
- Add subtle breathing and occasional posture settling, but no large idle sway. Freeze in a convincing brush-contact pose under reduced motion.
- Animate transforms only; do not rebuild geometry or recreate textures every frame. Verify contact from the camera's s04 stop and during the approach from s02.

**Realism target:** the current self-contained WebGL renderer supports custom geometry, painted textures, shadows and physically grounded lighting, but it is not a full film PBR/subsurface renderer. The in-scope target is detailed cinematic realism. Literal photorealism would require an approved high-quality rigged asset/texture pipeline and could conflict with the original one-file/offline constraint; do not promise it without changing that constraint explicitly.

## 6. Engineering and performance plan

- Keep `index.html` self-contained and use its existing WebGL renderer; no new runtime library or remote request. Leave `studio.html` untouched.
- Build meshes and textures once before the first tour move. Compile shaders, upload textures and warm shadow resources before the presenter starts; avoid first-use pauses at a scene stop.
- Merge immobile room and prop geometry by material. Keep only the artisan's joints and necessary moving props dynamic. Never rebuild a 3D mesh, shadow texture or label tree on every camera frame.
- Keep the primary light fixed. The camera moving must not force unnecessary full shadow-map rebuilds. Measure the animated artisan's shadow cost; if needed, use a stable, precomputed body shadow plus a small, inexpensive moving arm shadow.
- Do not do heavy DOM layout or text measurement every frame. Project anchors in a batched update and update only active annotations.
- Pause rendering when the deck is hidden or covered by overview/reader UI; resume and settle correctly when visible. Handle resize, WebGL context loss and restoration.
- **Target:** 60 fps on a representative desktop (16.7 ms/frame budget); target 60 on modern phones and at least 30 fps on the declared lower-tier phone test. Record average, p95 and worst frame gap during actual motion. A resolution/shadow-quality reduction is preferable to jerky camera timing.

## 7. Build gates and acceptance criteria

### Gate A — graybox route

Build only the path and room volumes. Rehearse all 17 stops forward/backward. Pass only if it is continuous, collision-free, naturally paced, and rapid retarget/reversal does not snap.

### Gate B — artisan workbench proof

Add the detailed seated worker, chair, brush grip and loop at `s04`; show callouts from the mask and one physical tool. Test the arrival, hold, loop, departure, phone framing and reduced-motion pose. Review this before redesigning every other scene.

### Gate C — annotation prototype

Implement the callout data format and accessibility/reader equivalence. Test a short annotation and a longer multi-beat explanation without the large side panel. Confirm source click targets work.

### Gate D — full scene conversion

Map all 17 scenes and all current speaking states to their objects, camera stops, callouts and sources. Compare every claim against the existing deck before removing its visible panel. No information is dropped without explicit approval.

### Gate E — full rehearsal

Run all 64 states forward and backward at 1920×1080 and 390×844; verify direct links, overview, presenter mode, notes, sources, reader view, reduced motion and no-WebGL fallback. Capture screenshots and a continuous tour recording. Inspect all important stops for line/text collisions, blocked artisan/mask views, camera clipping and frame-time spikes.

**Done means:** it reads as one visit to a real, richly detailed workshop; slide boundaries no longer create camera cuts or background swaps; the painter remains seated and paints continuously; every displayed annotation points to a real object; the full presentation remains usable, readable, accessible and reversible.
