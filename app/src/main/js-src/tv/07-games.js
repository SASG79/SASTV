  // ================================================================ الألعاب: المسابقة
  var QTIME = 20000, SHAPES = ['▲', '◆', '●', '■'];
  var qz = { mode: 'quiz', phase: 'lobby', total: 10, cat: 'الكل', order: [], qi: 0, start: 0, answers: {}, results: {} };
  var qzTimer = null;
  function quizQuestion() { return qz.order[qz.qi]; }
  // أنواع الألعاب اللي تشتغل بنظام المسابقة (كل لاعب يجاوب من جواله)
  var MODES = {
    quiz: { title: 'مسابقة العائلة', icon: 'trophy', time: 20000 },
    tf: { title: 'صح أم خطأ', icon: 'check', time: 12000 },
    flags: { title: 'أعلام وعواصم', icon: 'globe', time: 15000 },
    math: { title: 'تحدي الرياضيات', icon: 'calc', time: 15000 },
    proverb: { title: 'أكمل المثل', icon: 'quote', time: 15000 }
  };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function withOptions(q, right, wrong, cat) {
    var o = shuffle([right].concat(wrong.slice(0, 3)));
    return { q: q, o: o, a: o.indexOf(right), cat: cat };
  }
  function buildQuestions(mode, n) {
    var out = [], i;
    if (mode === 'quiz') {
      return shuffle(D.quiz.filter(function (q) { return qz.cat === 'الكل' || q.cat === qz.cat; })).slice(0, n);
    }
    if (mode === 'tf') {
      shuffle(D.quiz.slice()).slice(0, n).forEach(function (q) {
        var truth = Math.random() < .5, shown = truth ? q.o[q.a] : q.o.filter(function (x, k) { return k !== q.a; })[rnd(q.o.length - 1)];
        out.push({ q: q.q + '\nالجواب: ' + shown, o: ['صح ✓', 'خطأ ✗'], a: truth ? 0 : 1, cat: q.cat });
      });
      return out;
    }
    if (mode === 'flags') {
      var F = D.flags;
      shuffle(F.slice()).slice(0, n).forEach(function (f, k) {
        var others = shuffle(F.filter(function (x) { return x !== f; }));
        var type = k % 3;
        if (type === 0) out.push(withOptions('لمن هذا العلم؟  ' + f[0], f[1], others.map(function (x) { return x[1]; }), 'أعلام'));
        else if (type === 1) out.push(withOptions('ما عاصمة ' + f[1] + '؟', f[2], others.filter(function (x) { return x[2] !== f[2]; }).map(function (x) { return x[2]; }), 'عواصم'));
        else out.push(withOptions(f[2] + ' عاصمة أي دولة؟', f[1], others.map(function (x) { return x[1]; }), 'عواصم'));
      });
      return out;
    }
    if (mode === 'math') {
      for (i = 0; i < n; i++) {
        var lvl = Math.min(2, Math.floor(i / Math.max(1, n / 3))), op = rnd(3), a, b, r, txt;
        if (op === 0) { a = 10 + rnd(lvl ? 90 : 40); b = 5 + rnd(lvl ? 90 : 40); r = a + b; txt = a + ' + ' + b; }
        else if (op === 1) { a = 20 + rnd(lvl ? 80 : 40); b = 2 + rnd(a - 2); r = a - b; txt = a + ' − ' + b; }
        else { a = 2 + rnd(lvl > 1 ? 18 : 9); b = 2 + rnd(lvl ? 11 : 8); r = a * b; txt = a + ' × ' + b; }
        var wrong = [], d = [1, 2, 10, -1, -2, -10, 3, 5];
        shuffle(d).forEach(function (x) { var w = r + x; if (w >= 0 && w !== r && wrong.indexOf(w) < 0 && wrong.length < 3) wrong.push(w); });
        var q = withOptions('كم يساوي  \u2066' + txt + '\u2069  ؟', String(r), wrong.map(String), 'رياضيات');
        out.push(q);
      }
      return out;
    }
    if (mode === 'proverb') {
      shuffle(D.proverbs.slice()).slice(0, n).forEach(function (p) { out.push(withOptions(p[0], p[1], p[2], 'أمثال')); });
      return out;
    }
    return out;
  }
  function renderQuiz() {
    var s = $('quiz'); s.innerHTML = '';
    if (qz.phase === 'lobby') {
      var M = MODES[qz.mode];
      s.appendChild(el('div', 'head', '<span class="hic">' + icon(M.icon) + '</span><div><h1>' + M.title + '</h1><span class="sub">كل لاعب ينضم من جواله ويجاوب منه</span></div>'));
      var j = el('div', 'join');
      j.innerHTML = '<div class="qr" id="qrQuiz"></div><div style="flex:1"><div style="font-size:1.2rem;color:var(--muted)">امسح الرمز أو افتح الرابط واكتب اسمك:</div><div class="url">' + esc(net.url || 'متاح عند التشغيل على التلفزيون') + '</div><div class="players" id="qzPlayers" style="margin-top:1rem"></div></div>';
      s.appendChild(j);
      if (net.url) renderQR(j.querySelector('#qrQuiz'), phoneLink());
      var opts = el('div', 'head');
      var cats = ['الكل', 'إسلامية', 'السعودية', 'علوم', 'منوعة'];
      var bCat = el('div', 'btn f', 'الفئة: ' + qz.cat);
      bCat._act = function () { qz.cat = cats[(cats.indexOf(qz.cat) + 1) % cats.length]; bCat.textContent = 'الفئة: ' + qz.cat; };
      var bNum = el('div', 'btn f', 'عدد الأسئلة: ' + qz.total);
      bNum._act = function () { qz.total = qz.total === 5 ? 10 : qz.total === 10 ? 15 : 5; bNum.textContent = 'عدد الأسئلة: ' + qz.total; };
      var bStart = el('div', 'btn f gold', '▶ ابدأ اللعب'); bStart.setAttribute('data-first', '1');
      bStart._act = startQuiz;
      opts.appendChild(bStart); if (qz.mode === 'quiz') opts.appendChild(bCat); opts.appendChild(bNum);
      s.appendChild(opts);
      renderQuizPlayers();
    } else if (qz.phase === 'question' || qz.phase === 'reveal') {
      var q = quizQuestion();
      s.appendChild(el('div', 'quiz-meta', '<span>سؤال ' + (qz.qi + 1) + ' من ' + qz.order.length + ' • ' + q.cat + '</span><div class="timer" id="qzTime">' + Math.ceil(QTIME / 1000) + '</div><span id="qzAnswered"></span>'));
      s.appendChild(el('div', 'quiz-q' + (qz.mode === 'math' || qz.mode === 'flags' ? ' big' : ''), esc(q.q).replace(/\n/g, '<br>')));
      var o = el('div', 'opts' + (q.o.length === 2 ? ' two' : ''));
      q.o.forEach(function (txt, i) {
        var cnt = 0; for (var p in qz.answers) if (qz.answers[p].choice === i) cnt++;
        var cls = 'opt o' + i + (qz.phase === 'reveal' ? (i === q.a ? ' right' : ' dim') : '');
        o.appendChild(el('div', cls, '<span class="sh">' + SHAPES[i] + '</span>' + esc(txt) + (qz.phase === 'reveal' ? '<span class="cnt">' + cnt + '</span>' : '')));
      });
      s.appendChild(o);
      var pl = el('div', 'players'); pl.id = 'qzPlayers'; s.appendChild(pl);
      renderQuizPlayers();
      if (qz.phase === 'reveal') {
        var nb = el('div', 'btn f gold', qz.qi + 1 < qz.order.length ? 'السؤال التالي ◀' : 'النتائج 🏆');
        nb._act = nextQuestion; nb.setAttribute('data-first', '1');
        var w = el('div', 'head'); w.appendChild(nb); s.appendChild(w);
        setFocus(nb);
      }
    } else if (qz.phase === 'end') {
      s.appendChild(el('div', 'head', '<span class="hic">' + icon('trophy') + '</span><div><h1>النتائج النهائية</h1></div>'));
      var b = el('div', 'board');
      leaderboard().forEach(function (p, i) {
        b.appendChild(el('div', 'r' + (i === 0 ? ' first' : ''), '<span>' + (['🏆', '2.', '3.'][i] || (i + 1) + '.') + ' ' + esc(p.name) + '</span><b>' + p.score + '</b>'));
      });
      s.appendChild(b);
      var h = el('div', 'head');
      var again = el('div', 'btn f gold', '↻ العب مرة ثانية'); again._act = function () { qz.phase = 'lobby'; renderQuiz(); setFocus(focusables()[0]); publish(); };
      var out = el('div', 'btn f', 'رجوع للألعاب'); out._act = function () { qz.phase = 'lobby'; back(); };
      h.appendChild(again); h.appendChild(out); s.appendChild(h);
      setFocus(again);
    }
  }
  function leaderboard() { return Object.keys(players).map(function (k) { return { pid: k, name: players[k].name, score: players[k].score }; }).sort(function (a, b) { return b.score - a.score; }); }
  function renderQuizPlayers() {
    var box = $('qzPlayers'); if (!box) return;
    box.innerHTML = '';
    var ids = Object.keys(players);
    if (!ids.length) { box.innerHTML = '<span style="color:var(--muted);font-size:1.1rem">بانتظار اللاعبين…</span>'; return; }
    ids.forEach(function (k) {
      var ans = qz.answers[k], res = qz.results[k];
      var mark = qz.phase === 'question' ? (ans ? ' ✓' : '') : qz.phase === 'reveal' ? (res && res.correct ? ' +' + res.points : ' ✗') : '';
      box.appendChild(el('div', 'player-chip' + (ans && qz.phase === 'question' ? ' ok' : ''), '<span class="dot"></span>' + esc(players[k].name) + (qz.phase !== 'lobby' ? ' • ' + players[k].score : '') + mark));
    });
    var a = $('qzAnswered'); if (a) a.textContent = 'أجاب ' + Object.keys(qz.answers).length + ' من ' + ids.length;
  }
  function startQuiz() {
    if (!Object.keys(players).length) { toast('انضم لاعب واحد على الأقل من جواله'); return; }
    QTIME = MODES[qz.mode].time; qz.gid = (qz.gid || 0) + 1;
    qz.order = buildQuestions(qz.mode, qz.total);
    for (var k in players) players[k].score = 0;
    qz.qi = 0; askQuestion();
  }
  function askQuestion() {
    qz.phase = 'question'; qz.answers = {}; qz.results = {}; qz.start = Date.now();
    renderQuiz(); setFocus(null); publish();
    clearInterval(qzTimer);
    qzTimer = setInterval(function () {
      var left = Math.max(0, QTIME - (Date.now() - qz.start));
      var t = $('qzTime'); if (t) t.textContent = Math.ceil(left / 1000);
      if (left <= 0) reveal();
    }, 200);
  }
  function reveal() {
    if (qz.phase !== 'question') return;
    clearInterval(qzTimer);
    var q = quizQuestion();
    Object.keys(players).forEach(function (k) {
      var a = qz.answers[k];
      if (a && a.choice === q.a) {
        var pts = 500 + Math.round(500 * Math.max(0, QTIME - a.t) / QTIME);
        players[k].score += pts; qz.results[k] = { correct: true, points: pts };
      } else qz.results[k] = { correct: false, points: 0 };
    });
    qz.phase = 'reveal'; renderQuiz(); publish();
  }
  function nextQuestion() {
    if (qz.qi + 1 < qz.order.length) { qz.qi++; askQuestion(); }
    else { qz.phase = 'end'; renderQuiz(); publish(); }
  }
  [].forEach.call(document.querySelectorAll('[data-mode]'), function (t) {
    t._act = function () { qz.mode = t.getAttribute('data-mode'); go('quiz'); };
  });
  $('games').querySelector('[data-go="quiz"]')._act = function () { qz.mode = 'quiz'; go('quiz'); };
  hooks.quiz = {
    enter: function () { qz.phase = 'lobby'; renderQuiz(); extraState = quizState; },
    leave: function () { clearInterval(qzTimer); extraState = null; },
    back: function () { if (qz.phase !== 'lobby') { clearInterval(qzTimer); qz.phase = 'lobby'; renderQuiz(); setFocus(focusables()[0]); publish(); return true; } return false; },
    players: function () { renderQuizPlayers(); },
    answer: function (pid, ev) {
      if (current !== 'quiz' || qz.phase !== 'question' || ev.qi !== qz.qi || qz.answers[pid]) return;
      var c = parseInt(ev.choice, 10); if (!(c >= 0 && c < quizQuestion().o.length)) return;
      if (!players[pid]) players[pid] = { name: 'لاعب', score: 0 };
      qz.answers[pid] = { choice: c, t: Date.now() - qz.start };
      renderQuizPlayers(); publish();
      if (Object.keys(qz.answers).length >= Object.keys(players).length) setTimeout(reveal, 600);
    }
  };
  function quizState() {
    var st = { phase: qz.phase, qi: qz.qi, gid: qz.gid || 0, title: MODES[qz.mode].title, total: qz.order.length };
    if (qz.phase === 'question' || qz.phase === 'reveal') {
      var q = quizQuestion();
      st.q = q.q; st.o = q.o; st.left = Math.max(0, QTIME - (Date.now() - qz.start));
      st.answered = Object.keys(qz.answers);
      if (qz.phase === 'reveal') { st.a = q.a; st.results = qz.results; }
    }
    return st;
  }

  // ================================================================ الألعاب: إكس-أو
  var xo = { b: [], turn: 'X', over: false, mode: 'ai', score: { X: 0, O: 0, D: 0 } };
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function xoWinner(b) {
    for (var i = 0; i < LINES.length; i++) { var l = LINES[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { w: b[l[0]], line: l }; }
    return b.every(function (c) { return c; }) ? { w: 'D' } : null;
  }
  function xoNew() { xo.b = ['', '', '', '', '', '', '', '', '']; xo.turn = 'X'; xo.over = false; renderXO(); }
  function renderXO() {
    var s = $('xo'); s.innerHTML = '';
    s.appendChild(el('div', 'head', '<span class="hic">' + icon('xo') + '</span><div><h1>إكس-أو</h1><span class="sub">' + (xo.mode === 'ai' ? 'أنت ✕ ضد التلفزيون ◯' : 'لاعب ✕ ضد لاعب ◯') + '</span></div>'));
    var wrap = el('div', 'xo-wrap'), grid = el('div', 'xo');
    var res = xoWinner(xo.b);
    xo.b.forEach(function (v, i) {
      var c = el('div', 'cell f' + (v ? ' ' + v.toLowerCase() : '') + (res && res.line && res.line.indexOf(i) >= 0 ? ' win' : ''), v === 'X' ? '✕' : v === 'O' ? '◯' : '');
      c.dataset.i = i;
      c._act = function () { xoPlay(i); };
      grid.appendChild(c);
    });
    var side = el('div', 'side');
    var status = res ? (res.w === 'D' ? 'تعادل 👍' : (res.w === 'X' ? '❌' : '⭕') + ' فاز!') : 'الدور على ' + (xo.turn === 'X' ? '❌' : '⭕');
    side.appendChild(el('div', 'big', status));
    side.appendChild(el('div', 'score', '<div>❌ ' + xo.score.X + '</div><div>⭕ ' + xo.score.O + '</div><div>👍 ' + xo.score.D + '</div>'));
    var bn = el('div', 'btn f gold', '↻ جولة جديدة'); bn._act = xoNew;
    var bm = el('div', 'btn f', 'الوضع: ' + (xo.mode === 'ai' ? 'ضد التلفزيون' : 'لاعبين'));
    bm._act = function () { xo.mode = xo.mode === 'ai' ? '2p' : 'ai'; xo.score = { X: 0, O: 0, D: 0 }; xoNew(); setFocus($('xo').querySelector('.cell')); };
    side.appendChild(bn); side.appendChild(bm);
    wrap.appendChild(grid); wrap.appendChild(side); s.appendChild(wrap);
  }
  function xoPlay(i) {
    if (xo.over || xo.b[i]) return;
    if (xo.mode === 'ai' && xo.turn === 'O') return;
    xoPlace(i);
    if (!xo.over && xo.mode === 'ai') setTimeout(xoAI, 450);
  }
  function xoPlace(i) {
    var fi = focused && focused.dataset ? focused.dataset.i : null;
    xo.b[i] = xo.turn;
    var res = xoWinner(xo.b);
    if (res) { xo.over = true; xo.score[res.w]++; } else xo.turn = xo.turn === 'X' ? 'O' : 'X';
    renderXO();
    var cells = $('xo').querySelectorAll('.cell');
    if (res) setFocus($('xo').querySelector('.btn.gold')); else if (fi != null) setFocus(cells[fi]);
  }
  function xoAI() {
    if (xo.over || current !== 'xo') return;
    var b = xo.b, empty = [];
    b.forEach(function (v, i) { if (!v) empty.push(i); });
    function find(p) { for (var k = 0; k < empty.length; k++) { var t = b.slice(); t[empty[k]] = p; var r = xoWinner(t); if (r && r.w === p) return empty[k]; } return -1; }
    var m = find('O');
    if (m < 0) m = find('X');
    if (m < 0 || Math.random() < .15) {
      if (!b[4] && Math.random() > .2) m = 4;
      else { var corners = [0, 2, 6, 8].filter(function (c) { return !b[c]; }); m = corners.length && Math.random() > .3 ? corners[Math.floor(Math.random() * corners.length)] : empty[Math.floor(Math.random() * empty.length)]; }
    }
    xoPlace(m);
  }
  hooks.xo = { enter: function () { xoNew(); var c = $('xo').querySelectorAll('.cell')[4]; setTimeout(function () { setFocus(c); }, 0); } };

  // ================================================================ الألعاب: الذاكرة
  var mem = { cards: [], open: [], moves: 0, start: 0, lock: false, timer: null };
  var EMOJI = ['🕌', '🌙', '⭐', '📿', '🐪', '🌴', '☕', '🕋'];
  function memNew() {
    mem.cards = shuffle(EMOJI.concat(EMOJI)).map(function (e) { return { e: e, done: false }; });
    mem.open = []; mem.moves = 0; mem.start = 0; mem.lock = false;
    renderMem();
    setFocus($('memory').querySelector('.card'));
  }
  function renderMem() {
    var s = $('memory'); s.innerHTML = '';
    var best = localStorage.getItem('sastv_mem_best');
    s.appendChild(el('div', 'head', '<span class="hic">' + icon('cards') + '</span><div><h1>لعبة الذاكرة</h1><span class="sub">افتح بطاقتين متشابهتين</span></div>'));
    var wrap = el('div', 'xo-wrap'), grid = el('div', 'mem');
    mem.cards.forEach(function (c, i) {
      var d = el('div', 'card f' + (c.done ? ' done' : '') + (mem.open.indexOf(i) >= 0 ? ' open' : ''), '<span class="face">' + c.e + '</span>');
      d.dataset.i = i; d._act = function () { memFlip(i); };
      grid.appendChild(d);
    });
    var side = el('div', 'side');
    side.appendChild(el('div', 'big', 'المحاولات: <span id="memMoves">' + mem.moves + '</span>'));
    side.appendChild(el('div', 'score', '<div>⏱ <span id="memTime">0</span> ث</div><div>🏅 أفضل: ' + (best || '—') + '</div>'));
    var bn = el('div', 'btn f gold', '↻ لعبة جديدة'); bn._act = memNew; side.appendChild(bn);
    wrap.appendChild(grid); wrap.appendChild(side); s.appendChild(wrap);
  }
  function memFlip(i) {
    var c = mem.cards[i];
    if (mem.lock || c.done || mem.open.indexOf(i) >= 0) return;
    if (!mem.start) { mem.start = Date.now(); clearInterval(mem.timer); mem.timer = setInterval(function () { var t = $('memTime'); if (t) t.textContent = Math.floor((Date.now() - mem.start) / 1000); }, 500); }
    mem.open.push(i);
    var cards = $('memory').querySelectorAll('.card');
    cards[i].classList.add('open');
    if (mem.open.length === 2) {
      mem.moves++; $('memMoves').textContent = mem.moves;
      var a = mem.open[0], b = mem.open[1];
      if (mem.cards[a].e === mem.cards[b].e) {
        mem.cards[a].done = mem.cards[b].done = true; mem.open = [];
        cards[a].classList.add('done'); cards[b].classList.add('done');
        if (mem.cards.every(function (x) { return x.done; })) {
          clearInterval(mem.timer);
          var best = parseInt(localStorage.getItem('sastv_mem_best') || '0', 10);
          if (!best || mem.moves < best) { try { localStorage.setItem('sastv_mem_best', mem.moves); } catch (e) { } toast('🎉 رقم قياسي جديد: ' + mem.moves + ' محاولة'); }
          else toast('🎉 أحسنت! أنهيتها في ' + mem.moves + ' محاولة');
          setTimeout(function () { renderMem(); setFocus($('memory').querySelector('.btn.gold')); }, 900);
        }
      } else {
        mem.lock = true;
        setTimeout(function () { cards[a].classList.remove('open'); cards[b].classList.remove('open'); mem.open = []; mem.lock = false; }, 900);
      }
    }
  }
  hooks.memory = { enter: memNew, leave: function () { clearInterval(mem.timer); } };

