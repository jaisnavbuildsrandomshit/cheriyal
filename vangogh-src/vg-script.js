// handoff:1 = beat 0 of a numbered speaker's slide: controller prepends a generated handoff part (see §4a).
window.VG_SCRIPT = {
s01: [
 { parts: [[{ q: '#s01 .s01-name, #s01 .s01-sub', all: 1 }, 'wave', 'Cheriyal: scrolls, masks and the people behind them.']] },
 { parts: [['#s01 .s01-q', 'point', 'Before we begin: how many families still make Cheriyal masks? Take a guess.']] },
 { parts: [['#s01 .s01-big', 'point', 'What the sources say: 3 to 16 families or artisans, depending on who counted.'],
           ['#s01 .s01-counts', 'point', '3 families, Better India, 2017. 3–4 families, News Minute, 2018. 16 artisans, News Minute, 2020. 7 families, The Hitavada, 2025. No two counts agree.']] },
 { parts: [['#s01 .s01-thesis', 'point', 'Our argument: the culture is not missing. The credit is.'],
           ['#s01 .s01-thesis', 'open', 'The assets are real, but value does not convert easily. The gap: credit, verification, pricing, not heritage.']] }
],
s01z: [
 { parts: [['#s01z .az-title', 'wave', 'Act I of IV: the craft. What is it made of, and what does it say?'],
           ['#s01z .az-cs', 'open', 'Material and non-material culture. Syncretism. Symbolism.']] }
],
s02: [
 { handoff: 1, parts: [['#s02 .s02-h-a', 'point', 'One mask. Two kinds of culture.']] },
 { parts: [['#s02 .s02-mat .s02-list', 'point', 'Material: what you can hold. Four layers, inside out: shell, cloth, primer, paint.'],
           ['#s02 .s02-mat .s02-list li:nth-child(1)', 'point', 'The shell: sawdust and tamarind-seed paste, pressed over a clay oval mould, dried for three days.'],
           [{ q: '#s02 .s02-mat .s02-list li:nth-child(n+2)', all: 1 }, 'point', 'Cloth: fine cotton, pasted on with rice starch. Primer: white clay and tree lac. Paint is the last stage; colour powders are bought from Rajasthan.']] },
 { parts: [['#s02 .s02-nl li:nth-child(1)', 'point', 'Non-material: what you can only tell, perform or keep. Oral epics: the Katamaraju katha takes about 41 to 42 days to perform.'],
           ['#s02 .s02-nl li:nth-child(2)', 'point', 'Mirasi rights: hereditary performing rights tie a bard to a patron caste.']] },
 { parts: [['#s02 .s02-nl li:nth-child(3)', 'point', 'Rituals: worn-out scrolls were immersed in a river; damaged dolls get funeral rites. An object meant for immersion.'],
           ['#s02 .s02-nl li:nth-child(4)', 'point', 'Taboos: the Katamaraju epic is narrated only to a specific community.']] },
 { parts: [['#s02 .s02-h-b', 'open', 'The object has a price. Cultural knowledge also matters. The process is the product.']] }
],
s04: [
 { handoff: 1, parts: [['#s04 .s04-txt h1', 'point', 'Concept 18, syncretism: many streams, one form.']] },
 { parts: [['#s04 .s04-it:nth-child(1)', 'point', 'One: Hindu epics and puranas. Epic and puranic content.']] },
 { parts: [['#s04 .s04-it:nth-child(2)', 'point', 'Two: local caste heroes, fused with the puranic gods.']] },
 { parts: [['#s04 .s04-it:nth-child(3)', 'point', 'Three: Nayaka and Deccan style. Crowns and eyes, a c. 1540 style link.']] },
 { parts: [['#s04 .s04-it:nth-child(4)', 'point', 'Four: Kalamkari and Golconda. Qutb Shahi patronage: not documented.']] },
 { min: 2600, parts: [['#s04 .s04-it:nth-child(5)', 'point', 'Five: Bathukamma and Bonalu. Festival masks, used at local festivals.'],
           ['#s04 .s04-ins', 'open', 'Our inference: a form that carries many sources can speak to many audiences, if each source stays named.', 1800]] }
],
s05: [
 { handoff: 1, parts: [['#s05 .s05-h1', 'point', 'What a Cheriyal piece signals: it signals itself at a glance.'],
           ['#s05 .s05-mw', 'point', 'A red ground. A crowned figure. Wide almond eyes.']] },
 { min: 10500, parts: [['#s05 .s05-co[data-k="0"]', 'point', 'Read the mask. Crown: Nayaka-style crowns. Collector Jagdish Mittal links the crowns to Nayaka painting of about 1540.'],
           ['#s05 .s05-co[data-k="1"]', 'point', 'Eyes: large almond eyes. The same Nayaka link covers the eyes.', 3900],
           ['#s05 .s05-co[data-k="2"]', 'point', 'Ground: scrolls are documented on a red ground, with blue, green, yellow, black and white.', 6900],
           ['#s05 .s05-co[data-k="3"]', 'point', "Dot rows: the palette's white is documented as coming from river shells.", 9900]] },
 { parts: [['#s05 .s05-p2 .s05-h2', 'point', 'Signals of status: official recognition is a symbol too.'],
           ['#s05 .s05-fig-gi', 'point', 'Geographical Indication certificate dated 6 Oct 2010, GI no. 142. The registry lists the goods as "handicraft". Whether masks are covered is unchecked.'],
           ['#s05 .s05-p2r', 'point', 'National award, 1983: Chandraiah. National award, 2004: D. Vaikuntam.']] },
 { min: 2800, parts: [['#s05 .p3-top h2', 'point', 'Lore vs evidence: the colour code is lore. The rest can be checked.'],
           ['#s05 .lore', 'point', "The popular colour code is unverified: blue for male gods, green for Hanuman, yellow for goddesses, pink for ordinary people, brown for demons. It is a sellers' claim, not found in any scholarly or journalistic source read for this report."],
           ['#s05 .ev', 'point', 'What is documented: the red ground and its palette, Nayaka-style crowns and eyes, the GI certificate, and the national awards.'],
           ['#s05 .p3-close', 'open', 'Name the signals that can be checked.', 2600]] }
],
s05z: [
 { parts: [['#s05z .az-title', 'wave', 'Act II of IV: the people. Who holds the craft together?'],
           ['#s05z .az-cs', 'open', 'Imagined communities. Family as deep root. The cultural iceberg.']] }
],
s03: [
 { handoff: 1, parts: [['#s03 .s03-a h1', 'point', 'Concept 2, imagined communities: three parties, one story.'],
           ['#s03 .s03-tri', 'point', 'Nakashi painters made scrolls for hereditary bards, who performed caste origin stories for a patron community.']] },
 { parts: [['#s03 .s03-bhead h2', 'point', 'Storyteller and patron, as documented: each community had its own bard.'],
           ['#s03 .s03-cards', 'point', 'Kunapuli and the Padmasali. Gauda Jetti and the Goud. Patamvaru and the Chakali. Kaki Padagollu and the Mudiraj. Dakkali and the Madiga.'],
           ['#s03 .s03-foot', 'point', 'Five pairings confirmed in the sources. Two more reported pairings stay unconfirmed.']] },
 { parts: [['#s03 .s03-c h2', 'point', 'The painted scroll: the only archive. Scrolls hold narratives that were otherwise only oral.'],
           ['#s03 .s03-cap', 'point', 'This is an illustration in the Cheriyal manner, not a documented scroll.']] },
 { parts: [['#s03 .s03-c2', 'point', 'Old scrolls were ritually immersed in a river. The archive was built to be perishable.']] }
],
s06: [
 { handoff: 1, parts: [['#s06 .s06-pane:nth-child(1) h1', 'point', 'Hereditary transmission: skill runs down a family line.'],
           [{ q: '#s06 .tag', has: 'Dhanalakota' }, 'point', 'The most visible documented lineage is Dhanalakota. The craft passes from parent to child. Fifteen generations is an attributed claim.', 2300]] },
 { parts: [['#s06 .s06-pane:nth-child(2) h2', 'point', '2013: the lineage moves to Hyderabad.'],
           ['#s06 .tag.hot', 'point', 'Sai Kiran moved from Cheriyal to Boduppal, Hyderabad, in 2013. Reason given: with no storytellers, orders for scrolls became rare.', 2500]] },
 { parts: [['#s06 .s06-pane:nth-child(3) h2', 'point', 'Non-hereditary: apprentices carry the craft too. Apprenticeship by non-hereditary makers is documented.'],
           ['#s06 .tag.graft', 'point', 'Ganesh: about 25 years under a master. Ganesh argues four- or five-day workshops cannot transmit real skill.', 2000]] },
 { parts: [['#s06 .s06-pane:nth-child(4) h2', 'point', "The gap in the record: women's roles are under-documented."],
           ['#s06 .tag.dotted', 'point', 'Bose (2021) found GI authorised-user lists excluded piece-rate women trainees.', 2000],
           ['#s06 .s06-insight', 'open', 'Insight: naming a maker can make attribution easier to check.']] }
],
s07: [
 { handoff: 1, parts: [['#s07 .cap-0 h1', 'point', 'Above the waterline: the visible tip.'],
           ['#s07 .tiplab', 'point', 'The mask, the scroll and the colours are what people see first.', 2500],
           ['#s07 .cap-0 .s07-note', 'point', "Our diagram, not a source's. No source frames the craft as an iceberg."]] },
 { parts: [['#s07 .cap-1 h2', 'point', 'Below the waterline, values: pride and devotion.'],
           [{ q: '#s07 g.strat.lab', has: 'PRIDE' }, 'point', 'Community pride: “a matter of pride and identity.”'],
           [{ q: '#s07 g.strat.lab', has: 'DEVOTION' }, 'point', 'Devotion: damaged dolls receive funeral rites and water immersion.']] },
 { parts: [['#s07 .cap-2 h2', 'point', 'Below the waterline, craft: patience and consent.'],
           [{ q: '#s07 g.strat.lab', has: 'CRAFT ETHIC' }, 'point', 'Craft ethic: painters draw “just as a beautiful handwriting.”'],
           [{ q: '#s07 g.strat.lab', has: 'TREE CONSENT' }, 'point', 'Tree consent: the Puniki tree is asked for consent before cutting. One source.']] },
 { parts: [['#s07 .cap-3 h2', 'point', 'Same method, new object: the surface moves. The base stays.'],
           ['#s07 .cap-3 .body', 'point', '“The medium might change, but the creative process and the use of natural colours remain the same.”'],
           ['#s07 .cap-3 .s07-note', 'point', 'Group analysis: whether buyers value these base values is untested.']] }
],
s07z: [
 { parts: [['#s07z .az-title', 'wave', 'Act III of IV: the market. Where does the money go?'],
           ['#s07z .az-cs', 'open', 'Three kinds of diffusion. Glocalization. Status symbols. Cross-cultural ethics.']] }
],
s08: [
 { handoff: 1, parts: [['#s08 .p0 .s8-title h1', 'point', 'Concept 17, cultural diffusion: three ways it spread.'],
           ['#s08 .medal.m1', 'point', 'One, hierarchical: from the top down.'],
           ['#s08 .medal.m2', 'point', 'Two, expansion: outward from the origin.'],
           ['#s08 .medal.m3', 'point', 'Three, stimulus: idea kept, form changed.']] },
 { parts: [['#s08 .p1 .phead', 'point', 'Hierarchical: recognition opens doors. Recognition is documented; downstream adoption is unmeasured.'],
           ['#s08 .tier.t1', 'point', 'Top tier, national. Apr 2026: a residency at Rashtrapati Bhavan, as reported. Oct 2024: mentioned in Mann Ki Baat; sales effect not documented. 1983 and 2004: national awards.'],
           ['#s08 .tier.t2', 'point', 'Middle tier, state and legal: in 1976 the state recognises the craft as a handicraft. 6 Oct 2010: GI certificate no. 142.'],
           ['#s08 .tier.t3', 'point', 'Bottom tier, the artisans: after 1976, orders grew gradually. Open: no documented sales effect follows any endorsement.']] },
 { parts: [['#s08 .p2 .copy h2', 'point', 'Expansion: outward from Cheriyal.'],
           ['#s08 .p2 .viz', 'point', '2013: a family moves from Cheriyal to Hyderabad. No date: installations at airports and campuses, and courier sales to Nagpur and Bangalore.'],
           ['#s08 .p2 .viz .cap', 'point', 'The map is simplified; not to scale for borders.']] },
 { parts: [['#s08 .p3 .copy h2', 'point', 'Stimulus: idea kept, form changed.'],
           ['#s08 .p3 .viz', 'point', 'The scroll idea is reworked into masks, key chains and decor. Push 1: the Telangana agitation brings attention and orders. Push 2: COVID pushes workshops and sales online.']] },
 { parts: [['#s08 .p4 .minis', 'point', 'The levers: credibility, city channels, new products.'],
           ['#s08 .p4 .take', 'point', 'Recognition spread the name. No source yet shows it moved sales.'],
           ['#s08 .p4 .nocont', 'point', 'Person-to-person, contagious diffusion: not supported. No virality evidence found.', 3300],
           ['#s08 .p4 .take', 'open', 'A question for you: what would you need to see to believe an endorsement sold more?']] }
],
s09: [
 { handoff: 1, parts: [['#s09 .s09-med', 'point', 'Cheriyal mask, Telangana. One mask.']] },
 { parts: [['#s09 .cp[data-step-in="1"]', 'point', 'Step 1, small objects: it shrinks into things you can carry home.'],
           [{ q: '#s09 .it[data-step-in="1"]', all: 1 }, 'point', 'Artisans diversified into key chains, pen holders, mobile covers and diyas.']] },
 { parts: [['#s09 .cp[data-step-in="2"]', 'point', 'Step 2, décor: it spreads onto plates and prints.'],
           [{ q: '#s09 .it[data-step-in="2"]', all: 1 }, 'point', "Memeraki's mask prints are licensed reproductions, credited to the artist."]] },
 { parts: [['#s09 .cp[data-step-in="3"]', 'point', 'Step 3, a new channel: it becomes something you do.'],
           ['#s09 .it[data-step-in="3"]', 'point', 'Platforms sell workshops and DIY kits. The report has no revenue data for them.']] },
 { parts: [['#s09 .cp.fin h2', 'open', 'Same craft. New object. New channel.'],
           ['#s09 .cp.fin .q', 'point', '“The medium might change, but the creative process and the use of natural colours remain the same.”'],
           ['#s09 .s09-med', 'open', 'Which format would you buy first?']] }
],
s10: [
 { handoff: 1, parts: [['#s10 .va .hd h2', 'point', 'Audience auction, four tiers, one craft: what would you pay?'],
           ['#s10 .lad', 'open', 'Entry gift, statement piece, commissioned, experience. Call out a number. Then we break the seal.']] },
 { min: 2000, parts: [['#s10 .seal[data-step-reveal="1"]', 'point', 'Entry gift: a mask pair, Man and Woman, each 9 x 13 in. Rs 2,400.'],
           ['#s10 .after[data-step-in="1"]', 'point', 'Pairs list at Rs 2,000 to 2,400.']] },
 { min: 2000, parts: [['#s10 .seal[data-step-reveal="2"]', 'point', 'Statement piece: a single mask by Sai Kiran, make to order, 2 to 3 weeks. Rs 10,000.'],
           ['#s10 .after[data-step-in="2"]', 'point', 'A “conversation starter”.']] },
 { min: 2000, parts: [['#s10 .seal[data-step-reveal="3"]', 'point', 'Commissioned: a scroll painting, the Ramayana scroll at the top of the range. Rs 85,000.'],
           [{ q: '#s10 .after[data-step-in="3"]', has: 'Scrolls start' }, 'point', 'Scrolls start at Rs 5,600.'],
           ['#s10 .tier.exp', 'point', 'Experience: workshop or DIY kit, sold by platforms. No price in the report. Memeraki founders: workshops paid artists nearly Rs 10 lakh in five months. One founder-sourced article.']] },
 { parts: [['#s10 .vb .pm', 'point', 'The handmade premium: up to 17% more willingness to pay for handmade goods. Consumer research, not Cheriyal-specific.'],
           ['#s10 .vb .st', 'point', 'Where the craft already appears: Rashtrapati Nilayam, an elite setting named in the report. The Rashtrapati Bhavan residency, an elite endorsement artisans can cite. Airports, a sales venue named in the report. No sales effect documented.'],
           ['#s10 .vb .st', 'open', 'Reverse status: a hypothesis.']] }
],
s11: [
 { handoff: 1, parts: [['#s11 .s11-p0 h1', 'point', 'Cross-cultural ethics: who benefits when culture sells?'],
           ['#s11 .s11-p0 .lede', 'point', 'A GI tag protects a regional name. Who may use it decides who gains.']] },
 { parts: [['#s11 .s11-p1 h2', 'point', 'Who does the GI include and exclude?'],
           ['#s11 .s11-dia', 'point', 'The authorised-user lists left out piece-rate women trainees and tied benefits to one family. Illustrative, not counts.']] },
 { parts: [['#s11 .s11-p2 h2', 'point', 'What a brand pays for one design.'],
           [{ q: '#s11 .s11-num', all: 1 }, 'point', 'About Rs 10,000 for an original, reproduced freely. Rs 2 lakh per design, negotiated on one project.'],
           ['#s11 .s11-note', 'point', 'Reported in a single article, YourStory. No royalty figure was found.']] },
 { parts: [['#s11 .s11-p3 h2', 'point', 'Three ritual practices sit behind the craft.'],
           ['#s11 .s11-card:nth-child(1)', 'point', 'Some accounts describe immersing worn scrolls: scrolls were meant to be immersed in a river when worn out.'],
           ['#s11 .s11-card:nth-child(2)', 'point', 'Damaged dolls are given funeral rites.'],
           ['#s11 .s11-card:nth-child(3)', 'point', 'The Katamaraju epic is narrated only to a specific community.']] },
 { parts: [['#s11 .s11-p4 .s11-big', 'point', 'Australia, not Cheriyal: over 60% of “Indigenous” souvenirs had no connection to Indigenous people. Illustrative squares, not a count.'],
           ['#s11 .s11-lesson', 'point', 'Lesson for Cheriyal: make the maker checkable.'],
           ['#s11 .s11-lesson', 'open', 'A question: what credit for a helper?']] }
],
s11z: [
 { parts: [['#s11z .az-title', 'wave', 'Act IV of IV: the plan. What would make the credit checkable?'],
           ['#s11z .az-cs', 'open', 'Five recommendations, then the close.']] }
],
s13: [
 { parts: [['#s13 .rcp-h', 'point', 'Summary, four acts: the assets are real. The credit is the gap.'],
           ['#s13 .rcp-s', 'point', 'Our argument: credit, verification and pricing, not heritage. An argument, not proven.'],
           ['#s13 .acts', 'point', 'The craft: layered masks carry epics, symbols and mixed streams. The people: families and patron communities hold the meaning. The market: value travels, but credit and pricing lag behind. The plan: five hypotheses to make credit checkable.']] },
 { parts: [['#s13 .rp0 .rp-t', 'point', "One: make authenticity checkable. Buyers cannot check today's authenticity signals. First step: draft a maker mark naming family, helpers and trainees, with written consent."],
           ['#s13 .rp0 .mk', 'point', 'The maker card prototype: made by a named Nakashi family. GI certificate no. 142. GI application no. 190.']] },
 { parts: [['#s13 .rp1 .rp-t', 'point', 'Two: formalise the price ladder. Prices run Rs 2,400 to Rs 85,000, but are not packaged. First step: define three tiers plus a workshop tier.']] },
 { parts: [['#s13 .rp2 .rp-t', 'point', 'Three: turn the halo into assets. Endorsements exist, but no sales effect is documented. First step: record a three-month baseline of enquiries, by channel.']] },
 { parts: [['#s13 .rp3 .rp-t', 'point', 'Four: fair licensing and apprenticeship. About Rs 10,000 with free reuse, against Rs 2 lakh per design. First step: draft a one-page credit rule; cost a funded apprenticeship.']] },
 { parts: [['#s13 .rp4 .rp-t', 'point', 'Five: respect the ritual base. Some objects are meant to be immersed or given rites. First step: agree a context rule for deity masks with the artisans.']] },
 { parts: [['#s13 .rp5 .gl-h', 'point', 'Five recommendations at a glance: each one makes the credit checkable.'],
           ['#s13 .rp5 .gl-note', 'point', 'They are hypotheses. None of these is tested yet. Artisan and buyer interviews come first; untested ideas are not presented as findings.']] },
 { min: 3200, parts: [['#s13 .cl-h', 'open', 'The culture is not missing. The credit is.'],
           ['#s13 .cl-q', 'bow', 'Questions?', 3300]] }
],
s14: [
 { parts: [['#s14 .s14-head', 'open', 'Our sources.'],
           ['#s14 .s14-list', 'point', 'Every link cited in the report, in order of first use. Each opens in a new tab.']] }
]
};
