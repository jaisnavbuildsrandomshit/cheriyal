/* exhibits-spec.js — builder input for build/exhibits.js (advisor draft; coordinates are first placements in the
   engine's world metres: x east(+)/west(-), y up, z toward the door (+6 = front wall, -6 = back wall)).
   Known wall openings: west wall shrine niche z 4.27-4.73 y 1.22-1.90 and cloth niche z -1.80..-1.40; east wall
   window z 0.5-1.9 y 0.9-2.3 and lota niche z 2.81-3.19 y 1.30-1.82 (engine.js L1010-1011): exhibits stay off them.
   Every point must be re-checked: (1) clear of furniture and niches, (2) inside the frame of the stop and step that
   reveals it (acceptance check E3), (3) not on a guide path (re-run walk.js).
   EX = one record per exhibit element:
     n: point name (script aim 'x:<n>'), at: [x,y,z] (where he points and the leader line ends),
     id/step/part: the beat (and script part) that reveals it, a: reveal animation, w: what is built (plain words),
     L: in-world painted text (exact strings; legible ones >= 5 cm letter height).
   Animations: rise (grows up from its base), unroll (cloth drops from its roll), swing (hinged in from 90°),
   flip (panel turns 180° about its vertical axis), lift (floats up from where it lay), seal (wax seal splits and
   the tag drops open), sink (lowers into water), draw (cord/thread grows along its path), glow (brief pulse of
   scale 1→1.06→1 and a brighter paint swap), swap (one object turns away, another turns in). */
(function (root) {
  'use strict';
  var EX = [
    // ---------- Scene 1 · Opening (outside; visible only while S.outside > 0)
    { n: 's01Sign', at: [-1.55, 2.25, 6.24], id: 's01', step: 0, part: 0, a: 'swing', w: 'A painted shop signboard hung on the facade left of the door: red ground, ink border, cream letters.', L: ['CHERIYAL', 'Scrolls, masks and the people behind them'] },
    { n: 's01Slate', at: [2.55, 1.25, 7.1], id: 's01', step: 1, part: 0, a: 'rise', w: 'A slate on a wooden easel on the veranda, a chalk question and a big chalk question mark.', L: ['How many families still make Cheriyal masks?', 'Take a guess.', '?'] },
    { n: 's01Counts', at: [-1.78, 1.55, 8.12], id: 's01', step: 2, part: 0, a: 'swing', w: 'Four painted tally boards swing down one after another on the cloth rack, each with a different number of tally marks, so they visibly disagree; a red cloth strip below joins them.', L: ['3 to 16', 'families or artisans, depending on who counted'] },
    { n: 's01Count1', at: [-2.45, 1.55, 8.12], id: 's01', step: 2, part: 1, a: 'swing', w: 'Tally board 1 (3 marks).', L: ['3 families', 'Better India, 2017'] },
    { n: 's01Count2', at: [-2.0, 1.55, 8.12], id: 's01', step: 2, part: 1, a: 'swing', w: 'Tally board 2 (3–4 marks, the 4th dashed).', L: ['3–4 families', 'News Minute, 2018'] },
    { n: 's01Count3', at: [-1.55, 1.55, 8.12], id: 's01', step: 2, part: 1, a: 'swing', w: 'Tally board 3 (16 marks).', L: ['16 artisans', 'News Minute, 2020'] },
    { n: 's01Count4', at: [-1.1, 1.55, 8.12], id: 's01', step: 2, part: 1, a: 'swing', w: 'Tally board 4 (7 marks) and a stamp below all four.', L: ['7 families', 'The Hitavada, 2025', 'No two counts agree', 'Conflicts register'] },
    { n: 's01Banner', at: [0, 2.42, 6.3], id: 's01', step: 3, part: 0, a: 'unroll', w: 'A long cloth banner unrolls across the lintel above the open door.', L: ['The culture is not missing. The credit is.'] },

    // ---------- Scene 2 · Material and non-material culture (the bench, seated)
    { n: 's02Layers', at: [-0.3, 1.15, 2.3], id: 's02', step: 0, part: 0, a: 'rise', w: 'A brass rod stand at the bench’s east end; a whole painted mask sits on it.', L: ['One mask. Two kinds of culture.'] },
    { n: 's02Shell', at: [-0.3, 0.97, 2.3], id: 's02', step: 1, part: 1, a: 'lift', w: 'The mask comes apart into four floating layers (exploded view). Lowest: the brown shell, with a clay oval mould and a small tamarind-seed sack under it.', L: ['01 Shell', 'sawdust + tamarind-seed paste', 'clay oval mould · 3 days'] },
    { n: 's02Cloth', at: [-0.3, 1.09, 2.3], id: 's02', step: 1, part: 2, a: 'lift', w: 'Second layer: fine cotton cloth.', L: ['02 Cloth', 'cotton · rice starch'] },
    { n: 's02Primer', at: [-0.3, 1.21, 2.3], id: 's02', step: 1, part: 2, a: 'lift', w: 'Third layer: white primer.', L: ['03 Primer', 'white clay · tree lac'] },
    { n: 's02Paint', at: [-0.3, 1.33, 2.3], id: 's02', step: 1, part: 2, a: 'lift', w: 'Top layer: the painted face, with a dish of colour powder beside the stand.', L: ['04 Paint', 'colour powders from Rajasthan', 'Seven-stage process'] },
    { n: 's02Epic', at: [-2.4, 0.56, 1.15], id: 's02', step: 2, part: 0, a: 'unroll', w: 'On a low storyteller’s tray: a folded cloth calendar unfolds with 42 painted day-marks.', L: ['A Oral epics', 'Katamaraju katha · about 41 to 42 days'] },
    { n: 's02Mirasi', at: [-2.15, 0.6, 1.35], id: 's02', step: 2, part: 1, a: 'draw', w: 'Two small wooden figures, a bard and a patron, and a red cord draws itself between them.', L: ['B Mirasi rights', 'bard ↔ patron caste'] },
    { n: 's02Ritual', at: [-1.95, 0.52, 1.2], id: 's02', step: 3, part: 0, a: 'sink', w: 'A brass bowl of water: a worn rolled scroll sinks into it; beside it a small broken doll wrapped in white cloth.', L: ['C Rituals', 'immersed in a river · funeral rites for dolls'] },
    { n: 's02Taboo', at: [-2.2, 0.6, 1.5], id: 's02', step: 3, part: 1, a: 'rise', w: 'A scroll under a cloth veil tied with red thread.', L: ['D Taboos', 'told only to a specific community'] },
    { n: 's02Price', at: [-1.0, 0.88, 2.88], id: 's02', step: 4, part: 0, a: 'swing', w: 'A paper price tag swings onto the layer-section mask on the bench, next to a blank speech-scroll tag.', L: ['The object has a price.', 'Cultural knowledge also matters.'] },

    // ---------- Scene 3 · Imagined communities (the stage)
    { n: 's03Figures', at: [-1.5, 0.75, -4.78], id: 's03', step: 0, part: 0, a: 'rise', w: 'Three painted cut-out figures stand up along the back of the stage: a Nakashi painter with a brush, a bard with a scroll, a patron family.', L: ['Nakashi painter', 'Bard', 'Patron community', 'Three parties, one story.'] },
    { n: 's03Bard', at: [-1.5, 0.8, -4.78], id: 's03', step: 0, part: 1, a: 'draw', w: 'Red cords draw from painter to bard (“scroll”) and from bard to patron (“origin story”).', L: ['scroll →', 'origin story →', 'Da Fonseca 2020'] },
    { n: 's03Pairs', at: [-1.8, 2.3, -4.7], id: 's03', step: 1, part: 1, a: 'swing', w: 'Five pairs of painted name-tags swing down from the stage rail, each pair tied together.', L: ['Kunapuli — Padmasali', 'Gauda Jetti — Goud', 'Patamvaru — Chakali', 'Kaki Padagollu — Mudiraj', 'Dakkali — Madiga'] },
    { n: 's03Unconfirmed', at: [-0.85, 2.3, -4.7], id: 's03', step: 1, part: 2, a: 'swing', w: 'Two more tags hang untied, blank except a question mark.', L: ['?', '?', 'unconfirmed', 'Bose · Charsley 2004 · The Print 2021'] },
    { n: 's03Archive', at: [-1.47, 0.4, -4.24], id: 's03', step: 2, part: 0, a: 'unroll', w: 'The scroll lying on the stage unrolls panel by panel toward the audience; a small paper tag on its roller.', L: ['The only archive.', 'Illustration in the Cheriyal manner, not a documented scroll'] },
    { n: 's03River', at: [-0.85, 0.42, -3.9], id: 's03', step: 3, part: 0, a: 'sink', w: 'A shallow brass basin of river water at the front of the stage; an old rolled scroll slowly sinks into it.', L: ['Built to be perishable', 'Bose'] },

    // ---------- Scene 4 · Syncretism (the bench; a hanging cloth on the west wall)
    { n: 's04Streams', at: [-3.43, 1.35, 3.45], id: 's04', step: 0, part: 0, a: 'unroll', w: 'A large painted cloth unrolls on the west wall: five coloured rivers flow down into one mask outline. Each river is a raised cloth ribbon that lifts out of the cloth when its stream is named.', L: ['Many streams, one form.'] },
    { n: 's04Stream1', at: [-3.42, 1.75, 2.85], id: 's04', step: 1, part: 0, a: 'lift', w: 'Stream 1 (saffron) with a palm-leaf book at its source.', L: ['1 Hindu epics and puranas', 'Hans India 2017'] },
    { n: 's04Stream2', at: [-3.42, 1.75, 3.15], id: 's04', step: 2, part: 0, a: 'lift', w: 'Stream 2 (green) with a hero figure at its source.', L: ['2 Local caste heroes', 'fused with the puranic gods'] },
    { n: 's04Stream3', at: [-3.42, 1.75, 3.45], id: 's04', step: 3, part: 0, a: 'lift', w: 'Stream 3 (gold) with a jewelled crown at its source (he also shows the crown on his mask).', L: ['3 Nayaka and Deccan style', 'crowns and eyes · c. 1540 · SOAS review'] },
    { n: 's04Stream4', at: [-3.42, 1.75, 3.75], id: 's04', step: 4, part: 0, a: 'lift', w: 'Stream 4 (indigo) painted dashed, a Kalamkari swatch at its source and a red “not documented” stamp.', L: ['4 Kalamkari and Golconda', 'Qutb Shahi patronage: not documented'] },
    { n: 's04Stream5', at: [-3.42, 1.75, 4.05], id: 's04', step: 5, part: 0, a: 'lift', w: 'Stream 5 (marigold) with a festival pot at its source; then the mask outline at the bottom brightens.', L: ['5 Bathukamma and Bonalu', 'Herald Goa', 'our inference: if each source stays named'] },

    // ---------- Scene 5 · Symbolism (the held mask; then a wall board beside the bench)
    { n: 's05Board', at: [-3.43, 1.55, 2.2], id: 's05', step: 2, part: 0, a: 'swing', w: 'A hinged wooden recognition board opens on the west wall.', L: ['Signals of status', 'Official recognition is a symbol too.'] },
    { n: 's05Cert', at: [-3.42, 1.78, 2.2], id: 's05', step: 2, part: 1, a: 'glow', w: 'A framed Geographical Indication certificate with a red seal.', L: ['Geographical Indication', 'GI no. 142', '6 Oct 2010', 'goods: “handicraft”', 'masks covered? unchecked'] },
    { n: 's05Awards', at: [-3.42, 1.28, 2.2], id: 's05', step: 2, part: 2, a: 'glow', w: 'Two brass medallions on ribbons.', L: ['National award 1983 · Chandraiah', 'National award 2004 · D. Vaikuntam'] },
    { n: 's05Lore', at: [-3.42, 1.6, 2.0], id: 's05', step: 3, part: 1, a: 'flip', w: 'The board flips. Left half: five colour swatches with a red diagonal ribbon across them.', L: ['Popular colour code', 'Blue: male gods', 'Green: Hanuman', 'Yellow: goddesses', 'Pink: ordinary people', 'Brown: demons', 'UNVERIFIED · sellers’ claim'] },
    { n: 's05Documented', at: [-3.42, 1.6, 2.4], id: 's05', step: 3, part: 2, a: 'glow', w: 'Right half: four ticked rows.', L: ['What is documented', '✓ red ground and palette', '✓ Nayaka-style crowns and eyes, c. 1540', '✓ GI certificate no. 142', '✓ national awards 1983, 2004'] },

    // ---------- Scene 6 · Family as deep root (the lineage scroll on the back wall)
    { n: 's06Move', at: [-0.8, 0.5, -4.45], id: 's06', step: 1, part: 0, a: 'rise', w: 'A tin travel trunk on the stage with a luggage label; a red thread draws from it up to a branch of the family tree.', L: ['Cheriyal → Boduppal, Hyderabad', '2013', 'no storytellers, scroll orders rare'] },
    { n: 's06Apprentice', at: [-1.15, 0.55, -3.95], id: 's06', step: 2, part: 0, a: 'rise', w: 'An apprentice’s practice board: 25 notches cut in its edge, and a small paper workshop flyer pinned beside it, crossed through.', L: ['about 25 years under a master', '4–5 day workshop'] },
    { n: 's06Women', at: [-2.4, 1.6, -5.9], id: 's06', step: 3, part: 0, a: 'unroll', w: 'A narrow scroll unrolls left of the lineage scroll: a row of women drawn only in outline, unpainted.', L: ['Women’s roles: under-documented', 'Bose 2021'] },
    { n: 's06Tag', at: [-2.4, 1.15, -5.88], id: 's06', step: 3, part: 2, a: 'swing', w: 'An empty name tag swings out below them.', L: ['Name: ______', 'Naming a maker makes attribution easier to check.'] },

    // ---------- Scene 7 · Cultural iceberg (the stage as an iceberg: tip above, values below)
    { n: 's07Waterline', at: [-1.8, 0.24, -3.57], id: 's07', step: 0, part: 0, a: 'draw', w: 'A painted blue waterline with wave strokes runs along the stage skirt.', L: ['The visible tip'] },
    { n: 's07Label', at: [-0.75, 0.16, -3.57], id: 's07', step: 0, part: 2, a: 'swing', w: 'A small honest label hangs at the corner of the skirt.', L: ['Our diagram, not a source’s'] },
    { n: 's07Pride', at: [-2.5, 0.12, -3.7], id: 's07', step: 1, part: 0, a: 'swing', w: 'Below the waterline, a painted tag on a rolled patam tied with a ribbon.', L: ['Pride', '“a matter of pride and identity” · The Print'] },
    { n: 's07Devotion', at: [-2.05, 0.12, -3.7], id: 's07', step: 1, part: 2, a: 'swing', w: 'A tag beside a small doll wrapped in white cloth.', L: ['Devotion', 'funeral rites for damaged dolls · Indica'] },
    { n: 's07Patience', at: [-1.2, 0.12, -3.7], id: 's07', step: 2, part: 0, a: 'swing', w: 'A tag on a sheet of fine hand-drawn lines.', L: ['Patience', '“just as a beautiful handwriting” · Hans India'] },
    { n: 's07Consent', at: [-0.85, 0.12, -3.7], id: 's07', step: 2, part: 2, a: 'swing', w: 'A tag on a block of Puniki wood tied with thread.', L: ['Consent', 'the Puniki tree is asked · Indica (one source)'] },
    { n: 's07Surface', at: [-1.47, 0.5, -4.24], id: 's07', step: 3, part: 0, a: 'swap', w: 'On top, the mask on its small stand turns away and a painted plate and keychain turn in; the tags below do not move.', L: ['The surface moves. The base stays.', 'Group analysis: untested'] },

    // ---------- Scene 8 · Three kinds of cultural diffusion (the map wall)
    { n: 's08Legend', at: [3.42, 2.25, -4.95], id: 's08', step: 0, part: 0, a: 'swing', w: 'A legend card pinned on the map: three thread colours.', L: ['1 Hierarchical · from the top down', '2 Expansion · outward from the origin', '3 Stimulus · idea kept, form changed'] },
    { n: 's08Tiers', at: [3.25, 1.1, -5.75], id: 's08', step: 1, part: 0, a: 'rise', w: 'A narrow wooden ladder leans in the corner beside the map; a plaque hangs on each rung, lit top to bottom.', L: ['01 · Hierarchical', 'Recognition opens doors', 'documented; downstream adoption unmeasured'] },
    { n: 's08Top', at: [3.25, 1.6, -5.75], id: 's08', step: 1, part: 1, a: 'glow', w: 'Top rung plaque.', L: ['National', 'Apr 2026 Rashtrapati Bhavan residency (as reported) · Telangana Today', 'Oct 2024 Mann Ki Baat · sales effect not documented · AIR', '1983 Chandraiah · 2004 D. Vaikuntam · national awards'] },
    { n: 's08Mid', at: [3.25, 1.1, -5.72], id: 's08', step: 1, part: 2, a: 'glow', w: 'Middle rung plaque.', L: ['State and legal', '1976 state handicraft · Herald Goa', '6 Oct 2010 GI no. 142 · IP India'] },
    { n: 's08Bottom', at: [3.25, 0.6, -5.69], id: 's08', step: 1, part: 3, a: 'glow', w: 'Bottom rung plaque.', L: ['The artisans', 'after 1976 orders grew gradually · Herald Goa', 'Open: no documented sales effect'] },
    { n: 's08Routes', at: [3.43, 1.7, -4.3], id: 's08', step: 2, part: 1, a: 'draw', w: 'The red route threads on the relief map draw out from the Cheriyal pin: Hyderabad (2013), then Nagpur and Bangalore (courier sales), with small airport and campus pins.', L: ['02 · Expansion', '2013 Hyderabad', 'airports · campuses', 'Nagpur · Bangalore'] },
    { n: 's08Caption', at: [3.43, 1.1, -3.6], id: 's08', step: 2, part: 2, a: 'glow', w: 'The existing caption card on the sea panel.', L: ['Map simplified; not to scale for borders'] },
    { n: 's08Stimulus', at: [3.33, 0.9, -4.2], id: 's08', step: 3, part: 0, a: 'rise', w: 'On a ledge under the map, a row of four objects pops up in turn: scroll → mask → key chain → décor; two paper “push” tags.', L: ['03 · Stimulus', 'Push 1 Telangana agitation', 'Push 2 COVID · online'] },
    { n: 's08Levers', at: [3.33, 0.9, -3.5], id: 's08', step: 4, part: 0, a: 'rise', w: 'Three brass levers on the ledge, one per thread colour.', L: ['credibility', 'city channels', 'new products'] },
    { n: 's08Contagious', at: [3.42, 1.4, -3.7], id: 's08', step: 4, part: 2, a: 'swing', w: 'A grey thread cut in two, with a small tag.', L: ['Contagious: not supported', 'no virality evidence · YourStory'] },

    // ---------- Scene 9 · Glocalization (the shelves)
    { n: 's09Label1', at: [3.15, 0.9, -1.6], id: 's09', step: 1, part: 0, a: 'swing', w: 'Painted shelf-edge plaques flip down tier by tier; a red cord runs from the one mask down through the tiers.', L: ['Step 1 · small objects', 'key chains · pen holders · mobile covers · diyas'] },
    { n: 's09Print', at: [3.2, 1.02, -1.25], id: 's09', step: 2, part: 1, a: 'rise', w: 'A small framed mask print with a paper credit tag.', L: ['Step 2 · décor', 'licensed reproduction · credited to the artist'] },
    { n: 's09Kit', at: [3.2, 1.45, -2.3], id: 's09', step: 3, part: 1, a: 'rise', w: 'A DIY kit box opens (lid hinges up): a blank mask, three pigment pots, a brush, a workshop flyer.', L: ['Step 3 · a new channel', 'workshop · DIY kit', 'no revenue data'] },
    { n: 's09Top', at: [3.2, 1.88, -1.59], id: 's09', step: 4, part: 0, a: 'glow', w: 'All tiers glow once, top to bottom.', L: ['Same craft. New object. New channel.'] },

    // ---------- Scene 10 · Status symbols and reverse status (a price-ladder wall + the counter scales)
    { n: 's10Ladder', at: [3.43, 1.6, 3.1], id: 's10', step: 0, part: 0, a: 'draw', w: 'On the east wall between window and counter, a painted staircase line rises with four pegs; under each lot hangs a wax-sealed paper tag.', L: ['What would you pay?', 'Entry gift · Statement piece · Commissioned · Experience'] },
    { n: 's10Pair', at: [3.42, 1.1, 2.45], id: 's10', step: 1, part: 0, a: 'seal', w: 'Lot 1, a pair of small masks; its seal splits and the price tag drops open.', L: ['Entry gift · Mask pair', 'Man and Woman, 9 x 13 in', 'Rs 2,400', 'pairs Rs 2,000 to 2,400 · Memeraki'] },
    { n: 's10Single', at: [3.42, 2.05, 3.0], id: 's10', step: 2, part: 0, a: 'seal', w: 'Lot 2, one statement mask.', L: ['Statement piece · Single mask', 'by Sai Kiran · 2 to 3 weeks', 'Rs 10,000', '“conversation starter”'] },
    { n: 's10Scroll', at: [3.42, 1.85, 3.5], id: 's10', step: 3, part: 0, a: 'seal', w: 'Lot 3, a small hanging scroll.', L: ['Commissioned · Scroll painting', 'Ramayana scroll · Rs 85,000', 'from Rs 5,600'] },
    { n: 's10Kit', at: [3.42, 1.25, 3.85], id: 's10', step: 3, part: 2, a: 'seal', w: 'Lot 4, a kit box; its tag opens to show no price.', L: ['Experience · Workshop or DIY kit', 'no price in the report', 'nearly Rs 10 lakh in five months (one founder-sourced article)'] },
    { n: 's10Premium', at: [2.39, 1.2, 4.19], id: 's10', step: 4, part: 0, a: 'swing', w: 'The counter scales tip toward a pan holding a handmade mask; a weight tag hangs on that pan.', L: ['up to 17%', 'handmade premium · Fuchs et al. 2015', 'not Cheriyal-specific'] },
    { n: 's10Places', at: [3.43, 0.95, 3.0], id: 's10', step: 4, part: 1, a: 'swing', w: 'Three small place plaques swing out under the ladder.', L: ['Rashtrapati Nilayam', 'Rashtrapati Bhavan residency', 'Airports', 'no sales effect documented'] },

    // ---------- Scene 11 · Cross-cultural ethics (the counter front)
    { n: 's11Seal', at: [2.0, 1.0, 4.28], id: 's11', step: 0, part: 1, a: 'rise', w: 'A brass seal block stamps a red “GI 142” onto a card; the scales settle level.', L: ['GI 142', 'Who may use it decides who gains.'] },
    { n: 's11Ring', at: [1.78, 0.98, 4.22], id: 's11', step: 1, part: 0, a: 'draw', w: 'A cord ring draws on the counter around one family of peg figures; smaller peg figures stay outside it.', L: ['one family (inside)', 'piece-rate women trainees (outside)', 'Illustrative, not counts · Bose 2021'] },
    { n: 's11Design', at: [1.49, 0.98, 4.24], id: 's11', step: 2, part: 0, a: 'swing', w: 'On the wrapping cloth, a design sheet with two price tags side by side.', L: ['Rs 10,000 · reproduced freely', 'Rs 2 lakh per design · one project', 'single article, YourStory · no royalty figure'] },
    { n: 's11Ritual1', at: [2.05, 1.0, 4.5], id: 's11', step: 3, part: 1, a: 'sink', w: 'A small bowl: a worn scroll sinks into water.', L: ['Practice 01 · immersing worn scrolls · Bose'] },
    { n: 's11Ritual2', at: [2.2, 1.04, 4.2], id: 's11', step: 3, part: 2, a: 'glow', w: 'The row of dolls: one wrapped in white cloth.', L: ['Practice 02 · damaged dolls get rites · Indica'] },
    { n: 's11Ritual3', at: [2.55, 1.0, 4.6], id: 's11', step: 3, part: 3, a: 'rise', w: 'A closed book tied shut with red thread.', L: ['Practice 03 · one community hears it · Indica'] },
    { n: 's11Grid', at: [2.72, 0.98, 4.25], id: 's11', step: 4, part: 0, a: 'rise', w: 'A tray of 10 x 10 small tiles flips tile by tile: more than 60 turn grey.', L: ['Over 60%', 'Australia, not Cheriyal · SBS NITV 2022', 'Illustrative squares, not a count', 'make the maker checkable'] },

    // ---------- Scene 12 · Deep-dive: reel series and verified maker card (counter, seen from the east; front wall behind)
    { n: 's12Phone', at: [1.28, 1.12, 4.5], id: 's12', step: 0, part: 0, a: 'rise', w: 'A phone on a small wooden stand, its screen painted as a reel frame ending on the maker card.', L: ['reel · 30–45 sec'] },
    { n: 's12Reels', at: [2.0, 2.42, 5.92], id: 's12', step: 0, part: 1, a: 'unroll', w: 'A painted film strip unrolls along the front wall above the hanging rail: five Cheriyal-style frames.', L: ['3 to 5 short reels'] },
    { n: 's12Card', at: [1.2, 1.03, 4.22], id: 's12', step: 0, part: 2, a: 'rise', w: 'The verified maker card: a cream card on a small wooden easel at the counter front.', L: ['MADE BY', 'A named Nakashi family', 'Name as the artisan spells it, with consent', 'GI application No. 190', 'GI certificate No. 142', 'Cheriyal Nakashi Chitrakala Trust · valid to 19 Nov 2029', 'maker page: process · materials · district', 'Does not claim every object is GI-certified'] },
    { n: 's12Weak1', at: [2.3, 1.68, 5.9], id: 's12', step: 1, part: 1, a: 'swing', w: 'Three paper tags hang from the wall rail.', L: ['1 Buyers won’t pay for handiwork they can’t see · News Minute 2018'] },
    { n: 's12Weak2', at: [2.6, 1.68, 5.9], id: 's12', step: 1, part: 2, a: 'swing', w: 'Tag 2.', L: ['2 Few visible makers · Telangana Today 2023'] },
    { n: 's12Weak3', at: [2.9, 1.68, 5.9], id: 's12', step: 1, part: 3, a: 'swing', w: 'Tag 3.', L: ['3 Mixed authenticity signals · Memeraki · Trove'] },
    { n: 's12Study', at: [2.45, 1.0, 4.55], id: 's12', step: 3, part: 1, a: 'rise', w: 'A printed study page on the counter.', L: ['Fan et al. 2024 · 342 users', 'short video in general, not crafts'] },
    { n: 's12Timer', at: [2.65, 1.06, 4.55], id: 's12', step: 3, part: 3, a: 'swap', w: 'A sand-timer turns over: a slow-shopper half and a fast-shopper half.', L: ['slow shoppers: handmade +', 'fast shoppers: backfires', 'QUT 2025 · a mug, not Cheriyal'] },
    { n: 's12Chappal', at: [2.62, 1.1, 4.5], id: 's12', step: 5, part: 0, a: 'swing', w: 'A small rack: a Kolhapuri chappal with a QR tag.', L: ['Kolhapuri · QR · National Herald 2025'] },
    { n: 's12Kashmir', at: [2.72, 1.12, 4.5], id: 's12', step: 5, part: 1, a: 'swing', w: 'A GI label tag.', L: ['Jammu and Kashmir · ~70,000 products · Kashmir Life 2026'] },
    { n: 's12IIT', at: [2.82, 1.12, 4.5], id: 's12', step: 5, part: 2, a: 'swing', w: 'A blank tag marked “in development”.', L: ['IIT Madras + HWA · in development · DT Next 2026', 'no measured effect yet'] },
    { n: 's12Reel1', at: [1.1, 2.42, 5.92], id: 's12', step: 6, part: 1, a: 'glow', w: 'Frame 1 lights: tamarind paste, sawdust dough, a mould.', L: ['1 From tamarind to scroll · 35 sec · concept 10'] },
    { n: 's12Reel2', at: [1.55, 2.42, 5.92], id: 's12', step: 6, part: 2, a: 'glow', w: 'Frame 2 lights: a bard before a patron community.', L: ['2 Who the story was for · 40 sec · concepts 2, 15'] },
    { n: 's12Reel3', at: [2.0, 2.42, 5.92], id: 's12', step: 6, part: 3, a: 'glow', w: 'Frame 3 lights: the red ground and palette.', L: ['3 The red ground · 30 sec · concepts 1, 6'] },
    { n: 's12Reel4', at: [2.45, 2.42, 5.92], id: 's12', step: 6, part: 4, a: 'glow', w: 'Frame 4 lights: a mask becoming décor and a gift, with a dated price.', L: ['4 A mask’s second life · 40 sec · concepts 8, 14'] },
    { n: 's12Reel5', at: [2.9, 2.42, 5.92], id: 's12', step: 6, part: 5, a: 'glow', w: 'Frame 5 lights: the maker card.', L: ['5 Check the maker · 30 sec · concepts 20, 1'] },
    { n: 's12Consent', at: [1.15, 1.0, 4.6], id: 's12', step: 7, part: 0, a: 'rise', w: 'A clipboard of consent forms with signature lines.', L: ['written consent · reuse agreed', 'deity masks: agreed context only', 'verified claims only'] },
    { n: 's12Log', at: [1.45, 1.0, 4.6], id: 's12', step: 7, part: 3, a: 'rise', w: 'An open logbook with two columns.', L: ['views · inquiries', 'before | after'] },

    // ---------- Scene 13 · Five recommendations and future plan (banners over the back-wall scrolls)
    { n: 's13Head', at: [0.6, 2.88, -5.8], id: 's13', step: 0, part: 0, a: 'swing', w: 'A header board swings down from the scroll rail.', L: ['Five recommendations', 'drawn from concepts 1, 6, 8, 14, 15, 17, 18, 20'] },
    { n: 's13Rec1', at: [-1.45, 2.1, -5.8], id: 's13', step: 1, part: 0, a: 'unroll', w: 'Banner 01 unrolls over the lineage scroll; a tiny copy of the maker card is pinned to it.', L: ['01 Make authenticity checkable', 'First step: a consented maker mark', 'Symbolism · Status symbols · Ethics', 'SBS NITV 2022 · Craftmark · GI 142 · Bose'] },
    { n: 's13Rec2', at: [0.05, 2.1, -5.8], id: 's13', step: 2, part: 0, a: 'unroll', w: 'Banner 02 with a painted three-step ladder.', L: ['02 Formalise the price ladder', 'Rs 2,400 to Rs 85,000', 'three tiers + a workshop tier', 'Glocalization · Status symbols', 'Memeraki · Fuchs et al. · YourStory'] },
    { n: 's13Rec3', at: [0.95, 2.1, -5.8], id: 's13', step: 3, part: 0, a: 'unroll', w: 'Banner 03 with a painted halo and a tally sheet.', L: ['03 Turn the hierarchical halo into assets', 'three-month baseline of enquiries', 'Diffusion (hierarchical) · Status symbols', 'Akashvani · Telangana Today'] },
    { n: 's13Rec4', at: [1.85, 2.1, -5.8], id: 's13', step: 4, part: 0, a: 'unroll', w: 'Banner 04 with a painted contract and a master-and-apprentice pair.', L: ['04 Fair licensing and apprenticeship', 'Rs 10,000 vs Rs 2 lakh per design', 'one-page credit rule', 'Family as deep root · Ethics', 'YourStory · Hitavada 2025'] },
    { n: 's13Rec5', at: [2.7, 2.1, -5.8], id: 's13', step: 5, part: 0, a: 'unroll', w: 'Banner 05 with a painted river and a deity mask behind a cord.', L: ['05 Respect the ritual base', 'a context rule for deity masks', 'Cultural iceberg · Syncretism · Ethics', 'Indica'] },
    { n: 's13Glance', at: [0.6, 1.3, -5.78], id: 's13', step: 6, part: 0, a: 'draw', w: 'A red ribbon draws across the foot of all five banners.', L: ['Each one makes the credit checkable.', 'hypotheses · none tested yet'] },

    // ---------- Scene 14 · Close and questions (the whole room, from the middle)
    { n: 's13cAssets', at: [-0.6, 1.3, -1.5], id: 's13c', step: 0, part: 1, a: 'glow', w: 'A roll-call: four real assets in the room glow in turn — the scroll on the stage (dated history), the GI certificate, the exploded mask (documented process), the award medals (endorsements).', L: ['a dated history · a registered GI · a documented process · visible endorsements'] },
    { n: 's13cBanner', at: [0.4, 2.72, -1.0], id: 's13c', step: 1, part: 1, a: 'unroll', w: 'A long banner unrolls from a ceiling beam across the room.', L: ['The culture is not missing. The credit is.'] },
    { n: 's13cSlate', at: [0.4, 2.3, -1.0], id: 's13c', step: 3, part: 1, a: 'unroll', w: 'A short second cloth drops from under the banner (hanging, so the aisle stays clear).', L: ['Questions?', 'Made by Jaisnav Mohapatra · Undergraduate student, S P Jain Global'] },

    // ---------- Appendix · Sources (outside)
    { n: 's14Board', at: [1.7, 1.5, 6.24], id: 's14', step: 0, part: 1, a: 'swing', w: 'A notice board beside the door, pinned with one paper slip per source; R opens the full list.', L: ['Our sources', 'Every link cited in the report, in order of first use', 'Press R to read them'] }
  ];
  var P = {}; EX.forEach(function (e) { P[e.n] = e.at; });
  // Separate coincident mounts. Mutate the shared points before AirType binds them.
  const offsets={s01Counts:[0,.35,0],s02Layers:[-.25,0,0],s03Bard:[.39,0,0],
    s08Tiers:[-.38,0,0],s12Reels:[0,.32,0],s12Timer:[0,.23,0],s07Surface:[0,.15,.19]};
  for(const [key,d] of Object.entries(offsets)) d.forEach((v,i)=>P[key][i]+=v);
  const sizes={Sign:[1.24,.48],Banner:[2.3,.35],Slate:[.82,.58],Counts:[1.65,.23],
    Figures:[.58,.36],Pairs:[1.32,.45],Streams:[1.44,.28],Women:[.86,.5],
    Waterline:[1.72,.12],Routes:[1.15,.37],Reels:[2.22,.21],Head:[3,.27],Glance:[2.9,.37],
    Phone:[.15,.29],Card:[.23,.16],Ladder:[.55,.26],Board:[.63,.32]};
  function dimensions(e,k){
    if(e.n==='s13cSlate')return [2,.32];
    if(e.n==='s14Board')return [1.24,.72];
    if(e.n==='s05Board')return [.28,.14];
    if(sizes[k])return sizes[k];
    if(/^Rec/.test(k))return [.78,.96];
    if(/^Reel|^Count/.test(k))return [.41,.33];
    if(/^Stream|^Weak/.test(k))return [.26,.41];
    if(/Chappal|Kashmir|IIT/.test(k))return [.094,.16];
    if(/Shell|Cloth|Paint|Primer/.test(k))return [.17,.10];
    if(/s02|s11|s12|s05/.test(e.id))return [.18,.13];
    return [.38,.21];
  }
  function paint(e,k,c,w,h){
    const ink='#261710', gold='#f9bc43',cream='#fff0cd',red='#ac2719';
    const dark=/Sign|Banner|Rec|Reel|Head|Stream|Waterline|Slate/.test(k);
    const fg=dark?cream:ink, bg=dark?red:cream;
    function rect(x,y,a,b,f){c.fillStyle=f;c.fillRect(x,y,a,b)}
    rect(0,0,w,h,ink);rect(5,5,w-10,h-10,gold);rect(10,10,w-20,h-20,bg);
    c.strokeStyle=dark?gold:red;c.lineWidth=3;c.strokeRect(16,16,w-32,h-32);
    function dot(x,y,r,f){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=f;c.fill()}
    for(let x of [17,w-17])for(let y of [17,h-17]){dot(x,y,10,ink);dot(x,y,7,gold);dot(x,y,3,red)}
    let top=26;
    if(/^Count\d/.test(k)){
      const n=[3,4,16,7][+k.slice(-1)-1];
      for(let i=0;i<n;i++)for(let j=0;j<5;j++)if(k!=='Count2'||i!==3||j%2===0)rect(w/2+(i-(n-1)/2)*18,35+j*9,6,9,red);
      top=90;
    }
    if(/^Reel\d|^Rec|^Stream|Phone|Figures|Women|Layers|Paint|Pair|Single/.test(k)){
      const idx=+k.slice(-1)||1;
      c.save();c.translate(w/2,h*.25);let s=Math.min(w*.32,h*.19);c.scale(s,s);
      dot(0,0,1,ink);dot(0,0,.94,gold);
      if(k==='Phone'){c.fillStyle=red;c.beginPath();c.moveTo(-.34,-.6);c.lineTo(.65,0);c.lineTo(-.34,.6);c.fill()}
      else if(idx===3){['#ad2115','#115d51','#182752',cream,ink].forEach((a,i)=>dot((i-2)*.33,0,.17,a))}
      else if(idx===5){rect(-.68,-.48,1.36,.96,cream);dot(-.36,0,.2,red);for(let j=-1;j<=1;j++)rect(0,.19*j,.53,.06,ink)}
      else{
        dot(0,0,.79,red);
        for(let u of [-1,1]){dot(u*.35,-.12,.25,ink);dot(u*.35,-.12,.21,cream);dot(u*.33,-.12,.115,ink);dot(u*.74,.23,.11,gold)}
        dot(0,-.51,.1,gold);rect(-.25,.35,.5,.075,ink);dot(0,.13,.08,gold);
      }
      c.restore();top=h*.49;
    }
    c.textAlign='center';c.textBaseline='middle';
    let lines=[];
    e.L.forEach((label,i)=>{
      let row='';
      for(const word of label.split(' ')){
        if(row && (row+' '+word).length>(i?32:22)*Math.max(.65,w/h/2)){lines.push([row,i]);row=''}
        row+=(row?' ':'')+word;
      }
      lines.push([row,i]);
    });
    const dy=(h-top-22)/lines.length;
    lines.forEach(([str,i],j)=>{
      c.fillStyle=i&&dark?'#ffda84':fg;
      c.font='bold '+Math.min(dy*.84,w/(i?12:8))+'px Georgia,serif';
      c.fillText(str,w/2,top+dy*(j+.5),w-52);
    });
  }
  let part=-1,arrived=-1,cur=-1,stamp=0;
  const items=[];
  function refresh(){if(root.__room?.resume && root.Tour.reduced())root.__room.resume()}
  root.ExhibitSpec=root.Exhibits={P,EX,pointsFor:id=>EX.filter(e=>e.id===id).map(e=>e.at),
    withAllShown(fn){const old=items.map(t=>t.g.visible);try{items.forEach(t=>t.g.visible=true);return fn()}finally{items.forEach((t,i)=>t.g.visible=old[i])}},
    setPart(id,step,k){const b=root.Tour.beats[cur];if(b&&b[0]===id&&b[1]===step){part=k;arrived=cur;refresh()}},
    glow(n){const t=items.find(t=>t.e.n===n);if(t)t.flash=1},
    debug:()=>({built:items.length,index:cur,arrived,part,shown:items.filter(t=>t.on).map(t=>t.e.n)})};
  if(!root.ArtisanRoom)return;
  root.ArtisanRoom.define(A=>{
    function reset(i){cur=i;part=arrived=-1}
    function bind(){
      const tour=root.Tour;if(!tour)return false;
      reset(tour.index());tour.on('beat',reset);
      tour.on('reveal',i=>{arrived=i;stamp=performance.now();refresh()});
      for(const t of items)t.index=tour.beats.findIndex(b=>b[0]===t.e.id&&b[1]===t.e.step);
      return true;
    }
    for(const e of EX){
      const k=e.n.replace(/^s\d+c?/,''),[w,h]=dimensions(e,k),[x,y,z]=e.at;
      const yaw=z>6?0:z>4?180:x<-3?90:x>3&&z>-5.5?-90:0;
      const g=A.group({name:'ex-'+e.n,static:false,pos:e.at,rot:[0,yaw,0]});
      const mat=A.mat({color:'#ffffff',rough:.86,outline:.001,texSize:[512,h>w?768:256],paint:(...args)=>paint(e,k,...args)});
      const mesh=[],box=(a,b,d,x,y,z)=>mesh.push(A.box(a,b,d,{bevel:0}).translate(x,y,z));
      const roll=(y)=>mesh.push(A.cyl(.014,.014,w+.045,10).rotate(0,0,90).translate(w/2+.022,y,0));
      if(e.a==='unroll'){roll(h/2);roll(-h/2);mesh.push(A.sheet(w,h,10,5,(u,v)=>[0,0,.009*Math.sin(u*12)*v]).translate(0,h/2,0))}
      else if(/Shell|Cloth|Primer|Paint|Seal|Ring|Ritual|Layers/.test(k)){
        mesh.push(A.ellipsoid(w*.5,h*.53,.044,12).translate(0,0,-.018));
        box(w*.78,h*.72,.012,0,-h*.36,.026);
      }else{
        box(w,h,.018,0,-h/2,0);
        if(k==='Phone'){box(w*.9,.018,.1,0,-h/2-.01,0);box(w*.4,.012,.014,0,h*.42,.01)}
        if(k==='Slate'&&e.id==='s01')for(const sign of [-1,1])box(.04,y,.04,sign*w*.39,-y,-.024);
        if(/Figures|Women|Bard|Apprentice|Pair|Single/.test(k)){
          const n=k==='Single'||k==='Bard'?1:k==='Figures'?3:2;
          for(let j=0;j<n;j++){
            const dx=(j-(n-1)/2)*w/n;
            mesh.push(A.cyl(.032,.07,.14,10).translate(dx,h/2,0),A.ellipsoid(.05,.06,.04,10).translate(dx,h/2+.19,0));
          }
        }
        if(k==='Timer')for(const q of [-1,1])mesh.push(A.cyl(q>0?.054:.009,q>0?.009:.054,.08,12).translate(0,h/2+(q+1)*.04,0));
        if(k==='Ladder'||k==='Tiers'){
          for(let q of [-1,1])box(.025,1.34,.025,q*w*.5,-.67,-.024);
          for(let j=-3;j<=3;j++)box(w,.02,.02,0,j*.2,-.024);
        }
      }
      A.add(A.merge(mesh),mat,{parent:g,static:false,shadow:false});
      g.visible=false;items.push({g,e,w,h,yaw,v:0,flash:0});
    }
    let bound=bind(),last=0;
    A.onFrame(S=>{
      if(!bound && !(bound=bind()))return;
      const dt=Math.min(.25,Math.max(.001,S.time-last));last=S.time;
      const hidden=arrived===cur&&performance.now()-stamp>1200&&root.Presenter?.debug().hidden;
      for(const t of items){
        const {e,g,index,w,h,yaw}=t;
        const on=index<cur||(index===cur&&arrived===cur&&(hidden||part>=e.part));
        if(on&&!t.on)t.flash=S.reduced?0:1;t.on=on;
        const v=t.v=S.reduced?+on:t.v+(+on-t.v)*(1-Math.exp(-dt*4));
        g.visible=v>.01&&(!(e.id==='s01'||e.id==='s14')||S.outside>.001);
        if(!g.visible)continue;
        const u=1-v, pulse=Math.sin(Math.PI*t.flash);
        t.flash=S.reduced?0:Math.max(0,t.flash-dt*1.3);
        g.pos[1]=e.at[1];g.rot[1]=yaw;g.scale=1;
        switch(e.a){
          case 'rise':case 'unroll':g.scale=[1,v+(e.a==='rise'?.04*pulse:0),1];g.pos[1]+=u*h*(e.a==='rise'?-.5:.5);break;
          case 'swing':case 'flip':case 'swap':g.rot[1]+=u*(e.a==='swing'?90:180);g.scale=v;break;
          case 'draw':g.scale=[v,1,1];break;
          case 'seal':g.rot[2]=u*65;g.pos[1]+=.15*u;g.scale=v;break;
          case 'lift':g.pos[1]+=(1.15-e.at[1])*u;g.scale=v;break;
          case 'sink':g.pos[1]+=.06*u;g.scale=v;break;
          default:g.scale=v+.06*pulse;
        }
      }
    });
  });
})(typeof window!=='undefined'?window:this);
