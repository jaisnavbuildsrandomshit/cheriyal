// Builds script-readable.md from script-additions.js + exhibits-spec.js (run: node gen/readable.cjs)
const path = require('path'), fs = require('fs'), D = path.join(__dirname, '..');
global.window = {};
require(path.join(D, 'script-additions.js')); require(path.join(D, 'exhibits-spec.js'));
const S = window.VGScript, EX = window.ExhibitSpec.EX;
const META = {
  s01: ['1', 'Opening', 'All 10 speakers', 'Outside, walking up the lane to the workshop door. Van Gogh waits on the veranda.'],
  s02: ['2', 'Material and non-material culture (Concept 10)', 'Speaker 1', 'Inside, at the painting bench. Van Gogh is seated, painting the hero mask.'],
  s03: ['3', 'Imagined communities (Concept 2)', 'Speaker 2', 'The storyteller\'s stage at the back-left of the room. Van Gogh stands beside it.'],
  s04: ['4', 'Syncretism (Concept 18)', 'Speaker 3', 'Back at the bench, seen over his shoulder; a painted cloth on the wall behind him.'],
  s05: ['5', 'Symbolism (Concept 1)', 'Speaker 4', 'Close-up of the mask in his hands; then the camera pulls back to a board on the wall beside the bench.'],
  s06: ['6', 'Family as deep root (Concept 15)', 'Speaker 5', 'The back wall: the family-tree scroll above the stage.'],
  s07: ['7', 'Cultural iceberg (Concept 6)', 'Speaker 6', 'A low view of the stage: what sits on top (the tip) and what is stored underneath (below the waterline).'],
  s08: ['8', 'Three kinds of cultural diffusion (Concept 17)', 'Speaker 7', 'The relief map of India on the right-hand wall, with a ladder in the corner.'],
  s09: ['9', 'Glocalization (Concept 8)', 'Speaker 8', 'The tall shelves on the right-hand wall.'],
  s10: ['10', 'Status symbols and reverse status (Concept 14)', 'Speaker 9', 'Near the door on the right: a price-ladder wall and the dispatch counter with its scales.'],
  s11: ['11', 'Cross-cultural ethics (Concept 20)', 'Speaker 10', 'The dispatch counter: scales, dolls, parcels.'],
  s12: ['12', 'Deep-dive: reel series and verified maker card', 'Speaker to be assigned', 'The dispatch counter seen from the other side, with the front wall behind it; a film strip runs along the wall.'],
  s13: ['13', 'Five recommendations and future plan', 'All 10 speakers', 'The back wall: five banners unroll over the hanging scrolls.'],
  s13c: ['14', 'Close and questions', 'All 10 speakers', 'The middle of the room, looking down the whole workshop. Van Gogh stands in the aisle.'],
  s14: ['Appendix', 'Sources', 'No speaker', 'Outside again, looking back at the door; a notice board beside it.']
};
const ex = {}; EX.forEach(e => ex[e.n] = e);
const where = { m: 'the part of the mask in his hands', p: 'the room exhibit', x: '' };
function target(a) {
  if (!a) return '';
  const k = a.slice(0, 1), n = a.slice(2);
  if (k === 'm') return 'the ' + n.replace('eye.left', 'eyes').replace('dots', 'white dot rows') + ' of the mask he holds';
  if (k === 'x') return (ex[n] ? '“' + ex[n].L[0] + '”' : n);
  return { treeTop: 'the top of the family-tree scroll', treeMid: 'the family-tree scroll', mount: 'the mask and scroll on the stage', mapHome: 'Cheriyal on the map', mapMid: 'the routes on the map', mapTop: 'the top of the map', shelfMask: 'the one mask on the shelves', shelfPots: 'the small objects', shelfSmall: 'the plates and prints', shelfBlank: 'the blank masks', shelfTop: 'the top shelf', scales: 'the scales on the counter' }[n] || n;
}
function does(p, seated) {
  const g = p[0], t = target(p[2]);
  if (g === 'wave') return 'waves';
  if (g === 'bow') return 'bows';
  if (g === 'open') return t ? 'opens his hand toward ' + t : 'opens his hand to the audience';
  if (p[2] && p[2][0] === 'm') return 'turns the mask and points to ' + t;
  return (seated ? 'gestures with an open hand toward ' : 'points to ') + (t || 'the thing he is describing');
}
let out = '# The 3D tour script, scene by scene (Word order)\n\nGenerated from `script-additions.js` (what he says and does) and `exhibits-spec.js` (what is built in the room). Each step is one press of Next. Lines in quotes are exactly what appears in his caption. Text in the room is shown in «guillemets».\n\n';
let n = 0;
for (const id of Object.keys(S)) {
  const m = META[id], seated = /^s0[245]$/.test(id);
  out += `## ${m[0] === 'Appendix' ? 'Appendix' : 'Scene ' + m[0]} · ${m[1]}\n\n**Speaker:** ${m[2]}  \n**Where we are:** ${m[3]}\n\n`;
  S[id].forEach((b, k) => {
    n++;
    out += `### Step ${k + 1} of ${S[id].length}  (beat ${n})\n\n`;
    const shown = EX.filter(e => e.id === id && e.step === k);
    if (shown.length) { out += '*In the room:*\n'; shown.forEach(e => out += `- ${e.w} «${e.L.join(' · ')}»\n`); out += '\n'; }
    out += '*Van Gogh:*\n';
    if (b.handoff) out += `- opens his hand: "${m[2]}'s part: ${m[1].replace(/ \(Concept \d+\)/, '')}."\n`;
    b.parts.forEach(p => out += `- ${does(p, seated)}: "${p[1]}"\n`);
    out += '\n';
  });
}
fs.writeFileSync(path.join(D, 'script-readable.md'), out);
console.log('beats', n, 'bytes', out.length);
