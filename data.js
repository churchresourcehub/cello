/* Music and lesson data used by the page and by the checks in test.js.
   Note format: pitch + length (w whole, h half, q quarter, e eighth, s sixteenth, dot adds half),
   | is a barline, ( ) is a slur or tie, [IV] and [I] change position. */
(function (root) {
  'use strict';
  /* Amazing Grace is written once, phrase by phrase, and joined for the full tune. */
  var grace = [
    { stage: 'The five notes', notes: "D3q E3q G3q | A3q B3q D4q | B3q A3q G3q | E3q D3h",
      say: 'The whole tune uses only these five pitches plus the high D. Walk up and back down first: open D, first finger, fourth finger, then open A, first finger, fourth finger. No second or third finger anywhere.' },
    { stage: 'Amazing grace, how sweet the sound', notes: "D3q | G3h (B3e G3e) | B3h A3q | G3h E3q | D3h",
      say: 'The first note is a pickup, so it starts on an up-bow. After that every bar is a long down-bow and a short up-bow. Save bow on the long note and move faster and lighter on the short one. The two quick notes share one up-bow.' },
    { stage: 'That saved a wretch like me', notes: "D3q | G3h (B3e G3e) | B3h A3q | (D4h. | D4h)",
      say: 'The same opening, then a climb to the high D with the fourth finger on the A string. It is tied across the barline: one slow down-bow for five full beats. Check it against your open D string, which should ring along with it.' },
    { stage: 'I once was lost, but now am found', notes: "B3q | D4q. B3e D4e B3e | G3h D3q | E3q. G3e G3e E3e | D3h",
      say: 'The busy phrase. The dotted quarter lasts a beat and a half, so count "one, two-AND" and move on the "and". Keep the first finger down on B while the fourth reaches D, so it is still there when you come back.' },
    { stage: 'Was blind, but now I see', notes: "D3q | G3h (B3e G3e) | B3h A3q | (G3h. | G3h)",
      say: 'The opening one last time, settling on G. Let the last note fade by slowing the bow instead of stopping it.' }
  ];
  var D = {
    pieces: [
      /* Level 1: right hand only */
      { name: 'Four strings, plucked', level: 1, kind: 'study', key: 'C', time: '4/4', bpm: 72, pizz: true,
        notes: "A3q A3q A3q A3q | D3q D3q D3q D3q | G2q G2q G2q G2q | C2q C2q C2q C2q | C2h G2h | D3h A3h | D3h G2h | C2w",
        note: 'Pizzicato. Thumb anchored on the side of the fingerboard, pluck with the index finger and let each note ring.' },
      { name: 'Long bows', level: 1, kind: 'study', key: 'C', time: '4/4', bpm: 60,
        notes: "D3w | D3w | A3w | A3w | G2w | G2w | C2w | C2w",
        note: 'Four slow counts for each bow, frog to tip and back. Listen for one even sound with no bulge and no gap at the change.' },
      { name: 'Halves and quarters', level: 1, kind: 'study', key: 'C', time: '4/4', bpm: 66,
        notes: "D3h D3h | D3q D3q D3h | A3h A3h | A3q A3q A3h | D3q D3q A3q A3q | D3h A3h | D3q A3q D3q A3q | D3w",
        note: 'Half notes use the whole bow, quarter notes use half of it. Count out loud.' },
      { name: 'Rolling across the strings', level: 1, kind: 'study', key: 'C', time: '4/4', bpm: 66,
        notes: "C2q G2q D3q A3q | A3q D3q G2q C2q | C2h G2h | D3h A3h | A3q D3q G2q C2q | C2q G2q D3q A3q | A3h D3h | G2h C2h",
        note: 'The whole arm changes level for each string, like a door swinging on its hinge. Move to the new level just before the bow changes direction.' },
      /* Level 2: D and A strings */
      { name: 'D major scale', level: 2, kind: 'scale', key: 'D', time: '4/4', bpm: 66,
        notes: "D3q E3q F#3q G3q | A3q B3q C#4q D4q | D4q C#4q B3q A3q | G3q F#3q E3q D3q",
        note: 'Open, 1, 3, 4 on the D string, then the same on the A string. Play it against a D drone.' },
      { name: 'Hot Cross Buns', level: 2, kind: 'piece', key: 'D', time: '4/4', bpm: 76,
        notes: "F#3q E3q D3h | F#3q E3q D3h | D3e D3e D3e D3e E3e E3e E3e E3e | F#3q E3q D3h",
        note: 'Three notes on one string: third finger, first finger, open.' },
      { name: 'Mary Had a Little Lamb', level: 2, kind: 'piece', key: 'D', time: '4/4', bpm: 84,
        notes: "F#3q E3q D3q E3q | F#3q F#3q F#3h | E3q E3q E3h | F#3q A3q A3h | F#3q E3q D3q E3q | F#3q F#3q F#3q F#3q | E3q E3q F#3q E3q | D3w",
        note: 'Still one string, with one visit to the open A.' },
      { name: 'Twinkle, Twinkle, Little Star', level: 2, kind: 'piece', key: 'D', time: '4/4', bpm: 80,
        notes: "D3q D3q A3q A3q | B3q B3q A3h | G3q G3q F#3q F#3q | E3q E3q D3h | A3q A3q G3q G3q | F#3q F#3q E3h | A3q A3q G3q G3q | F#3q F#3q E3h | D3q D3q A3q A3q | B3q B3q A3h | G3q G3q F#3q F#3q | E3q E3q D3h",
        note: 'Both strings and the fourth finger. Every pair of notes is a down-bow and an up-bow.' },
      { name: 'Ode to Joy', level: 2, kind: 'piece', key: 'D', time: '4/4', bpm: 88,
        notes: "F#3q F#3q G3q A3q | A3q G3q F#3q E3q | D3q D3q E3q F#3q | F#3q. E3e E3h | F#3q F#3q G3q A3q | A3q G3q F#3q E3q | D3q D3q E3q F#3q | E3q. D3e D3h",
        note: 'Beethoven. The dotted note near the end of each line lasts a beat and a half.' },
      /* Level 3: all four strings */
      { name: 'G major scale', level: 3, kind: 'scale', key: 'G', time: '4/4', bpm: 66,
        notes: "G2q A2q B2q C3q | D3q E3q F#3q G3q | G3q F#3q E3q D3q | C3q B2q A2q G2q",
        note: 'The same finger pattern as D major, one string lower.' },
      { name: 'C major scale, two octaves', level: 3, kind: 'scale', key: 'C', time: '4/4', bpm: 66,
        notes: "C2q D2q E2q F2q | G2q A2q B2q C3q | D3q E3q F3q G3q | A3q B3q C4h | B3q A3q G3q F3q | E3q D3q C3q B2q | A2q G2q F2q E2q | D2q C2h.",
        note: 'All four strings without leaving first position. Third finger on the two low strings, second finger on the two high ones.' },
      { name: 'D major, slurred in twos', level: 3, kind: 'study', key: 'D', time: '4/4', bpm: 60,
        notes: "(D3q E3q) (F#3q G3q) | (A3q B3q) (C#4q D4q) | (D4q C#4q) (B3q A3q) | (G3q F#3q) (E3q D3q)",
        note: 'Two notes in every bow. Use half the bow for each note so the second one does not run out.' },
      { name: 'Frère Jacques', level: 3, kind: 'piece', key: 'G', time: '4/4', bpm: 88,
        notes: "G2q A2q B2q G2q | G2q A2q B2q G2q | B2q C3q D3h | B2q C3q D3h | D3e E3e D3e C3e B2q G2q | D3e E3e D3e C3e B2q G2q | G2q D2q G2h | G2q D2q G2h",
        note: 'Lives on the G string, with trips up to the D string and down to the C string.' },
      { name: 'Joy to the World (opening)', level: 3, kind: 'piece', key: 'D', time: '4/4', bpm: 72,
        notes: "D4q C#4e. B3s A3q. G3e | F#3q E3q D3h",
        note: 'The first line of the carol is a D major scale coming down. The rhythm is what makes it a tune.' },
      { name: 'Old Hundredth (Doxology)', level: 3, kind: 'piece', key: 'G', time: '4/4', bpm: 84,
        notes: "G3h | G3q F#3q E3q D3q | G3h A3h | B3h B3h | B3q B3q A3q G3q | C4h B3h | A3h G3h | A3q B3q A3q G3q | E3h F#3h | G3h D4h | B3q G3q A3q C4q | B3h A3h | G3h",
        note: '"Praise God, from whom all blessings flow." The high C is a second finger, close to the first.' },
      { name: 'Amazing Grace', level: 3, kind: 'piece', key: 'G', time: '3/4', bpm: 84,
        notes: grace.slice(1).map(function (g) { return g.notes; }).join(' '),
        note: 'Three beats in a bar, a tie and a dotted rhythm. The Play along screen takes it one phrase at a time.' },
      /* Level 4: extensions */
      { name: 'F major scale', level: 4, kind: 'scale', key: 'F', time: '4/4', bpm: 66,
        notes: "F2q G2q A2q Bb2q | C3q D3q E3q F3q | F3q E3q D3q C3q | Bb2q A2q G2q F2q",
        note: 'No extension yet: B flat is a plain second finger on the G string.' },
      { name: 'B flat major scale', level: 4, kind: 'scale', key: 'Bb', time: '4/4', bpm: 60,
        notes: "Bb2q C3q D3q Eb3q | F3q G3q A3q Bb3q | Bb3q A3q G3q F3q | Eb3q D3q C3q Bb2q",
        note: 'Backward extensions. E flat and the top B flat are first fingers reaching back toward the scroll.' },
      { name: 'A major scale', level: 4, kind: 'scale', key: 'A', time: '4/4', bpm: 60,
        notes: "A2q B2q C#3q D3q | E3q F#3q G#3q A3q | A3q G#3q F#3q E3q | D3q C#3q B2q A2q",
        note: 'Forward extensions. The hand opens between fingers 1 and 2, so the pattern is 1, 2, 4.' },
      { name: 'D major scale, two octaves', level: 4, kind: 'scale', key: 'D', time: '4/4', bpm: 60,
        notes: "D2q E2q F#2q G2q | A2q B2q C#3q D3q | E3q F#3q G3q A3q | B3q C#4q D4h | C#4q B3q A3q G3q | F#3q E3q D3q C#3q | B2q A2q G2q F#2q | E2q D2h.",
        note: 'Extended hand on the two low strings, closed hand on the two high ones.' },
      { name: 'Twinkle in B flat', level: 4, kind: 'study', key: 'Bb', time: '4/4', bpm: 76,
        notes: "Bb2q Bb2q F3q F3q | G3q G3q F3h | Eb3q Eb3q D3q D3q | C3q C3q Bb2h | F3q F3q Eb3q Eb3q | D3q D3q C3h | F3q F3q Eb3q Eb3q | D3q D3q C3h | Bb2q Bb2q F3q F3q | G3q G3q F3h | Eb3q Eb3q D3q D3q | C3q C3q Bb2h",
        note: 'A tune you already know, moved to a key that needs the backward reach for E flat.' },
      { name: 'Ode to Joy in A', level: 4, kind: 'study', key: 'A', time: '4/4', bpm: 80,
        notes: "C#3q C#3q D3q E3q | E3q D3q C#3q B2q | A2q A2q B2q C#3q | C#3q. B2e B2h | C#3q C#3q D3q E3q | E3q D3q C#3q B2q | A2q A2q B2q C#3q | B2q. A2e A2h",
        note: 'The same tune on the G string with the hand held open. C sharp is the stretched fourth finger.' },
      /* Level 5: shifting */
      { name: 'Up to fourth position', level: 5, kind: 'study', key: 'G', time: '4/4', bpm: 60,
        notes: "D4q [IV] E4q F#4q G4q | G4q F#4q E4q [I] D4q | [IV] E4h G4h | F#4q E4q [I] D4h",
        note: 'Fourth finger D, then the whole hand slides up until the first finger takes E. The thumb arrives at the curve of the neck.' },
      { name: 'G major scale, two octaves', level: 5, kind: 'scale', key: 'G', time: '4/4', bpm: 60,
        notes: "G2q A2q B2q C3q | D3q E3q F#3q G3q | A3q B3q C4q D4q | [IV] E4q F#4q G4h | F#4q E4q [I] D4q C4q | B3q A3q G3q F#3q | E3q D3q C3q B2q | A2q G2h.",
        note: 'First position up to D, one shift, and three notes in fourth position.' },
      { name: 'Joy to the World in G', level: 5, kind: 'piece', key: 'G', time: '4/4', bpm: 72,
        notes: "[IV] G4q F#4e. E4s [I] D4q. C4e | B3q A3q G3h",
        note: 'Start in fourth position and shift down in the middle of the scale.' },
      { name: 'Minuet in G (first eight bars)', level: 5, kind: 'piece', key: 'G', time: '3/4', bpm: 96,
        notes: "D4q G3e A3e B3e C4e | D4q G3q G3q | [IV] E4q [I] C4e D4e [IV] E4e F#4e | G4q [I] G3q G3q | C4q D4e C4e B3e A3e | B3q C4e B3e A3e G3e | F#3q G3e A3e B3e G3e | A3h.",
        note: 'Christian Petzold, from the Anna Magdalena Bach notebook. Bars 3 and 4 reach up into fourth position.' },
      /* Level 6 */
      { name: 'Bach: Prelude, Suite No. 1 (first four bars)', level: 6, kind: 'piece', key: 'G', time: '4/4', bpm: 50,
        notes: "G2s D3s B3s A3s B3s D3s B3s D3s G2s D3s B3s A3s B3s D3s B3s D3s | G2s E3s C4s B3s C4s E3s C4s E3s G2s E3s C4s B3s C4s E3s C4s E3s | G2s F#3s C4s B3s C4s F#3s C4s F#3s G2s F#3s C4s B3s C4s F#3s C4s F#3s | G2s G3s B3s A3s B3s G3s B3s G3s G2s G3s B3s A3s B3s G3s B3s F#3s",
        note: 'The most famous page in the cello repertoire begins in first position. Each half bar is one chord, rolled across three strings.' }
    ],
    /* Notes drilled on the Train screen. */
    notesets: [
      { key: 'open', name: 'Open strings', notes: ['C2', 'G2', 'D3', 'A3'] },
      { key: 'da', name: 'D and A strings', notes: ['D3', 'E3', 'F#3', 'G3', 'A3', 'B3', 'C#4', 'D4'] },
      { key: 'gc', name: 'C and G strings', notes: ['C2', 'D2', 'E2', 'F2', 'G2', 'A2', 'B2', 'C3'] },
      { key: 'two', name: 'Second finger', notes: ['Eb2', 'Bb2', 'F3', 'C4'] },
      { key: 'ext', name: 'Extensions', notes: ['Db2', 'F#2', 'Ab2', 'C#3', 'Eb3', 'G#3', 'Bb3', 'Eb4'] },
      { key: 'iv', name: 'Fourth position', pos: 'IV', notes: ['E4', 'F4', 'F#4', 'G4'] }
    ],
    example: { name: 'Amazing Grace', key: 'G', time: '3/4', bpm: 84, stages: grace },
    videos: {
      0: [
        { id: 'RuBzVmnQz68', t: 'WATCH THIS before you BUY or RENT a CELLO', by: 'Jonathan Humphries', why: 'What to look for in a first cello.' },
        { id: 'xT4zcY17WIY', t: 'Cello Anatomy 101: A Guide for Adult Learners on the Essential Parts of the Cello and Bow', by: 'Adult Cello', why: 'Every part you will hear named.' },
        { id: '3xk2eXK_meE', t: 'How to Hold the Cello | Posture, Endpin and Chair Setup for Beginners', by: 'Cellopedia', why: 'Chair, endpin height and how the cello rests on you.' },
        { id: '2O6KmnyCJTc', t: 'How to Tune a Cello Using Fine Tuners & Pegs', by: 'The Sydney String Centre', why: 'When to use fine tuners and when to use pegs.' },
        { url: 'https://www.adultcello.com/get-started', t: 'It\'s Never Too Late to Start Cello', by: 'Adult Cello', why: 'Starter resources from a teacher who began at 25.' }
      ],
      1: [
        { id: 'DdPltAu5VLI', t: 'Cello Posture for Frustrated Beginners', by: 'the cello online', why: 'Sitting relaxed and balanced.' },
        { id: 'qwpDygMg6b4', t: 'How To Play Pizzicato on your Cello - Open Strings', by: 'cello.unlocked', why: 'Plucking the four strings before the bow gets involved.' },
        { id: '3cstlSAvtdw', t: 'Quickstart: How to hold the cello bow | MULTIPLE POV!', by: 'Adult Cello', why: 'The bow hold from several camera angles. The main lesson for this level.' },
        { id: 'k1JfMq8ds_Q', t: 'How to Rosin Your Cello Bow', by: 'Adult Cello', why: 'How much rosin and how to put it on.' },
        { id: 'ev9U1gKXgds', t: 'How to PLAY with a BOW on CELLO - a Beginners Cello Lesson', by: 'Jonathan Humphries', why: 'First strokes on open strings with a straight bow.' }
      ],
      2: [
        { id: '1AYOboPxZEA', t: 'LEFT HAND Position Cello Lesson for Beginners', by: 'Jonathan Humphries', why: 'Hand and thumb shape before any notes.' },
        { id: 'JMNzXi6GDxE', t: 'First Position Tutorial for Cello', by: 'Sarah Joy', why: 'Where each finger goes.' },
        { id: 'Lf43MTN_gSo', t: 'Cello Instruction: D Major 1 octave scale', by: 'Learn2playCello (Kayson Brown)', why: 'The scale this level is built on.' },
        { id: '8yOq7J244l0', t: 'Intonation: How do I get my fingers to go to the right place?!', by: 'Adult Cello', why: 'Landing in tune as an adult beginner.' },
        { id: 'UuwpiXzCTj4', t: 'How To Improve Your Intonation With CELLO DRONES', by: 'The Tune Project', why: 'How to practise against a drone.' },
        { id: '1YqxliK0JPQ', t: 'How to Play TWINKLE TWINKLE LITTLE STAR on CELLO', by: 'Jonathan Humphries', why: 'The first real tune, note by note.' },
        { url: 'https://www.celloonline.com/fingeringchart.htm', t: 'Cello fingering chart', by: 'Cello Online', why: 'First position on every string.' }
      ],
      3: [
        { id: 'nFpu786R13E', t: 'Cello First Position | Notes on the G string', by: 'Cellomoji', why: '' },
        { id: 'exK-CkmBaPw', t: 'Cello First Position: Notes on the C String', by: 'Cellomoji', why: '' },
        { id: '5aSgA6P9UYo', t: 'C, G, and D Major Scales On the Cello', by: 'Sarah Joy', why: 'The scales for this level, played slowly.' },
        { id: 'hPmELtHwZto', t: 'Cello Basics 15: Separate Bows vs. Slurred Bowing', by: 'Ailbhe McDonagh', why: 'Several notes in one bow.' },
        { id: '9XUiGV7jTjs', t: 'How To Read Bass Clef (For Cello)', by: 'Sarah Joy', why: 'A second pass at reading, now with all four strings.' }
      ],
      4: [
        { id: 'uteEocFgvoM', t: 'Extending on the Cello', by: 'Sarah Joy', why: 'Backward and forward extensions explained.' },
        { id: 'MbigQmCTNXE', t: 'CELLO EXTENSIONS - 4 Tricks to Extend EASIER!', by: 'Carolyn Hagler, Cello Discovery', why: 'Opening the hand without strain.' },
        { id: 'KeWbk-JsnBc', t: 'F, Bb, and Eb Major Scales', by: 'Sarah Joy', why: 'Flat keys that put the backward reach to work.' },
        { id: 'ks_6O97xS5g', t: 'Cello Basics 19: Bow Distribution', by: 'Ailbhe McDonagh', why: 'Planning how much bow each note gets.' },
        { id: 'v46sLk58FDc', t: 'Cello Instruction - Staccato Bowing Technique', by: 'Palm Beach Symphony', why: 'Short, separated strokes.' },
        { url: 'https://www.celloprofessor.com/', t: 'Cello pedagogy and technique articles', by: 'CelloProfessor.com', why: 'Written explanations of extensions, shifting and the bow arm.' }
      ],
      5: [
        { id: 'CQbdWh9eqSs', t: 'How to Play 4TH position on CELLO', by: 'Jonathan Humphries', why: 'Finding fourth position and its landmark.' },
        { id: 'Si8gFCz0yRc', t: '5 Steps to Make Perfect Shifts on Cello', by: 'Cellopedia', why: 'A method and exercises for clean shifts.' },
        { id: 'QtcWXwdfW3w', t: '2nd and 3rd Positions For Cello', by: 'Sarah Joy', why: 'The positions in between.' },
        { id: 'SwEiNiPJKSs', t: 'Introduction to Vibrato', by: 'Abigail McHugh-Grifa', why: 'The first vibrato motions.' },
        { url: 'https://newhorizonsmusic.org/Find_a_Group', t: 'Find a group', by: 'New Horizons International Music Association', why: 'Bands and orchestras for adults who started late.' }
      ],
      6: [
        { id: 'frTPqCfioJY', t: 'Learn Cello Vibrato in 4 steps', by: 'Adult Cello', why: '' },
        { id: '0Ud4tLMMp7k', t: 'Tenor Clef on the Cello - how to read it', by: 'Cello Refinery with Diane Chaplin', why: '' },
        { id: 'ZSTHHQqHM4o', t: 'Cello Thumb Position Intro & Tips', by: 'The Cello Doll', why: '' },
        { id: 'RxXWEFKjdSw', t: 'How to Play Bach Cello Suite No. 1 Prelude', by: 'Wendy Law', why: 'How to practise the string crossings.' },
        { id: '1prweT95Mo0', t: 'Bach: Cello Suite No. 1 in G Major, Prélude (Official Video)', by: 'Yo-Yo Ma', why: 'Where this is heading.' },
        { id: '3qrKjywjo7Q', t: 'The Swan (Saint-Saëns)', by: 'Yo-Yo Ma and Kathryn Stott', why: 'What a singing tone and vibrato sound like.' },
        { url: 'https://imslp.org/wiki/6_Cello_Suites,_BWV_1007-1012_(Bach,_Johann_Sebastian)', t: 'Bach: the six cello suites, free sheet music', by: 'IMSLP', why: '' }
      ]
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.DATA = D;
})(this);
