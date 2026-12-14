# Cheriyal 3D tour with Van Gogh: everything in one file

This file holds the whole project for the 3D Van Gogh tour: what it is, the decisions, the full script, every object built in the room, and the technical plan.

## Contents
1. Status
2. The script (every scene, every step)
3. Every object in the 3D room (103)
4. The full plan (experience overview, decisions, technical sections)

## 1. Status

- **Slides** (site root): the clean slide deck, unchanged, no 3D.
- **3D Van Gogh tour** (`/vangogh/`): built from `build/` with `node build.mjs`.
  - Done and pushed: Van Gogh walks the workshop and presents all 64 slide steps in slide order, with captions, the speaker card and 1–10 strip, Next/Play/Replay/Read/Hide controls.
  - Being built now from this plan: Word-file order (14 scenes + Sources, 71 steps), new scene 12 (deep-dive) and scene 14 (close and questions), polish fixes, and all 103 objects below.
- **Speakers:** numbers 1–10 in Word order (C10=1, C2=2, C18=3, C1=4, C15=5, C6=6, C17=7, C8=8, C14=9, C20=10). Scenes 1, 13, 14: all 10 speakers. Scene 12: speaker to be assigned.
- **Voice:** captions only. **Pacing:** viewer clicks Next; Play is optional.
- **Content rule:** every line comes only from the slides' text and notes or the Word research document.

## 2. The script


Generated from `script-additions.js` (what he says and does) and `exhibits-spec.js` (what is built in the room). Each step is one press of Next. Lines in quotes are exactly what appears in his caption. Text in the room is shown in «guillemets».

### Scene 1 · Opening

**Speaker:** All 10 speakers  
**Where we are:** Outside, walking up the lane to the workshop door. Van Gogh waits on the veranda.

### Step 1 of 4  (beat 1)

*In the room:*
- A painted shop signboard hung on the facade left of the door: red ground, ink border, cream letters. «CHERIYAL · Scrolls, masks and the people behind them»

*Van Gogh:*
- waves: "Cheriyal: scrolls, masks and the people behind them."

### Step 2 of 4  (beat 2)

*In the room:*
- A slate on a wooden easel on the veranda, a chalk question and a big chalk question mark. «How many families still make Cheriyal masks? · Take a guess. · ?»

*Van Gogh:*
- points to “How many families still make Cheriyal masks?”: "Before we begin: how many families still make Cheriyal masks? Take a guess."

### Step 3 of 4  (beat 3)

*In the room:*
- Four painted tally boards swing down one after another on the cloth rack, each with a different number of tally marks, so they visibly disagree; a red cloth strip below joins them. «3 to 16 · families or artisans, depending on who counted»
- Tally board 1 (3 marks). «3 families · Better India, 2017»
- Tally board 2 (3–4 marks, the 4th dashed). «3–4 families · News Minute, 2018»
- Tally board 3 (16 marks). «16 artisans · News Minute, 2020»
- Tally board 4 (7 marks) and a stamp below all four. «7 families · The Hitavada, 2025 · No two counts agree · Conflicts register»

*Van Gogh:*
- points to “3 to 16”: "What the sources say: 3 to 16 families or artisans, depending on who counted."
- points to “3 to 16”: "3 families, Better India, 2017. 3–4 families, News Minute, 2018. 16 artisans, News Minute, 2020. 7 families, The Hitavada, 2025. No two counts agree."

### Step 4 of 4  (beat 4)

*In the room:*
- A long cloth banner unrolls across the lintel above the open door. «The culture is not missing. The credit is.»

*Van Gogh:*
- points to “The culture is not missing. The credit is.”: "Our argument: the culture is not missing. The credit is."
- opens his hand to the audience: "The assets are real, but value does not convert easily. The gap: credit, verification, pricing, not heritage."

### Scene 2 · Material and non-material culture (Concept 10)

**Speaker:** Speaker 1  
**Where we are:** Inside, at the painting bench. Van Gogh is seated, painting the hero mask.

### Step 1 of 5  (beat 5)

*In the room:*
- A brass rod stand at the bench’s east end; a whole painted mask sits on it. «One mask. Two kinds of culture.»

*Van Gogh:*
- opens his hand: "Speaker 1's part: Material and non-material culture."
- gestures with an open hand toward “One mask. Two kinds of culture.”: "One mask. Two kinds of culture."

### Step 2 of 5  (beat 6)

*In the room:*
- The mask comes apart into four floating layers (exploded view). Lowest: the brown shell, with a clay oval mould and a small tamarind-seed sack under it. «01 Shell · sawdust + tamarind-seed paste · clay oval mould · 3 days»
- Second layer: fine cotton cloth. «02 Cloth · cotton · rice starch»
- Third layer: white primer. «03 Primer · white clay · tree lac»
- Top layer: the painted face, with a dish of colour powder beside the stand. «04 Paint · colour powders from Rajasthan · Seven-stage process»

*Van Gogh:*
- gestures with an open hand toward “One mask. Two kinds of culture.”: "Material: what you can hold. Four layers, inside out: shell, cloth, primer, paint."
- gestures with an open hand toward “01 Shell”: "The shell: sawdust and tamarind-seed paste, pressed over a clay oval mould, dried for three days."
- gestures with an open hand toward “04 Paint”: "Cloth: fine cotton, pasted on with rice starch. Primer: white clay and tree lac. Paint is the last stage; colour powders are bought from Rajasthan."

### Step 3 of 5  (beat 7)

*In the room:*
- On a low storyteller’s tray: a folded cloth calendar unfolds with 42 painted day-marks. «A Oral epics · Katamaraju katha · about 41 to 42 days»
- Two small wooden figures, a bard and a patron, and a red cord draws itself between them. «B Mirasi rights · bard ↔ patron caste»

*Van Gogh:*
- gestures with an open hand toward “A Oral epics”: "Non-material: what you can only tell, perform or keep. Oral epics: the Katamaraju katha takes about 41 to 42 days to perform."
- gestures with an open hand toward “B Mirasi rights”: "Mirasi rights: hereditary performing rights tie a bard to a patron caste."

### Step 4 of 5  (beat 8)

*In the room:*
- A brass bowl of water: a worn rolled scroll sinks into it; beside it a small broken doll wrapped in white cloth. «C Rituals · immersed in a river · funeral rites for dolls»
- A scroll under a cloth veil tied with red thread. «D Taboos · told only to a specific community»

*Van Gogh:*
- gestures with an open hand toward “C Rituals”: "Rituals: worn-out scrolls were immersed in a river; damaged dolls get funeral rites. An object meant for immersion."
- gestures with an open hand toward “D Taboos”: "Taboos: the Katamaraju epic is narrated only to a specific community."

### Step 5 of 5  (beat 9)

*In the room:*
- A paper price tag swings onto the layer-section mask on the bench, next to a blank speech-scroll tag. «The object has a price. · Cultural knowledge also matters.»

*Van Gogh:*
- gestures with an open hand toward “The object has a price.”: "The object has a price. Cultural knowledge also matters. The process is the product."

### Scene 3 · Imagined communities (Concept 2)

**Speaker:** Speaker 2  
**Where we are:** The storyteller's stage at the back-left of the room. Van Gogh stands beside it.

### Step 1 of 4  (beat 10)

*In the room:*
- Three painted cut-out figures stand up along the back of the stage: a Nakashi painter with a brush, a bard with a scroll, a patron family. «Nakashi painter · Bard · Patron community · Three parties, one story.»
- Red cords draw from painter to bard (“scroll”) and from bard to patron (“origin story”). «scroll → · origin story → · Da Fonseca 2020»

*Van Gogh:*
- opens his hand: "Speaker 2's part: Imagined communities."
- points to “Nakashi painter”: "Concept 2, imagined communities: three parties, one story."
- points to “scroll →”: "Nakashi painters made scrolls for hereditary bards, who performed caste origin stories for a patron community."

### Step 2 of 4  (beat 11)

*In the room:*
- Five pairs of painted name-tags swing down from the stage rail, each pair tied together. «Kunapuli — Padmasali · Gauda Jetti — Goud · Patamvaru — Chakali · Kaki Padagollu — Mudiraj · Dakkali — Madiga»
- Two more tags hang untied, blank except a question mark. «? · ? · unconfirmed · Bose · Charsley 2004 · The Print 2021»

*Van Gogh:*
- points to “Kunapuli — Padmasali”: "Storyteller and patron, as documented: each community had its own bard."
- points to “Kunapuli — Padmasali”: "Kunapuli and the Padmasali. Gauda Jetti and the Goud. Patamvaru and the Chakali. Kaki Padagollu and the Mudiraj. Dakkali and the Madiga."
- points to “?”: "Five pairings confirmed in the sources. Two more reported pairings stay unconfirmed."

### Step 3 of 4  (beat 12)

*In the room:*
- The scroll lying on the stage unrolls panel by panel toward the audience; a small paper tag on its roller. «The only archive. · Illustration in the Cheriyal manner, not a documented scroll»

*Van Gogh:*
- points to “The only archive.”: "The painted scroll: the only archive. Scrolls hold narratives that were otherwise only oral."
- points to “The only archive.”: "This is an illustration in the Cheriyal manner, not a documented scroll."

### Step 4 of 4  (beat 13)

*In the room:*
- A shallow brass basin of river water at the front of the stage; an old rolled scroll slowly sinks into it. «Built to be perishable · Bose»

*Van Gogh:*
- points to “Built to be perishable”: "Old scrolls were ritually immersed in a river. The archive was built to be perishable."

### Scene 4 · Syncretism (Concept 18)

**Speaker:** Speaker 3  
**Where we are:** Back at the bench, seen over his shoulder; a painted cloth on the wall behind him.

### Step 1 of 6  (beat 14)

*In the room:*
- A large painted cloth unrolls on the west wall: five coloured rivers flow down into one mask outline. Each river is a raised cloth ribbon that lifts out of the cloth when its stream is named. «Many streams, one form.»

*Van Gogh:*
- opens his hand: "Speaker 3's part: Syncretism."
- gestures with an open hand toward “Many streams, one form.”: "Concept 18, syncretism: many streams, one form."

### Step 2 of 6  (beat 15)

*In the room:*
- Stream 1 (saffron) with a palm-leaf book at its source. «1 Hindu epics and puranas · Hans India 2017»

*Van Gogh:*
- gestures with an open hand toward “1 Hindu epics and puranas”: "One: Hindu epics and puranas. Epic and puranic content."

### Step 3 of 6  (beat 16)

*In the room:*
- Stream 2 (green) with a hero figure at its source. «2 Local caste heroes · fused with the puranic gods»

*Van Gogh:*
- gestures with an open hand toward “2 Local caste heroes”: "Two: local caste heroes, fused with the puranic gods."

### Step 4 of 6  (beat 17)

*In the room:*
- Stream 3 (gold) with a jewelled crown at its source (he also shows the crown on his mask). «3 Nayaka and Deccan style · crowns and eyes · c. 1540 · SOAS review»

*Van Gogh:*
- turns the mask and points to the crown of the mask he holds: "Three: Nayaka and Deccan style. Crowns and eyes, a c. 1540 style link."

### Step 5 of 6  (beat 18)

*In the room:*
- Stream 4 (indigo) painted dashed, a Kalamkari swatch at its source and a red “not documented” stamp. «4 Kalamkari and Golconda · Qutb Shahi patronage: not documented»

*Van Gogh:*
- gestures with an open hand toward “4 Kalamkari and Golconda”: "Four: Kalamkari and Golconda. Qutb Shahi patronage: not documented."

### Step 6 of 6  (beat 19)

*In the room:*
- Stream 5 (marigold) with a festival pot at its source; then the mask outline at the bottom brightens. «5 Bathukamma and Bonalu · Herald Goa · our inference: if each source stays named»

*Van Gogh:*
- gestures with an open hand toward “5 Bathukamma and Bonalu”: "Five: Bathukamma and Bonalu. Festival masks, used at local festivals."
- opens his hand to the audience: "Our inference: a form that carries many sources can speak to many audiences, if each source stays named."

### Scene 5 · Symbolism (Concept 1)

**Speaker:** Speaker 4  
**Where we are:** Close-up of the mask in his hands; then the camera pulls back to a board on the wall beside the bench.

### Step 1 of 4  (beat 20)

*Van Gogh:*
- opens his hand: "Speaker 4's part: Symbolism."
- opens his hand to the audience: "What a Cheriyal piece signals: it signals itself at a glance."
- turns the mask and points to the ground of the mask he holds: "A red ground. A crowned figure. Wide almond eyes."

### Step 2 of 4  (beat 21)

*Van Gogh:*
- turns the mask and points to the crown of the mask he holds: "Read the mask. Crown: Nayaka-style crowns. Collector Jagdish Mittal links the crowns to Nayaka painting of about 1540."
- turns the mask and points to the eyes of the mask he holds: "Eyes: large almond eyes. The same Nayaka link covers the eyes."
- turns the mask and points to the ground of the mask he holds: "Ground: scrolls are documented on a red ground, with blue, green, yellow, black and white."
- turns the mask and points to the white dot rows of the mask he holds: "Dot rows: the palette's white is documented as coming from river shells."

### Step 3 of 4  (beat 22)

*In the room:*
- A hinged wooden recognition board opens on the west wall. «Signals of status · Official recognition is a symbol too.»
- A framed Geographical Indication certificate with a red seal. «Geographical Indication · GI no. 142 · 6 Oct 2010 · goods: “handicraft” · masks covered? unchecked»
- Two brass medallions on ribbons. «National award 1983 · Chandraiah · National award 2004 · D. Vaikuntam»

*Van Gogh:*
- gestures with an open hand toward “Signals of status”: "Signals of status: official recognition is a symbol too."
- gestures with an open hand toward “Geographical Indication”: "Geographical Indication certificate dated 6 Oct 2010, GI no. 142. The registry lists the goods as "handicraft". Whether masks are covered is unchecked."
- gestures with an open hand toward “National award 1983 · Chandraiah”: "National award, 1983: Chandraiah. National award, 2004: D. Vaikuntam."

### Step 4 of 4  (beat 23)

*In the room:*
- The board flips. Left half: five colour swatches with a red diagonal ribbon across them. «Popular colour code · Blue: male gods · Green: Hanuman · Yellow: goddesses · Pink: ordinary people · Brown: demons · UNVERIFIED · sellers’ claim»
- Right half: four ticked rows. «What is documented · ✓ red ground and palette · ✓ Nayaka-style crowns and eyes, c. 1540 · ✓ GI certificate no. 142 · ✓ national awards 1983, 2004»

*Van Gogh:*
- gestures with an open hand toward “Signals of status”: "Lore vs evidence: the colour code is lore. The rest can be checked."
- gestures with an open hand toward “Popular colour code”: "The popular colour code is unverified: blue for male gods, green for Hanuman, yellow for goddesses, pink for ordinary people, brown for demons. It is a sellers' claim, not found in any scholarly or journalistic source read for this report."
- gestures with an open hand toward “What is documented”: "What is documented: the red ground and its palette, Nayaka-style crowns and eyes, the GI certificate, and the national awards."
- opens his hand to the audience: "Name the signals that can be checked."

### Scene 6 · Family as deep root (Concept 15)

**Speaker:** Speaker 5  
**Where we are:** The back wall: the family-tree scroll above the stage.

### Step 1 of 4  (beat 24)

*Van Gogh:*
- opens his hand: "Speaker 5's part: Family as deep root."
- points to the top of the family-tree scroll: "Hereditary transmission: skill runs down a family line."
- points to the family-tree scroll: "The most visible documented lineage is Dhanalakota. The craft passes from parent to child. Fifteen generations is an attributed claim."

### Step 2 of 4  (beat 25)

*In the room:*
- A tin travel trunk on the stage with a luggage label; a red thread draws from it up to a branch of the family tree. «Cheriyal → Boduppal, Hyderabad · 2013 · no storytellers, scroll orders rare»

*Van Gogh:*
- points to “Cheriyal → Boduppal, Hyderabad”: "2013: the lineage moves to Hyderabad."
- points to “Cheriyal → Boduppal, Hyderabad”: "Sai Kiran moved from Cheriyal to Boduppal, Hyderabad, in 2013. Reason given: with no storytellers, orders for scrolls became rare."

### Step 3 of 4  (beat 26)

*In the room:*
- An apprentice’s practice board: 25 notches cut in its edge, and a small paper workshop flyer pinned beside it, crossed through. «about 25 years under a master · 4–5 day workshop»

*Van Gogh:*
- points to “about 25 years under a master”: "Non-hereditary: apprentices carry the craft too. Apprenticeship by non-hereditary makers is documented."
- points to “about 25 years under a master”: "Ganesh: about 25 years under a master. Ganesh argues four- or five-day workshops cannot transmit real skill."

### Step 4 of 4  (beat 27)

*In the room:*
- A narrow scroll unrolls left of the lineage scroll: a row of women drawn only in outline, unpainted. «Women’s roles: under-documented · Bose 2021»
- An empty name tag swings out below them. «Name: ______ · Naming a maker makes attribution easier to check.»

*Van Gogh:*
- points to “Women’s roles: under-documented”: "The gap in the record: women's roles are under-documented."
- points to “Women’s roles: under-documented”: "Bose (2021) found GI authorised-user lists excluded piece-rate women trainees."
- points to “Name: ______”: "Insight: naming a maker can make attribution easier to check."

### Scene 7 · Cultural iceberg (Concept 6)

**Speaker:** Speaker 6  
**Where we are:** A low view of the stage: what sits on top (the tip) and what is stored underneath (below the waterline).

### Step 1 of 4  (beat 28)

*In the room:*
- A painted blue waterline with wave strokes runs along the stage skirt. «The visible tip»
- A small honest label hangs at the corner of the skirt. «Our diagram, not a source’s»

*Van Gogh:*
- opens his hand: "Speaker 6's part: Cultural iceberg."
- points to “The visible tip”: "Above the waterline: the visible tip."
- points to the mask and scroll on the stage: "The mask, the scroll and the colours are what people see first."
- points to “Our diagram, not a source’s”: "Our diagram, not a source's. No source frames the craft as an iceberg."

### Step 2 of 4  (beat 29)

*In the room:*
- Below the waterline, a painted tag on a rolled patam tied with a ribbon. «Pride · “a matter of pride and identity” · The Print»
- A tag beside a small doll wrapped in white cloth. «Devotion · funeral rites for damaged dolls · Indica»

*Van Gogh:*
- points to “Pride”: "Below the waterline, values: pride and devotion."
- points to “Pride”: "Community pride: “a matter of pride and identity.”"
- points to “Devotion”: "Devotion: damaged dolls receive funeral rites and water immersion."

### Step 3 of 4  (beat 30)

*In the room:*
- A tag on a sheet of fine hand-drawn lines. «Patience · “just as a beautiful handwriting” · Hans India»
- A tag on a block of Puniki wood tied with thread. «Consent · the Puniki tree is asked · Indica (one source)»

*Van Gogh:*
- points to “Patience”: "Below the waterline, craft: patience and consent."
- points to “Patience”: "Craft ethic: painters draw “just as a beautiful handwriting.”"
- points to “Consent”: "Tree consent: the Puniki tree is asked for consent before cutting. One source."

### Step 4 of 4  (beat 31)

*In the room:*
- On top, the mask on its small stand turns away and a painted plate and keychain turn in; the tags below do not move. «The surface moves. The base stays. · Group analysis: untested»

*Van Gogh:*
- points to “The surface moves. The base stays.”: "Same method, new object: the surface moves. The base stays."
- points to “The surface moves. The base stays.”: "“The medium might change, but the creative process and the use of natural colours remain the same.”"
- points to “Our diagram, not a source’s”: "Group analysis: whether buyers value these base values is untested."

### Scene 8 · Three kinds of cultural diffusion (Concept 17)

**Speaker:** Speaker 7  
**Where we are:** The relief map of India on the right-hand wall, with a ladder in the corner.

### Step 1 of 5  (beat 32)

*In the room:*
- A legend card pinned on the map: three thread colours. «1 Hierarchical · from the top down · 2 Expansion · outward from the origin · 3 Stimulus · idea kept, form changed»

*Van Gogh:*
- opens his hand: "Speaker 7's part: Three kinds of cultural diffusion."
- points to “1 Hierarchical · from the top down”: "Concept 17, cultural diffusion: three ways it spread."
- points to “01 · Hierarchical”: "One, hierarchical: from the top down."
- points to Cheriyal on the map: "Two, expansion: outward from the origin."
- points to “03 · Stimulus”: "Three, stimulus: idea kept, form changed."

### Step 2 of 5  (beat 33)

*In the room:*
- A narrow wooden ladder leans in the corner beside the map; a plaque hangs on each rung, lit top to bottom. «01 · Hierarchical · Recognition opens doors · documented; downstream adoption unmeasured»
- Top rung plaque. «National · Apr 2026 Rashtrapati Bhavan residency (as reported) · Telangana Today · Oct 2024 Mann Ki Baat · sales effect not documented · AIR · 1983 Chandraiah · 2004 D. Vaikuntam · national awards»
- Middle rung plaque. «State and legal · 1976 state handicraft · Herald Goa · 6 Oct 2010 GI no. 142 · IP India»
- Bottom rung plaque. «The artisans · after 1976 orders grew gradually · Herald Goa · Open: no documented sales effect»

*Van Gogh:*
- points to “01 · Hierarchical”: "Hierarchical: recognition opens doors. Recognition is documented; downstream adoption is unmeasured."
- points to “National”: "Top tier, national. Apr 2026: a residency at Rashtrapati Bhavan, as reported. Oct 2024: mentioned in Mann Ki Baat; sales effect not documented. 1983 and 2004: national awards."
- points to “State and legal”: "Middle tier, state and legal: in 1976 the state recognises the craft as a handicraft. 6 Oct 2010: GI certificate no. 142."
- points to “The artisans”: "Bottom tier, the artisans: after 1976, orders grew gradually. Open: no documented sales effect follows any endorsement."

### Step 3 of 5  (beat 34)

*In the room:*
- The red route threads on the relief map draw out from the Cheriyal pin: Hyderabad (2013), then Nagpur and Bangalore (courier sales), with small airport and campus pins. «02 · Expansion · 2013 Hyderabad · airports · campuses · Nagpur · Bangalore»
- The existing caption card on the sea panel. «Map simplified; not to scale for borders»

*Van Gogh:*
- points to Cheriyal on the map: "Expansion: outward from Cheriyal."
- points to the routes on the map: "2013: a family moves from Cheriyal to Hyderabad. No date: installations at airports and campuses, and courier sales to Nagpur and Bangalore."
- points to “Map simplified; not to scale for borders”: "The map is simplified; not to scale for borders."

### Step 4 of 5  (beat 35)

*In the room:*
- On a ledge under the map, a row of four objects pops up in turn: scroll → mask → key chain → décor; two paper “push” tags. «03 · Stimulus · Push 1 Telangana agitation · Push 2 COVID · online»

*Van Gogh:*
- points to “03 · Stimulus”: "Stimulus: idea kept, form changed."
- points to “03 · Stimulus”: "The scroll idea is reworked into masks, key chains and decor. Push 1: the Telangana agitation brings attention and orders. Push 2: COVID pushes workshops and sales online."

### Step 5 of 5  (beat 36)

*In the room:*
- Three brass levers on the ledge, one per thread colour. «credibility · city channels · new products»
- A grey thread cut in two, with a small tag. «Contagious: not supported · no virality evidence · YourStory»

*Van Gogh:*
- points to “credibility”: "The levers: credibility, city channels, new products."
- points to the top of the map: "Recognition spread the name. No source yet shows it moved sales."
- points to “Contagious: not supported”: "Person-to-person, contagious diffusion: not supported. No virality evidence found."
- opens his hand to the audience: "A question for you: what would you need to see to believe an endorsement sold more?"

### Scene 9 · Glocalization (Concept 8)

**Speaker:** Speaker 8  
**Where we are:** The tall shelves on the right-hand wall.

### Step 1 of 5  (beat 37)

*Van Gogh:*
- opens his hand: "Speaker 8's part: Glocalization."
- points to the one mask on the shelves: "Cheriyal mask, Telangana. One mask."

### Step 2 of 5  (beat 38)

*In the room:*
- Painted shelf-edge plaques flip down tier by tier; a red cord runs from the one mask down through the tiers. «Step 1 · small objects · key chains · pen holders · mobile covers · diyas»

*Van Gogh:*
- points to “Step 1 · small objects”: "Step 1, small objects: it shrinks into things you can carry home."
- points to the small objects: "Artisans diversified into key chains, pen holders, mobile covers and diyas."

### Step 3 of 5  (beat 39)

*In the room:*
- A small framed mask print with a paper credit tag. «Step 2 · décor · licensed reproduction · credited to the artist»

*Van Gogh:*
- points to the plates and prints: "Step 2, décor: it spreads onto plates and prints."
- points to “Step 2 · décor”: "Memeraki's mask prints are licensed reproductions, credited to the artist."

### Step 4 of 5  (beat 40)

*In the room:*
- A DIY kit box opens (lid hinges up): a blank mask, three pigment pots, a brush, a workshop flyer. «Step 3 · a new channel · workshop · DIY kit · no revenue data»

*Van Gogh:*
- points to the blank masks: "Step 3, a new channel: it becomes something you do."
- points to “Step 3 · a new channel”: "Platforms sell workshops and DIY kits. The report has no revenue data for them."

### Step 5 of 5  (beat 41)

*In the room:*
- All tiers glow once, top to bottom. «Same craft. New object. New channel.»

*Van Gogh:*
- opens his hand to the audience: "Same craft. New object. New channel."
- points to the top shelf: "“The medium might change, but the creative process and the use of natural colours remain the same.”"
- opens his hand to the audience: "Which format would you buy first?"

### Scene 10 · Status symbols and reverse status (Concept 14)

**Speaker:** Speaker 9  
**Where we are:** Near the door on the right: a price-ladder wall and the dispatch counter with its scales.

### Step 1 of 5  (beat 42)

*In the room:*
- On the east wall between window and counter, a painted staircase line rises with four pegs; under each lot hangs a wax-sealed paper tag. «What would you pay? · Entry gift · Statement piece · Commissioned · Experience»

*Van Gogh:*
- opens his hand: "Speaker 9's part: Status symbols and reverse status."
- points to “What would you pay?”: "Audience auction, four tiers, one craft: what would you pay?"
- opens his hand to the audience: "Entry gift, statement piece, commissioned, experience. Call out a number. Then we break the seal."

### Step 2 of 5  (beat 43)

*In the room:*
- Lot 1, a pair of small masks; its seal splits and the price tag drops open. «Entry gift · Mask pair · Man and Woman, 9 x 13 in · Rs 2,400 · pairs Rs 2,000 to 2,400 · Memeraki»

*Van Gogh:*
- points to “Entry gift · Mask pair”: "Entry gift: a mask pair, Man and Woman, each 9 x 13 in. Rs 2,400."
- points to “Entry gift · Mask pair”: "Pairs list at Rs 2,000 to 2,400."

### Step 3 of 5  (beat 44)

*In the room:*
- Lot 2, one statement mask. «Statement piece · Single mask · by Sai Kiran · 2 to 3 weeks · Rs 10,000 · “conversation starter”»

*Van Gogh:*
- points to “Statement piece · Single mask”: "Statement piece: a single mask by Sai Kiran, make to order, 2 to 3 weeks. Rs 10,000."
- points to “Statement piece · Single mask”: "A “conversation starter”."

### Step 4 of 5  (beat 45)

*In the room:*
- Lot 3, a small hanging scroll. «Commissioned · Scroll painting · Ramayana scroll · Rs 85,000 · from Rs 5,600»
- Lot 4, a kit box; its tag opens to show no price. «Experience · Workshop or DIY kit · no price in the report · nearly Rs 10 lakh in five months (one founder-sourced article)»

*Van Gogh:*
- points to “Commissioned · Scroll painting”: "Commissioned: a scroll painting, the Ramayana scroll at the top of the range. Rs 85,000."
- points to “Commissioned · Scroll painting”: "Scrolls start at Rs 5,600."
- points to “Experience · Workshop or DIY kit”: "Experience: workshop or DIY kit, sold by platforms. No price in the report. Memeraki founders: workshops paid artists nearly Rs 10 lakh in five months. One founder-sourced article."

### Step 5 of 5  (beat 46)

*In the room:*
- The counter scales tip toward a pan holding a handmade mask; a weight tag hangs on that pan. «up to 17% · handmade premium · Fuchs et al. 2015 · not Cheriyal-specific»
- Three small place plaques swing out under the ladder. «Rashtrapati Nilayam · Rashtrapati Bhavan residency · Airports · no sales effect documented»

*Van Gogh:*
- points to the scales on the counter: "The handmade premium: up to 17% more willingness to pay for handmade goods. Consumer research, not Cheriyal-specific."
- points to “Rashtrapati Nilayam”: "Where the craft already appears: Rashtrapati Nilayam, an elite setting named in the report. The Rashtrapati Bhavan residency, an elite endorsement artisans can cite. Airports, a sales venue named in the report. No sales effect documented."
- opens his hand to the audience: "Reverse status: a hypothesis."

### Scene 11 · Cross-cultural ethics (Concept 20)

**Speaker:** Speaker 10  
**Where we are:** The dispatch counter: scales, dolls, parcels.

### Step 1 of 5  (beat 47)

*In the room:*
- A brass seal block stamps a red “GI 142” onto a card; the scales settle level. «GI 142 · Who may use it decides who gains.»

*Van Gogh:*
- opens his hand: "Speaker 10's part: Cross-cultural ethics."
- points to the scales on the counter: "Cross-cultural ethics: who benefits when culture sells?"
- points to “GI 142”: "A GI tag protects a regional name. Who may use it decides who gains."

### Step 2 of 5  (beat 48)

*In the room:*
- A cord ring draws on the counter around one family of peg figures; smaller peg figures stay outside it. «one family (inside) · piece-rate women trainees (outside) · Illustrative, not counts · Bose 2021»

*Van Gogh:*
- points to “one family (inside)”: "Who does the GI include and exclude?"
- points to “one family (inside)”: "The authorised-user lists left out piece-rate women trainees and tied benefits to one family. Illustrative, not counts."

### Step 3 of 5  (beat 49)

*In the room:*
- On the wrapping cloth, a design sheet with two price tags side by side. «Rs 10,000 · reproduced freely · Rs 2 lakh per design · one project · single article, YourStory · no royalty figure»

*Van Gogh:*
- points to “Rs 10,000 · reproduced freely”: "What a brand pays for one design."
- points to “Rs 10,000 · reproduced freely”: "About Rs 10,000 for an original, reproduced freely. Rs 2 lakh per design, negotiated on one project."
- points to “Rs 10,000 · reproduced freely”: "Reported in a single article, YourStory. No royalty figure was found."

### Step 4 of 5  (beat 50)

*In the room:*
- A small bowl: a worn scroll sinks into water. «Practice 01 · immersing worn scrolls · Bose»
- The row of dolls: one wrapped in white cloth. «Practice 02 · damaged dolls get rites · Indica»
- A closed book tied shut with red thread. «Practice 03 · one community hears it · Indica»

*Van Gogh:*
- points to “Practice 02 · damaged dolls get rites · Indica”: "Three ritual practices sit behind the craft."
- points to “Practice 01 · immersing worn scrolls · Bose”: "Some accounts describe immersing worn scrolls: scrolls were meant to be immersed in a river when worn out."
- points to “Practice 02 · damaged dolls get rites · Indica”: "Damaged dolls are given funeral rites."
- points to “Practice 03 · one community hears it · Indica”: "The Katamaraju epic is narrated only to a specific community."

### Step 5 of 5  (beat 51)

*In the room:*
- A tray of 10 x 10 small tiles flips tile by tile: more than 60 turn grey. «Over 60% · Australia, not Cheriyal · SBS NITV 2022 · Illustrative squares, not a count · make the maker checkable»

*Van Gogh:*
- points to “Over 60%”: "Australia, not Cheriyal: over 60% of “Indigenous” souvenirs had no connection to Indigenous people. Illustrative squares, not a count."
- points to “Over 60%”: "Lesson for Cheriyal: make the maker checkable."
- opens his hand to the audience: "A question: what credit for a helper?"

### Scene 12 · Deep-dive: reel series and verified maker card

**Speaker:** Speaker to be assigned  
**Where we are:** The dispatch counter seen from the other side, with the front wall behind it; a film strip runs along the wall.

### Step 1 of 8  (beat 52)

*In the room:*
- A phone on a small wooden stand, its screen painted as a reel frame ending on the maker card. «reel · 30–45 sec»
- A painted film strip unrolls along the front wall above the hanging rail: five Cheriyal-style frames. «3 to 5 short reels»
- The verified maker card: a cream card on a small wooden easel at the counter front. «MADE BY · A named Nakashi family · Name as the artisan spells it, with consent · GI application No. 190 · GI certificate No. 142 · Cheriyal Nakashi Chitrakala Trust · valid to 19 Nov 2029 · maker page: process · materials · district · Does not claim every object is GI-certified»

*Van Gogh:*
- opens his hand toward “reel · 30–45 sec”: "Our deep-dive: one customer video concept."
- points to “3 to 5 short reels”: "A series of three to five short reels about Cheriyal masks and scrolls, each 30 to 45 seconds."
- points to “MADE BY”: "The closing frame of every reel is a verified maker card. The card is part of that one solution, not a second submission."
- opens his hand to the audience: "The series shows how the craft is made, who it was made for and how a buyer can check who made the object they hold."

### Step 2 of 8  (beat 53)

*In the room:*
- Three paper tags hang from the wall rail. «1 Buyers won’t pay for handiwork they can’t see · News Minute 2018»
- Tag 2. «2 Few visible makers · Telangana Today 2023»
- Tag 3. «3 Mixed authenticity signals · Memeraki · Trove»

*Van Gogh:*
- opens his hand to the audience: "It answers three weaknesses that the evidence documents."
- points to “1 Buyers won’t pay for handiwork they can’t see · News Minute 2018”: "One: buyers are not always willing to pay for handiwork they cannot see. The News Minute, 2018."
- points to “2 Few visible makers · Telangana Today 2023”: "Two: few visible makers. The producer base is small, and the best-known lineage has moved away from the village. Telangana Today, 2023."
- points to “3 Mixed authenticity signals · Memeraki · Trove”: "Three: the sector's signals of authenticity are inconsistent. Some sellers name the artisan and some do not. Memeraki; Trove Craft India."

### Step 3 of 8  (beat 54)

*Van Gogh:*
- points to “reel · 30–45 sec”: "Why video? It can carry process, people and proof in one short piece."
- points to “3 to 5 short reels”: "A process clip shows the time, materials and skill that justify a price. A named person on screen gives the buyer someone to credit."
- points to “MADE BY”: "And the maker card gives a check that the buyer can carry out after watching."

### Step 4 of 8  (beat 55)

*In the room:*
- A printed study page on the counter. «Fan et al. 2024 · 342 users · short video in general, not crafts»
- A sand-timer turns over: a slow-shopper half and a fast-shopper half. «slow shoppers: handmade + · fast shoppers: backfires · QUT 2025 · a mug, not Cheriyal»

*Van Gogh:*
- opens his hand to the audience: "The evidence on video is mixed, so we state what each source supports."
- points to “Fan et al. 2024 · 342 users”: "A 2024 study of 342 Chinese short-video users: clear, informative videos help consumers understand a product and view it more favourably, through perceived value. Fan et al., 2024."
- points to “Fan et al. 2024 · 342 users”: "That study is about short video in general, not crafts, with one sample in one country."
- points to “slow shoppers: handmade +”: "A 2025 study on the “made with love” cue: slow shoppers valued a handmade mug more and would pay more. For fast, grab-and-go shoppers the handmade label backfired. QUT, 2025."
- points to “reel · 30–45 sec”: "It concerns a mug, not a ritual craft, so the transfer to Cheriyal is untested. The lesson: show the object and its price first; the story after, for the viewer who stays."
- opens his hand to the audience: "Reach figures for the craft come from one founder interview, a self-reported benchmark. We test our own reach before quoting it."

### Step 5 of 8  (beat 56)

*Van Gogh:*
- points to “MADE BY”: "The verified maker card is the end frame of every reel. Its job: make the maker's identity and the product's status checkable."
- points to “MADE BY”: "It names the family or production unit, spelled the artisan's own way, with the artisan's written approval."
- points to “MADE BY”: "It gives GI application number 190 and certificate number 142, with a link to the public registry record."
- points to “MADE BY”: "It names the GI holder, the Cheriyal Nakashi Chitrakala Trust, valid to 19 November 2029, and links to a maker page: process, materials, district of production."
- opens his hand to the audience: "And it says what it does not claim: not every object is GI-certified, because the registry scope for masks has not been checked."

### Step 6 of 8  (beat 57)

*In the room:*
- A small rack: a Kolhapuri chappal with a QR tag. «Kolhapuri · QR · National Herald 2025»
- A GI label tag. «Jammu and Kashmir · ~70,000 products · Kashmir Life 2026»
- A blank tag marked “in development”. «IIT Madras + HWA · in development · DT Next 2026 · no measured effect yet»

*Van Gogh:*
- points to “Kolhapuri · QR · National Herald 2025”: "Other Indian crafts already link labels to checks. Each Kolhapuri chappal carries a QR code showing the artisan or unit, the district, the materials and the GI status. National Herald, 2025."
- points to “Jammu and Kashmir · ~70,000 products · Kashmir Life 2026”: "In Jammu and Kashmir, the government reports about 70,000 handmade products tested and certified under a QR-based GI label. Kashmir Life, 2026."
- points to “IIT Madras + HWA · in development · DT Next 2026”: "IIT Madras and the Human Welfare Association aim to build “shared trust infrastructure”. The project is in development. DT Next, 2026."
- opens his hand to the audience: "None of these has published a measured effect on sales or counterfeiting. So the card is a design proposal that tests whether buyers use the check, not proof that it raises prices."

### Step 7 of 8  (beat 58)

*In the room:*
- Frame 1 lights: tamarind paste, sawdust dough, a mould. «1 From tamarind to scroll · 35 sec · concept 10»
- Frame 2 lights: a bard before a patron community. «2 Who the story was for · 40 sec · concepts 2, 15»
- Frame 3 lights: the red ground and palette. «3 The red ground · 30 sec · concepts 1, 6»
- Frame 4 lights: a mask becoming décor and a gift, with a dated price. «4 A mask’s second life · 40 sec · concepts 8, 14»
- Frame 5 lights: the maker card. «5 Check the maker · 30 sec · concepts 20, 1»

*Van Gogh:*
- opens his hand toward “3 to 5 short reels”: "Five reels: a proposal to adapt, not evidence of what will work. Each makes one point and ends on the card."
- points to “1 From tamarind to scroll · 35 sec · concept 10”: "Reel 1, From tamarind to scroll, 35 seconds: tamarind-seed paste and sawdust dough, pressed over a mould and dried. Concept 10."
- points to “2 Who the story was for · 40 sec · concepts 2, 15”: "Reel 2, Who the story was for, 40 seconds: caste puranas and patron communities, in the artisans' own terms. Caste is named only if the artisan names it. Concepts 2 and 15."
- points to “3 The red ground · 30 sec · concepts 1, 6”: "Reel 3, The red ground, 30 seconds: the documented palette, and how practice varies between makers, rather than a colour code. Concepts 1 and 6."
- points to “4 A mask’s second life · 40 sec · concepts 8, 14”: "Reel 4, A mask's second life, 40 seconds: from festival prop to home décor, workshop and gift, with dated prices. Concepts 8 and 14."
- points to “5 Check the maker · 30 sec · concepts 20, 1”: "Reel 5, Check the maker, 30 seconds: the maker card itself. Concepts 20 and 1."

### Step 8 of 8  (beat 59)

*In the room:*
- A clipboard of consent forms with signature lines. «written consent · reuse agreed · deity masks: agreed context only · verified claims only»
- An open logbook with two columns. «views · inquiries · before | after»

*Van Gogh:*
- points to “written consent · reuse agreed”: "Two guardrails for every reel. Deity masks appear only in a context the artisans have agreed in advance."
- points to “written consent · reuse agreed”: "No reel uses a claim from the conflicts register unless it is marked verified. Every artisan shown gives written consent and agrees on reuse."
- opens his hand to the audience: "The series can show process, people, provenance and price. It cannot show sales lift, reach or a counterfeit rate: no baseline exists."
- points to “views · inquiries”: "So we record dated views and inquiries, and compare inquiries before and after release, before claiming any effect."

### Scene 13 · Five recommendations and future plan

**Speaker:** All 10 speakers  
**Where we are:** The back wall: five banners unroll over the hanging scrolls.

### Step 1 of 7  (beat 60)

*In the room:*
- A header board swings down from the scroll rail. «Five recommendations · drawn from concepts 1, 6, 8, 14, 15, 17, 18, 20»

*Van Gogh:*
- opens his hand toward “Five recommendations”: "Five recommendations, drawn from the concepts in this presentation."
- points to “Five recommendations”: "Each one states its rationale, the concepts it uses, the evidence, the first steps and the risks."
- opens his hand to the audience: "Treat each one as a hypothesis for our primary research to test."

### Step 2 of 7  (beat 61)

*In the room:*
- Banner 01 unrolls over the lineage scroll; a tiny copy of the maker card is pinned to it. «01 Make authenticity checkable · First step: a consented maker mark · Symbolism · Status symbols · Ethics · SBS NITV 2022 · Craftmark · GI 142 · Bose»

*Van Gogh:*
- points to “01 Make authenticity checkable”: "One: make authenticity checkable. Buyers cannot check today's authenticity signals. First step: draft a maker mark naming family, helpers and trainees, with written consent."
- points to “01 Make authenticity checkable”: "Its prototype is the maker card: a named Nakashi family, GI certificate no. 142, GI application no. 190."

### Step 3 of 7  (beat 62)

*In the room:*
- Banner 02 with a painted three-step ladder. «02 Formalise the price ladder · Rs 2,400 to Rs 85,000 · three tiers + a workshop tier · Glocalization · Status symbols · Memeraki · Fuchs et al. · YourStory»

*Van Gogh:*
- points to “02 Formalise the price ladder”: "Two: formalise the price ladder. Prices run Rs 2,400 to Rs 85,000, but are not packaged. First step: define three tiers plus a workshop tier."

### Step 4 of 7  (beat 63)

*In the room:*
- Banner 03 with a painted halo and a tally sheet. «03 Turn the hierarchical halo into assets · three-month baseline of enquiries · Diffusion (hierarchical) · Status symbols · Akashvani · Telangana Today»

*Van Gogh:*
- points to “03 Turn the hierarchical halo into assets”: "Three: turn the hierarchical halo into assets. Endorsements exist, but no sales effect is documented. First step: record a three-month baseline of enquiries, by channel."

### Step 5 of 7  (beat 64)

*In the room:*
- Banner 04 with a painted contract and a master-and-apprentice pair. «04 Fair licensing and apprenticeship · Rs 10,000 vs Rs 2 lakh per design · one-page credit rule · Family as deep root · Ethics · YourStory · Hitavada 2025»

*Van Gogh:*
- points to “04 Fair licensing and apprenticeship”: "Four: fair licensing and apprenticeship. About Rs 10,000 with free reuse, against Rs 2 lakh per design. First step: draft a one-page credit rule; cost a funded apprenticeship."

### Step 6 of 7  (beat 65)

*In the room:*
- Banner 05 with a painted river and a deity mask behind a cord. «05 Respect the ritual base · a context rule for deity masks · Cultural iceberg · Syncretism · Ethics · Indica»

*Van Gogh:*
- points to “05 Respect the ritual base”: "Five: respect the ritual base. Some objects are meant to be immersed or given rites. First step: agree a context rule for deity masks with the artisans."

### Step 7 of 7  (beat 66)

*In the room:*
- A red ribbon draws across the foot of all five banners. «Each one makes the credit checkable. · hypotheses · none tested yet»

*Van Gogh:*
- points to “Each one makes the credit checkable.”: "Five recommendations at a glance: each one makes the credit checkable."
- points to “Each one makes the credit checkable.”: "They are hypotheses. None of these is tested yet. Artisan and buyer interviews come first; untested ideas are not presented as findings."

### Scene 14 · Close and questions

**Speaker:** All 10 speakers  
**Where we are:** The middle of the room, looking down the whole workshop. Van Gogh stands in the aisle.

### Step 1 of 4  (beat 67)

*In the room:*
- A roll-call: four real assets in the room glow in turn — the scroll on the stage (dated history), the GI certificate, the exploded mask (documented process), the award medals (endorsements). «a dated history · a registered GI · a documented process · visible endorsements»

*Van Gogh:*
- opens his hand to the audience: "The five recommendations share one logic."
- opens his hand toward “a dated history · a registered GI · a documented process · visible endorsements”: "The craft already has real assets: a dated history, a registered GI, a documented process and visible endorsements."

### Step 2 of 4  (beat 68)

*In the room:*
- A long banner unrolls from a ceiling beam across the room. «The culture is not missing. The credit is.»

*Van Gogh:*
- opens his hand to the audience: "What it lacks is a way for a buyer to see who made the object, what it is worth and how its story is owned."
- points to “The culture is not missing. The credit is.”: "Checkable authenticity, a packaged price ladder, measured endorsements, fair licensing and a ritual rule all address that gap."

### Step 3 of 4  (beat 69)

*Van Gogh:*
- opens his hand to the audience: "Each recommendation is a hypothesis."
- opens his hand to the audience: "No interviews have been carried out yet. Our own interviews and surveys must test these ideas before we present them as results."

### Step 4 of 4  (beat 70)

*In the room:*
- A short second cloth drops from under the banner (hanging, so the aisle stays clear). «Questions? · Made by Jaisnav Mohapatra · Undergraduate student, S P Jain Global»

*Van Gogh:*
- points to “The culture is not missing. The credit is.”: "The culture is not missing. The credit is."
- bows: "Questions?"

### Appendix · Sources

**Speaker:** No speaker  
**Where we are:** Outside again, looking back at the door; a notice board beside it.

### Step 1 of 1  (beat 71)

*In the room:*
- A notice board beside the door, pinned with one paper slip per source; R opens the full list. «Our sources · Every link cited in the report, in order of first use · Press R to read them»

*Van Gogh:*
- opens his hand to the audience: "Our sources."
- points to “Our sources”: "Every link cited in the report, in order of first use. Each opens in a new tab."



## 3. Every object in the 3D room

| # | Scene/step | Object (what is built) | Animation | Words painted on it |
|---|---|---|---|---|
| 1 | s01 · step 1 · line 1 | A painted shop signboard hung on the facade left of the door: red ground, ink border, cream letters. | swing | CHERIYAL / Scrolls, masks and the people behind them |
| 2 | s01 · step 2 · line 1 | A slate on a wooden easel on the veranda, a chalk question and a big chalk question mark. | rise | How many families still make Cheriyal masks? / Take a guess. / ? |
| 3 | s01 · step 3 · line 1 | Four painted tally boards swing down one after another on the cloth rack, each with a different number of tally marks, so they visibly disagree; a red cloth strip below joins them. | swing | 3 to 16 / families or artisans, depending on who counted |
| 4 | s01 · step 3 · line 2 | Tally board 1 (3 marks). | swing | 3 families / Better India, 2017 |
| 5 | s01 · step 3 · line 2 | Tally board 2 (3–4 marks, the 4th dashed). | swing | 3–4 families / News Minute, 2018 |
| 6 | s01 · step 3 · line 2 | Tally board 3 (16 marks). | swing | 16 artisans / News Minute, 2020 |
| 7 | s01 · step 3 · line 2 | Tally board 4 (7 marks) and a stamp below all four. | swing | 7 families / The Hitavada, 2025 / No two counts agree / Conflicts register |
| 8 | s01 · step 4 · line 1 | A long cloth banner unrolls across the lintel above the open door. | unroll | The culture is not missing. The credit is. |
| 9 | s02 · step 1 · line 1 | A brass rod stand at the bench’s east end; a whole painted mask sits on it. | rise | One mask. Two kinds of culture. |
| 10 | s02 · step 2 · line 2 | The mask comes apart into four floating layers (exploded view). Lowest: the brown shell, with a clay oval mould and a small tamarind-seed sack under it. | lift | 01 Shell / sawdust + tamarind-seed paste / clay oval mould · 3 days |
| 11 | s02 · step 2 · line 3 | Second layer: fine cotton cloth. | lift | 02 Cloth / cotton · rice starch |
| 12 | s02 · step 2 · line 3 | Third layer: white primer. | lift | 03 Primer / white clay · tree lac |
| 13 | s02 · step 2 · line 3 | Top layer: the painted face, with a dish of colour powder beside the stand. | lift | 04 Paint / colour powders from Rajasthan / Seven-stage process |
| 14 | s02 · step 3 · line 1 | On a low storyteller’s tray: a folded cloth calendar unfolds with 42 painted day-marks. | unroll | A Oral epics / Katamaraju katha · about 41 to 42 days |
| 15 | s02 · step 3 · line 2 | Two small wooden figures, a bard and a patron, and a red cord draws itself between them. | draw | B Mirasi rights / bard ↔ patron caste |
| 16 | s02 · step 4 · line 1 | A brass bowl of water: a worn rolled scroll sinks into it; beside it a small broken doll wrapped in white cloth. | sink | C Rituals / immersed in a river · funeral rites for dolls |
| 17 | s02 · step 4 · line 2 | A scroll under a cloth veil tied with red thread. | rise | D Taboos / told only to a specific community |
| 18 | s02 · step 5 · line 1 | A paper price tag swings onto the layer-section mask on the bench, next to a blank speech-scroll tag. | swing | The object has a price. / Cultural knowledge also matters. |
| 19 | s03 · step 1 · line 1 | Three painted cut-out figures stand up along the back of the stage: a Nakashi painter with a brush, a bard with a scroll, a patron family. | rise | Nakashi painter / Bard / Patron community / Three parties, one story. |
| 20 | s03 · step 1 · line 2 | Red cords draw from painter to bard (“scroll”) and from bard to patron (“origin story”). | draw | scroll → / origin story → / Da Fonseca 2020 |
| 21 | s03 · step 2 · line 2 | Five pairs of painted name-tags swing down from the stage rail, each pair tied together. | swing | Kunapuli — Padmasali / Gauda Jetti — Goud / Patamvaru — Chakali / Kaki Padagollu — Mudiraj / Dakkali — Madiga |
| 22 | s03 · step 2 · line 3 | Two more tags hang untied, blank except a question mark. | swing | ? / ? / unconfirmed / Bose · Charsley 2004 · The Print 2021 |
| 23 | s03 · step 3 · line 1 | The scroll lying on the stage unrolls panel by panel toward the audience; a small paper tag on its roller. | unroll | The only archive. / Illustration in the Cheriyal manner, not a documented scroll |
| 24 | s03 · step 4 · line 1 | A shallow brass basin of river water at the front of the stage; an old rolled scroll slowly sinks into it. | sink | Built to be perishable / Bose |
| 25 | s04 · step 1 · line 1 | A large painted cloth unrolls on the west wall: five coloured rivers flow down into one mask outline. Each river is a raised cloth ribbon that lifts out of the cloth when its stream is named. | unroll | Many streams, one form. |
| 26 | s04 · step 2 · line 1 | Stream 1 (saffron) with a palm-leaf book at its source. | lift | 1 Hindu epics and puranas / Hans India 2017 |
| 27 | s04 · step 3 · line 1 | Stream 2 (green) with a hero figure at its source. | lift | 2 Local caste heroes / fused with the puranic gods |
| 28 | s04 · step 4 · line 1 | Stream 3 (gold) with a jewelled crown at its source (he also shows the crown on his mask). | lift | 3 Nayaka and Deccan style / crowns and eyes · c. 1540 · SOAS review |
| 29 | s04 · step 5 · line 1 | Stream 4 (indigo) painted dashed, a Kalamkari swatch at its source and a red “not documented” stamp. | lift | 4 Kalamkari and Golconda / Qutb Shahi patronage: not documented |
| 30 | s04 · step 6 · line 1 | Stream 5 (marigold) with a festival pot at its source; then the mask outline at the bottom brightens. | lift | 5 Bathukamma and Bonalu / Herald Goa / our inference: if each source stays named |
| 31 | s05 · step 3 · line 1 | A hinged wooden recognition board opens on the west wall. | swing | Signals of status / Official recognition is a symbol too. |
| 32 | s05 · step 3 · line 2 | A framed Geographical Indication certificate with a red seal. | glow | Geographical Indication / GI no. 142 / 6 Oct 2010 / goods: “handicraft” / masks covered? unchecked |
| 33 | s05 · step 3 · line 3 | Two brass medallions on ribbons. | glow | National award 1983 · Chandraiah / National award 2004 · D. Vaikuntam |
| 34 | s05 · step 4 · line 2 | The board flips. Left half: five colour swatches with a red diagonal ribbon across them. | flip | Popular colour code / Blue: male gods / Green: Hanuman / Yellow: goddesses / Pink: ordinary people / Brown: demons / UNVERIFIED · sellers’ claim |
| 35 | s05 · step 4 · line 3 | Right half: four ticked rows. | glow | What is documented / ✓ red ground and palette / ✓ Nayaka-style crowns and eyes, c. 1540 / ✓ GI certificate no. 142 / ✓ national awards 1983, 2004 |
| 36 | s06 · step 2 · line 1 | A tin travel trunk on the stage with a luggage label; a red thread draws from it up to a branch of the family tree. | rise | Cheriyal → Boduppal, Hyderabad / 2013 / no storytellers, scroll orders rare |
| 37 | s06 · step 3 · line 1 | An apprentice’s practice board: 25 notches cut in its edge, and a small paper workshop flyer pinned beside it, crossed through. | rise | about 25 years under a master / 4–5 day workshop |
| 38 | s06 · step 4 · line 1 | A narrow scroll unrolls left of the lineage scroll: a row of women drawn only in outline, unpainted. | unroll | Women’s roles: under-documented / Bose 2021 |
| 39 | s06 · step 4 · line 3 | An empty name tag swings out below them. | swing | Name: ______ / Naming a maker makes attribution easier to check. |
| 40 | s07 · step 1 · line 1 | A painted blue waterline with wave strokes runs along the stage skirt. | draw | The visible tip |
| 41 | s07 · step 1 · line 3 | A small honest label hangs at the corner of the skirt. | swing | Our diagram, not a source’s |
| 42 | s07 · step 2 · line 1 | Below the waterline, a painted tag on a rolled patam tied with a ribbon. | swing | Pride / “a matter of pride and identity” · The Print |
| 43 | s07 · step 2 · line 3 | A tag beside a small doll wrapped in white cloth. | swing | Devotion / funeral rites for damaged dolls · Indica |
| 44 | s07 · step 3 · line 1 | A tag on a sheet of fine hand-drawn lines. | swing | Patience / “just as a beautiful handwriting” · Hans India |
| 45 | s07 · step 3 · line 3 | A tag on a block of Puniki wood tied with thread. | swing | Consent / the Puniki tree is asked · Indica (one source) |
| 46 | s07 · step 4 · line 1 | On top, the mask on its small stand turns away and a painted plate and keychain turn in; the tags below do not move. | swap | The surface moves. The base stays. / Group analysis: untested |
| 47 | s08 · step 1 · line 1 | A legend card pinned on the map: three thread colours. | swing | 1 Hierarchical · from the top down / 2 Expansion · outward from the origin / 3 Stimulus · idea kept, form changed |
| 48 | s08 · step 2 · line 1 | A narrow wooden ladder leans in the corner beside the map; a plaque hangs on each rung, lit top to bottom. | rise | 01 · Hierarchical / Recognition opens doors / documented; downstream adoption unmeasured |
| 49 | s08 · step 2 · line 2 | Top rung plaque. | glow | National / Apr 2026 Rashtrapati Bhavan residency (as reported) · Telangana Today / Oct 2024 Mann Ki Baat · sales effect not documented · AIR / 1983 Chandraiah · 2004 D. Vaikuntam · national awards |
| 50 | s08 · step 2 · line 3 | Middle rung plaque. | glow | State and legal / 1976 state handicraft · Herald Goa / 6 Oct 2010 GI no. 142 · IP India |
| 51 | s08 · step 2 · line 4 | Bottom rung plaque. | glow | The artisans / after 1976 orders grew gradually · Herald Goa / Open: no documented sales effect |
| 52 | s08 · step 3 · line 2 | The red route threads on the relief map draw out from the Cheriyal pin: Hyderabad (2013), then Nagpur and Bangalore (courier sales), with small airport and campus pins. | draw | 02 · Expansion / 2013 Hyderabad / airports · campuses / Nagpur · Bangalore |
| 53 | s08 · step 3 · line 3 | The existing caption card on the sea panel. | glow | Map simplified; not to scale for borders |
| 54 | s08 · step 4 · line 1 | On a ledge under the map, a row of four objects pops up in turn: scroll → mask → key chain → décor; two paper “push” tags. | rise | 03 · Stimulus / Push 1 Telangana agitation / Push 2 COVID · online |
| 55 | s08 · step 5 · line 1 | Three brass levers on the ledge, one per thread colour. | rise | credibility / city channels / new products |
| 56 | s08 · step 5 · line 3 | A grey thread cut in two, with a small tag. | swing | Contagious: not supported / no virality evidence · YourStory |
| 57 | s09 · step 2 · line 1 | Painted shelf-edge plaques flip down tier by tier; a red cord runs from the one mask down through the tiers. | swing | Step 1 · small objects / key chains · pen holders · mobile covers · diyas |
| 58 | s09 · step 3 · line 2 | A small framed mask print with a paper credit tag. | rise | Step 2 · décor / licensed reproduction · credited to the artist |
| 59 | s09 · step 4 · line 2 | A DIY kit box opens (lid hinges up): a blank mask, three pigment pots, a brush, a workshop flyer. | rise | Step 3 · a new channel / workshop · DIY kit / no revenue data |
| 60 | s09 · step 5 · line 1 | All tiers glow once, top to bottom. | glow | Same craft. New object. New channel. |
| 61 | s10 · step 1 · line 1 | On the east wall between window and counter, a painted staircase line rises with four pegs; under each lot hangs a wax-sealed paper tag. | draw | What would you pay? / Entry gift · Statement piece · Commissioned · Experience |
| 62 | s10 · step 2 · line 1 | Lot 1, a pair of small masks; its seal splits and the price tag drops open. | seal | Entry gift · Mask pair / Man and Woman, 9 x 13 in / Rs 2,400 / pairs Rs 2,000 to 2,400 · Memeraki |
| 63 | s10 · step 3 · line 1 | Lot 2, one statement mask. | seal | Statement piece · Single mask / by Sai Kiran · 2 to 3 weeks / Rs 10,000 / “conversation starter” |
| 64 | s10 · step 4 · line 1 | Lot 3, a small hanging scroll. | seal | Commissioned · Scroll painting / Ramayana scroll · Rs 85,000 / from Rs 5,600 |
| 65 | s10 · step 4 · line 3 | Lot 4, a kit box; its tag opens to show no price. | seal | Experience · Workshop or DIY kit / no price in the report / nearly Rs 10 lakh in five months (one founder-sourced article) |
| 66 | s10 · step 5 · line 1 | The counter scales tip toward a pan holding a handmade mask; a weight tag hangs on that pan. | swing | up to 17% / handmade premium · Fuchs et al. 2015 / not Cheriyal-specific |
| 67 | s10 · step 5 · line 2 | Three small place plaques swing out under the ladder. | swing | Rashtrapati Nilayam / Rashtrapati Bhavan residency / Airports / no sales effect documented |
| 68 | s11 · step 1 · line 2 | A brass seal block stamps a red “GI 142” onto a card; the scales settle level. | rise | GI 142 / Who may use it decides who gains. |
| 69 | s11 · step 2 · line 1 | A cord ring draws on the counter around one family of peg figures; smaller peg figures stay outside it. | draw | one family (inside) / piece-rate women trainees (outside) / Illustrative, not counts · Bose 2021 |
| 70 | s11 · step 3 · line 1 | On the wrapping cloth, a design sheet with two price tags side by side. | swing | Rs 10,000 · reproduced freely / Rs 2 lakh per design · one project / single article, YourStory · no royalty figure |
| 71 | s11 · step 4 · line 2 | A small bowl: a worn scroll sinks into water. | sink | Practice 01 · immersing worn scrolls · Bose |
| 72 | s11 · step 4 · line 3 | The row of dolls: one wrapped in white cloth. | glow | Practice 02 · damaged dolls get rites · Indica |
| 73 | s11 · step 4 · line 4 | A closed book tied shut with red thread. | rise | Practice 03 · one community hears it · Indica |
| 74 | s11 · step 5 · line 1 | A tray of 10 x 10 small tiles flips tile by tile: more than 60 turn grey. | rise | Over 60% / Australia, not Cheriyal · SBS NITV 2022 / Illustrative squares, not a count / make the maker checkable |
| 75 | s12 · step 1 · line 1 | A phone on a small wooden stand, its screen painted as a reel frame ending on the maker card. | rise | reel · 30–45 sec |
| 76 | s12 · step 1 · line 2 | A painted film strip unrolls along the front wall above the hanging rail: five Cheriyal-style frames. | unroll | 3 to 5 short reels |
| 77 | s12 · step 1 · line 3 | The verified maker card: a cream card on a small wooden easel at the counter front. | rise | MADE BY / A named Nakashi family / Name as the artisan spells it, with consent / GI application No. 190 / GI certificate No. 142 / Cheriyal Nakashi Chitrakala Trust · valid to 19 Nov 2029 / maker page: process · materials · district / Does not claim every object is GI-certified |
| 78 | s12 · step 2 · line 2 | Three paper tags hang from the wall rail. | swing | 1 Buyers won’t pay for handiwork they can’t see · News Minute 2018 |
| 79 | s12 · step 2 · line 3 | Tag 2. | swing | 2 Few visible makers · Telangana Today 2023 |
| 80 | s12 · step 2 · line 4 | Tag 3. | swing | 3 Mixed authenticity signals · Memeraki · Trove |
| 81 | s12 · step 4 · line 2 | A printed study page on the counter. | rise | Fan et al. 2024 · 342 users / short video in general, not crafts |
| 82 | s12 · step 4 · line 4 | A sand-timer turns over: a slow-shopper half and a fast-shopper half. | swap | slow shoppers: handmade + / fast shoppers: backfires / QUT 2025 · a mug, not Cheriyal |
| 83 | s12 · step 6 · line 1 | A small rack: a Kolhapuri chappal with a QR tag. | swing | Kolhapuri · QR · National Herald 2025 |
| 84 | s12 · step 6 · line 2 | A GI label tag. | swing | Jammu and Kashmir · ~70,000 products · Kashmir Life 2026 |
| 85 | s12 · step 6 · line 3 | A blank tag marked “in development”. | swing | IIT Madras + HWA · in development · DT Next 2026 / no measured effect yet |
| 86 | s12 · step 7 · line 2 | Frame 1 lights: tamarind paste, sawdust dough, a mould. | glow | 1 From tamarind to scroll · 35 sec · concept 10 |
| 87 | s12 · step 7 · line 3 | Frame 2 lights: a bard before a patron community. | glow | 2 Who the story was for · 40 sec · concepts 2, 15 |
| 88 | s12 · step 7 · line 4 | Frame 3 lights: the red ground and palette. | glow | 3 The red ground · 30 sec · concepts 1, 6 |
| 89 | s12 · step 7 · line 5 | Frame 4 lights: a mask becoming décor and a gift, with a dated price. | glow | 4 A mask’s second life · 40 sec · concepts 8, 14 |
| 90 | s12 · step 7 · line 6 | Frame 5 lights: the maker card. | glow | 5 Check the maker · 30 sec · concepts 20, 1 |
| 91 | s12 · step 8 · line 1 | A clipboard of consent forms with signature lines. | rise | written consent · reuse agreed / deity masks: agreed context only / verified claims only |
| 92 | s12 · step 8 · line 4 | An open logbook with two columns. | rise | views · inquiries / before / after |
| 93 | s13 · step 1 · line 1 | A header board swings down from the scroll rail. | swing | Five recommendations / drawn from concepts 1, 6, 8, 14, 15, 17, 18, 20 |
| 94 | s13 · step 2 · line 1 | Banner 01 unrolls over the lineage scroll; a tiny copy of the maker card is pinned to it. | unroll | 01 Make authenticity checkable / First step: a consented maker mark / Symbolism · Status symbols · Ethics / SBS NITV 2022 · Craftmark · GI 142 · Bose |
| 95 | s13 · step 3 · line 1 | Banner 02 with a painted three-step ladder. | unroll | 02 Formalise the price ladder / Rs 2,400 to Rs 85,000 / three tiers + a workshop tier / Glocalization · Status symbols / Memeraki · Fuchs et al. · YourStory |
| 96 | s13 · step 4 · line 1 | Banner 03 with a painted halo and a tally sheet. | unroll | 03 Turn the hierarchical halo into assets / three-month baseline of enquiries / Diffusion (hierarchical) · Status symbols / Akashvani · Telangana Today |
| 97 | s13 · step 5 · line 1 | Banner 04 with a painted contract and a master-and-apprentice pair. | unroll | 04 Fair licensing and apprenticeship / Rs 10,000 vs Rs 2 lakh per design / one-page credit rule / Family as deep root · Ethics / YourStory · Hitavada 2025 |
| 98 | s13 · step 6 · line 1 | Banner 05 with a painted river and a deity mask behind a cord. | unroll | 05 Respect the ritual base / a context rule for deity masks / Cultural iceberg · Syncretism · Ethics / Indica |
| 99 | s13 · step 7 · line 1 | A red ribbon draws across the foot of all five banners. | draw | Each one makes the credit checkable. / hypotheses · none tested yet |
| 100 | s13c · step 1 · line 2 | A roll-call: four real assets in the room glow in turn — the scroll on the stage (dated history), the GI certificate, the exploded mask (documented process), the award medals (endorsements). | glow | a dated history · a registered GI · a documented process · visible endorsements |
| 101 | s13c · step 2 · line 2 | A long banner unrolls from a ceiling beam across the room. | unroll | The culture is not missing. The credit is. |
| 102 | s13c · step 4 · line 2 | A short second cloth drops from under the banner (hanging, so the aisle stays clear). | unroll | Questions? / Made by Jaisnav Mohapatra · Undergraduate student, S P Jain Global |
| 103 | s14 · step 1 · line 2 | A notice board beside the door, pinned with one paper slip per source; R opens the full list. | swing | Our sources / Every link cited in the report, in order of first use / Press R to read them |

## 4. The full plan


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

### 0. The experience in one page (plain language)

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

### 1. Decisions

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

### A. Order, ids and steps: every place that encodes them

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

### B. Staging: new stops, changed shots, camera continuity, guide spots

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

### X. Exhibits: `build/exhibits.js` (new module; owner: builder)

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

### C. Script and words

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

### D. Polish defects (prioritised, concrete)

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

### E. Acceptance checks (builder runs; report numbers)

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

### Phases

1. **Order, titles, speakers, new stops and script (A, B, C).** Exhibits.js ships as a stub holding only `P`, `EX` and no-op functions, so aims resolve. This phase alone delivers the Word order.
2. **Polish (D1-D6).**
3. **Exhibits** scene by scene in the X8 priority order. Each scene is closed with E3, E7 and screenshots before the next starts.
