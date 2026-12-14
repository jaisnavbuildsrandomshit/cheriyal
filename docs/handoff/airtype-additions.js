/* airtype-additions.js — builder input for build/airtype.js (advisor draft). Apply in this order:
   1. DELETE: DECK entries s01z, s05z, s07z, s11z (L30, L34, L38, L43); beats for s01z, s05z, s07z, s11z
      (L77, L91, L113, L139); the s05 beats L85-88; the s13 beats L141-148.
   2. ADD near the top of the IIFE (exhibits.js loads before airtype.js):
        var X = (root.Exhibits && root.Exhibits.P) || {};
      and a public API: point: function (name) { return P[name] || X[name] || null; }
   3. REPLACE STOP_ORDER / STOP_TITLE / ZONES (L152-166) with the block in section C below.
   4. Beat options gain `parts`: an array indexed by SCRIPT part index (handoff line not counted); each entry
      null or {lead?, body?, q?, f?, fp?, c?}; missing fields inherit from the beat. AirType.part(k) swaps to it.
   5. EDIT DECK: s08.k -> "Concept 17 · Three kinds of cultural diffusion"; s13.k -> "Deep-dive and future plan ·
      Five recommendations"; remove the first 7 strings of s13.t ("Summary · four acts" … "Act IV The plan …")
      and the two strings "The culture is not missing. The credit is.", "Questions?" (they move to s13c);
      s14.t: remove "A reading companion to the live presentation. Four acts trace …" (it describes acts the tour
      no longer has). Add the DECK entries s12 and s13c below between s11 and s14 (key order = reader order). */

// ---------------------------------------------------------------- A. s05 realigned to the script's four steps
beat('s05', 'A Cheriyal piece signals itself at a glance.', 'A red ground. A crowned figure. Wide almond eyes.', { q: 'News Minute 2018 · Handicrafts portal' });
beat('s05', 'Read the mask', 'Crown, eyes, ground, dot rows.', { c: 'crown', parts: [
  { lead: '01 · Crown', body: 'Collector Jagdish Mittal links the Nayaka-style crowns to Nayaka painting of about 1540.', q: 'SOAS review', c: 'crown' },
  { lead: '02 · Eyes', body: 'Large almond eyes. The same Nayaka link covers the eyes: a signature most viewers would recognise.', q: 'SOAS review', c: 'eye.left' },
  { lead: '03 · Red ground', body: 'Scrolls are documented on a red ground, with blue, green, yellow, black and white.', q: 'News Minute 2018 · Handicrafts', c: 'ground' },
  { lead: '04 · White dot rows', body: 'The palette’s white is documented as coming from river shells.', q: 'News Minute 2018', c: 'dots' }
] });
beat('s05', 'Official recognition is a symbol too.', 'GI certificate no. 142, dated 6 Oct 2010; registry goods: “handicraft”. National awards: 1983 Chandraiah, 2004 D. Vaikuntam.', { f: X.s05Board, q: 'IP India: whether masks are covered is unchecked · Hans India · Telangana Today' });
beat('s05', 'The colour code is lore. The rest can be checked.', 'Blue: male gods. Green: Hanuman. Yellow: goddesses. Pink: ordinary people. Brown: demons. Unverified.', { f: X.s05Board, q: 'Sellers’ claim. Not found in any scholarly or journalistic source read for this report. Documented: red ground and palette, Nayaka-style crowns and eyes (c. 1540), GI no. 142, national awards 1983 and 2004.' });

// ---------------------------------------------------------------- B. s12 Deep-dive (NEW) — docx L413-473
beat('s12', 'One customer video concept', 'Three to five short reels, 30 to 45 seconds each, each ending in a verified maker card.', { f: X.s12Card, q: 'The card is part of the one solution, not a second submission. Report, Deep-dive' });
beat('s12', 'Three weaknesses it answers', 'Buyers are not always willing to pay for handiwork they cannot see. Few visible makers. Inconsistent authenticity signals.', { f: X.s12Weak2, q: 'News Minute 2018 · Telangana Today 2023 · Memeraki · Trove Craft India' });
beat('s12', 'Why video', 'Process, people and proof in one short piece: a process clip shows what justifies a price, a named person gets the credit, the card gives a check.', { f: X.s12Phone, q: 'Report, Deep-dive' });
beat('s12', 'The evidence on video is mixed', 'Clear, informative short videos raised perceived value (342 users in China). The handmade cue helps slow shoppers and backfires for fast ones.', { f: X.s12Timer, q: 'Fan et al. 2024: short video in general, one sample · QUT 2025: a mug, not Cheriyal · Reach figures: one founder interview, self-reported (YourStory 2026)' });
beat('s12', 'The verified maker card', 'Named family, in the artisan’s spelling, with written approval · GI application 190, certificate 142 · holder: Cheriyal Nakashi Chitrakala Trust, valid to 19 Nov 2029 · link to a maker page.', { f: X.s12Card, q: 'Does not claim every object is GI-certified: the registry scope for masks has not been checked. IPIndia 2010' });
beat('s12', 'Others already link labels to checks', 'Kolhapuri chappals carry QR codes. Jammu and Kashmir reports about 70,000 products QR-certified. IIT Madras and HWA: in development.', { f: X.s12Kashmir, q: 'No measured effect on sales or counterfeiting yet: the card is a design proposal to test. National Herald 2025 · Kashmir Life 2026 · DT Next 2026' });
beat('s12', 'Five reels', 'From tamarind to scroll · Who the story was for · The red ground · A mask’s second life · Check the maker.', { f: X.s12Reels, q: 'A proposal to adapt, not evidence of what will work.', parts: [
  null,
  { lead: 'Reel 1 · From tamarind to scroll · 35 sec', body: 'Tamarind-seed paste and sawdust dough, pressed over a mould and dried.', q: 'Concept 10 · artisan on camera, written permission', f: X.s12Reel1 },
  { lead: 'Reel 2 · Who the story was for · 40 sec', body: 'Caste puranas and patron communities, in the artisans’ own terms. Caste is named only if the artisan names it.', q: 'Concepts 2, 15 · artisan approves the script', f: X.s12Reel2 },
  { lead: 'Reel 3 · The red ground · 30 sec', body: 'The documented palette and pigments; practice varies between makers, not a colour code.', q: 'Concepts 1, 6 · artisan approves all colour claims', f: X.s12Reel3 },
  { lead: 'Reel 4 · A mask’s second life · 40 sec', body: 'From festival prop to home décor, workshop and gift; the price ladder, with dated prices.', q: 'Concepts 8, 14 · retailer and artisan permission', f: X.s12Reel4 },
  { lead: 'Reel 5 · Check the maker · 30 sec', body: 'The maker card: named family, GI application 190, certificate 142, a link or QR code to the maker page.', q: 'Concepts 20, 1 · named family approves the card', f: X.s12Reel5 }
] });
beat('s12', 'Guardrails and limits', 'Deity masks only in a context the artisans agreed. Verified claims only. Written consent and a reuse agreement from every artisan shown.', { f: X.s12Consent, q: 'Can show process, people, provenance and price; cannot show sales lift, reach or a counterfeit rate. Record dated views and inquiries, before and after release.' });

// ---------------------------------------------------------------- C. s13 rewritten (7 beats) and s13c Close (NEW)
beat('s13', 'Five recommendations', 'Drawn from the concepts in the presentation. Each states its rationale, concepts, evidence, first steps and risks.', { f: X.s13Head, q: 'Treat each one as a hypothesis for the primary research to test. Report, Five recommendations' });
beat('s13', '01 · Make authenticity checkable', 'First step: draft a maker mark naming family, helpers and trainees, with written consent.', { f: X.s13Rec1, q: 'Buyers cannot check today’s authenticity signals. Prototype: the maker card, GI no. 142, application no. 190.' });
beat('s13', '02 · Formalise the price ladder', 'First step: define three tiers plus a workshop tier.', { f: X.s13Rec2, q: 'Prices run Rs 2,400 to Rs 85,000, but are not packaged.' });
beat('s13', '03 · Turn the hierarchical halo into assets', 'First step: record a three-month baseline of enquiries, by channel.', { f: X.s13Rec3, q: 'Endorsements exist, but no sales effect is documented.' });
beat('s13', '04 · Fair licensing and apprenticeship', 'First step: draft a one-page credit rule; cost a funded apprenticeship.', { f: X.s13Rec4, q: 'About Rs 10,000 with free reuse, against Rs 2 lakh per design (YourStory, single article).' });
beat('s13', '05 · Respect the ritual base', 'First step: agree a context rule for deity masks with the artisans.', { f: X.s13Rec5, q: 'Some objects are meant to be immersed or given rites. Indica' });
beat('s13', 'Five hypotheses', 'Each one makes the credit checkable. None of these is tested yet; artisan and buyer interviews come first.', { f: X.s13Glance, q: 'Untested ideas are not presented as findings.' });

beat('s13c', 'The five recommendations share one logic.', 'The craft already has real assets: a dated history, a registered GI, a documented process and visible endorsements.', { f: X.s13cAssets, q: 'Conclusion' });
beat('s13c', 'What it lacks', 'A way for a buyer to see who made the object, what it is worth and how its story is owned.', { f: X.s13cBanner, q: 'Checkable authenticity, a packaged price ladder, measured endorsements, fair licensing and a ritual rule all address that gap.' });
beat('s13c', 'Each recommendation is a hypothesis.', 'Our own interviews and surveys must test them before we present them as results.', { q: 'Not yet done: no interviews have been carried out.' });
beat('s13c', 'The culture is not missing.', 'The credit is.', { f: X.s13cBanner, q: 'Questions?' });

beat('s14', 'Our sources', 'Every link cited in the report, in order of first use. Press R to read them.', { f: X.s14Board });   // replaces L150 (point moves from the door to the notice board)

// Existing beats that now point at an exhibit instead of a room point (edit f only):
//   s01.0 f X.s01Sign · s01.1 f X.s01Slate · s01.2 f X.s01Counts · s01.3 f X.s01Banner
//   s02.0 f X.s02Layers · s02.1 f X.s02Shell · s02.2 f X.s02Epic · s02.3 f X.s02Ritual · s02.4 f X.s02Price
//   s03.0 f X.s03Figures · s03.1 f X.s03Pairs · s03.3 f X.s03River (s03.2 keeps P.scrollA -> use X.s03Archive)
//   s04.0 f X.s04Streams · s04.1 X.s04Stream1 · s04.2 X.s04Stream2 · s04.4 X.s04Stream4 · s04.5 X.s04Stream5 (s04.3 keeps 'crown')
//   s06.1 f X.s06Move · s06.2 f X.s06Apprentice · s06.3 f X.s06Women
//   s07.0 f X.s07Waterline · s07.1 X.s07Pride · s07.2 X.s07Patience · s07.3 X.s07Surface
//   s08.0 f X.s08Legend · s08.1 X.s08Tiers · s08.3 X.s08Stimulus · s08.4 X.s08Levers
//   s09.1 f X.s09Label1 · s09.2 X.s09Print · s09.3 X.s09Kit
//   s10.0 f X.s10Ladder · s10.1 X.s10Pair · s10.2 X.s10Single · s10.3 X.s10Scroll · s10.4 X.s10Places
//   s11.0 f X.s11Seal · s11.1 X.s11Ring · s11.2 X.s11Design · s11.3 X.s11Ritual2 · s11.4 X.s11Grid
//   Keep `fp` (portrait) where it exists; for exhibits set fp = f unless E3 finds it off-frame in 390x844.

// ---------------------------------------------------------------- D. order, titles, zones (replace L152-166)
var STOP_ORDER = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 's11', 's12', 's13', 's13c', 's14'];
var STOP_TITLE = {
  s01: 'Opening', s02: 'Material and non-material culture', s03: 'Imagined communities', s04: 'Syncretism', s05: 'Symbolism',
  s06: 'Family as deep root', s07: 'Cultural iceberg', s08: 'Three kinds of cultural diffusion', s09: 'Glocalization',
  s10: 'Status symbols and reverse status', s11: 'Cross-cultural ethics', s12: 'Deep-dive: reel series and verified maker card',
  s13: 'Five recommendations and future plan', s13c: 'Close and questions', s14: 'Sources'
};
var ZONES = {
  s01: ['tr', 'tl'], s02: ['br', 'bl'], s03: ['bl', 'tl'], s04: ['br', 'bl'], s05: ['tr'], s06: ['bl', 'br'], s07: ['bl', 'tl'],
  s08: ['tr', 'tl'], s09: ['tr', 'bl'], s10: ['tl', 'tr'], s11: ['tl', 'bl'], s12: ['tl', 'bl'], s13: ['bl', 'br'], s13c: ['tr', 'br'], s14: ['tr', 'tl']
};

// ---------------------------------------------------------------- E. DECK entries (insert after s11; URLs only where the Word source list gives one)
var DECK_NEW = {
  s12: { k: 'Deep-dive and future plan', t: [
    'Deep-dive: reel series and verified maker card',
    'One customer video concept: a series of three to five short reels about Cheriyal masks and scrolls, with a verified maker card as the closing frame of each reel.',
    'Each reel runs 30 to 45 seconds. The card is part of that solution and is not a second submission.',
    'Three weaknesses: buyers are not always willing to pay for handiwork they cannot see; few visible makers; inconsistent signals of authenticity.',
    'Why video: process, people and proof in one short piece.',
    'Fan et al. 2024: 342 Chinese short-video users; clear and informative videos help consumers understand a product; effects reached purchase intention through perceived value. Short video in general, not crafts; one sample, one country.',
    'QUT 2025, the “made with love” cue: slow shoppers valued a handmade mug more and were willing to pay more; for fast, grab-and-go shoppers the handmade label backfired. A mug, not a ritual craft: transfer to Cheriyal untested.',
    'Lesson: the first seconds show the object and its price; the story comes after.',
    'Reach: Memeraki founders report reel reach in one interview (YourStory, 2026). Self-reported; test our own reach before quoting it.',
    'The verified maker card: named family or production unit (artisan’s spelling, written approval) · GI application 190 and certificate 142, linked to the registry · holder Cheriyal Nakashi Chitrakala Trust, valid to 19 November 2029 · link or QR code to a maker page (process, materials, district) · what the card does not claim.',
    'Kolhapuri chappals: QR code with artisan or unit, district, techniques and materials, GI status (National Herald, 2025).',
    'Jammu and Kashmir: about 70,000 handmade products tested and certified under a QR-based GI label (Kashmir Life, 2026).',
    'IIT Madras and Human Welfare Association: “shared trust infrastructure”, in development (DT Next, 2026).',
    'None of these schemes has published a measured effect: the card is a design proposal that tests whether buyers use the check.',
    'Reel 1 From tamarind to scroll · 35 sec · concept 10 · artisan on camera; written permission for process shots',
    'Reel 2 Who the story was for · 40 sec · concepts 2, 15 · artisan approves the script before filming',
    'Reel 3 The red ground · 30 sec · concepts 1, 6 · artisan approves all colour claims',
    'Reel 4 A mask’s second life · 40 sec · concepts 8, 14 · retailer and artisan permission',
    'Reel 5 Check the maker · 30 sec · concepts 20, 1 · named family approves the card',
    'Guardrails: deity masks only in a context the artisans have agreed in advance; no claim from the conflicts register unless marked verified; written consent and a reuse agreement from every artisan shown.',
    'The series can show process, people, provenance and price. It cannot show sales lift, reach or a counterfeit rate. Record dated views and inquiries; compare inquiries before and after release.'
  ], n: 'One video concept, one solution · three weaknesses · why video · mixed evidence, say the limits · the maker card, item by item · others’ QR schemes, no measured effect · five reels · guardrails and what the series cannot show', s: [
    ['The News Minute, 2018: buyers unwilling to pay for handiwork', 'https://www.thenewsminute.com/article/scrolls-masks-how-telanganas-400-yr-old-cheriyal-paintings-have-evolved-87843'],
    ['Telangana Today, 2023: the lineage moves to Hyderabad', 'https://telanganatoday.com/keeping-cheriyals-nakashi-art-alive'],
    ['Memeraki: names the artisan Sai Kiran', 'https://www.memeraki.com/products/the-silent-trickster-in-cheriyal-mask-by-sai-kiran'],
    ['Trove Craft India: no artisan named', 'https://trovecraftindia.com/products/cheriyal-wall-masks'],
    ['Fan et al., 2024: short-video clarity and perceived value (URL to be matched by the group)', ''],
    ['QUT, 2025: the “made with love” cue', 'https://qut.edu.au/news?id=198840'],
    ['YourStory, May 2026: Memeraki founders on reach (self-reported)', 'https://yourstory.com/socialstory/2026/05/memeraki-bringing-indian-folk-art-online-yosha-gupta-shark-tank'],
    ['IP India GI registry: application 190, certificate 142', 'https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/190'],
    ['National Herald, 2025: Kolhapuri chappals and QR certification', 'https://www.nationalheraldindia.com/national/kolhapuri-chappals-blend-heritage-and-tech-as-govt-pushes-for-authenticity-with-qr-certification'],
    ['Kashmir Life, 2026: 70,000 craft items GI-tagged with QR codes', 'https://kashmirlife.net/70000-kashmir-craft-items-gi-tagged-with-qr-codes-430361/'],
    ['DT Next, 2026: IIT Madras and HWA to trace and authenticate GI products', 'https://www.dtnext.in/news/tamilnadu/iit-madras-hwa-join-hands-to-trace-authenticate-gi-tagged-products']
  ] },
  s13c: { k: 'Conclusion', t: [
    'The five recommendations share one logic.',
    'The craft already has real assets: a dated history, a registered GI, a documented process and visible endorsements.',
    'What it lacks is a way for a buyer to see who made the object, what it is worth and how its story is owned.',
    'Checkable authenticity, a packaged price ladder, measured endorsements, fair licensing and a ritual rule all address that gap.',
    'Each recommendation is a hypothesis. The group’s own interviews and surveys must test them before the group presents them as results.',
    'The culture is not missing. The credit is.',
    'Questions?'
  ], n: 'One logic · real assets · what is missing · hypotheses, not results · the line · questions', s: [] }
};
