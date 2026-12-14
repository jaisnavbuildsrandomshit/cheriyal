/* script.js — Van Gogh's narration for every beat of the tour, in the Word document's scene order
   (presentation map, docx L58-122): 1 Opening · 2 C10 · 3 C2 · 4 C18 · 5 C1 · 6 C15 · 7 C6 · 8 C17 · 9 C8 ·
   10 C14 · 11 C20 · 12 Deep-dive · 13 Five recommendations · 14 Close and questions · then the Sources appendix.
   71 beats. Scenes 1-11 and 13 keep the content-checked deck lines (deck-content.txt, same step = same slide
   reveal); scenes 12 and 14 and the new 13.0 are quoted or closely paraphrased from the Word text (docx.txt line
   numbers in the comments). No line adds a claim that is not in the deck or the Word document.
   Format: SCRIPT[sceneId][step] = { handoff?: 1, min?: ms, parts: [[gesture, line, aim?], ...] }
     gesture: wave | point | open | bow
     aim (optional):
       'm:<mask feature>'  point at that part of the mask he holds (bench stops; crown, eye.left, ground, dots, ...)
       'x:<name>'          an exhibit point, window.Exhibits.P[name] (build/exhibits.js)
       'p:<name>'          an existing room point, AirType.point(name) (airtype.js P: door, mount, scrollA, mapHome, ...)
       none                the beat's own air-word feature, else an open hand.
     Standing he points with his right hand; seated (s02, s04, s05) an 'x:'/'p:' aim plays the new seated
     'indicate' pose (open hand toward the point), an 'm:' aim plays the mask 'point' pose.
   handoff:1 = step 0 of a numbered speaker's scene: presenter.js prepends "<Speaker>'s part: <title>."
   Speakers (Word concept headings): s02=1 s03=2 s04=3 s05=4 s06=5 s07=6 s08=7 s09=8 s10=9 s11=10;
   s01, s13, s13c = all 10 speakers; s12 = speaker to be assigned (Word map L113-114); s14 = none. */
(function (root) {
  'use strict';
  var SCRIPT = {
    // ===== Scene 1 · Opening (deck s01; Word front matter) — outside, the lane up to the workshop door
    s01: [
      { parts: [
        ["wave", "Cheriyal: scrolls, masks and the people behind them.", "x:s01Sign"]
      ] },
      { parts: [
        ["point", "Before we begin: how many families still make Cheriyal masks? Take a guess.", "x:s01Slate"]
      ] },
      { parts: [
        ["point", "What the sources say: 3 to 16 families or artisans, depending on who counted.", "x:s01Counts"],
        ["point", "3 families, Better India, 2017. 3–4 families, News Minute, 2018. 16 artisans, News Minute, 2020. 7 families, The Hitavada, 2025. No two counts agree.", "x:s01Counts"]
      ] },
      { parts: [
        ["point", "Our argument: the culture is not missing. The credit is.", "x:s01Banner"],
        ["open", "The assets are real, but value does not convert easily. The gap: credit, verification, pricing, not heritage."]
      ] }
    ],
    // ===== Scene 2 · Concept 10 · Material and non-material culture · speaker 1 — seated at the bench
    s02: [
      { handoff: 1, parts: [
        ["point", "One mask. Two kinds of culture.", "x:s02Layers"]
      ] },
      { parts: [
        ["point", "Material: what you can hold. Four layers, inside out: shell, cloth, primer, paint.", "x:s02Layers"],
        ["point", "The shell: sawdust and tamarind-seed paste, pressed over a clay oval mould, dried for three days.", "x:s02Shell"],
        ["point", "Cloth: fine cotton, pasted on with rice starch. Primer: white clay and tree lac. Paint is the last stage; colour powders are bought from Rajasthan.", "x:s02Paint"]
      ] },
      { parts: [
        ["point", "Non-material: what you can only tell, perform or keep. Oral epics: the Katamaraju katha takes about 41 to 42 days to perform.", "x:s02Epic"],
        ["point", "Mirasi rights: hereditary performing rights tie a bard to a patron caste.", "x:s02Mirasi"]
      ] },
      { parts: [
        ["point", "Rituals: worn-out scrolls were immersed in a river; damaged dolls get funeral rites. An object meant for immersion.", "x:s02Ritual"],
        ["point", "Taboos: the Katamaraju epic is narrated only to a specific community.", "x:s02Taboo"]
      ] },
      { parts: [
        ["point", "The object has a price. Cultural knowledge also matters. The process is the product.", "x:s02Price"]
      ] }
    ],
    // ===== Scene 3 · Concept 2 · Imagined communities · speaker 2 — the storyteller's stage
    s03: [
      { handoff: 1, parts: [
        ["point", "Concept 2, imagined communities: three parties, one story.", "x:s03Figures"],
        ["point", "Nakashi painters made scrolls for hereditary bards, who performed caste origin stories for a patron community.", "x:s03Bard"]
      ] },
      { parts: [
        ["point", "Storyteller and patron, as documented: each community had its own bard.", "x:s03Pairs"],
        ["point", "Kunapuli and the Padmasali. Gauda Jetti and the Goud. Patamvaru and the Chakali. Kaki Padagollu and the Mudiraj. Dakkali and the Madiga.", "x:s03Pairs"],
        ["point", "Five pairings confirmed in the sources. Two more reported pairings stay unconfirmed.", "x:s03Unconfirmed"]
      ] },
      { parts: [
        ["point", "The painted scroll: the only archive. Scrolls hold narratives that were otherwise only oral.", "x:s03Archive"],
        ["point", "This is an illustration in the Cheriyal manner, not a documented scroll.", "x:s03Archive"]
      ] },
      { parts: [
        ["point", "Old scrolls were ritually immersed in a river. The archive was built to be perishable.", "x:s03River"]
      ] }
    ],
    // ===== Scene 4 · Concept 18 · Syncretism · speaker 3 — back at the bench
    s04: [
      { handoff: 1, parts: [
        ["point", "Concept 18, syncretism: many streams, one form.", "x:s04Streams"]
      ] },
      { parts: [
        ["point", "One: Hindu epics and puranas. Epic and puranic content.", "x:s04Stream1"]
      ] },
      { parts: [
        ["point", "Two: local caste heroes, fused with the puranic gods.", "x:s04Stream2"]
      ] },
      { parts: [
        ["point", "Three: Nayaka and Deccan style. Crowns and eyes, a c. 1540 style link.", "m:crown"]
      ] },
      { parts: [
        ["point", "Four: Kalamkari and Golconda. Qutb Shahi patronage: not documented.", "x:s04Stream4"]
      ] },
      { min: 2600, parts: [
        ["point", "Five: Bathukamma and Bonalu. Festival masks, used at local festivals.", "x:s04Stream5"],
        ["open", "Our inference: a form that carries many sources can speak to many audiences, if each source stays named."]
      ] }
    ],
    // ===== Scene 5 · Concept 1 · Symbolism · speaker 4 — the held mask, then the recognition board
    s05: [
      { handoff: 1, parts: [
        ["open", "What a Cheriyal piece signals: it signals itself at a glance."],
        ["point", "A red ground. A crowned figure. Wide almond eyes.", "m:ground"]
      ] },
      { min: 10500, parts: [
        ["point", "Read the mask. Crown: Nayaka-style crowns. Collector Jagdish Mittal links the crowns to Nayaka painting of about 1540.", "m:crown"],
        ["point", "Eyes: large almond eyes. The same Nayaka link covers the eyes.", "m:eye.left"],
        ["point", "Ground: scrolls are documented on a red ground, with blue, green, yellow, black and white.", "m:ground"],
        ["point", "Dot rows: the palette's white is documented as coming from river shells.", "m:dots"]
      ] },
      { parts: [
        ["point", "Signals of status: official recognition is a symbol too.", "x:s05Board"],
        ["point", "Geographical Indication certificate dated 6 Oct 2010, GI no. 142. The registry lists the goods as \"handicraft\". Whether masks are covered is unchecked.", "x:s05Cert"],
        ["point", "National award, 1983: Chandraiah. National award, 2004: D. Vaikuntam.", "x:s05Awards"]
      ] },
      { min: 2800, parts: [
        ["point", "Lore vs evidence: the colour code is lore. The rest can be checked.", "x:s05Board"],
        ["point", "The popular colour code is unverified: blue for male gods, green for Hanuman, yellow for goddesses, pink for ordinary people, brown for demons. It is a sellers' claim, not found in any scholarly or journalistic source read for this report.", "x:s05Lore"],
        ["point", "What is documented: the red ground and its palette, Nayaka-style crowns and eyes, the GI certificate, and the national awards.", "x:s05Documented"],
        ["open", "Name the signals that can be checked."]
      ] }
    ],
    // ===== Scene 6 · Concept 15 · Family as deep root · speaker 5 — the lineage scroll
    s06: [
      { handoff: 1, parts: [
        ["point", "Hereditary transmission: skill runs down a family line.", "p:treeTop"],
        ["point", "The most visible documented lineage is Dhanalakota. The craft passes from parent to child. Fifteen generations is an attributed claim.", "p:treeMid"]
      ] },
      { parts: [
        ["point", "2013: the lineage moves to Hyderabad.", "x:s06Move"],
        ["point", "Sai Kiran moved from Cheriyal to Boduppal, Hyderabad, in 2013. Reason given: with no storytellers, orders for scrolls became rare.", "x:s06Move"]
      ] },
      { parts: [
        ["point", "Non-hereditary: apprentices carry the craft too. Apprenticeship by non-hereditary makers is documented.", "x:s06Apprentice"],
        ["point", "Ganesh: about 25 years under a master. Ganesh argues four- or five-day workshops cannot transmit real skill.", "x:s06Apprentice"]
      ] },
      { parts: [
        ["point", "The gap in the record: women's roles are under-documented.", "x:s06Women"],
        ["point", "Bose (2021) found GI authorised-user lists excluded piece-rate women trainees.", "x:s06Women"],
        ["point", "Insight: naming a maker can make attribution easier to check.", "x:s06Tag"]
      ] }
    ],
    // ===== Scene 7 · Concept 6 · Cultural iceberg · speaker 6 — the stage above and below its waterline
    s07: [
      { handoff: 1, parts: [
        ["point", "Above the waterline: the visible tip.", "x:s07Waterline"],
        ["point", "The mask, the scroll and the colours are what people see first.", "p:mount"],
        ["point", "Our diagram, not a source's. No source frames the craft as an iceberg.", "x:s07Label"]
      ] },
      { parts: [
        ["point", "Below the waterline, values: pride and devotion.", "x:s07Pride"],
        ["point", "Community pride: “a matter of pride and identity.”", "x:s07Pride"],
        ["point", "Devotion: damaged dolls receive funeral rites and water immersion.", "x:s07Devotion"]
      ] },
      { parts: [
        ["point", "Below the waterline, craft: patience and consent.", "x:s07Patience"],
        ["point", "Craft ethic: painters draw “just as a beautiful handwriting.”", "x:s07Patience"],
        ["point", "Tree consent: the Puniki tree is asked for consent before cutting. One source.", "x:s07Consent"]
      ] },
      { parts: [
        ["point", "Same method, new object: the surface moves. The base stays.", "x:s07Surface"],
        ["point", "“The medium might change, but the creative process and the use of natural colours remain the same.”", "x:s07Surface"],
        ["point", "Group analysis: whether buyers value these base values is untested.", "x:s07Label"]
      ] }
    ],
    // ===== Scene 8 · Concept 17 · Three kinds of cultural diffusion · speaker 7 — the map wall
    s08: [
      { handoff: 1, parts: [
        ["point", "Concept 17, cultural diffusion: three ways it spread.", "x:s08Legend"],
        ["point", "One, hierarchical: from the top down.", "x:s08Tiers"],
        ["point", "Two, expansion: outward from the origin.", "p:mapHome"],
        ["point", "Three, stimulus: idea kept, form changed.", "x:s08Stimulus"]
      ] },
      { parts: [
        ["point", "Hierarchical: recognition opens doors. Recognition is documented; downstream adoption is unmeasured.", "x:s08Tiers"],
        ["point", "Top tier, national. Apr 2026: a residency at Rashtrapati Bhavan, as reported. Oct 2024: mentioned in Mann Ki Baat; sales effect not documented. 1983 and 2004: national awards.", "x:s08Top"],
        ["point", "Middle tier, state and legal: in 1976 the state recognises the craft as a handicraft. 6 Oct 2010: GI certificate no. 142.", "x:s08Mid"],
        ["point", "Bottom tier, the artisans: after 1976, orders grew gradually. Open: no documented sales effect follows any endorsement.", "x:s08Bottom"]
      ] },
      { parts: [
        ["point", "Expansion: outward from Cheriyal.", "p:mapHome"],
        ["point", "2013: a family moves from Cheriyal to Hyderabad. No date: installations at airports and campuses, and courier sales to Nagpur and Bangalore.", "p:mapMid"],
        ["point", "The map is simplified; not to scale for borders.", "x:s08Caption"]
      ] },
      { parts: [
        ["point", "Stimulus: idea kept, form changed.", "x:s08Stimulus"],
        ["point", "The scroll idea is reworked into masks, key chains and decor. Push 1: the Telangana agitation brings attention and orders. Push 2: COVID pushes workshops and sales online.", "x:s08Stimulus"]
      ] },
      { parts: [
        ["point", "The levers: credibility, city channels, new products.", "x:s08Levers"],
        ["point", "Recognition spread the name. No source yet shows it moved sales.", "p:mapTop"],
        ["point", "Person-to-person, contagious diffusion: not supported. No virality evidence found.", "x:s08Contagious"],
        ["open", "A question for you: what would you need to see to believe an endorsement sold more?"]
      ] }
    ],
    // ===== Scene 9 · Concept 8 · Glocalization · speaker 8 — the shelves
    s09: [
      { handoff: 1, parts: [
        ["point", "Cheriyal mask, Telangana. One mask.", "p:shelfMask"]
      ] },
      { parts: [
        ["point", "Step 1, small objects: it shrinks into things you can carry home.", "x:s09Label1"],
        ["point", "Artisans diversified into key chains, pen holders, mobile covers and diyas.", "p:shelfPots"]
      ] },
      { parts: [
        ["point", "Step 2, décor: it spreads onto plates and prints.", "p:shelfSmall"],
        ["point", "Memeraki's mask prints are licensed reproductions, credited to the artist.", "x:s09Print"]
      ] },
      { parts: [
        ["point", "Step 3, a new channel: it becomes something you do.", "p:shelfBlank"],
        ["point", "Platforms sell workshops and DIY kits. The report has no revenue data for them.", "x:s09Kit"]
      ] },
      { parts: [
        ["open", "Same craft. New object. New channel."],
        ["point", "“The medium might change, but the creative process and the use of natural colours remain the same.”", "p:shelfTop"],
        ["open", "Which format would you buy first?"]
      ] }
    ],
    // ===== Scene 10 · Concept 14 · Status symbols and reverse status · speaker 9 — the price ladder wall and counter
    s10: [
      { handoff: 1, parts: [
        ["point", "Audience auction, four tiers, one craft: what would you pay?", "x:s10Ladder"],
        ["open", "Entry gift, statement piece, commissioned, experience. Call out a number. Then we break the seal."]
      ] },
      { min: 2000, parts: [
        ["point", "Entry gift: a mask pair, Man and Woman, each 9 x 13 in. Rs 2,400.", "x:s10Pair"],
        ["point", "Pairs list at Rs 2,000 to 2,400.", "x:s10Pair"]
      ] },
      { min: 2000, parts: [
        ["point", "Statement piece: a single mask by Sai Kiran, make to order, 2 to 3 weeks. Rs 10,000.", "x:s10Single"],
        ["point", "A “conversation starter”.", "x:s10Single"]
      ] },
      { min: 2000, parts: [
        ["point", "Commissioned: a scroll painting, the Ramayana scroll at the top of the range. Rs 85,000.", "x:s10Scroll"],
        ["point", "Scrolls start at Rs 5,600.", "x:s10Scroll"],
        ["point", "Experience: workshop or DIY kit, sold by platforms. No price in the report. Memeraki founders: workshops paid artists nearly Rs 10 lakh in five months. One founder-sourced article.", "x:s10Kit"]
      ] },
      { parts: [
        ["point", "The handmade premium: up to 17% more willingness to pay for handmade goods. Consumer research, not Cheriyal-specific.", "p:scales"],
        ["point", "Where the craft already appears: Rashtrapati Nilayam, an elite setting named in the report. The Rashtrapati Bhavan residency, an elite endorsement artisans can cite. Airports, a sales venue named in the report. No sales effect documented.", "x:s10Places"],
        ["open", "Reverse status: a hypothesis."]
      ] }
    ],
    // ===== Scene 11 · Concept 20 · Cross-cultural ethics · speaker 10 — the dispatch counter
    s11: [
      { handoff: 1, parts: [
        ["point", "Cross-cultural ethics: who benefits when culture sells?", "p:scales"],
        ["point", "A GI tag protects a regional name. Who may use it decides who gains.", "x:s11Seal"]
      ] },
      { parts: [
        ["point", "Who does the GI include and exclude?", "x:s11Ring"],
        ["point", "The authorised-user lists left out piece-rate women trainees and tied benefits to one family. Illustrative, not counts.", "x:s11Ring"]
      ] },
      { parts: [
        ["point", "What a brand pays for one design.", "x:s11Design"],
        ["point", "About Rs 10,000 for an original, reproduced freely. Rs 2 lakh per design, negotiated on one project.", "x:s11Design"],
        ["point", "Reported in a single article, YourStory. No royalty figure was found.", "x:s11Design"]
      ] },
      { parts: [
        ["point", "Three ritual practices sit behind the craft.", "x:s11Ritual2"],
        ["point", "Some accounts describe immersing worn scrolls: scrolls were meant to be immersed in a river when worn out.", "x:s11Ritual1"],
        ["point", "Damaged dolls are given funeral rites.", "x:s11Ritual2"],
        ["point", "The Katamaraju epic is narrated only to a specific community.", "x:s11Ritual3"]
      ] },
      { parts: [
        ["point", "Australia, not Cheriyal: over 60% of “Indigenous” souvenirs had no connection to Indigenous people. Illustrative squares, not a count.", "x:s11Grid"],
        ["point", "Lesson for Cheriyal: make the maker checkable.", "x:s11Grid"],
        ["open", "A question: what credit for a helper?"]
      ] }
    ],
    // ===== Scene 12 · Deep-dive: reel series and verified maker card · speaker to be assigned (NEW; docx L413-473)
    s12: [
      { parts: [
        ["open", "Our deep-dive: one customer video concept.", "x:s12Phone"],                                                         // L416
        ["point", "A series of three to five short reels about Cheriyal masks and scrolls, each 30 to 45 seconds.", "x:s12Reels"],        // L416
        ["point", "The closing frame of every reel is a verified maker card. The card is part of that one solution, not a second submission.", "x:s12Card"], // L416
        ["open", "The series shows how the craft is made, who it was made for and how a buyer can check who made the object they hold."]  // L416
      ] },
      { parts: [
        ["open", "It answers three weaknesses that the evidence documents."],                                                          // L417
        ["point", "One: buyers are not always willing to pay for handiwork they cannot see. The News Minute, 2018.", "x:s12Weak1"],       // L417
        ["point", "Two: few visible makers. The producer base is small, and the best-known lineage has moved away from the village. Telangana Today, 2023.", "x:s12Weak2"], // L417
        ["point", "Three: the sector's signals of authenticity are inconsistent. Some sellers name the artisan and some do not. Memeraki; Trove Craft India.", "x:s12Weak3"] // L417
      ] },
      { parts: [
        ["point", "Why video? It can carry process, people and proof in one short piece.", "x:s12Phone"],                                // L419
        ["point", "A process clip shows the time, materials and skill that justify a price. A named person on screen gives the buyer someone to credit.", "x:s12Reels"], // L419
        ["point", "And the maker card gives a check that the buyer can carry out after watching.", "x:s12Card"]                        // L419
      ] },
      { parts: [
        ["open", "The evidence on video is mixed, so we state what each source supports."],                                            // L420
        ["point", "A 2024 study of 342 Chinese short-video users: clear, informative videos help consumers understand a product and view it more favourably, through perceived value. Fan et al., 2024.", "x:s12Study"], // L420
        ["point", "That study is about short video in general, not crafts, with one sample in one country.", "x:s12Study"],              // L420
        ["point", "A 2025 study on the “made with love” cue: slow shoppers valued a handmade mug more and would pay more. For fast, grab-and-go shoppers the handmade label backfired. QUT, 2025.", "x:s12Timer"], // L421
        ["point", "It concerns a mug, not a ritual craft, so the transfer to Cheriyal is untested. The lesson: show the object and its price first; the story after, for the viewer who stays.", "x:s12Phone"], // L421
        ["open", "Reach figures for the craft come from one founder interview, a self-reported benchmark. We test our own reach before quoting it."] // L422
      ] },
      { parts: [
        ["point", "The verified maker card is the end frame of every reel. Its job: make the maker's identity and the product's status checkable.", "x:s12Card"], // L424
        ["point", "It names the family or production unit, spelled the artisan's own way, with the artisan's written approval.", "x:s12Card"],   // L425
        ["point", "It gives GI application number 190 and certificate number 142, with a link to the public registry record.", "x:s12Card"],    // L426
        ["point", "It names the GI holder, the Cheriyal Nakashi Chitrakala Trust, valid to 19 November 2029, and links to a maker page: process, materials, district of production.", "x:s12Card"], // L427 + L134 + L428
        ["open", "And it says what it does not claim: not every object is GI-certified, because the registry scope for masks has not been checked."] // L429
      ] },
      { parts: [
        ["point", "Other Indian crafts already link labels to checks. Each Kolhapuri chappal carries a QR code showing the artisan or unit, the district, the materials and the GI status. National Herald, 2025.", "x:s12Chappal"], // L430
        ["point", "In Jammu and Kashmir, the government reports about 70,000 handmade products tested and certified under a QR-based GI label. Kashmir Life, 2026.", "x:s12Kashmir"], // L430
        ["point", "IIT Madras and the Human Welfare Association aim to build “shared trust infrastructure”. The project is in development. DT Next, 2026.", "x:s12IIT"], // L430
        ["open", "None of these has published a measured effect on sales or counterfeiting. So the card is a design proposal that tests whether buyers use the check, not proof that it raises prices."] // L431
      ] },
      { parts: [
        ["open", "Five reels: a proposal to adapt, not evidence of what will work. Each makes one point and ends on the card.", "x:s12Reels"], // L433
        ["point", "Reel 1, From tamarind to scroll, 35 seconds: tamarind-seed paste and sawdust dough, pressed over a mould and dried. Concept 10.", "x:s12Reel1"], // L440-444
        ["point", "Reel 2, Who the story was for, 40 seconds: caste puranas and patron communities, in the artisans' own terms. Caste is named only if the artisan names it. Concepts 2 and 15.", "x:s12Reel2"], // L446-450
        ["point", "Reel 3, The red ground, 30 seconds: the documented palette, and how practice varies between makers, rather than a colour code. Concepts 1 and 6.", "x:s12Reel3"], // L452-456
        ["point", "Reel 4, A mask's second life, 40 seconds: from festival prop to home décor, workshop and gift, with dated prices. Concepts 8 and 14.", "x:s12Reel4"], // L458-462
        ["point", "Reel 5, Check the maker, 30 seconds: the maker card itself. Concepts 20 and 1.", "x:s12Reel5"] // L464-468
      ] },
      { parts: [
        ["point", "Two guardrails for every reel. Deity masks appear only in a context the artisans have agreed in advance.", "x:s12Consent"], // L471
        ["point", "No reel uses a claim from the conflicts register unless it is marked verified. Every artisan shown gives written consent and agrees on reuse.", "x:s12Consent"], // L471
        ["open", "The series can show process, people, provenance and price. It cannot show sales lift, reach or a counterfeit rate: no baseline exists."], // L473
        ["point", "So we record dated views and inquiries, and compare inquiries before and after release, before claiming any effect.", "x:s12Log"] // L473
      ] }
    ],
    // ===== Scene 13 · Five recommendations and future plan · all 10 speakers — the back wall
    s13: [
      { parts: [
        ["open", "Five recommendations, drawn from the concepts in this presentation.", "x:s13Head"],                                    // docx L475
        ["point", "Each one states its rationale, the concepts it uses, the evidence, the first steps and the risks.", "x:s13Head"],       // docx L475
        ["open", "Treat each one as a hypothesis for our primary research to test."]                                                     // docx L475
      ] },
      { parts: [
        ["point", "One: make authenticity checkable. Buyers cannot check today's authenticity signals. First step: draft a maker mark naming family, helpers and trainees, with written consent.", "x:s13Rec1"],
        ["point", "Its prototype is the maker card: a named Nakashi family, GI certificate no. 142, GI application no. 190.", "x:s13Rec1"]  // deck s13 maker card prototype
      ] },
      { parts: [
        ["point", "Two: formalise the price ladder. Prices run Rs 2,400 to Rs 85,000, but are not packaged. First step: define three tiers plus a workshop tier.", "x:s13Rec2"]
      ] },
      { parts: [
        ["point", "Three: turn the hierarchical halo into assets. Endorsements exist, but no sales effect is documented. First step: record a three-month baseline of enquiries, by channel.", "x:s13Rec3"] // title: docx L495
      ] },
      { parts: [
        ["point", "Four: fair licensing and apprenticeship. About Rs 10,000 with free reuse, against Rs 2 lakh per design. First step: draft a one-page credit rule; cost a funded apprenticeship.", "x:s13Rec4"]
      ] },
      { parts: [
        ["point", "Five: respect the ritual base. Some objects are meant to be immersed or given rites. First step: agree a context rule for deity masks with the artisans.", "x:s13Rec5"]
      ] },
      { min: 2600, parts: [
        ["point", "Five recommendations at a glance: each one makes the credit checkable.", "x:s13Glance"],
        ["point", "They are hypotheses. None of these is tested yet. Artisan and buyer interviews come first; untested ideas are not presented as findings.", "x:s13Glance"]
      ] }
    ],
    // ===== Scene 14 · Close and questions · all 10 speakers (NEW; docx Conclusion L522-523, L124, L55, map L119)
    s13c: [
      { parts: [
        ["open", "The five recommendations share one logic."],                                                                            // L523
        ["open", "The craft already has real assets: a dated history, a registered GI, a documented process and visible endorsements.", "x:s13cAssets"] // L523
      ] },
      { parts: [
        ["open", "What it lacks is a way for a buyer to see who made the object, what it is worth and how its story is owned."],        // L523
        ["point", "Checkable authenticity, a packaged price ladder, measured endorsements, fair licensing and a ritual rule all address that gap.", "x:s13cBanner"] // L523
      ] },
      { parts: [
        ["open", "Each recommendation is a hypothesis."],                                                                                  // L523
        ["open", "No interviews have been carried out yet. Our own interviews and surveys must test these ideas before we present them as results."] // L55 + L523
      ] },
      { min: 3200, parts: [
        ["point", "The culture is not missing. The credit is.", "x:s13cBanner"],                                                          // L124
        ["bow", "Questions?"]                                                                                                             // map L119 "Close and questions"
      ] }
    ],
    // ===== Appendix · Sources (deck s14) — outside again, the notice board by the door
    s14: [
      { parts: [
        ["open", "Our sources."],
        ["point", "Every link cited in the report, in order of first use. Each opens in a new tab.", "x:s14Board"]
      ] }
    ]
  };
  root.VGScript = SCRIPT;
})(window);
