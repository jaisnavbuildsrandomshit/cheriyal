// Content coverage: every number and capitalised name on each deck slide must appear in that scene's
// script lines, air words (beat(...) lines) or exhibit labels. Usage:
//   node gen/coverage.cjs <deck-content.txt> <airtype.js> <script.js> <exhibits-spec.js|exhibits.js>
const fs = require('fs'), [deckF, airF, scrF, exF] = process.argv.slice(2);
global.window = {}; require(require('path').resolve(scrF)); require(require('path').resolve(exF));
const S = window.VGScript, EX = (window.ExhibitSpec || window.Exhibits).EX || [];
const air = fs.readFileSync(airF, 'utf8'), deck = fs.readFileSync(deckF, 'utf8');
const SKIP = new Set(['s14']);   // the sources appendix: every link lives in the reader (DECK.s14), checked separately
// deliberately dropped: the deck's four-act recap (the Word map has no acts)
const ALLOW = { s13: ['III'] };
const blocks = deck.split(/\n=+\nSCENE /).slice(1);
const norm = s => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/–/g, '-').toLowerCase();
let missing = 0;
for (const b of blocks) {
  const id = b.split(/\s+/)[0]; if (/z$/.test(id) || SKIP.has(id)) continue;
  const body = b.split('\nSOURCES:')[0].split('\n').slice(2).join(' ');
  const ids = id === 's13' ? ['s13', 's13c'] : [id];
  let have = '';
  ids.forEach(k => {
    (S[k] || []).forEach(st => st.parts.forEach(p => have += ' ' + p[1]));
    air.split('\n').filter(l => l.includes("beat('" + k + "'")).forEach(l => have += ' ' + l);
    EX.filter(e => e.id === k).forEach(e => have += ' ' + e.L.join(' '));
  });
  have = norm(have);
  const toks = new Set((body.match(/\d[\d,.]*\d|\d|\b[A-Z][a-zA-Z]{2,}/g) || [])
    .map(t => t.trim()).filter(t => !/^(The|And|For|With|From|But|Not|Its|Our|What|Who|One|Two|Three|Four|Five|Step|Use|Before|Take|Act|Concept|Name|Read|Same|Call|Then|Some|Each|Over|Lesson|Illustrative|Reported|Practice|Recognition|Person|Map|Open|Push|Top|Middle|Bottom|Entry|Statement|Commissioned|Experience|Sold|First|Prices|Endorsements|Buyers|About|None|Below|Above|Insight|Summary|Layered|Families|Value|Make|Formalise|Turn|Fair|Respect|Draft|Define|Record|Agree|Made|Undergraduate|Rituals|Taboos|Cloth|Paint|Primer|Shell|Material|Non|Oral|Hereditary|Skill|Gap|Pride|Patience|Devotion|Craft|Tree|Community|Group|Lore|Popular|Blue|Green|Yellow|Pink|Brown|Sellers|Signals|Official|Whether|Collector|Large|White|Hierarchical|Expansion|Stimulus|Lever|Local|Festival|Storyteller|Old|Every|Mask|Single|Scroll|Workshop|Pairs|Where|Elite|Airports|Sales|More|Consumer|Damaged|Only|Wide|Crown|Eyes|Ground|Dot|Dots|Many|Epic|Fused|They|These|This|That|There|Recap|Questions|Credit|Checkable|Price|Halo|Ritual|All|Apprentices|Apprenticeship|Most|Reason|Seven|Report|Rec|Registry|Certificate|National|Women|Man|Woman|Mirasi|Synthesis)$/.test(t)));
  const miss = [...toks].filter(t => !have.includes(norm(t)) && !(ALLOW[id] || []).includes(t));
  if (miss.length) { missing += miss.length; console.log(id + ': ' + miss.join(' | ')); }
}
console.log(missing ? 'MISSING ' + missing : 'COVERAGE OK');
