/* script.js — Van Gogh's narration for every beat of the tour (the deck's own steps, 64 beats).
   Lines are ported verbatim from the content-checked 2D script (every claim is on that slide or in its notes).
   Format: SCRIPT[sceneId][step] = { handoff?: 1, min?: ms, parts: [[gesture, line, aim?], ...] }
     gesture: wave | point | open | bow
     aim (optional, 'point' only): 'm:<mask feature>' = point at that part of the mask he holds (bench stops);
       default = the beat's own leader/feature target in the room (AirType.beatInfo), else an open hand.
   handoff:1 = step 0 of a numbered speaker's slide: presenter.js prepends "<Speaker>'s part: <title>."
   The ten speakers (s02,s04,s05,s03,s06,s07,s08,s09,s10,s11 = 1..10): scene table and SPEAKER_NAMES live in presenter.js. */
(function (root) {
  'use strict';
  var SCRIPT = {
    s01: [
      { parts: [
        ["wave", "Cheriyal: scrolls, masks and the people behind them."]
      ] },
      { parts: [
        ["point", "Before we begin: how many families still make Cheriyal masks? Take a guess."]
      ] },
      { parts: [
        ["point", "What the sources say: 3 to 16 families or artisans, depending on who counted."],
        ["point", "3 families, Better India, 2017. 3–4 families, News Minute, 2018. 16 artisans, News Minute, 2020. 7 families, The Hitavada, 2025. No two counts agree."]
      ] },
      { parts: [
        ["point", "Our argument: the culture is not missing. The credit is."],
        ["open", "The assets are real, but value does not convert easily. The gap: credit, verification, pricing, not heritage."]
      ] }
    ],
    s01z: [
      { parts: [
        ["wave", "Act I of IV: the craft. What is it made of, and what does it say?"],
        ["open", "Material and non-material culture. Syncretism. Symbolism."]
      ] }
    ],
    s02: [
      { handoff: 1, parts: [
        ["point", "One mask. Two kinds of culture."]
      ] },
      { parts: [
        ["point", "Material: what you can hold. Four layers, inside out: shell, cloth, primer, paint."],
        ["point", "The shell: sawdust and tamarind-seed paste, pressed over a clay oval mould, dried for three days."],
        ["point", "Cloth: fine cotton, pasted on with rice starch. Primer: white clay and tree lac. Paint is the last stage; colour powders are bought from Rajasthan."]
      ] },
      { parts: [
        ["point", "Non-material: what you can only tell, perform or keep. Oral epics: the Katamaraju katha takes about 41 to 42 days to perform."],
        ["point", "Mirasi rights: hereditary performing rights tie a bard to a patron caste."]
      ] },
      { parts: [
        ["point", "Rituals: worn-out scrolls were immersed in a river; damaged dolls get funeral rites. An object meant for immersion."],
        ["point", "Taboos: the Katamaraju epic is narrated only to a specific community."]
      ] },
      { parts: [
        ["open", "The object has a price. Cultural knowledge also matters. The process is the product."]
      ] }
    ],
    s04: [
      { handoff: 1, parts: [
        ["point", "Concept 18, syncretism: many streams, one form."]
      ] },
      { parts: [
        ["point", "One: Hindu epics and puranas. Epic and puranic content."]
      ] },
      { parts: [
        ["point", "Two: local caste heroes, fused with the puranic gods."]
      ] },
      { parts: [
        ["point", "Three: Nayaka and Deccan style. Crowns and eyes, a c. 1540 style link."]
      ] },
      { parts: [
        ["point", "Four: Kalamkari and Golconda. Qutb Shahi patronage: not documented."]
      ] },
      { min: 2600, parts: [
        ["point", "Five: Bathukamma and Bonalu. Festival masks, used at local festivals."],
        ["open", "Our inference: a form that carries many sources can speak to many audiences, if each source stays named."]
      ] }
    ],
    s05: [
      { handoff: 1, parts: [
        ["point", "What a Cheriyal piece signals: it signals itself at a glance."],
        ["point", "A red ground. A crowned figure. Wide almond eyes."]
      ] },
      { min: 10500, parts: [
        ["point", "Read the mask. Crown: Nayaka-style crowns. Collector Jagdish Mittal links the crowns to Nayaka painting of about 1540.", "m:crown"],
        ["point", "Eyes: large almond eyes. The same Nayaka link covers the eyes.", "m:eye.left"],
        ["point", "Ground: scrolls are documented on a red ground, with blue, green, yellow, black and white.", "m:ground"],
        ["point", "Dot rows: the palette's white is documented as coming from river shells.", "m:dots"]
      ] },
      { parts: [
        ["point", "Signals of status: official recognition is a symbol too."],
        ["point", "Geographical Indication certificate dated 6 Oct 2010, GI no. 142. The registry lists the goods as \"handicraft\". Whether masks are covered is unchecked."],
        ["point", "National award, 1983: Chandraiah. National award, 2004: D. Vaikuntam."]
      ] },
      { min: 2800, parts: [
        ["point", "Lore vs evidence: the colour code is lore. The rest can be checked."],
        ["point", "The popular colour code is unverified: blue for male gods, green for Hanuman, yellow for goddesses, pink for ordinary people, brown for demons. It is a sellers' claim, not found in any scholarly or journalistic source read for this report."],
        ["point", "What is documented: the red ground and its palette, Nayaka-style crowns and eyes, the GI certificate, and the national awards."],
        ["open", "Name the signals that can be checked."]
      ] }
    ],
    s05z: [
      { parts: [
        ["wave", "Act II of IV: the people. Who holds the craft together?"],
        ["open", "Imagined communities. Family as deep root. The cultural iceberg."]
      ] }
    ],
    s03: [
      { handoff: 1, parts: [
        ["point", "Concept 2, imagined communities: three parties, one story."],
        ["point", "Nakashi painters made scrolls for hereditary bards, who performed caste origin stories for a patron community."]
      ] },
      { parts: [
        ["point", "Storyteller and patron, as documented: each community had its own bard."],
        ["point", "Kunapuli and the Padmasali. Gauda Jetti and the Goud. Patamvaru and the Chakali. Kaki Padagollu and the Mudiraj. Dakkali and the Madiga."],
        ["point", "Five pairings confirmed in the sources. Two more reported pairings stay unconfirmed."]
      ] },
      { parts: [
        ["point", "The painted scroll: the only archive. Scrolls hold narratives that were otherwise only oral."],
        ["point", "This is an illustration in the Cheriyal manner, not a documented scroll."]
      ] },
      { parts: [
        ["point", "Old scrolls were ritually immersed in a river. The archive was built to be perishable."]
      ] }
    ],
    s06: [
      { handoff: 1, parts: [
        ["point", "Hereditary transmission: skill runs down a family line."],
        ["point", "The most visible documented lineage is Dhanalakota. The craft passes from parent to child. Fifteen generations is an attributed claim."]
      ] },
      { parts: [
        ["point", "2013: the lineage moves to Hyderabad."],
        ["point", "Sai Kiran moved from Cheriyal to Boduppal, Hyderabad, in 2013. Reason given: with no storytellers, orders for scrolls became rare."]
      ] },
      { parts: [
        ["point", "Non-hereditary: apprentices carry the craft too. Apprenticeship by non-hereditary makers is documented."],
        ["point", "Ganesh: about 25 years under a master. Ganesh argues four- or five-day workshops cannot transmit real skill."]
      ] },
      { parts: [
        ["point", "The gap in the record: women's roles are under-documented."],
        ["point", "Bose (2021) found GI authorised-user lists excluded piece-rate women trainees."],
        ["open", "Insight: naming a maker can make attribution easier to check."]
      ] }
    ],
    s07: [
      { handoff: 1, parts: [
        ["point", "Above the waterline: the visible tip."],
        ["point", "The mask, the scroll and the colours are what people see first."],
        ["point", "Our diagram, not a source's. No source frames the craft as an iceberg."]
      ] },
      { parts: [
        ["point", "Below the waterline, values: pride and devotion."],
        ["point", "Community pride: “a matter of pride and identity.”"],
        ["point", "Devotion: damaged dolls receive funeral rites and water immersion."]
      ] },
      { parts: [
        ["point", "Below the waterline, craft: patience and consent."],
        ["point", "Craft ethic: painters draw “just as a beautiful handwriting.”"],
        ["point", "Tree consent: the Puniki tree is asked for consent before cutting. One source."]
      ] },
      { parts: [
        ["point", "Same method, new object: the surface moves. The base stays."],
        ["point", "“The medium might change, but the creative process and the use of natural colours remain the same.”"],
        ["point", "Group analysis: whether buyers value these base values is untested."]
      ] }
    ],
    s07z: [
      { parts: [
        ["wave", "Act III of IV: the market. Where does the money go?"],
        ["open", "Three kinds of diffusion. Glocalization. Status symbols. Cross-cultural ethics."]
      ] }
    ],
    s08: [
      { handoff: 1, parts: [
        ["point", "Concept 17, cultural diffusion: three ways it spread."],
        ["point", "One, hierarchical: from the top down."],
        ["point", "Two, expansion: outward from the origin."],
        ["point", "Three, stimulus: idea kept, form changed."]
      ] },
      { parts: [
        ["point", "Hierarchical: recognition opens doors. Recognition is documented; downstream adoption is unmeasured."],
        ["point", "Top tier, national. Apr 2026: a residency at Rashtrapati Bhavan, as reported. Oct 2024: mentioned in Mann Ki Baat; sales effect not documented. 1983 and 2004: national awards."],
        ["point", "Middle tier, state and legal: in 1976 the state recognises the craft as a handicraft. 6 Oct 2010: GI certificate no. 142."],
        ["point", "Bottom tier, the artisans: after 1976, orders grew gradually. Open: no documented sales effect follows any endorsement."]
      ] },
      { parts: [
        ["point", "Expansion: outward from Cheriyal."],
        ["point", "2013: a family moves from Cheriyal to Hyderabad. No date: installations at airports and campuses, and courier sales to Nagpur and Bangalore."],
        ["point", "The map is simplified; not to scale for borders."]
      ] },
      { parts: [
        ["point", "Stimulus: idea kept, form changed."],
        ["point", "The scroll idea is reworked into masks, key chains and decor. Push 1: the Telangana agitation brings attention and orders. Push 2: COVID pushes workshops and sales online."]
      ] },
      { parts: [
        ["point", "The levers: credibility, city channels, new products."],
        ["point", "Recognition spread the name. No source yet shows it moved sales."],
        ["point", "Person-to-person, contagious diffusion: not supported. No virality evidence found."],
        ["open", "A question for you: what would you need to see to believe an endorsement sold more?"]
      ] }
    ],
    s09: [
      { handoff: 1, parts: [
        ["point", "Cheriyal mask, Telangana. One mask."]
      ] },
      { parts: [
        ["point", "Step 1, small objects: it shrinks into things you can carry home."],
        ["point", "Artisans diversified into key chains, pen holders, mobile covers and diyas."]
      ] },
      { parts: [
        ["point", "Step 2, décor: it spreads onto plates and prints."],
        ["point", "Memeraki's mask prints are licensed reproductions, credited to the artist."]
      ] },
      { parts: [
        ["point", "Step 3, a new channel: it becomes something you do."],
        ["point", "Platforms sell workshops and DIY kits. The report has no revenue data for them."]
      ] },
      { parts: [
        ["open", "Same craft. New object. New channel."],
        ["point", "“The medium might change, but the creative process and the use of natural colours remain the same.”"],
        ["open", "Which format would you buy first?"]
      ] }
    ],
    s10: [
      { handoff: 1, parts: [
        ["point", "Audience auction, four tiers, one craft: what would you pay?"],
        ["open", "Entry gift, statement piece, commissioned, experience. Call out a number. Then we break the seal."]
      ] },
      { min: 2000, parts: [
        ["point", "Entry gift: a mask pair, Man and Woman, each 9 x 13 in. Rs 2,400."],
        ["point", "Pairs list at Rs 2,000 to 2,400."]
      ] },
      { min: 2000, parts: [
        ["point", "Statement piece: a single mask by Sai Kiran, make to order, 2 to 3 weeks. Rs 10,000."],
        ["point", "A “conversation starter”."]
      ] },
      { min: 2000, parts: [
        ["point", "Commissioned: a scroll painting, the Ramayana scroll at the top of the range. Rs 85,000."],
        ["point", "Scrolls start at Rs 5,600."],
        ["point", "Experience: workshop or DIY kit, sold by platforms. No price in the report. Memeraki founders: workshops paid artists nearly Rs 10 lakh in five months. One founder-sourced article."]
      ] },
      { parts: [
        ["point", "The handmade premium: up to 17% more willingness to pay for handmade goods. Consumer research, not Cheriyal-specific."],
        ["point", "Where the craft already appears: Rashtrapati Nilayam, an elite setting named in the report. The Rashtrapati Bhavan residency, an elite endorsement artisans can cite. Airports, a sales venue named in the report. No sales effect documented."],
        ["open", "Reverse status: a hypothesis."]
      ] }
    ],
    s11: [
      { handoff: 1, parts: [
        ["point", "Cross-cultural ethics: who benefits when culture sells?"],
        ["point", "A GI tag protects a regional name. Who may use it decides who gains."]
      ] },
      { parts: [
        ["point", "Who does the GI include and exclude?"],
        ["point", "The authorised-user lists left out piece-rate women trainees and tied benefits to one family. Illustrative, not counts."]
      ] },
      { parts: [
        ["point", "What a brand pays for one design."],
        ["point", "About Rs 10,000 for an original, reproduced freely. Rs 2 lakh per design, negotiated on one project."],
        ["point", "Reported in a single article, YourStory. No royalty figure was found."]
      ] },
      { parts: [
        ["point", "Three ritual practices sit behind the craft."],
        ["point", "Some accounts describe immersing worn scrolls: scrolls were meant to be immersed in a river when worn out."],
        ["point", "Damaged dolls are given funeral rites."],
        ["point", "The Katamaraju epic is narrated only to a specific community."]
      ] },
      { parts: [
        ["point", "Australia, not Cheriyal: over 60% of “Indigenous” souvenirs had no connection to Indigenous people. Illustrative squares, not a count."],
        ["point", "Lesson for Cheriyal: make the maker checkable."],
        ["open", "A question: what credit for a helper?"]
      ] }
    ],
    s11z: [
      { parts: [
        ["wave", "Act IV of IV: the plan. What would make the credit checkable?"],
        ["open", "Five recommendations, then the close."]
      ] }
    ],
    s13: [
      { parts: [
        ["point", "Summary, four acts: the assets are real. The credit is the gap."],
        ["point", "Our argument: credit, verification and pricing, not heritage. An argument, not proven."],
        ["point", "The craft: layered masks carry epics, symbols and mixed streams. The people: families and patron communities hold the meaning. The market: value travels, but credit and pricing lag behind. The plan: five hypotheses to make credit checkable."]
      ] },
      { parts: [
        ["point", "One: make authenticity checkable. Buyers cannot check today's authenticity signals. First step: draft a maker mark naming family, helpers and trainees, with written consent."],
        ["point", "The maker card prototype: made by a named Nakashi family. GI certificate no. 142. GI application no. 190."]
      ] },
      { parts: [
        ["point", "Two: formalise the price ladder. Prices run Rs 2,400 to Rs 85,000, but are not packaged. First step: define three tiers plus a workshop tier."]
      ] },
      { parts: [
        ["point", "Three: turn the halo into assets. Endorsements exist, but no sales effect is documented. First step: record a three-month baseline of enquiries, by channel."]
      ] },
      { parts: [
        ["point", "Four: fair licensing and apprenticeship. About Rs 10,000 with free reuse, against Rs 2 lakh per design. First step: draft a one-page credit rule; cost a funded apprenticeship."]
      ] },
      { parts: [
        ["point", "Five: respect the ritual base. Some objects are meant to be immersed or given rites. First step: agree a context rule for deity masks with the artisans."]
      ] },
      { parts: [
        ["point", "Five recommendations at a glance: each one makes the credit checkable."],
        ["point", "They are hypotheses. None of these is tested yet. Artisan and buyer interviews come first; untested ideas are not presented as findings."]
      ] },
      { min: 3200, parts: [
        ["open", "The culture is not missing. The credit is."],
        ["bow", "Questions?"]
      ] }
    ],
    s14: [
      { parts: [
        ["open", "Our sources."],
        ["point", "Every link cited in the report, in order of first use. Each opens in a new tab."]
      ] }
    ]
  };
  root.VGScript = SCRIPT;
})(window);
