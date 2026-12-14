(function () {
  'use strict';
  var $ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var $1 = function (q, el) { return (el || document).querySelector(q); };
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var CALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- saved state (this browser only) ---------- */
  var KEY = 'cello-course-v1', store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  ['checks', 'items', 'drills', 'watched', 'days', 'quiz'].forEach(function (k) { store[k] = store[k] || {}; });
  store.sessions = store.sessions || [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function today(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function touchDay() { store.days[today()] = 1; }
  function streak() {
    var n = 0, d = new Date();
    if (!store.days[today(d)]) d.setDate(d.getDate() - 1);
    while (store.days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function fmt(ms) { return ms == null ? '–' : (ms / 1000).toFixed(2); }
  function clock(ms) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); }
  function hours(ms) { var m = Math.round(ms / 60000); return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); }
  function mins(ms) { return Math.round(ms / 60000); }
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return today(d); }
  function minutesOn(day) { return store.sessions.reduce(function (a, s) { return a + (s.d === day ? s.ms : 0); }, 0); }
  function weekMs() { var t = 0, k; for (k = 0; k < 7; k++) t += minutesOn(daysAgo(k)); return t; }

  /* ---------- music and note sets ---------- */
  var PIECES = DATA.pieces, KEYNAME = { C: 'C major', G: 'G major', D: 'D major', A: 'A major', F: 'F major', Bb: 'B♭ major' }, KIND = { scale: 'Scale', study: 'Study', piece: 'Tune' };
  var NSETS = DATA.notesets, NSET = {}, ALLNOTES = {};
  NSETS.forEach(function (s) {
    NSET[s.key] = s;
    s.items = s.notes.map(function (n) { var nn = Cello.note(n); ALLNOTES[n] = 1; return { name: n, midi: nn.midi, loc: Cello.locate(nn.midi, s.pos || 'I'), set: s, id: 'n:' + n }; });
  });
  var NOTECOUNT = Object.keys(ALLNOTES).length;
  function pid(p) { return 'p:' + p.name; }
  function rec(id) { return store.items[id] || (store.items[id] = { s: 0 }); }
  function status(id) { return store.items[id] ? store.items[id].s : 0; }
  function knownSet(s) { return s.items.filter(function (it) { return status(it.id) === 2; }).length; }
  function knownNotes() { return Object.keys(ALLNOTES).filter(function (n) { return status('n:' + n) === 2; }).length; }
  function knownPieces() { return PIECES.filter(function (p) { return status(pid(p)) === 2; }).length; }
  function onePic(name, pos) { return Cello.staff({ name: Cello.pretty(name), notes: (pos === 'IV' ? '[IV] ' : '') + name + 'w', key: 'C', time: '4/4' }, { mini: true, noTime: true, box: [-44, 70] })[0].svg; }

  /* ---------- sound ---------- */
  var actx = null, master = null;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function voice(f, t, stop, out) {
    var c = actx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4200, f * 5 + 500); lp.Q.value = 0.7;
    var oscs = [0, 5].map(function (d) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); if (stop) o.stop(stop); return o; });
    lp.connect(out); return oscs;
  }
  function tone(midi, sec, o) {
    o = o || {}; var c = audio(); if (!c) return;
    var t = c.currentTime + 0.02 + (o.delay || 0), g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    if (o.pizz) { sec = Math.min(1.3, Math.max(0.6, sec)); g.gain.exponentialRampToValueAtTime(0.5, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + sec); }
    else { g.gain.linearRampToValueAtTime(0.3, t + 0.05); g.gain.setValueAtTime(0.3, t + Math.max(0.06, sec - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + sec + 0.06); }
    g.connect(master); voice(Cello.freq(midi, o.cents), t, t + sec + 0.2, g);
  }
  function click(high) {
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(); o.frequency.value = high ? 1320 : 880;
    g.gain.setValueAtTime(0.3, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.06); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.07);
  }
  var droneStop = null, droneBtns = [];
  function drone(midi) {
    if (droneStop) { droneStop(); droneStop = null; }
    droneBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    if (midi == null) return;
    var c = audio(); if (!c) return;
    var g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.3); g.connect(master);
    var oscs = voice(Cello.freq(midi), t, 0, g);
    droneStop = function () { var n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0.0001, n + 0.15); oscs.forEach(function (o) { o.stop(n + 0.2); }); };
  }

  /* ---------- microphone ---------- */
  var Mic = (function () {
    var stream = null, an = null, buf = null, subs = [], raf = 0, last = 0, pending = null;
    function loop(now) {
      raf = requestAnimationFrame(loop); if (now - last < 70) return; last = now;
      an.getFloatTimeDomainData(buf); var f = Cello.detect(buf, actx.sampleRate);
      subs.slice().forEach(function (cb) { cb(f); });
    }
    return {
      on: function (cb) {
        if (stream) { subs.push(cb); return Promise.resolve(); }
        if (pending) return pending.then(function () { subs.push(cb); });
        if (!audio() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('no microphone'));
        pending = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
          stream = s; pending = null; an = actx.createAnalyser(); an.fftSize = 4096; buf = new Float32Array(4096);
          actx.createMediaStreamSource(s).connect(an); subs.push(cb); raf = requestAnimationFrame(loop);
        }, function (e) { pending = null; throw e; });
        return pending;
      },
      off: function (cb) {
        subs = subs.filter(function (x) { return x !== cb; });
        if (!subs.length && stream) { cancelAnimationFrame(raf); stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
      }
    };
  })();
  var leaving = [];   /* things to switch off when the screen changes */

  /* ---------- the player: notation, fingerboard and bow together ---------- */
  var players = [];
  function colW(el) { var w = el.clientWidth; if (!w) w = Math.min(920, window.innerWidth) - 78; return Math.max(230, w); }
  function makePlayer(el, o) {
    el.innerHTML = '<div class="player"><div class="pl-line"></div><div class="pl-staff"></div><div class="pl-row"><div class="pl-board"></div><div style="min-width:0"><div class="pl-name">&nbsp;</div><div class="pl-where"></div><div class="bow" aria-hidden="true"><i></i></div><div class="bowlab"></div><div class="row">' +
      '<button type="button" class="btn small" data-a="reset">Restart</button><button type="button" class="btn small" data-a="back">Back</button>' +
      '<button type="button" class="btn small primary" data-a="play">Play</button><button type="button" class="btn small" data-a="next">Step</button>' +
      '<button type="button" class="btn small" data-a="tempo"></button><button type="button" class="btn small" data-a="sound" aria-pressed="true">Sound</button><button type="button" class="btn small" data-a="marks">Fingerings</button></div></div></div></div>';
    var staffEl = $1('.pl-staff', el), lineEl = $1('.pl-line', el), boardEl = $1('.pl-board', el), nameEl = $1('.pl-name', el), whereEl = $1('.pl-where', el), bar = $1('.bow i', el), bowLab = $1('.bowlab', el),
        playBtn = $1('[data-a=play]', el), tempoBtn = $1('[data-a=tempo]', el), soundBtn = $1('[data-a=sound]', el), marksBtn = $1('[data-a=marks]', el);
    var piece, N, notes, systems = [], i = 0, sounded = false, playing = false, timer = 0, tempos = [['slow', 0.6], ['medium', 0.8], ['full', 1]], tp = 2, soundOn = true, marks = o.marks !== false, win = -1, boardKey = '';
    function layout() {
      var W = colW(staffEl), Z = W < 520 ? 0.8 : 1;
      systems = Cello.staff(piece, { width: Math.round(W / Z), fingers: marks, bows: marks && !piece.pizz }); win = -1; paint();
    }
    function paint() {
      var si = 0, k, n = notes[i];
      for (k = 0; k < systems.length; k++) if (i >= systems[k].from && i <= systems[k].to) si = k;
      var a = systems.length <= 3 ? 0 : Math.min(si, systems.length - 2), b = systems.length <= 3 ? systems.length : a + 2;
      if (a !== win) { win = a; staffEl.innerHTML = systems.slice(a, b).map(function (s) { return s.svg; }).join(''); }
      lineEl.textContent = systems.length > 3 ? 'Line ' + (si + 1) + ' of ' + systems.length : '';
      $('.n.now', staffEl).forEach(function (g) { g.classList.remove('now'); });
      var g = $1('.n[data-i="' + i + '"]', staffEl); if (g) g.classList.add('now');
      if (n.rest) { nameEl.textContent = 'Rest'; whereEl.textContent = 'Silence. Keep counting.'; bowLab.textContent = ''; }
      else {
        nameEl.textContent = Cello.pretty(n.name); whereEl.textContent = Cello.describe(n.loc);
        bowLab.textContent = piece.pizz ? 'Pizzicato: pluck it' : (n.bow === 'd' ? 'Down-bow' : 'Up-bow') + (n.tied ? ', tied: keep holding' : !n.newBow ? ', same bow' : n.inBow > 1 ? ', ' + n.inBow + ' notes in this bow' : '');
        var key = n.loc.string + ':' + n.loc.off + ':' + n.loc.pos;
        if (key !== boardKey) { boardKey = key; boardEl.innerHTML = Cello.board([{ string: n.loc.string, off: n.loc.off, label: (n.loc.ext ? 'x' : '') + n.loc.finger }], { pos: n.loc.pos, string: n.loc.string, size: 132, label: Cello.describe(n.loc) }); }
        if (!sounded) bar.style.transform = 'scaleX(' + (n.bow === 'd' ? 0 : 1) + ')';
      }
      playBtn.textContent = playing ? 'Pause' : sounded && i >= N - 1 ? 'Play again' : 'Play';
      tempoBtn.textContent = 'Tempo: ' + tempos[tp][0] + ' (' + Math.round(piece.bpm * tempos[tp][1]) + ')';
      marksBtn.setAttribute('aria-pressed', String(marks)); soundBtn.setAttribute('aria-pressed', String(soundOn));
    }
    function sound(k) {
      var n = notes[k], beat = 60 / (piece.bpm * tempos[tp][1]);
      if (n.rest) return n.dur * beat;
      if (soundOn && !n.tied) tone(n.midi, n.hold * beat * (n.inBow > 1 || !n.newBow ? 1 : 0.93), { pizz: piece.pizz });
      if (n.newBow && !piece.pizz) {
        var from = n.bow === 'd' ? 0 : 1;
        bar.style.transition = 'none'; bar.style.transform = 'scaleX(' + from + ')'; void bar.offsetWidth;
        bar.style.transition = CALM ? 'none' : 'transform ' + (n.bowBeats * beat).toFixed(3) + 's linear'; bar.style.transform = 'scaleX(' + (1 - from) + ')';
      }
      return n.dur * beat;
    }
    function halt() { playing = false; clearTimeout(timer); }
    function tick() {
      if (!playing) return;
      if (!el.isConnected || !el.offsetParent) { halt(); return; }
      sounded = true; paint();
      timer = setTimeout(function () { if (!playing) return; if (i < N - 1) { i++; tick(); } else { playing = false; paint(); } }, sound(i) * 1000);
    }
    function load(p) {
      halt(); piece = p; notes = Cello.parsed(p).notes; N = notes.length; i = 0; sounded = false; boardKey = ''; boardEl.innerHTML = '';
      bar.style.transition = 'none'; layout();
    }
    el.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'tempo') { tp = (tp + 1) % 3; paint(); return; }
      if (a === 'sound') { soundOn = !soundOn; paint(); return; }
      if (a === 'marks') { marks = !marks; layout(); return; }
      if (a === 'play') {
        if (playing) { halt(); paint(); return; }
        if (sounded) i = i >= N - 1 ? 0 : i + 1;
        playing = true; touchDay(); save(); tick(); return;
      }
      halt();
      if (a === 'reset') { i = 0; sounded = false; bar.style.transition = 'none'; paint(); }
      else if (a === 'back') { i = Math.max(0, i - 1); sounded = true; paint(); sound(i); }
      else if (a === 'next') { if (sounded && i < N - 1) i++; sounded = true; paint(); sound(i); }
    });
    var api = { el: el, load: load, layout: function () { if (piece) layout(); } };
    players.push(api); load(o.piece);
    return api;
  }
  function relayout() { players = players.filter(function (p) { return p.el.isConnected; }); players.forEach(function (p) { if (p.el.offsetParent) p.layout(); }); }
  var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(relayout, 180); });

  /* ---------- stopwatch shared by the drills and the practice timer ---------- */
  var activeTap = null;
  function makeWatch(pad, read, onStop, onStart, show, anyKey) {
    var running = false, t0 = 0, raf = 0, stopped = 0, api = {};
    show = show || fmt;
    function tickW() { read.textContent = show(performance.now() - t0); raf = requestAnimationFrame(tickW); }
    function tap() { if (api.tap) api.tap(); else stop(); }
    function start() { running = true; t0 = performance.now(); pad.classList.add('running'); if (anyKey !== false) activeTap = tap; onStart && onStart(); tickW(); }
    function stop() {
      var ms = Math.round(performance.now() - t0); running = false; stopped = performance.now(); cancelAnimationFrame(raf);
      pad.classList.remove('running'); if (activeTap === tap) activeTap = null; read.textContent = show(ms); onStop(ms);
    }
    pad.addEventListener('click', function () { if (running) tap(); else if (performance.now() - stopped > 400) start(); });
    api.start = function () { if (!running && performance.now() - stopped > 400) start(); };
    api.toggle = function () { if (running) tap(); else api.start(); };
    api.stop = stop; api.elapsed = function () { return performance.now() - t0; }; api.running = function () { return running; };
    return api;
  }
  var mainWatch = null, view = 'home';
  document.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (activeTap) { e.preventDefault(); activeTap(); return; }
    var tag = e.target.tagName;
    if (e.key === ' ' && view === 'practice' && mainWatch && tag !== 'BUTTON' && tag !== 'INPUT' && tag !== 'A') { e.preventDefault(); mainWatch.toggle(); }
  });

  /* ---------- modal ---------- */
  var modal = document.getElementById('modal'), modalBody = document.getElementById('modal-body');
  function closeModal() { modal.classList.remove('on', 'wide'); modalBody.innerHTML = ''; }
  function openVideo(id, title) {
    drone(null);
    modalBody.innerHTML = '<h3 style="margin:0 70px 12px 0">' + esc(title) + '</h3><div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="' + esc(title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>' +
      '<p class="note" style="margin-bottom:0">Not playing? <a href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">Open it on YouTube</a>.</p>';
    modal.classList.add('on', 'wide'); modal.scrollTop = 0;
  }
  document.getElementById('modal-x').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  function meta(p) { return KIND[p.kind] + ' · ' + KEYNAME[p.key] + ' · ' + p.time; }
  function openPiece(p) {
    var id = pid(p), labels = ['Not started', 'Learning', 'Know it'];
    modalBody.innerHTML = '<div class="kicker">' + esc(meta(p)) + '</div><h2 style="margin:4px 60px 6px 0">' + esc(p.name) + '</h2>' +
      (p.note ? '<p class="note" style="margin-top:0">' + esc(p.note) + '</p>' : '') + '<div class="pl"></div>' +
      '<h4 style="margin-top:18px">How well do you know it?</h4><div class="row" style="margin-top:8px">' +
      labels.map(function (l, k) { return '<button type="button" class="btn small" data-s="' + k + '">' + l + '</button>'; }).join('') + '</div>';
    modal.classList.add('on', 'wide'); modal.scrollTop = 0;
    makePlayer($1('.pl', modalBody), { piece: p });
    function mark() { $('[data-s]', modalBody).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-s') === status(id))); }); }
    $('[data-s]', modalBody).forEach(function (b) { b.addEventListener('click', function () { rec(id).s = +b.getAttribute('data-s'); touchDay(); save(); mark(); dots(); }); });
    mark();
  }
  function dots() { $('.piece[data-id]').forEach(function (c) { $1('.dot', c).className = 'dot s' + status(c.getAttribute('data-id')); }); }
  function cards(el, list) {
    el.innerHTML = list.map(function (p, k) {
      return '<button type="button" class="piece" data-id="' + esc(pid(p)) + '" data-k="' + k + '"><span class="dot"></span><span class="piece-pic">' + Cello.staff(p, { mini: true, maxBars: 2, box: [-34, 66] })[0].svg +
        '</span><h4>' + esc(p.name) + '</h4><span class="meta">' + esc(meta(p)) + '</span>' + (p.note ? '<p>' + esc(p.note) + '</p>' : '') + '<span class="play">Play it</span></button>';
    }).join('');
    el.addEventListener('click', function (e) { var c = e.target.closest('.piece'); if (c) openPiece(list[+c.getAttribute('data-k')]); });
  }

  /* ---------- static pieces in the lessons ---------- */
  $('[data-fig]').forEach(function (el) {
    var kind = el.getAttribute('data-fig'), src = el.getAttribute('data-notes') || '';
    if (kind === 'cello') el.innerHTML = Cello.picture(290, true);
    else if (kind === 'staff') el.innerHTML = Cello.staff({ name: 'Example', notes: src, key: el.getAttribute('data-key') || 'C', time: el.getAttribute('data-time') || '4/4' }, { mini: true, fingers: !!el.getAttribute('data-fingers') })[0].svg;
    else {
      var pos = el.getAttribute('data-pos') || 'I', P = Cello.parse((pos === 'IV' ? '[IV] ' : '') + src.split(/\s+/).map(function (n) { return n + 'q'; }).join(' '), '99/4'), seen = {};
      el.innerHTML = Cello.board(P.notes.filter(function (n) { var k = n.loc.string + ':' + n.loc.off; if (seen[k]) return false; return (seen[k] = 1); }).map(function (n) { return { string: n.loc.string, off: n.loc.off, label: (n.loc.ext ? 'x' : '') + n.loc.finger }; }), { pos: pos, size: 160 });
    }
  });
  $('.pieces[data-level]').forEach(function (el) { var lv = +el.getAttribute('data-level'); cards(el, PIECES.filter(function (p) { return p.level === lv; })); });
  $('.vids').forEach(function (el) {
    el.innerHTML = DATA.videos[el.getAttribute('data-level')].map(function (v) {
      var url = v.id ? 'https://www.youtube.com/watch?v=' + v.id : v.url, key = v.id || v.url;
      return '<div class="vid' + (v.id ? '' : ' site') + (store.watched[key] ? ' seen' : '') + '"><a href="' + esc(url) + '" target="_blank" rel="noopener"' + (v.id ? ' data-yt="' + v.id + '" data-t="' + esc(v.t) + '"' : '') + '><i class="ic" aria-hidden="true"></i><div><b>' + esc(v.t) + '</b><span>' + esc(v.by) + (v.id ? ' · YouTube' : '') + (v.why ? '. ' + esc(v.why) : '') + '</span></div></a>' +
        '<label><input type="checkbox" data-key="' + esc(key) + '"' + (store.watched[key] ? ' checked' : '') + ' aria-label="Mark as ' + (v.id ? 'watched' : 'read') + '">' + (v.id ? 'Watched' : 'Read') + '</label></div>';
    }).join('');
    el.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-yt]'); if (!a || e.metaKey || e.ctrlKey) return;
      e.preventDefault(); openVideo(a.getAttribute('data-yt'), a.getAttribute('data-t'));
    });
    el.addEventListener('change', function (e) { var k = e.target.getAttribute('data-key'); if (!k) return; store.watched[k] = e.target.checked; save(); e.target.closest('.vid').classList.toggle('seen', e.target.checked); });
  });
  $('.gate input').forEach(function (b) {
    b.checked = !!store.checks[b.id];
    b.addEventListener('change', function () { store.checks[b.id] = b.checked; save(); lvnav(); });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-sets]'); if (!a) return;
    store.trainSets = a.getAttribute('data-sets').split(','); save(); closeModal();
    if (view === 'train') renderTrain();
  });

  /* ---------- levels ---------- */
  var LEVELS = [
    { t: 'Set up to play', s: 'A cello that works, a seat that fits, four strings in tune', goal: 'First sound' },
    { t: 'Posture, pizzicato and the bow', s: 'Open strings only: the bow hold and a clear tone', goal: 'Clear open strings' },
    { t: 'Left hand: first position', s: 'D and A strings, the D major scale and first tunes', goal: 'Twinkle, in tune' },
    { t: 'All four strings', s: 'The low strings, the second finger, slurs and rhythm', goal: 'Amazing Grace' },
    { t: 'Extensions and bow control', s: 'Flat keys, sharp keys and a vocabulary of bow strokes', goal: 'Three new keys' },
    { t: 'Shifting and upper positions', s: 'Fourth position, clean shifts and a first vibrato', goal: 'Minuet in G' },
    { t: 'Where it goes from here', s: 'Bach, hymn bass lines and playing with others', goal: 'Bach' }
  ];
  function gate(n) { var b = $('[data-view="level-' + n + '"] .gate input'); return { done: b.filter(function (x) { return x.checked; }).length, all: b.length }; }
  function currentLevel() { for (var n = 0; n < 7; n++) { var g = gate(n); if (g.done < g.all) return n; } return 6; }
  $('[data-view^="level-"]').forEach(function (sec) {
    var n = +sec.getAttribute('data-view').slice(6), nav = document.createElement('div'), pg = document.createElement('div');
    nav.className = 'lvnav'; sec.insertBefore(nav, sec.firstChild);
    pg.className = 'pager';
    pg.innerHTML = (n > 0 ? '<a class="btn" href="#level-' + (n - 1) + '">← Level ' + (n - 1) + '</a>' : '<a class="btn" href="#home">← Home</a>') + (n < 6 ? '<a class="btn primary" href="#level-' + (n + 1) + '">Level ' + (n + 1) + ' →</a>' : '<a class="btn primary" href="#library">Music →</a>');
    sec.appendChild(pg);
  });
  function lvnav() {
    var cur = +(view.slice(6));
    $('.lvnav').forEach(function (nav) {
      nav.innerHTML = LEVELS.map(function (l, n) { var g = gate(n); return '<a href="#level-' + n + '" class="' + (n === cur ? 'on' : '') + (g.done === g.all ? ' done' : '') + '">' + (g.done === g.all ? '✓ ' : '') + n + ' · ' + esc(l.t) + '</a>'; }).join('');
    });
  }

  /* ---------- widgets ---------- */
  var W = {};

  W.playground = function (el) {
    el.className = 'w';
    el.innerHTML = '<h4>Try the fingerboard</h4><p class="note">Tap anywhere on a string to hear the note and see where it is written. The top of the drawing is the scroll end.</p><div class="two" style="margin-top:8px"><div class="pg-board"></div><div><div class="q-pic"></div><p style="margin:6px 0 0"><b class="pg-name" style="font:700 1.6rem var(--display)">Tap a string</b></p><p class="note pg-where" style="margin-top:2px;min-height:1.5em"></p></div></div>';
    var bd = $1('.pg-board', el), pic = $1('.q-pic', el), nm = $1('.pg-name', el), wh = $1('.pg-where', el);
    function show(h) {
      var loc = h && Cello.locate(h.midi, 'I'), far = h && !(loc && loc.string === h.string);
      bd.innerHTML = Cello.board(h ? [{ string: h.string, off: h.off, label: h.off === 0 ? '0' : far ? '' : (loc.ext ? 'x' : '') + loc.finger }] : [], { size: 170, string: h ? h.string : null });
      if (!h) { pic.innerHTML = onePic('D3'); pic.style.visibility = 'hidden'; return; }
      var name = Cello.nameOf(h.midi);
      pic.style.visibility = ''; pic.innerHTML = onePic(name); nm.textContent = Cello.pretty(name);
      wh.textContent = far ? Cello.STR[h.string] + ' string, above first position. You reach this by shifting, in Level 5.' : Cello.describe(loc) + '.';
      tone(h.midi, 0.9);
    }
    bd.addEventListener('click', function (e) {
      var svg = $1('svg', bd), r = svg.getBoundingClientRect();
      show(Cello.boardHit(-2 + (e.clientX - r.left) / r.width * 164, (e.clientY - r.top) / r.height * 290));
    });
    show(null);
  };

  W.stopwatch = function (el) {
    el.className = 'w';
    var id = el.getAttribute('data-id'), max = el.getAttribute('data-best') === 'max';
    el.innerHTML = '<h4>' + esc(el.getAttribute('data-title')) + '</h4><p class="note">' + esc(el.getAttribute('data-desc')) + '</p><button type="button" class="pad small"><span class="rd">0.00</span><small>Tap to start, tap or press any key to stop</small></button><ul class="chips"></ul>';
    var list = $1('.chips', el);
    function show() {
      var t = store.drills[id] || [], best = t.length ? Math[max ? 'max' : 'min'].apply(null, t) : null;
      list.innerHTML = t.length ? '<li class="best">' + (max ? 'Longest ' : 'Best ') + fmt(best) + '</li>' + t.slice(-6).reverse().map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') : '<li class="empty">No attempts yet</li>';
    }
    makeWatch($1('.pad', el), $1('.rd', el), function (ms) { (store.drills[id] = store.drills[id] || []).push(ms); if (store.drills[id].length > 100) store.drills[id].shift(); touchDay(); save(); show(); });
    show();
  };

  W.sightread = function (el) {
    el.className = 'w';
    var set = NSET[el.getAttribute('data-set')], pool = set.items.slice().sort(function (a, b) { return a.midi - b.midi; }), key = set.key === 'da' ? 'D' : 'C';
    el.innerHTML = '<h4>Drill: read a new line</h4><p class="note">Four bars you have never seen, made from the ' + esc(set.name.toLowerCase()) + '. Play it on your cello first. Then press Play to hear whether you were right. Fingerings are hidden until you ask for them.</p><div class="pl"></div><p class="row"><button type="button" class="btn small primary" data-new="1">New line</button><span class="note sr"></span></p>';
    var sr = $1('.sr', el), player;
    function make() {
      var idx = pick([0, 2, 4]), bars = [], pats = [['q', 'q', 'q', 'q'], ['h', 'q', 'q'], ['q', 'q', 'h'], ['h', 'h'], ['q', 'h', 'q']], b, k;
      for (b = 0; b < 4; b++) {
        var pat = b === 3 ? ['q', 'q', 'h'] : pick(pats), out = [];
        for (k = 0; k < pat.length; k++) {
          if (b === 3 && k === pat.length - 1) idx = idx > 3 ? pool.length - 1 : 0;
          out.push(pool[idx].name + pat[k]);
          idx = Math.max(0, Math.min(pool.length - 1, idx + pick([-2, -1, -1, 1, 1, 2, 0])));
        }
        bars.push(out.join(' '));
      }
      return { name: 'A new line to read', key: key, time: '4/4', bpm: 66, notes: bars.join(' | ') };
    }
    function count() { sr.textContent = (store.drills['sight-' + set.key] || 0) + ' lines read so far.'; }
    player = makePlayer($1('.pl', el), { piece: make(), marks: false });
    $1('[data-new]', el).addEventListener('click', function () { store.drills['sight-' + set.key] = (store.drills['sight-' + set.key] || 0) + 1; touchDay(); save(); count(); player.load(make()); });
    count();
  };

  var mIds = 0;
  W.metronome = function (el) {
    el.className = 'w';
    var id = 'bpm-' + (++mIds);
    el.innerHTML = '<h4>Metronome</h4><p class="note">One note per beat until it is easy, then raise it by four. If you have to stop, the pace is too fast. The first beat of each bar sounds higher.</p>' +
      '<div class="row" style="margin-top:10px"><span class="beat"></span><button type="button" class="btn primary" data-go="1">Start</button><label for="' + id + '" class="note"><b class="bv">60</b> beats a minute</label><input type="range" id="' + id + '" min="40" max="160" step="2" value="60"><button type="button" class="btn small" data-bar="1">Beats in a bar: 4</button></div>';
    var btn = $1('[data-go]', el), barBtn = $1('[data-bar]', el), rng = $1('input', el), bv = $1('.bv', el), beat = $1('.beat', el), timer = 0, per = 4, n = 0;
    function tickOnce() {
      var one = n % per === 0; n++;
      beat.classList.add(one ? 'one' : 'on'); setTimeout(function () { beat.classList.remove('on', 'one'); }, 90);
      click(one);
      timer = setTimeout(function () { if (el.isConnected && el.offsetParent) tickOnce(); else stop(); }, 60000 / +rng.value);
    }
    function stop() { clearTimeout(timer); timer = 0; btn.textContent = 'Start'; }
    btn.addEventListener('click', function () { if (timer) { stop(); return; } btn.textContent = 'Stop'; n = 0; touchDay(); save(); tickOnce(); });
    barBtn.addEventListener('click', function () { per = per === 4 ? 2 : per + 1; n = 0; barBtn.textContent = 'Beats in a bar: ' + per; });
    rng.addEventListener('input', function () { bv.textContent = rng.value; });
  };

  W.drone = function (el) {
    el.className = 'w';
    el.innerHTML = '<h4>Reference tones and drones</h4><p class="note">A steady tone to tune a string against, or to hold under a scale. Tap again to stop.</p><div class="row" style="margin-top:8px">' +
      [3, 2, 1, 0].map(function (s) { return '<button type="button" class="btn" data-m="' + Cello.OPEN[s] + '" aria-pressed="false">' + Cello.STR[s] + ' string</button>'; }).join('') + '</div>';
    $('button', el).forEach(function (b) {
      droneBtns.push(b);
      b.addEventListener('click', function () { var was = b.getAttribute('aria-pressed') === 'true'; drone(was ? null : +b.getAttribute('data-m')); if (!was) b.setAttribute('aria-pressed', 'true'); });
    });
  };

  W.tuner = function (el) {
    el.className = 'w';
    el.innerHTML = '<h4>Tuner</h4><p class="note">Play one open string with a long, steady bow, or pluck it and let it ring. Tune until the marker sits in the green.</p><div class="tn"><div class="tn-note">–</div><div class="tn-scale"><i class="tn-needle"></i></div><div class="tn-ends"><span>Flat</span><span>In tune</span><span>Sharp</span></div><p class="tn-say note">The tuner is off.</p><button type="button" class="btn primary">Start listening</button></div>';
    var noteEl = $1('.tn-note', el), needle = $1('.tn-needle', el), say = $1('.tn-say', el), btn = $1('button', el), on = false, hist = [], quiet = 0;
    function hear(f) {
      if (!f) { if (++quiet > 12) { needle.classList.remove('live'); noteEl.classList.remove('ok'); say.textContent = 'Listening. Play a string.'; hist = []; } return; }
      quiet = 0; hist.push(f); if (hist.length > 5) hist.shift();
      var med = hist.slice().sort(function (a, b) { return a - b; })[hist.length >> 1], nr = Cello.nearest(med), c = Math.round(nr.cents), s = Cello.OPEN.indexOf(nr.midi), k, best = 0;
      noteEl.textContent = Cello.pretty(Cello.nameOf(nr.midi)); noteEl.classList.toggle('ok', Math.abs(c) <= 5);
      needle.classList.add('live'); needle.style.left = (50 + Math.max(-50, Math.min(50, c))) + '%';
      if (s >= 0) say.textContent = 'Open ' + Cello.STR[s] + ' string. ' + (Math.abs(c) <= 5 ? 'In tune.' : c < 0 ? -c + ' cents flat. Tighten a little.' : c + ' cents sharp. Loosen a little.');
      else {
        for (k = 1; k < 4; k++) if (Math.abs(Cello.OPEN[k] - nr.midi) < Math.abs(Cello.OPEN[best] - nr.midi)) best = k;
        say.textContent = Math.abs(Cello.OPEN[best] - nr.midi) <= 3 ? 'If this is your ' + Cello.STR[best] + ' string, it is ' + (nr.midi < Cello.OPEN[best] ? 'well flat. Tighten it.' : 'well sharp. Loosen it.') : (c === 0 ? 'Right on the note.' : Math.abs(c) + ' cents ' + (c < 0 ? 'flat.' : 'sharp.'));
      }
    }
    function off() { if (!on) return; on = false; Mic.off(hear); btn.textContent = 'Start listening'; needle.classList.remove('live'); noteEl.classList.remove('ok'); say.textContent = 'The tuner is off.'; }
    btn.addEventListener('click', function () {
      if (on) { off(); return; }
      drone(null); say.textContent = 'Asking for the microphone.';
      Mic.on(hear).then(function () { on = true; quiet = 0; btn.textContent = 'Stop listening'; say.textContent = 'Listening. Play a string.'; touchDay(); save(); },
        function () { say.textContent = 'The microphone is not available here. Use the reference tones below and match them by ear.'; });
    });
    leaving.push(off);
  };

  function makeQuiz(el, o) {
    el.className = 'w quiz';
    var key = o.kind + ':' + o.sets.join('+'), score = store.quiz[key] || (store.quiz[key] = { best: 0 }), run = 0, pool = [], seen = {};
    o.sets.forEach(function (k) { if (NSET[k]) NSET[k].items.forEach(function (it) { if (seen[it.name]) return; seen[it.name] = 1; pool.push({ it: it, label: o.kind === 'find' ? Cello.brief(it.loc) : Cello.pretty(it.name) }); }); });
    el.innerHTML = '<h4>' + esc(o.title || 'Name the note') + '</h4><p class="note"><span class="qs"></span></p><div class="two" style="margin-top:8px"><div class="q-pic"></div><div style="width:100%"><div class="opts"></div><p class="row" style="margin:10px 0 0"><button type="button" class="btn small primary" data-next="1">Next</button><span class="note qf"></span></p></div></div>';
    var picEl = $1('.q-pic', el), opts = $1('.opts', el), qs = $1('.qs', el), qf = $1('.qf', el), cur, answered;
    function showScore() { qs.textContent = 'Streak ' + run + ' · best ' + score.best + '.'; }
    function next() {
      var c; do { c = pick(pool); } while (cur && pool.length > 1 && c === cur);
      cur = c; answered = false; qf.textContent = '';
      var labels = [cur.label], all = pool.map(function (p) { return p.label; }).filter(function (l, i, a) { return a.indexOf(l) === i && l !== cur.label; });
      while (labels.length < 4 && all.length) labels.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
      labels.sort(function () { return Math.random() - 0.5; });
      opts.innerHTML = labels.map(function (l) { return '<button type="button">' + esc(l) + '</button>'; }).join('');
      picEl.innerHTML = onePic(cur.it.name, cur.it.set.pos); showScore();
    }
    opts.addEventListener('click', function (e) {
      if (e.target.tagName !== 'BUTTON' || answered) return;
      answered = true; var ok = e.target.textContent === cur.label;
      $('button', opts).forEach(function (b) { b.disabled = true; if (b.textContent === cur.label) b.className = 'right'; });
      if (ok) { run++; if (run > score.best) score.best = run; qf.textContent = 'Correct. ' + Cello.describe(cur.it.loc) + '.'; }
      else { e.target.className = 'wrong'; run = 0; qf.textContent = 'That was ' + Cello.pretty(cur.it.name) + ': ' + Cello.describe(cur.it.loc).replace(/^Open/, 'open') + '.'; }
      tone(cur.it.midi, 0.8); touchDay(); save(); showScore();
    });
    $1('[data-next]', el).addEventListener('click', next);
    next();
  }
  W.quiz = function (el) { makeQuiz(el, { kind: el.getAttribute('data-kind'), sets: (el.getAttribute('data-sets') || '').split(','), title: el.getAttribute('data-title') }); };

  W.earquiz = function (el) {
    el.className = 'w quiz';
    var score = store.quiz.ear || (store.quiz.ear = { best: 0 }), run = 0, cur = null, answered = true;
    el.innerHTML = '<h4>Ear drill: flat, in tune or sharp?</h4><p class="note">You hear a note twice. The first is right. Is the second one lower, the same, or higher? <span class="qs"></span></p><div class="two" style="margin-top:8px"><div class="q-ear">?</div><div style="width:100%"><div class="opts three"><button type="button" data-v="-1" disabled>Flat</button><button type="button" data-v="0" disabled>In tune</button><button type="button" data-v="1" disabled>Sharp</button></div><p class="row" style="margin:10px 0 0"><button type="button" class="btn small primary" data-next="1">Play a pair</button><button type="button" class="btn small" data-again="1" disabled>Hear it again</button><span class="note qf"></span></p></div></div>';
    var opts = $1('.opts', el), qs = $1('.qs', el), qf = $1('.qf', el), big = $1('.q-ear', el), again = $1('[data-again]', el);
    function size() { return run >= 10 ? 12 : run >= 5 ? 20 : 35; }
    function showScore() { qs.textContent = 'Streak ' + run + ' · best ' + score.best + '. The gap is ' + size() + ' cents and shrinks as your streak grows.'; }
    function play() { drone(null); tone(cur.midi, 0.9); tone(cur.midi, 0.9, { delay: 1.25, cents: cur.v * cur.size }); }
    $1('[data-next]', el).addEventListener('click', function () {
      cur = { midi: pick([50, 52, 54, 55, 57, 59, 62]), v: pick([-1, 0, 1]), size: size() }; answered = false; qf.textContent = ''; big.textContent = '?'; again.disabled = false;
      $('button', opts).forEach(function (b) { b.disabled = false; b.className = ''; }); play();
    });
    again.addEventListener('click', function () { if (cur) play(); });
    opts.addEventListener('click', function (e) {
      if (e.target.tagName !== 'BUTTON' || answered || !cur) return;
      answered = true; var ok = +e.target.getAttribute('data-v') === cur.v;
      $('button', opts).forEach(function (b) { b.disabled = true; if (+b.getAttribute('data-v') === cur.v) b.className = 'right'; });
      big.textContent = cur.v ? (cur.v > 0 ? '+' : '−') + cur.size : '0';
      if (ok) { run++; if (run > score.best) score.best = run; qf.textContent = 'Correct.'; } else { e.target.className = 'wrong'; run = 0; qf.textContent = cur.v ? 'It was ' + cur.size + ' cents ' + (cur.v > 0 ? 'sharp.' : 'flat.') : 'They were the same.'; }
      touchDay(); save(); showScore();
    });
    showScore();
  };

  W.example = function (el) {
    el.className = 'w';
    var ex = DATA.example, st = ex.stages.concat([{ stage: 'The whole tune', notes: ex.stages.slice(1).map(function (s) { return s.notes; }).join(' '), say: 'All four phrases in a row. Breathe before each pickup, and keep the three-beat sway going through the long notes.' }]), s = 0;
    el.innerHTML = '<div class="stagebar">' + st.map(function () { return '<i></i>'; }).join('') + '</div><div class="kicker"></div><h3 style="margin-top:2px"></h3><p class="say"></p><div class="pl"></div>' +
      '<div class="pager" style="margin-top:16px"><button type="button" class="btn" data-d="-1">← Previous stage</button><button type="button" class="btn primary" data-d="1">Next stage →</button></div>';
    function piece(k) { return { name: ex.name + ': ' + st[k].stage, key: ex.key, time: ex.time, bpm: ex.bpm, notes: st[k].notes }; }
    var player = makePlayer($1('.pl', el), { piece: piece(0) });
    function show(loadIt) {
      if (loadIt) player.load(piece(s));
      $1('.kicker', el).textContent = 'Stage ' + (s + 1) + ' of ' + st.length;
      $1('h3', el).textContent = st[s].stage; $1('.say', el).textContent = st[s].say;
      $('.stagebar i', el).forEach(function (b, k) { b.className = k < s ? 'did' : k === s ? 'now' : ''; });
      $1('[data-d="-1"]', el).disabled = s === 0; $1('[data-d="1"]', el).disabled = s === st.length - 1;
    }
    el.addEventListener('click', function (e) { var d = e.target.getAttribute && e.target.getAttribute('data-d'); if (!d) return; s = Math.max(0, Math.min(st.length - 1, s + +d)); show(true); });
    show(false);
  };
  $('[data-w]').forEach(function (el) { W[el.getAttribute('data-w')](el); });

  /* ---------- Train screen ---------- */
  var trainMode = 'play', onlyWeak = false, micOn = false, micCb = null;
  function micStop() { if (micCb) { Mic.off(micCb); micCb = null; } }
  leaving.push(function () { micStop(); micOn = false; });
  function renderTrain() {
    micStop();
    var el = document.getElementById('train'), sel = (store.trainSets || ['open', 'da']).filter(function (k) { return NSET[k]; });
    if (!sel.length) sel = ['open'];
    el.innerHTML = '<div class="w"><h4>What to train</h4><div class="row" style="margin-top:8px">' + NSETS.map(function (s) { return '<button type="button" class="btn small" data-set="' + s.key + '" aria-pressed="' + (sel.indexOf(s.key) >= 0) + '">' + esc(s.name) + ' <span class="note">' + knownSet(s) + '/' + s.items.length + '</span></button>'; }).join('') +
      '</div><div class="row" style="margin-top:10px"><button type="button" class="btn small" data-mode="play" aria-pressed="' + (trainMode === 'play') + '">Play the note</button><button type="button" class="btn small" data-mode="name" aria-pressed="' + (trainMode === 'name') + '">Name the note</button><button type="button" class="btn small" data-mode="find" aria-pressed="' + (trainMode === 'find') + '">Find the finger</button>' +
      '<button type="button" class="btn small" data-weak="1" aria-pressed="' + onlyWeak + '">Only ones I have not mastered</button></div></div><div class="tbody"></div>';
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-set');
      if (k) { var i = sel.indexOf(k); if (i >= 0) sel.splice(i, 1); else sel.push(k); store.trainSets = sel; save(); renderTrain(); }
      else if (b.getAttribute('data-mode')) { trainMode = b.getAttribute('data-mode'); renderTrain(); }
      else if (b.getAttribute('data-weak')) { onlyWeak = !onlyWeak; renderTrain(); }
    };
    var body = $1('.tbody', el);
    if (trainMode !== 'play') { var q = document.createElement('div'); body.appendChild(q); makeQuiz(q, { kind: trainMode, sets: sel, title: trainMode === 'find' ? 'Which string and finger?' : 'Name the note' }); return; }
    var seen = {}, pool = [];
    sel.forEach(function (k) { NSET[k].items.forEach(function (it) { if (!seen[it.id]) { seen[it.id] = 1; pool.push(it); } }); });
    if (onlyWeak) pool = pool.filter(function (p) { return status(p.id) < 2; });
    if (!pool.length) { body.innerHTML = '<div class="w"><p>Nothing left to drill in this selection. Every note here is marked as known. Turn off the filter or pick another set.</p></div>'; return; }
    body.innerHTML = '<div class="w trainer"><div class="two"><div class="t-pic"></div><div style="width:100%;min-width:0"><div class="kicker tk"></div><h2 style="margin:2px 0 6px">Play this note</h2><div class="reveal"></div><div class="row" style="margin:8px 0 4px"><button type="button" class="btn small" data-a="show">Show the answer</button><button type="button" class="btn small" data-a="hear">Hear it</button><button type="button" class="btn small" data-a="skip">Skip</button><button type="button" class="btn small" data-a="mic" aria-pressed="' + micOn + '">Check me with the microphone</button></div><p class="note live" style="min-height:1.5em;margin:4px 0 0"></p></div></div>' +
      '<div class="rate"><button type="button" data-r="0">Missed it</button><button type="button" data-r="1">Shaky</button><button type="button" data-r="2">Got it</button></div><p class="note ts" style="margin-bottom:0"></p></div>';
    var cur = null, reveal = $1('.reveal', body), ts = $1('.ts', body), live = $1('.live', body), hits = 0, sum = 0, locked = false, miss = 0;
    function weight(p) { var r = store.items[p.id]; if (!r) return 3; return r.miss ? 6 : r.s === 2 ? 1 : 4; }
    function counts() { $('[data-set]', el).forEach(function (sb) { var s = NSET[sb.getAttribute('data-set')]; $1('.note', sb).textContent = knownSet(s) + '/' + s.items.length; }); }
    function next() {
      var total = 0, c = pool.filter(function (p) { return pool.length < 2 || p !== cur; });
      c.forEach(function (p) { total += weight(p); });
      var x = Math.random() * total; cur = c[c.length - 1];
      for (var i = 0; i < c.length; i++) { x -= weight(c[i]); if (x <= 0) { cur = c[i]; break; } }
      $1('.t-pic', body).innerHTML = onePic(cur.name, cur.set.pos); $1('.tk', body).textContent = cur.set.name;
      reveal.innerHTML = ''; hits = 0; sum = 0; miss = 0; locked = false; live.textContent = micOn ? 'Listening.' : '';
      ts.textContent = 'Known ' + pool.filter(function (p) { return status(p.id) === 2; }).length + ' of ' + pool.length + ' in this selection.';
    }
    function answer() { reveal.innerHTML = '<b>' + esc(Cello.pretty(cur.name)) + '</b>: ' + esc(Cello.describe(cur.loc).replace(/^Open/, 'open')) + '.'; }
    function rate(r) { var rr = rec(cur.id); rr.s = r === 2 ? 2 : 1; rr.miss = r === 0 ? 1 : 0; touchDay(); save(); counts(); }
    function hear(f) {
      if (locked || !cur) return;
      if (!f) { hits = 0; sum = 0; return; }
      var c = 1200 * Math.log(f / Cello.freq(cur.midi)) / Math.LN2;
      if (Math.abs(c) < 35) { hits++; sum += c; live.textContent = 'That is the note. Hold it.'; } else { hits = 0; sum = 0; if (++miss > 6) live.textContent = 'Hearing ' + Cello.pretty(Cello.nameOf(Cello.nearest(f).midi)) + '. Not this one yet.'; }
      if (hits >= 5) {
        var avg = Math.round(sum / hits); locked = true; answer(); rate(Math.abs(avg) <= 15 ? 2 : 1);
        live.textContent = 'Found it, ' + (Math.abs(avg) <= 8 ? 'in tune.' : Math.abs(avg) + ' cents ' + (avg < 0 ? 'flat.' : 'sharp.'));
        setTimeout(function () { if (body.isConnected && micOn) next(); }, 1600);
      }
    }
    function micStart() {
      live.textContent = 'Asking for the microphone.'; drone(null);
      Mic.on(hear).then(function () { micCb = hear; micOn = true; live.textContent = 'Listening.'; $1('[data-a=mic]', body).setAttribute('aria-pressed', 'true'); },
        function () { micOn = false; live.textContent = 'The microphone is not available here. Rate yourself with the buttons below.'; $1('[data-a=mic]', body).setAttribute('aria-pressed', 'false'); });
    }
    body.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var a = b.getAttribute('data-a'), r = b.getAttribute('data-r');
      if (a === 'show') answer();
      else if (a === 'hear') tone(cur.midi, 1);
      else if (a === 'skip') next();
      else if (a === 'mic') { if (micCb) { micStop(); micOn = false; b.setAttribute('aria-pressed', 'false'); live.textContent = ''; } else micStart(); }
      else if (r !== null) { rate(+r); next(); }
    };
    next();
    if (micOn) micStart();
  }

  /* ---------- Practice screen ---------- */
  (function () {
    var pad = document.getElementById('timer-pad'), read = document.getElementById('timer-read'), hint = document.getElementById('timer-hint'),
        splitBtn = document.getElementById('t-split'), split = false, marks = [];
    function stats() {
      var s = store.sessions, total = s.reduce(function (a, b) { return a + b.ms; }, 0);
      document.getElementById('st-today').textContent = mins(minutesOn(today()));
      document.getElementById('st-week').textContent = mins(weekMs());
      document.getElementById('st-count').textContent = s.length;
      document.getElementById('st-total').textContent = hours(total);
      document.getElementById('times').innerHTML = s.slice(-8).reverse().map(function (x) { var d = new Date(x.d + 'T12:00:00'); return '<li>' + d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' + (x.ms < 60000 ? '<1' : mins(x.ms)) + ' min</li>'; }).join('') || '<li class="empty">No sessions yet</li>';
      var sp = s.filter(function (x) { return x.p; }).slice(-5), n = sp.length;
      [['c', 0], ['f', 1], ['l', 2]].forEach(function (k) { document.getElementById('sp-' + k[0]).textContent = n ? clock(sp.reduce(function (a, b) { return a + b.p[k[1]]; }, 0) / n) : '–'; });
      if (n) {
        var tot = sp.reduce(function (a, b) { return a + b.ms; }, 0), big = [0, 1, 2].map(function (k) { return [sp.reduce(function (a, b) { return a + b.p[k]; }, 0) / tot, k]; }).sort(function (a, b) { return b[0] - a[0]; })[0];
        document.getElementById('sp-note').textContent = 'Average of your last ' + n + ' three-part session' + (n > 1 ? 's' : '') + '. ' + ['Tone work', 'Skill work', 'Playing music'][big[1]] + ' takes ' + Math.round(big[0] * 100) + '% of your time.';
      } else document.getElementById('sp-note').textContent = 'No three-part sessions yet.';
    }
    function idle(msg) { hint.textContent = msg || (split ? 'Tap to start. Then tap when tone work is done, when skill work is done, and when you finish.' : 'Tap or press Space to start a session. Tap again to finish.'); }
    mainWatch = makeWatch(pad, read, function (ms) {
      if (ms < 20000) { idle('Under 20 seconds, so nothing was logged. Tap to start again.'); return; }
      var sess = { d: today(), ms: ms };
      if (split && marks.length === 2) sess.p = [Math.round(marks[0]), Math.round(marks[1] - marks[0]), Math.round(ms - marks[1])];
      store.sessions.push(sess); if (store.sessions.length > 2000) store.sessions = store.sessions.slice(-2000);
      touchDay(); save(); stats(); idle('Logged ' + (ms < 60000 ? 'under a minute' : mins(ms) + ' minutes') + '. Tap to start another.');
    }, function () { marks = []; hint.textContent = split ? 'Tone work. Tap when you move on to skill work.' : 'Session running. Tap or press Space to finish.'; }, clock, false);
    mainWatch.tap = function () {
      if (split && marks.length < 2) { marks.push(mainWatch.elapsed()); hint.textContent = marks.length === 1 ? 'Skill work. Tap when you move on to music.' : 'Music. Tap when you finish.'; }
      else mainWatch.stop();
    };
    splitBtn.addEventListener('click', function () { if (mainWatch.running()) return; split = !split; splitBtn.setAttribute('aria-pressed', String(split)); splitBtn.textContent = 'Three-part session: ' + (split ? 'on' : 'off'); idle(); });
    document.getElementById('t-undo').addEventListener('click', function () { store.sessions.pop(); save(); stats(); });
    document.getElementById('t-clear').addEventListener('click', function () {
      var b = this; if (b.getAttribute('data-arm')) { store.sessions = []; save(); stats(); b.removeAttribute('data-arm'); b.textContent = 'Clear all'; }
      else { b.setAttribute('data-arm', '1'); b.textContent = 'Press again to clear'; setTimeout(function () { b.removeAttribute('data-arm'); b.textContent = 'Clear all'; }, 3000); }
    });
    stats();
  })();

  /* ---------- Music screen ---------- */
  (function () {
    var el = document.getElementById('library'), html = '', jobs = [];
    function block(title, note, list) { if (!list.length) return; var id = 'lib-' + jobs.length; html += '<div class="libgroup"><h3>' + esc(title) + '</h3>' + (note ? '<p class="note">' + esc(note) + '</p>' : '') + '<div class="pieces" id="' + id + '"></div></div>'; jobs.push([id, list]); }
    block('Scales', 'In the order the course teaches them. Play each against a drone on its first note.', PIECES.filter(function (p) { return p.kind === 'scale'; }));
    [[1, 'Open strings', 'Right hand only.'], [2, 'First tunes', 'D and A strings.'], [3, 'All four strings', 'First position with the second finger, slurs and dotted rhythms.'], [4, 'Extensions', 'Familiar tunes moved into keys that open the hand.'], [5, 'Shifting', 'Into fourth position and back.'], [6, 'Bach', '']].forEach(function (g) {
      block('Level ' + g[0] + ': ' + g[1], g[2], PIECES.filter(function (p) { return p.level === g[0] && p.kind !== 'scale'; }));
    });
    el.innerHTML = html;
    jobs.forEach(function (j) { cards(document.getElementById(j[0]), j[1]); });
  })();
  dots();

  /* ---------- Home screen ---------- */
  function renderHome() {
    var cur = currentLevel(), L = LEVELS[cur], total = store.sessions.reduce(function (a, b) { return a + b.ms; }, 0), st = streak(), k, days = [], hi = 0;
    for (k = 13; k >= 0; k--) { var m = minutesOn(daysAgo(k)) / 60000; days.push(m); hi = Math.max(hi, m); }
    var trend;
    if (hi > 0) {
      var w = 600, h = 120, bw = (w - 20) / 14;
      trend = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Minutes practised on each of the last 14 days"><line x1="10" x2="' + (w - 10) + '" y1="' + (h - 14) + '" y2="' + (h - 14) + '" stroke="var(--line)"/>' +
        days.map(function (m, i) { var bh = m / hi * (h - 34); return '<rect x="' + (10 + i * bw + 5).toFixed(1) + '" y="' + (h - 14 - Math.max(bh, m ? 3 : 0)).toFixed(1) + '" width="' + (bw - 10).toFixed(1) + '" height="' + Math.max(bh, m ? 3 : 0).toFixed(1) + '" rx="4" fill="var(--accent)"' + (i === 13 ? '' : ' opacity="0.6"') + '/>'; }).join('') + '</svg>' +
        '<p class="note" style="margin:6px 0 0">Minutes practised on each of the last 14 days. Today is on the right. The longest day was ' + Math.round(hi) + ' minutes.</p>';
    } else trend = '<p class="note" style="margin:0">Log a practice session and your last two weeks show up here.</p>';
    var skill = [
      ['Set up and tune', 'Sit, set the endpin, tune all four strings, and name them on the staff.', '#level-0', 'Open Level 0'],
      ['Bow hold and open strings', 'Rebuild the bow hold three times, then one open-string study with the metronome.', '#level-1', 'Open the studies'],
      ['D major and one tune', 'The scale against a D drone, then two bars at a time of this week\'s tune.', '#level-2', 'Open Level 2'],
      ['Low strings and slurs', 'C major over two octaves, then the slur study. Finish with the note trainer.', '#level-3', 'Open Level 3'],
      ['One extension key', 'This week\'s scale against a drone, then its study. Close the hand between tries.', '#level-4', 'Open Level 4'],
      ['Shifts', 'The fourth-position study as slow slides, then the G major scale over two octaves.', '#level-5', 'Open Level 5'],
      ['One long-term skill', 'Vibrato, the Prelude or a hymn bass line. Stay on one all week.', '#level-6', 'Open Level 6']
    ][cur];
    document.getElementById('home').innerHTML =
      '<div class="hero"><div><div class="kicker">Your next step · Level ' + cur + '</div><h1 style="margin:6px 0 8px">' + esc(L.t) + '</h1><p style="margin-top:0">' + esc(L.s) + '. Working toward: <b>' + esc(L.goal) + '</b>.</p>' +
      '<p class="row"><a class="btn primary" href="#level-' + cur + '">Continue Level ' + cur + '</a><a class="btn" href="#practice">Practice</a><a class="btn" href="#train">Train</a><a class="btn" href="#example">Play along</a></p></div><div class="pic">' + Cello.picture(92) + '</div></div>' +
      '<div class="tiles"><div><b>' + mins(weekMs()) + '</b><span>Min, 7 days</span></div><div><b>' + hours(total) + '</b><span>Total hours</span></div><div><b>' + store.sessions.length + '</b><span>Sessions</span></div><div><b>' + knownNotes() + '<small style="font-size:0.6em;color:var(--muted)">/' + NOTECOUNT + '</small></b><span>Notes known</span></div><div><b>' + knownPieces() + '<small style="font-size:0.6em;color:var(--muted)">/' + PIECES.length + '</small></b><span>Music known</span></div><div><b>' + st + '</b><span>Day streak</span></div></div>' +
      '<div class="card trend">' + trend + '</div>' +
      '<h3>Today, 30 minutes</h3><div class="plan3"><div class="card"><b class="t">5 min · Tone</b><h4>Tune and warm up</h4><p>Tune, then long slow bows on each open string. Listen for one even sound.</p><a class="btn small" href="#practice">Tuner and timer</a></div>' +
      '<div class="card"><b class="t">15 min · Skill</b><h4>' + esc(skill[0]) + '</h4><p>' + esc(skill[1]) + '</p><a class="btn small" href="' + skill[2] + '">' + esc(skill[3]) + '</a></div>' +
      '<div class="card"><b class="t">10 min · Music</b><h4>Play something through</h4><p>One tune from start to finish without stopping for mistakes. This part is the point.</p><a class="btn small" href="#library">Open the music</a></div></div>' +
      '<h3>The course</h3><div class="ladder">' + LEVELS.map(function (l, n) { var g = gate(n); return '<a href="#level-' + n + '" class="' + (g.done === g.all ? 'done' : n === cur ? 'cur' : '') + '"><span class="num">' + (g.done === g.all ? '✓' : n) + '</span><span><b>' + esc(l.t) + '</b><small>' + esc(l.s) + '</small><span class="meter"><i style="width:' + Math.round(100 * g.done / g.all) + '%"></i></span></span><span class="goal">' + esc(l.goal) + '<br>' + g.done + '/' + g.all + '</span></a>'; }).join('') + '</div>' +
      '<p class="note">The time ranges assume about 30 minutes on most days. Adults pick up the reading and the ideas quickly and the physical habits slowly. Both are normal, and twenty minutes every day beats two hours on Saturday.</p>';
  }

  /* ---------- router ---------- */
  function route() {
    var name = (location.hash || '#home').slice(1);
    if (!$1('.view[data-view="' + name + '"]')) name = 'home';
    view = name; closeModal(); drone(null); leaving.forEach(function (f) { f(); });
    $('.view').forEach(function (v) { v.classList.toggle('on', v.getAttribute('data-view') === name); });
    var tab = name.indexOf('level-') === 0 ? 'level' : name;
    $('nav.tabs a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-tab') === tab); });
    $1('nav.tabs a[data-tab=level]').setAttribute('href', '#level-' + currentLevel());
    if (name === 'home') renderHome();
    if (name === 'train') renderTrain();
    if (tab === 'level') lvnav();
    relayout();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
