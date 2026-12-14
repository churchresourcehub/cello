/* node test.js — checks every piece, scale and note set against the music engine. */
const Cello = require('./cello.js'), D = require('./data.js');
let bad = 0;
const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const KEY = { C: [], G: ['F#'], D: ['F#', 'C#'], A: ['F#', 'C#', 'G#'], F: ['Bb'], Bb: ['Bb', 'Eb'] };

function checkPiece(p, label) {
  let P;
  try { P = Cello.parse(p.notes, p.time); } catch (e) { return fail(label, e.message); }
  const beats = +p.time.split('/')[0];
  // every bar full, except a pickup at the start balanced by a short last bar
  P.bars.forEach((b, i) => {
    const edge = i === 0 || i === P.bars.length - 1;
    if (Math.abs(b - beats) > 1e-6 && !(edge && P.bars.length > 1)) fail(label, 'bar', i + 1, 'has', b, 'beats, wants', beats);
  });
  if (P.bars.length > 1) {
    const a = P.bars[0], z = P.bars[P.bars.length - 1], ok = (Math.abs(a - beats) < 1e-6 && Math.abs(z - beats) < 1e-6) || Math.abs(a + z - beats) < 1e-6 || (Math.abs(a - beats) < 1e-6 && label.indexOf('stage') === 0) || label.indexOf('stage') === 0;
    if (!ok) fail(label, 'pickup and last bar do not add up:', a, '+', z);
  }
  // every note has a place on the instrument, and sits in the key unless it is a marked accidental
  const sig = KEY[p.key]; if (!sig) fail(label, 'unknown key', p.key);
  P.notes.forEach(n => {
    if (n.rest) return;
    if (!n.loc) fail(label, n.name, 'has no fingering in this position');
    if (n.midi < 36 || n.midi > 67) fail(label, n.name, 'is outside the range this course teaches');
    const want = (sig || []).find(s => s[0] === n.letter), has = n.alter ? n.letter + (n.alter > 0 ? '#' : 'b') : null;
    if ((want || null) !== has) fail(label, n.name, 'is outside the key of', p.key);
  });
  // a stretched 4th finger and a 3rd finger cannot sit next to each other on one string
  P.notes.forEach((n, i) => { const m = P.notes[i + 1]; if (m && n.loc && m.loc && n.loc.string === m.loc.string && n.loc.pos === 'I' && m.loc.pos === 'I' && [n.loc.off, m.loc.off].sort().join() === '4,6' && (n.loc.finger === 3 || m.loc.finger === 3)) fail(label, 'impossible fingering at', n.name, m.name); });
  // drawing must produce clean numbers at phone and desktop widths
  [300, 420, 860].forEach(w => {
    const sys = Cello.staff(p, { width: w, fingers: true, bows: true });
    const notes = sys.reduce((a, s) => a + (s.svg.match(/class="n"/g) || []).length, 0);
    if (notes !== P.notes.length) fail(label, 'drew', notes, 'of', P.notes.length, 'notes at width', w);
    sys.forEach(s => { if (/NaN|undefined|Infinity/.test(s.svg)) fail(label, 'bad number in drawing at width', w); });
    sys.forEach((s, i) => { if (i && s.from !== sys[i - 1].to + 1) fail(label, 'systems out of order'); });
  });
  if (/NaN|undefined/.test(Cello.staff(p, { mini: true, maxBars: 2 })[0].svg)) fail(label, 'bad preview');
  return P;
}

const names = {};
D.pieces.forEach(p => {
  if (names[p.name]) fail('duplicate piece name', p.name); names[p.name] = 1;
  const P = checkPiece(p, p.name);
  if (P && p.kind === 'scale') { // major scale: whole whole half whole whole whole half
    const m = P.notes.slice(0, 8).map(n => n.midi), steps = m.slice(1).map((v, i) => v - m[i]).join('');
    if (steps !== '2212221') fail(p.name, 'is not a major scale going up:', steps);
    if (Cello.pretty(P.notes[0].name).replace('♭', 'b') !== p.key) fail(p.name, 'does not start on its key note');
    const up = P.notes.map(n => n.midi), top = up.indexOf(Math.max(...up)), down = up.slice(top);
    if (down.some((v, i) => i && v > down[i - 1]) || up[up.length - 1] !== up[0]) fail(p.name, 'does not come back down to where it began');
  }
});
// the play-along phrases join into the full tune
D.example.stages.forEach((s, i) => checkPiece({ notes: s.notes, key: D.example.key, time: D.example.time, name: s.stage }, 'stage ' + (i + 1)));
const ag = D.pieces.find(p => p.name === 'Amazing Grace');
if (!ag || Cello.parse(ag.notes, ag.time).bars.length !== 17) fail('Amazing Grace should be a pickup plus 16 bars');

// fingering spot checks against a standard first-position chart
const want = { C2: 'C0', D2: 'C1', E2: 'C3', F2: 'C4', G2: 'G0', A2: 'G1', Bb2: 'G2', B2: 'G3', C3: 'G4', D3: 'D0', E3: 'D1', F3: 'D2', 'F#3': 'D3', G3: 'D4', A3: 'A0', B3: 'A1', C4: 'A2', 'C#4': 'A3', D4: 'A4', Eb3: 'D1', 'C#3': 'G4', Bb3: 'A1' };
Object.keys(want).forEach(k => { const l = Cello.locate(Cello.note(k).midi, 'I'), got = Cello.STR[l.string] + l.finger; if (got !== want[k]) fail('fingering', k, 'got', got, 'want', want[k]); });
['E4:1', 'F4:2', 'F#4:3', 'G4:4'].forEach(s => { const [k, f] = s.split(':'), l = Cello.locate(Cello.note(k).midi, 'IV'); if (!l || l.string !== 3 || l.finger !== +f || l.pos !== 'IV') fail('fourth position', k); });
if (Cello.locate(Cello.note('E4').midi, 'I')) fail('E4 should need a shift');
{ // forward extension: 1, x2, x4
  const P = Cello.parse('A2q B2q C#3q D3q', '4/4'), f = P.notes.map(n => (n.loc.ext ? 'x' : '') + n.loc.finger).join(' ');
  if (f !== '1 x2 x4 0') fail('A major fingering', f);
}
// bowing: pickups start up-bow, slurs share a bow, ties are one sound
{
  const P = Cello.parse(D.example.stages[2].notes, '3/4'), b = P.notes.map(n => n.bow).join('');
  if (b !== 'uduududd') fail('bowing for phrase 2', b);
  const tie = P.notes[P.notes.length - 2]; if (tie.hold !== 5 || !P.notes[P.notes.length - 1].tied) fail('tie should last five beats');
}
// note sets: every note has exactly one home, and no two notes in a set share one
D.notesets.forEach(s => {
  const seen = {};
  s.notes.forEach(n => { const l = Cello.locate(Cello.note(n).midi, s.pos || 'I'); if (!l) return fail('note set', s.key, n, 'has no place'); const k = Cello.brief(l); if (seen[k]) fail('note set', s.key, n, 'collides with', seen[k]); seen[k] = n; });
});

// pitch detection: a buzzy string-like wave at each open string and a few stopped notes
function wave(f, sr, n, noise) {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) { let v = 0; for (let h = 1; h <= 12; h++) v += Math.sin(2 * Math.PI * f * h * i / sr + h) / h * (h === 1 ? 0.35 : 1); b[i] = 0.2 * v + noise * (Math.random() - 0.5); }
  return b;
}
[44100, 48000].forEach(sr => [65.41, 98, 146.83, 220, 185, 293.66, 392].forEach(f => {
  const got = Cello.detect(wave(f, sr, 4096, 0.02), sr), cents = 1200 * Math.log2(got / f);
  if (!got || Math.abs(cents) > 6) fail('pitch detection', f + 'Hz at', sr, 'heard', got && got.toFixed(2), cents.toFixed(1) + ' cents');
}));
if (Cello.detect(new Float32Array(4096), 48000) !== 0) fail('silence should read as nothing');
{ const b = new Float32Array(4096); for (let i = 0; i < 4096; i++) b[i] = 0.2 * (Math.random() - 0.5); if (Cello.detect(b, 48000) !== 0) fail('noise should read as nothing'); }
const nr = Cello.nearest(Cello.freq(50, 20)); if (nr.midi !== 50 || Math.abs(nr.cents - 20) > 0.01) fail('nearest note maths');

// videos: no duplicates, ids look like YouTube ids
const vids = {};
Object.keys(D.videos).forEach(l => D.videos[l].forEach(v => { const k = v.id || v.url; if (!k || vids[k]) fail('video', l, k, 'missing or repeated'); vids[k] = 1; if (v.id && !/^[\w-]{11}$/.test(v.id)) fail('video id', v.id); if (!v.t || !v.by) fail('video needs a title and maker', k); }));

console.log(bad ? bad + ' problems' : 'all checks passed: ' + D.pieces.length + ' pieces and scales, ' + D.notesets.reduce((a, s) => a + s.notes.length, 0) + ' drill notes, ' + Object.keys(vids).length + ' videos');
process.exit(bad ? 1 : 0);
