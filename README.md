# Cello Course

A seven-level cello course for an adult beginner: from setting up the instrument to shifting, vibrato and the opening of the first Bach suite. Built on the same pattern as the speedcubing course.

Static site, no build step. Open `index.html` or serve the folder.

- `index.html` — screens, lesson text and styles
- `cello.js` — music engine: note maths, fingering, bass-clef notation, fingerboard and cello drawings, pitch detection
- `data.js` — scales, studies and tunes, the play-along, drill note sets and the video list
- `app.js` — router, player, tuner, drones, metronome, quizzes, trainer and practice log
- `test.js` — `node test.js` checks every piece (bar lengths, key, fingering, drawing), the note sets and the pitch detector

Music is written as text in `data.js`: `D3q` is a quarter-note D, `|` a barline, `( )` a slur or tie, `[IV]` and `[I]` change position. Run the tests after touching it.

Progress is saved in the browser's local storage, per device. The tuner needs HTTPS (or localhost) for microphone access.
