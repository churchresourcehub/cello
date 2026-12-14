/* Music engine for the cello course: note maths, fingering, bass-clef notation,
   fingerboard and cello drawings, and pitch detection. No dependencies. */
(function (root) {
  'use strict';
  var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, STEPS = 'CDEFGAB';
  var OPEN = [36, 43, 50, 57], STR = ['C', 'G', 'D', 'A'];
  var DUR = { w: 4, 'h.': 3, h: 2, 'q.': 1.5, q: 1, 'e.': 0.75, e: 0.5, s: 0.25 };
  var KEYS = { C: 0, G: 1, D: 2, A: 3, E: 4, F: -1, Bb: -2, Eb: -3 };
  var ORD = ['open', '1st finger', '2nd finger', '3rd finger', '4th finger'];
  var NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

  function note(name) {
    var m = /^([A-G])(#|b)?(\d)$/.exec(name); if (!m) return null;
    var alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, oct = +m[3];
    return { name: name, letter: m[1], alter: alter, oct: oct, midi: 12 * (oct + 1) + SEMI[m[1]] + alter };
  }
  function pretty(name) { return name.replace(/^([A-G])#/, '$1♯').replace(/^([A-G])b/, '$1♭').replace(/\d$/, ''); }
  function nameOf(midi) { return NAMES[midi % 12] + (Math.floor(midi / 12) - 1); }
  function freq(midi, cents) { return 440 * Math.pow(2, (midi - 69 + (cents || 0) / 100) / 12); }
  function nearest(f) { var m = 69 + 12 * Math.log(f / 440) / Math.LN2, r = Math.round(m); return { midi: r, cents: (m - r) * 100 }; }

  /* Where a pitch lies on the cello. First position unless the music says fourth.
     off = semitones above the open string. */
  function locate(midi, pos) {
    var s, off;
    if (pos === 'IV') for (s = 3; s >= 0; s--) { off = midi - OPEN[s]; if (off >= 7 && off <= 10) return { string: s, off: off, finger: off - 6, ext: 0, pos: 'IV' }; }
    for (s = 3; s >= 0; s--) if (midi >= OPEN[s]) break;
    if (s < 0) return null;
    off = midi - OPEN[s];
    if (off > 6) return null;
    return { string: s, off: off, finger: [0, 1, 1, 2, 3, 4, 4][off], ext: off === 1 ? -1 : off === 6 ? 1 : 0, pos: 'I' };
  }
  function describe(l) {
    if (!l) return '';
    if (l.finger === 0) return 'Open ' + STR[l.string] + ' string';
    return STR[l.string] + ' string, ' + ORD[l.finger] + (l.ext < 0 ? ', reaching back' : l.ext > 0 ? ', stretched forward' : '') + (l.pos === 'IV' ? ', fourth position' : '');
  }
  function brief(l) {
    if (!l) return '';
    if (l.finger === 0) return STR[l.string] + ' string, open';
    return STR[l.string] + ' string, ' + (l.ext < 0 ? 'low ' : l.ext > 0 ? 'high ' : '') + l.finger + (l.pos === 'IV' ? ' (4th pos.)' : '');
  }

  /* "D3q E3q | (F#3h G3h)" -> notes with timing, fingering and bowing. */
  function parse(src, time) {
    var beats = +(time || '4/4').split('/')[0], notes = [], bars = [], t = 0, bar = 0, pos = 'I', force = null, slur = 0, sid = 0;
    src.trim().split(/\s+/).forEach(function (tok) {
      if (tok === '|') { bars.push(t); t = 0; bar++; return; }
      var p = /^\[(I|IV)\]$/.exec(tok); if (p) { pos = p[1]; return; }
      if (tok === '!d' || tok === '!u') { force = tok.charAt(1); return; }
      var m = /^(\()?(r|[A-G][#b]?\d)(w|h\.|h|q\.|q|e\.|e|s)(\))?$/.exec(tok);
      if (!m) throw new Error('Bad token "' + tok + '"');
      var n = m[2] === 'r' ? { rest: true } : note(m[2]);
      n.i = notes.length; n.dur = DUR[m[3]]; n.code = m[3]; n.bar = bar; n.at = t; t += n.dur;
      if (!n.rest) {
        n.loc = locate(n.midi, pos); n.force = force; force = null;
        if (m[1]) slur = ++sid;
        n.slur = slur;
        if (m[4]) slur = 0;
      }
      notes.push(n);
    });
    if (t > 0) bars.push(t);
    var pickup = bars.length > 1 && bars[0] < beats - 0.001, dir = pickup ? 'u' : 'd', first = true, last = null;
    notes.forEach(function (n) {
      if (n.rest) return;
      if (n.slur && last && last.slur === n.slur) { n.bow = last.bow; n.newBow = false; n.tied = last.midi === n.midi; }
      else { if (n.force) dir = n.force; else if (!first) dir = dir === 'd' ? 'u' : 'd'; n.bow = dir; n.newBow = true; }
      first = false; last = n;
    });
    notes.forEach(function (n, k) {
      if (n.rest) return;
      var j; n.hold = n.dur; n.bowBeats = n.dur; n.inBow = 1;
      for (j = k + 1; j < notes.length && notes[j].tied; j++) n.hold += notes[j].dur;
      for (j = k + 1; j < notes.length && !notes[j].rest && !notes[j].newBow; j++) { n.bowBeats += notes[j].dur; n.inBow++; }
    });
    /* A forward extension moves fingers 2, 3 and 4 together, so the note a
       whole step below the stretched 4th finger is taken by the 2nd. */
    var run = [];
    function flush() {
      if (run.some(function (n) { return n.loc.off === 6; })) run.forEach(function (n) { if (n.loc.off === 4 && n.loc.pos === 'I') { n.loc.finger = 2; n.loc.ext = 1; } });
      run = [];
    }
    notes.forEach(function (n) { if (n.rest || !n.loc) return; if (run.length && run[0].loc.string !== n.loc.string) flush(); run.push(n); });
    flush();
    return { notes: notes, bars: bars, beats: beats, pickup: pickup };
  }
  function parsed(piece) { return piece.parsed || (piece.parsed = parse(piece.notes, piece.time)); }

  /* ---------- bass-clef notation ---------- */
  var KS_SHARP = { F: 10, C: 25, G: 5, D: 20, A: 35, E: 15, B: 30 }, KS_FLAT = { B: 30, E: 15, A: 35, D: 20, G: 40, C: 25, F: 45 };
  function yOf(n) { return (26 - (STEPS.indexOf(n.letter) + 7 * n.oct)) * 5; }
  function r1(v) { return Math.round(v * 10) / 10; }

  function staff(piece, o) {
    o = o || {};
    var P = parsed(piece), W = o.mini ? 1e9 : (o.width || 640), ks = KEYS[piece.key || 'C'] || 0, nk = Math.abs(ks);
    var sig = (piece.time || '4/4').split('/'), order = (ks > 0 ? 'FCGDAEB' : 'BEADGCF').slice(0, nk).split(''), keyAlt = {};
    order.forEach(function (l) { keyAlt[l] = ks > 0 ? 1 : -1; });
    var bars = [], hasPos = P.notes.some(function (n) { return n.loc && n.loc.pos !== 'I'; });
    P.notes.forEach(function (n) { if (o.maxBars && n.bar >= o.maxBars) return; (bars[n.bar] = bars[n.bar] || []).push(n); });
    var whole = !o.maxBars || P.bars.length <= o.maxBars;
    bars.forEach(function (b) {
      var st = {};
      b.forEach(function (n) {
        if (n.rest) return;
        var k = n.letter + n.oct, cur = k in st ? st[k] : (keyAlt[n.letter] || 0);
        n.acc = n.alter !== cur ? (n.alter === 1 ? '♯' : n.alter === -1 ? '♭' : '♮') : ''; st[k] = n.alter;
        n.cw = 18 + 10 * Math.log(n.dur / 0.25) / Math.LN2 + (n.acc ? 9 : 0) + (n.code.indexOf('.') > 0 ? 3 : 0);
      });
      b.forEach(function (n) { if (n.rest) n.cw = 18 + 10 * Math.log(n.dur / 0.25) / Math.LN2; });
    });
    var meas = bars.map(function (b) { var w = 12; b.forEach(function (n) { w += n.cw; }); return { notes: b, w: w }; });
    var keyW = nk ? nk * 9 + 5 : 0, pre0 = 44 + keyW + (o.noTime ? 4 : 24), preN = 44 + keyW + 4, systems = [], cur = null;
    meas.forEach(function (m) {
      if (!cur || cur.w + m.w > W - 3) { cur = { meas: [], pre: systems.length ? preN : pre0 }; cur.w = cur.pre; systems.push(cur); }
      cur.meas.push(m); cur.w += m.w;
    });
    var lastPos = 'I', lastLoc = null;

    return systems.map(function (S, si) {
      var lastSys = si === systems.length - 1, sum = S.w - S.pre, f = o.mini ? 1 : (W - 3 - S.pre) / sum;
      if (lastSys && f > 1.3) f = 1.3;
      f = Math.max(0.72, Math.min(f, 2));
      var width = o.mini ? S.w + 3 : Math.max(W, S.pre + sum * f + 3);
      var g = [], top = -6, bot = 46, x = S.pre, all = [], barX = [];
      S.meas.forEach(function (m) {
        x += 7 * f;
        m.notes.forEach(function (n) {
          n.x = x + (n.acc ? 9 : 0) + 8; x += n.cw * f;
          if (!n.rest) { n.y = yOf(n); n.up = n.y > 20; n.beam = 0; }
          all.push(n);
        });
        x += 5 * f; barX.push(x);
      });
      /* beams: quavers and semiquavers that share a beat */
      var groups = [], grp = null;
      all.forEach(function (n) {
        var key = n.rest || n.dur > 0.75 ? null : n.bar + ':' + Math.floor(n.at + 0.001);
        if (key && grp && grp.key === key) grp.list.push(n); else { grp = key ? { key: key, list: [n] } : null; if (grp) groups.push(grp); }
      });
      groups = groups.filter(function (gp) { return gp.list.length > 1; });
      groups.forEach(function (gp) {
        var avg = gp.list.reduce(function (a, n) { return a + n.y; }, 0) / gp.list.length, up = avg > 20;
        var by = up ? Math.min.apply(null, gp.list.map(function (n) { return n.y; })) - 27 : Math.max.apply(null, gp.list.map(function (n) { return n.y; })) + 27;
        gp.list.forEach(function (n) { n.up = up; n.beam = 1; n.stemY = by; });
        gp.up = up; gp.y = by;
      });
      all.forEach(function (n) {
        if (n.rest) return;
        if (!n.beam) n.stemY = n.y + (n.up ? -29 : 29);
        top = Math.min(top, n.y - 7, n.dur < 4 && n.up ? n.stemY - 2 : 0); bot = Math.max(bot, n.y + 7, n.dur < 4 && !n.up ? n.stemY + 2 : 0);
      });
      /* slurs and ties */
      var arcs = [];
      all.forEach(function (n, k) {
        if (n.rest || !n.slur) return;
        var prev = all[k - 1], next = all[k + 1], pp = P.notes[n.i - 1], nn = P.notes[n.i + 1];
        var startsHere = !(prev && prev.slur === n.slur);
        if (startsHere) {
          var j = k; while (all[j + 1] && all[j + 1].slur === n.slur) j++;
          var a = n, b = all[j], below = a.up, d = below ? 9 : -9;
          var x1 = a.x, x2 = b.x, y1 = a.y + d, y2 = b.y + d;
          if (pp && pp.slur === n.slur) { x1 = a.x - 22; }
          if (j === k && nn && nn.slur === n.slur) { x2 = a.x + 24; }
          if (j === k && !(pp && pp.slur === n.slur) && !(nn && nn.slur === n.slur)) return;
          if (j > k && all[j].i < P.notes.length - 1 && P.notes[all[j].i + 1].slur === n.slur) x2 = b.x + 20;
          var cy = below ? Math.max(y1, y2) + 11 : Math.min(y1, y2) - 11;
          arcs.push('<path d="M' + r1(x1) + ' ' + y1 + ' Q' + r1((x1 + x2) / 2) + ' ' + cy + ' ' + r1(x2) + ' ' + y2 + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>');
          top = Math.min(top, cy - 2); bot = Math.max(bot, cy + 2);
        }
        void next;
      });
      var fy = Math.min(-9, top - 4), by2 = fy - (o.fingers ? 13 : 2), ry = by2 - (o.bows ? 13 : 0);
      var rowTop = hasPos && o.fingers ? ry - 10 : o.bows ? by2 - 9 : o.fingers ? fy - 10 : top - 2;
      top = Math.min(top - 2, rowTop);

      /* furniture */
      for (var l = 0; l <= 40; l += 10) g.push('<line x1="0" x2="' + r1(width) + '" y1="' + l + '" y2="' + l + '" stroke="currentColor" stroke-width="1" opacity="0.55"/>');
      g.push('<path d="M9 10 C9 3 14 -1 19 -1 C26 -1 30 4 30 11 C30 22 20 31 7 37" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="10.5" cy="10" r="3.6"/><circle cx="35.5" cy="5" r="1.9"/><circle cx="35.5" cy="15" r="1.9"/>');
      order.forEach(function (l, k) {
        var y = (ks > 0 ? KS_SHARP : KS_FLAT)[l];
        g.push('<text x="' + (46 + k * 9) + '" y="' + (y + (ks > 0 ? 5 : 4)) + '" font-size="' + (ks > 0 ? 15 : 17) + '" text-anchor="middle">' + (ks > 0 ? '♯' : '♭') + '</text>');
      });
      if (si === 0 && !o.noTime) g.push('<text x="' + (44 + keyW + 10) + '" y="19" font-size="23" font-weight="700" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif">' + sig[0] + '</text><text x="' + (44 + keyW + 10) + '" y="39" font-size="23" font-weight="700" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif">' + sig[1] + '</text>');
      barX.forEach(function (bx, k) {
        if (o.noTime) return;
        var end = lastSys && k === barX.length - 1 && whole;
        if (end) g.push('<line x1="' + r1(width - 6) + '" x2="' + r1(width - 6) + '" y1="0" y2="40" stroke="currentColor" stroke-width="1.2"/><line x1="' + r1(width - 1.6) + '" x2="' + r1(width - 1.6) + '" y1="0" y2="40" stroke="currentColor" stroke-width="3.2"/>');
        else if (!o.mini || k < barX.length - 1) g.push('<line x1="' + r1(Math.min(bx, width - 0.6)) + '" x2="' + r1(Math.min(bx, width - 0.6)) + '" y1="0" y2="40" stroke="currentColor" stroke-width="1.1" opacity="0.8"/>');
      });

      /* notes */
      var barSeen = {};
      all.forEach(function (n) {
        var h = '', X = r1(n.x);
        if (n.rest) {
          if (n.dur >= 4) h = '<rect x="' + r1(n.x - 6) + '" y="10" width="12" height="5"/>';
          else if (n.dur >= 2) h = '<rect x="' + r1(n.x - 6) + '" y="15" width="12" height="5"/>';
          else if (n.dur >= 1) h = '<path d="M' + r1(n.x - 3) + ' 9 l6 7 l-5 6 l5 7 c-5 -2 -8 1 -4 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
          else h = '<circle cx="' + r1(n.x - 2) + '" cy="17" r="2.2"/><path d="M' + r1(n.x - 2) + ' 17 q4 1 6 -2 l-4 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
          g.push('<g class="n" data-i="' + n.i + '">' + h + '</g>'); return;
        }
        var y = n.y, ly;
        for (ly = 50; ly <= y; ly += 10) h += '<line x1="' + r1(n.x - 10) + '" x2="' + r1(n.x + 10) + '" y1="' + ly + '" y2="' + ly + '" stroke="currentColor" stroke-width="1.2"/>';
        for (ly = -10; ly >= y; ly -= 10) h += '<line x1="' + r1(n.x - 10) + '" x2="' + r1(n.x + 10) + '" y1="' + ly + '" y2="' + ly + '" stroke="currentColor" stroke-width="1.2"/>';
        if (n.dur >= 4) h += '<ellipse cx="' + X + '" cy="' + y + '" rx="6.4" ry="4" fill="none" stroke="currentColor" stroke-width="2.1"/>';
        else if (n.dur >= 2) h += '<ellipse cx="' + X + '" cy="' + y + '" rx="5.3" ry="3.5" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(-22 ' + X + ' ' + y + ')"/>';
        else h += '<ellipse cx="' + X + '" cy="' + y + '" rx="5.9" ry="4.2" transform="rotate(-22 ' + X + ' ' + y + ')"/>';
        if (n.dur < 4) {
          var sx = r1(n.x + (n.up ? 5.3 : -5.3)), sy = n.stemY;
          h += '<line x1="' + sx + '" x2="' + sx + '" y1="' + (y + (n.up ? -1.5 : 1.5)) + '" y2="' + sy + '" stroke="currentColor" stroke-width="1.3"/>';
          if (!n.beam && n.dur < 1) {
            var fl = function (o2) { return '<path d="M' + sx + ' ' + (sy + o2) + (n.up ? ' c0.5 7 8 9 6.5 19' : ' c0.5 -7 8 -9 6.5 -19') + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'; };
            h += fl(0); if (n.dur < 0.5) h += fl(n.up ? 6 : -6);
          }
        }
        if (n.code.indexOf('.') > 0) h += '<circle cx="' + r1(n.x + 10.5) + '" cy="' + (y % 10 === 0 ? y - 5 : y) + '" r="1.7"/>';
        if (n.acc) h += '<text x="' + r1(n.x - 14.5) + '" y="' + (y + (n.acc === '♭' ? 4 : 5)) + '" font-size="' + (n.acc === '♭' ? 17 : 15) + '" text-anchor="middle">' + n.acc + '</text>';
        if (o.fingers && n.loc && !(lastLoc && lastLoc.string === n.loc.string && lastLoc.off === n.loc.off && lastLoc.pos === n.loc.pos))
          h += '<text x="' + X + '" y="' + fy + '" font-size="10.5" font-weight="600" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace">' + (n.loc.ext ? 'x' : '') + n.loc.finger + '</text>';
        if (o.fingers && hasPos && n.loc && n.loc.pos !== lastPos) h += '<text x="' + X + '" y="' + ry + '" font-size="10.5" font-weight="700" text-anchor="middle" font-family="Georgia, serif">' + n.loc.pos + '</text>';
        if (n.loc) { lastLoc = n.loc; lastPos = n.loc.pos; }
        if (o.bows && n.newBow && (!barSeen[n.bar] || n.force)) {
          h += n.bow === 'd' ? '<path d="M' + r1(n.x - 4) + ' ' + (by2 + 4) + ' v-8 h8 v8" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="' + r1(n.x - 4.7) + '" x2="' + r1(n.x + 4.7) + '" y1="' + (by2 - 3.4) + '" y2="' + (by2 - 3.4) + '" stroke="currentColor" stroke-width="2.6"/>'
            : '<path d="M' + r1(n.x - 4) + ' ' + (by2 - 4) + ' l4 8 l4 -8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>';
        }
        barSeen[n.bar] = 1;
        g.push('<g class="n" data-i="' + n.i + '">' + h + '</g>');
      });
      groups.forEach(function (gp) {
        var a = gp.list[0], b = gp.list[gp.list.length - 1], off = gp.up ? 5.3 : -5.3, t = gp.up ? 4.6 : -4.6, k;
        g.push('<rect x="' + r1(a.x + off - 0.6) + '" y="' + Math.min(gp.y, gp.y + t) + '" width="' + r1(b.x - a.x + 1.2) + '" height="4.6"/>');
        for (k = 0; k < gp.list.length; k++) {
          var n = gp.list[k]; if (n.dur > 0.25) continue;
          var nx = gp.list[k + 1], pv = gp.list[k - 1], y2 = gp.y + (gp.up ? 7 : -7);
          if (nx && nx.dur <= 0.25) g.push('<rect x="' + r1(n.x + off - 0.6) + '" y="' + Math.min(y2, y2 + t) + '" width="' + r1(nx.x - n.x + 1.2) + '" height="4.6"/>');
          else if (!(pv && pv.dur <= 0.25)) g.push('<rect x="' + r1(n.x + off - (pv ? 8 : 0)) + '" y="' + Math.min(y2, y2 + t) + '" width="8" height="4.6"/>');
        }
      });
      g.push(arcs.join(''));
      top = Math.floor(top) - 2; bot = Math.ceil(bot) + 3;
      if (o.box) { top = o.box[0]; bot = o.box[1]; }
      return {
        from: all.length ? all[0].i : 0, to: all.length ? all[all.length - 1].i : 0, width: width, height: bot - top,
        svg: '<svg class="staff" viewBox="0 ' + top + ' ' + r1(width) + ' ' + (bot - top) + '"' + (o.mini ? ' style="max-width:' + Math.round(width) + 'px"' : '') + ' width="100%" role="img" aria-label="' + (piece.name || 'Music').replace(/"/g, '') + ', written in bass clef" fill="currentColor">' + g.join('') + '</svg>'
      };
    });
  }

  /* ---------- fingerboard ---------- */
  function yN(n) { return 30 + 420 * (1 - Math.pow(2, -n / 12)); }
  function sx(s, y) { var a = 38 + s * 28, b = 30 + s * 33.4; return a + (b - a) * (y - 30) / 236; }
  function board(marks, o) {
    o = o || {};
    var pos = o.pos || 'I', base = pos === 'IV' ? 7 : 2, g = [], k, y, sw = [3.4, 2.7, 2, 1.4];
    g.push('<path d="M24 30 L136 30 L148 266 L12 266 Z" style="fill:var(--fb,#26211e)"/><rect x="24" y="25.5" width="112" height="5" rx="1" fill="#e9dfc8" stroke="#8a8172" stroke-width="0.6"/>');
    if (o.guides !== false) for (k = 0; k < 4; k++) {
      y = r1(yN(base + k));
      g.push('<line x1="' + r1(24 - 12 * (y - 30) / 236 + 3) + '" x2="' + r1(136 + 12 * (y - 30) / 236 - 3) + '" y1="' + y + '" y2="' + y + '" stroke="#fff" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="2 3"/>' +
        '<text x="5" y="' + (y + 3.5) + '" font-size="10" text-anchor="middle" style="fill:var(--muted,#777)" font-family="ui-monospace, Menlo, monospace">' + (k + 1) + '</text>');
    }
    for (k = 0; k < 4; k++) g.push('<line x1="' + r1(sx(k, 8)) + '" x2="' + r1(sx(k, 266)) + '" y1="8" y2="266" stroke="#d8d2c6" stroke-width="' + sw[k] + '" stroke-linecap="round" opacity="' + (o.string == null || o.string === k ? 1 : 0.4) + '"/>');
    (marks || []).forEach(function (m) {
      var open = m.off === 0, cy = open ? 15 : yN(m.off), cx = sx(m.string, cy), lab = m.label == null ? '' : String(m.label);
      if (open) g.push('<circle cx="' + r1(cx) + '" cy="15" r="8.5" style="fill:var(--surface,#fff);stroke:var(--' + (m.ghost ? 'muted,#888' : 'accent,#a33') + ')" stroke-width="2.4"/><text x="' + r1(cx) + '" y="18.8" font-size="10.5" font-weight="700" text-anchor="middle" style="fill:var(--ink,#111)" font-family="ui-monospace, Menlo, monospace">' + lab + '</text>');
      else g.push('<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + (lab.length > 1 ? 10.5 : 9.5) + '"' + (m.ghost ? ' fill="#efe7d6"' : ' style="fill:var(--accent,#a33)"') + '/><text x="' + r1(cx) + '" y="' + r1(cy + 3.8) + '" font-size="' + (lab.length > 1 ? 9 : 10.5) + '" font-weight="700" text-anchor="middle"' + (m.ghost ? ' fill="#26211e"' : ' style="fill:var(--accent-ink,#fff)"') + ' font-family="ui-monospace, Menlo, monospace">' + lab + '</text>');
    });
    for (k = 0; k < 4; k++) g.push('<text x="' + r1(sx(k, 266)) + '" y="283" font-size="11.5" font-weight="700" text-anchor="middle" style="fill:var(--muted,#777)" font-family="ui-monospace, Menlo, monospace">' + STR[k] + '</text>');
    if (pos === 'IV') g.push('<text x="154" y="' + r1(yN(7) + 4) + '" font-size="10" font-weight="700" text-anchor="middle" style="fill:var(--muted,#777)" font-family="Georgia, serif">IV</text>');
    return '<svg class="fboard" viewBox="-2 0 164 290" width="' + (o.size || 150) + '" role="img" aria-label="' + (o.label || 'Cello fingerboard') + '">' + g.join('') + '</svg>';
  }
  /* A tap at viewBox point (x, y) -> string and semitone. */
  function boardHit(x, y) {
    var off = y <= 32 ? 0 : Math.round(-12 * Math.log(1 - Math.min(0.5, (y - 30) / 420)) / Math.LN2), best = 0, k;
    off = Math.max(0, Math.min(12, off));
    for (k = 1; k < 4; k++) if (Math.abs(sx(k, Math.max(8, y)) - x) < Math.abs(sx(best, Math.max(8, y)) - x)) best = k;
    return { string: best, off: off, midi: OPEN[best] + off };
  }

  /* ---------- a drawing of the instrument ---------- */
  function picture(size, labels) {
    var wood = '#b4602c', dark = '#26211e', g = [];
    g.push('<line x1="100" y1="420" x2="100" y2="470" stroke="#8d9299" stroke-width="3" stroke-linecap="round"/>');
    g.push('<path d="M100 168 C130 160 158 175 160 205 C162 228 146 236 144 250 C134 262 134 290 146 302 C150 312 176 322 178 360 C180 400 140 422 100 422 C60 422 20 400 22 360 C24 322 50 312 54 302 C66 290 66 262 56 250 C54 236 38 228 40 205 C42 175 70 160 100 168 Z" fill="' + wood + '" stroke="#7a3b16" stroke-width="2.5" stroke-linejoin="round"/>');
    g.push('<path d="M100 176 C127 169 151 182 152 206 C153 226 139 234 137 250 C127 264 127 288 139 302 C144 314 168 326 170 360 C171 394 136 414 100 414 C64 414 29 394 30 360 C32 326 56 314 61 302 C73 288 73 264 63 250 C61 234 47 226 48 206 C49 182 73 169 100 176 Z" fill="none" stroke="#d98a4f" stroke-width="1" opacity="0.55"/>');
    g.push('<path d="M130 266 C123 279 136 296 129 310 M70 266 C77 279 64 296 71 310" fill="none" stroke="#3a1c0b" stroke-width="2.6" stroke-linecap="round"/><circle cx="131.5" cy="264" r="2.4" fill="#3a1c0b"/><circle cx="127.5" cy="312" r="2.8" fill="#3a1c0b"/><circle cx="68.5" cy="264" r="2.4" fill="#3a1c0b"/><circle cx="72.5" cy="312" r="2.8" fill="#3a1c0b"/>');
    g.push('<circle cx="100" cy="19" r="11" fill="' + wood + '" stroke="#7a3b16" stroke-width="2"/><circle cx="100" cy="19" r="4.5" fill="none" stroke="#7a3b16" stroke-width="1.6"/>');
    g.push('<rect x="80" y="33" width="14" height="5" rx="2" fill="' + dark + '"/><rect x="80" y="48" width="14" height="5" rx="2" fill="' + dark + '"/><rect x="106" y="40" width="14" height="5" rx="2" fill="' + dark + '"/><rect x="106" y="55" width="14" height="5" rx="2" fill="' + dark + '"/>');
    g.push('<path d="M93 28 H107 L108 64 H92 Z" fill="' + wood + '" stroke="#7a3b16" stroke-width="1.5"/>');
    g.push('<path d="M93 62 H107 L112 262 H88 Z" fill="' + dark + '"/>');
    g.push('<path d="M90 330 H110 L106 398 H94 Z" fill="' + dark + '"/><line x1="100" y1="398" x2="100" y2="421" stroke="' + dark + '" stroke-width="2"/><circle cx="100" cy="421" r="4" fill="' + dark + '"/>');
    [[95.2, 88, 92.5], [98.4, 96, 97.5], [101.6, 104, 102.5], [104.8, 112, 107.5]].forEach(function (s, k) {
      g.push('<path d="M' + s[0] + ' 62 L' + s[1] + ' 299 L' + s[2] + ' 332" fill="none" stroke="#e6e1d6" stroke-width="' + (1.5 - k * 0.25) + '"/><circle cx="' + s[2] + '" cy="336" r="2" fill="#c9ccd1"/>');
    });
    g.push('<path d="M83 303 Q100 291 117 303 L115 297 Q100 287 85 297 Z" fill="#ead7ad" stroke="#9c8656" stroke-width="0.8"/>');
    if (labels) {
      [['Scroll', 19, 112], ['Pegs', 46, 121], ['Neck and fingerboard', 120, 110], ['Strings: C G D A', 215, 112], ['F-hole', 280, 133], ['Bridge', 298, 118], ['Fine tuners', 336, 110], ['Tailpiece', 372, 108], ['Endpin', 452, 104]].forEach(function (l) {
        g.push('<line x1="' + l[2] + '" y1="' + l[1] + '" x2="204" y2="' + l[1] + '" stroke="currentColor" stroke-width="1" opacity="0.45"/><text x="210" y="' + (l[1] + 4.5) + '" font-size="14" fill="currentColor">' + l[0] + '</text>');
      });
    }
    return '<svg class="cello-pic" viewBox="' + (labels ? '10 0 350 480' : '10 0 180 480') + '" width="' + size + '" role="img" aria-label="A cello' + (labels ? ' with its parts labelled' : '') + '">' + g.join('') + '</svg>';
  }

  /* ---------- pitch detection (YIN) ---------- */
  function detect(buf, sr) {
    var n = buf.length, half = n >> 1, tMin = Math.floor(sr / 1100), tMax = Math.min(half - 2, Math.ceil(sr / 58)), i, t, e = 0;
    for (i = 0; i < n; i++) e += buf[i] * buf[i];
    if (Math.sqrt(e / n) < 0.006) return 0;
    var d = new Float32Array(tMax + 2), run = 0, best = -1, s, x;
    d[0] = 1;
    for (t = 1; t <= tMax + 1; t++) {
      for (s = 0, i = 0; i < half; i++) { x = buf[i] - buf[i + t]; s += x * x; }
      run += s; d[t] = run ? s * t / run : 1;
    }
    for (t = tMin; t <= tMax; t++) if (d[t] < 0.12) { while (t + 1 <= tMax && d[t + 1] < d[t]) t++; best = t; break; }
    if (best < 0) {
      for (t = tMin, s = 1; t <= tMax; t++) if (d[t] < s) { s = d[t]; best = t; }
      if (s > 0.3) return 0;
    }
    var a = d[best - 1], b = d[best], c = d[best + 1], sh = (a - 2 * b + c) ? 0.5 * (a - c) / (a - 2 * b + c) : 0;
    return sr / (best + (Math.abs(sh) < 1 ? sh : 0));
  }

  var api = { OPEN: OPEN, STR: STR, note: note, pretty: pretty, nameOf: nameOf, freq: freq, nearest: nearest, locate: locate, describe: describe, brief: brief, parse: parse, parsed: parsed, staff: staff, board: board, boardHit: boardHit, picture: picture, detect: detect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cello = api;
})(this);
