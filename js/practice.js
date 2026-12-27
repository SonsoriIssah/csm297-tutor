/* Practice pages: midsem-style lessons, practice questions, stage tests, drills, step-by-step builds, written answers. */
(function () {
  'use strict';
  var A = App, $ = A.$, $$ = A.$$, md = A.md, block = A.block, S = A.S, esc = A.esc, li = A.li;
  A.seed = function () { return (Math.random() * 4294967296) >>> 0; };

  /* ---------- the typed-answer box, used everywhere ---------- */
  A.inputs = function (q, name) { return q.a.map(function (_, i) { return '<input name="' + name + '" data-b="' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + (q.a.length > 1 ? 'Blank ' + (i + 1) : 'Your answer') + '" placeholder="' + (q.a.length > 1 ? 'Blank ' + (i + 1) : 'Type the missing word') + '">'; }).join(''); };
  function why(q, r) { // what to say about a wrong answer
    return r.blanks.map(function (b, i) { var n = q.a.length > 1 ? 'Blank ' + (i + 1) + ': ' : ''; return b.ok ? '' : b.why ? '<p>' + n + md(b.why) + '</p>' : b.near ? '<p>' + n + 'You have the right word, but the spelling is off. A computer-marked test may not accept it.</p>' : ''; }).join('');
  }
  A.whyWrong = why;
  A.fillBox = function (el, q, done, more) {
    el.innerHTML = '<p class="qtext">' + md(q.q) + '</p><form class="ask">' + A.inputs(q, 'x') + '<button class="btn primary">Check</button>' + (more || '') + '</form><div class="res" aria-live="polite"></div>';
    var f = $('form', el), box = $$('input', f);
    f.onsubmit = function (e) {
      e.preventDefault(); var r = E.check(q, box.map(function (x) { return x.value; }));
      if (r.blanks.some(function (b) { return b.empty; })) { $('.res', el).innerHTML = '<p class="muted">Type an answer first. A guess is fine.</p>'; return; }
      box.forEach(function (x, i) { x.className = r.blanks[i].ok ? 'ok' : 'bad'; });
      $('.res', el).innerHTML = '<div class="fb ' + (r.ok ? 'ok">Correct.' : 'bad">Not right. The answer is ' + q.a.map(function (a) { return '“' + esc(E.alts(a)[0]) + '”'; }).join(' and ') + '.') + '</div>' + (r.ok ? '' : why(q, r));
      done(r.ok, r);
    };
    return box;
  };
  var also = function (q) { var x = q.a.map(function (a) { return E.alts(a).slice(1); }), n = [].concat.apply([], x); return n.length ? '<p class="small muted">Also accepted: ' + n.map(function (y) { return esc(y); }).join(', ') + '.</p>' : ''; };

  /* ---------- a midsem-style question and its lesson ---------- */
  A.lesson = function (q) {
    var h = function (t, b) { return b ? '<h2>' + t + '</h2>' + b : ''; }, ul = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>'; };
    return h('What it is really asking', '<p>' + md(q.ask) + '</p>') + h('What to know first', ul(q.need)) + h('The idea, from the beginning', q.idea.map(block).join('')) +
      h('Work it out', '<ol class="steps">' + q.steps.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ol>') +
      h('The answer', '<p class="qtext">' + md(E.fill(q)) + '</p>' + also(q)) + (q.note ? '<div class="note warn"><p><strong>Check this one:</strong> ' + md(q.note) + '</p></div>' : '') +
      h('Why other answers are wrong', '<ul class="plain">' + q.wrong.map(function (w) { return '<li><strong>' + md(E.alts(w[0])[0]) + '</strong>: ' + md(w[1]) + '</li>'; }).join('') + '</ul>') +
      '<div class="note"><p><strong>Remember:</strong> ' + md(q.tip) + '</p></div>' + (q.src ? '<p class="small muted">Where it is taught: ' + md(q.src) + '</p>' : '') +
      '<h2>Try a new one</h2><div class="card"><div id="pr"></div><details><summary>Hint</summary><div><p>' + md(q.pr.hint) + '</p></div></details><div id="prs"></div></div>';
  };
  A.route('m', function (id) {
    var q = A.byId(C.m, id); if (!q) return false; var i = C.m.indexOf(q), t = A.topic(q.t);
    A.show('Midsem-style question ' + (i + 1), '<p>' + A.tag(q) + '</p><div id="qb"></div><div id="ls"></div><div class="navrow">' + (i ? '<a class="btn" href="#/m/' + C.m[i - 1].id + '">← Previous</a>' : '<span></span>') + (C.m[i + 1] ? '<a class="btn" href="#/m/' + C.m[i + 1].id + '">Next question →</a>' : '<a class="btn" href="#/mid">Back to the list</a>') + '</div>',
      { crumbs: '<a href="#/mid">Midsem-style questions</a> / <a href="#/topic/' + t.id + '">' + A.nm(t) + '</a>', bm: A.plain(q.q) });
    var open = function () {
      if ($('#pr')) return; $('#ls').innerHTML = A.lesson(q); var b = $('#tm'); if (b) b.remove();
      A.fillBox($('#pr'), { q: q.pr.q, a: q.pr.a, wrong: q.pr.wrong }, function () { $('#prs').innerHTML = '<p>' + md(q.pr.sol) + '</p>'; });
    };
    A.fillBox($('#qb'), q, function (ok) { A.mark(q.id, ok); open(); }, '<button type="button" class="btn" id="tm">Teach me first</button>'); $('#tm').onclick = open;
  });

  /* ---------- a practice question ---------- */
  A.opts = function (q, order, o) { // o: {pick, reveal}
    return (q.code ? A.code(q.code) : '') + '<div class="opts">' + order.map(function (ix, i) {
      var p = q.opts[ix], cls = o.reveal ? (ix === 0 ? ' right' : o.pick === ix ? ' wrong' : '') : o.pick === ix ? ' sel' : '';
      return '<button type="button" class="opt' + cls + '" data-ix="' + ix + '"' + (o.reveal ? ' disabled' : '') + ' aria-pressed="' + (o.pick === ix) + '"><b>' + 'ABCDEF'[i] + '</b><span>' + md(p[0]) + (o.reveal && p[1] ? '<span class="why">' + (ix === 0 ? '✓ ' : '✗ ') + md(p[1]) + '</span>' : '') + '</span></button>';
    }).join('') + '</div>';
  };
  A.route('q', function (id) {
    var q = A.byId(C.q, id); if (!q) return false; var list = C.q.filter(function (x) { return x.t === q.t; }), i = list.indexOf(q), t = A.topic(q.t);
    A.show('Question ' + (i + 1) + ' of ' + list.length, '<p>' + A.tag(q) + '</p><div id="qb" aria-live="polite"></div><div id="ex"></div><div class="navrow">' + (i ? '<a class="btn" href="#/q/' + list[i - 1].id + '">← Previous</a>' : '<span></span>') + (list[i + 1] ? '<a class="btn" id="nx" href="#/q/' + list[i + 1].id + '">Next question →</a>' : '<a class="btn" id="nx" href="#/test/' + q.t + '">Take the stage test →</a>') + '</div>',
      { crumbs: '<a href="#/bank">Question bank</a> / <a href="#/bank/' + q.t + '">' + A.nm(t) + '</a>', bm: A.plain(q.q) });
    var after = function () { $('#nx').classList.add('primary'); $('#ex').innerHTML = (q.why ? '<div class="note"><p><strong>Why:</strong> ' + md(q.why) + '</p></div>' : '') + (q.extra ? block({ extra: q.extra }) : '') + (q.k === 'fill' ? also(q) : '') + '<p><a href="#/topic/' + q.t + '/' + q.s + '">Go to the part of the lesson that teaches this</a></p><button class="btn" id="again">Try it again</button>'; $('#again').onclick = function () { $('#ex').innerHTML = ''; draw(); }; };
    var order = E.rng(A.seed()).shuffle((q.opts || []).map(function (_, n) { return n; }));
    function draw(pick) {
      if (q.k === 'fill') { A.fillBox($('#qb'), q, function (ok) { A.mark(q.id, ok); after(); }); return; }
      var rev = pick !== undefined;
      $('#qb').innerHTML = '<p class="qtext">' + md(q.q) + '</p>' + (rev ? '<div class="fb ' + (pick === 0 ? 'ok">Correct.' : 'bad">Not this one. The right answer is ' + 'ABCDEF'[order.indexOf(0)] + '.') + '</div>' : '') + A.opts(q, order, { pick: pick, reveal: rev });
      if (rev) after(); else $$('.opt', $('#qb')).forEach(function (b) { b.onclick = function () { var p = +b.dataset.ix; A.mark(q.id, p === 0); draw(p); }; });
    }
    draw();
  });

  /* ---------- stage test: 6 questions, 5 to pass ---------- */
  A.route('test', function (id) {
    var t = A.topic(id); if (!t || t.soon) return false; var r = E.rng(A.seed()), qs = r.sample(A.pool(id), 6), ord = qs.map(function (q) { return q.opts ? r.shuffle(q.opts.map(function (_, i) { return i; })) : null; }), pick = {}, rd = A.ready(), nx = rd[rd.indexOf(t) + 1];
    A.show('Stage test: ' + (t.short || t.title), '<p>Six questions. Five right opens the next stage. Nothing is marked until you press the button at the end.</p><form id="tf">' + qs.map(function (q, i) { return '<div class="card" data-i="' + i + '"><p><strong>Question ' + (i + 1) + '</strong></p><p class="qtext">' + md(q.q) + '</p>' + (q.opts ? '<div class="ob"></div>' : '<div class="ask">' + A.inputs(q, 't' + i) + '</div>') + '<div class="res"></div></div>'; }).join('') + '<div class="toolbar"><button class="btn primary">Mark my test</button></div></form><div id="tr" aria-live="polite"></div>', { crumbs: '<a href="#/path">Checklist</a> / <a href="#/topic/' + id + '">' + A.nm(t) + '</a>', star: false });
    var cards = $$('#tf .card');
    function opts(i, rev) { $('.ob', cards[i]).innerHTML = A.opts(qs[i], ord[i], { pick: pick[i], reveal: rev }); if (!rev) $$('.opt', cards[i]).forEach(function (b) { b.onclick = function () { pick[i] = +b.dataset.ix; opts(i); }; }); }
    qs.forEach(function (q, i) { if (q.opts) opts(i); });
    $('#tf').onsubmit = function (e) {
      e.preventDefault(); if ($('#tr').innerHTML) return; var n = 0;
      qs.forEach(function (q, i) {
        var ok, h = ''; if (q.opts) { ok = pick[i] === 0; opts(i, true); } else { var bx = $$('input', cards[i]), c = E.check(q, bx.map(function (x) { return x.value; })); ok = c.ok; bx.forEach(function (x, j) { x.disabled = true; x.className = c.blanks[j].ok ? 'ok' : 'bad'; }); h = ok ? '' : why(q, c); }
        if (ok) n++; S.ans[q.id] = { ok: ok ? 1 : 0 };
        $('.res', cards[i]).innerHTML = '<div class="fb ' + (ok ? 'ok">Correct.' : 'bad">Not right.' + (q.opts ? '' : ' The answer is ' + q.a.map(function (a) { return '“' + esc(E.alts(a)[0]) + '”'; }).join(' and ') + '.')) + '</div>' + h + (ok ? '' : '<p><a href="' + (q.k ? '#/topic/' + q.t + '/' + q.s : '#/m/' + q.id) + '">Learn this one</a></p>');
      });
      var o = S.stage[id] || { best: 0 }; S.stage[id] = { best: Math.max(o.best, n), passed: o.passed || n >= 5 ? 1 : 0 }; A.save(); $('#tf .toolbar').remove();
      $('#tr').innerHTML = '<div class="fb ' + (n >= 5 ? 'ok">You passed with ' : 'bad">You got ') + n + ' out of 6.' + (n >= 5 ? '' : ' You need 5. Read the parts you missed, then try six new questions.') + '</div><div class="toolbar">' + (n >= 5 && nx ? '<a class="btn primary" href="#/topic/' + nx.id + '">Go to ' + A.nm(nx) + '</a>' : '') + '<button class="btn" id="re">Try six new questions</button><a class="btn" href="#/path">Checklist</a></div>';
      $('#re').onclick = A.go; $('#tr').scrollIntoView({ block: 'center' });
    };
  });

  /* ---------- drills ---------- */
  A.clock = function (el) { var t0 = Date.now(); clearInterval(A.tick); var f = function () { var s = Math.floor((Date.now() - t0) / 1000); el.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }; f(); A.tick = setInterval(f, 500); return function () { clearInterval(A.tick); return Math.round((Date.now() - t0) / 1000); }; };
  var secs = function (s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  A.route('drills', function () {
    A.show('Timed drills', '<p>Each drill makes a new problem every time and marks every part. The target time is a guide, not a limit.</p><ul class="list">' + A.gens().map(function (g) { var d = S.drill[g]; return li('#/drill/' + g, md(E.gen[g].name), d ? d.full + ' full marks' + (d.best ? ', best ' + secs(d.best) : '') : 'target ' + secs(E.gen[g].time), d && d.full ? 1 : 2); }).join('') + '</ul>');
  });
  A.partHTML = function (p, i, pre) { var id = (pre || 'p') + i; return '<div class="part" data-p="' + i + '"><label class="lab" for="' + id + '">' + md(p.label) + '</label>' + (p.code ? A.code(p.code) : '') + (p.type === 'num' ? '<input id="' + id + '" inputmode="numeric" autocomplete="off">' : '<select id="' + id + '"><option value="">Choose…</option>' + p.opts.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>') + '<div class="why"></div></div>'; };
  A.markParts = function (box, d) {
    var n = 0; $$('.part', box).forEach(function (el, i) { var p = d.parts[i], v = $('input,select', el).value, ok = E.same2(p, v); if (ok) n++; el.classList.add(ok ? 'ok' : 'bad'); $('input,select', el).disabled = true; $('.why', el).innerHTML = '<span class="mk">' + (ok ? '✓ Right. ' : '✗ ' + (v === '' ? 'Left empty. ' : '') + 'Answer: ' + esc(p.type === 'num' ? p.ans : p.opts.filter(function (o) { return o[0] === p.ans; })[0][1]) + '. ') + '</span>' + md(p.why); }); return n;
  };
  A.route('drill', function (g) {
    var G = Object.prototype.hasOwnProperty.call(E.gen, g) && E.gen[g]; if (!G) return false; var d = G.make(E.rng(A.seed())), t = A.topic(G.topic), stop;
    A.show(G.name, '<div class="mockbar"><span class="grow">Target ' + secs(G.time) + '</span><span class="timer" id="tm">0:00</span></div>' + d.ask.map(function (b) { return b.tb ? (b.h ? '<div class="rel"><h4>' + b.h + '</h4>' : '') + A.table(b.tb, 'rel') + (b.h ? '</div>' : '') : block(b); }).join('') + '<form id="df">' + d.parts.map(function (p, i) { return A.partHTML(p, i); }).join('') + '<div class="toolbar"><button class="btn primary">Check my answers</button></div></form><div id="dr" aria-live="polite"></div>',
      { crumbs: '<a href="#/drills">Timed drills</a> / <a href="#/topic/' + t.id + '">' + A.nm(t) + '</a>' });
    stop = A.clock($('#tm'));
    $('#df').onsubmit = function (e) {
      e.preventDefault(); if ($('#dr').innerHTML) return; var s = stop(), n = A.markParts($('#df'), d), full = n === d.parts.length, o = S.drill[g] || { tries: 0, full: 0, best: 0 };
      o.tries++; if (full) { o.full++; o.best = o.best ? Math.min(o.best, s) : s; } S.drill[g] = o; A.save(); $('#df .toolbar').remove();
      $('#dr').innerHTML = '<div class="fb ' + (full ? 'ok' : 'bad') + '">' + n + ' of ' + d.parts.length + ' right in ' + secs(s) + '.</div>' + (d.after ? (Array.isArray(d.after) ? '' : '<h2>What each statement did</h2>') + block(d.after) : '') + '<div class="toolbar"><button class="btn primary" id="new">New problem</button><a class="btn" href="#/topic/' + t.id + '">Read the lesson</a></div>';
      $('#new').onclick = A.go;
    };
  });

  /* ---------- build it step by step ---------- */
  A.newLines = function (a, b) { // which lines of b are not in a (longest common run of lines)
    a = a ? a.split('\n') : []; b = b.split('\n'); var L = [], i, j; for (i = a.length; i >= 0; i--) { L[i] = []; for (j = b.length; j >= 0; j--) L[i][j] = i === a.length || j === b.length ? 0 : a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); }
    var out = {}; i = j = 0; while (j < b.length) { if (i < a.length && a[i] === b[j]) { i++; j++; } else if (i < a.length && L[i + 1][j] >= L[i][j + 1]) i++; else out[j++] = 1; } return out;
  };
  A.route('build', function (id) {
    if (!id) { A.show('Build it step by step', '<p>Each step asks a question. Think of your answer first, then show the next piece. The new part is highlighted.</p>' + C.topics.map(function (t) { var ws = C.w.filter(function (w) { return w.t === t.id; }); return ws.length ? '<h2>' + md(t.title) + '</h2><ul class="list">' + ws.map(function (w) { return li('#/build/' + w.id, md(w.title), w.steps.length + ' steps', S.built[w.id] ? 1 : 2); }).join('') + '</ul>' : ''; }).join('')); return; }
    var w = A.byId(C.w, id); if (!w) return false; var n = 0;
    A.show(w.title, w.intro.map(block).join('') + '<div class="dots" aria-hidden="true">' + w.steps.map(function () { return '<i></i>'; }).join('') + '</div><div id="wk"></div><div id="aq" class="card" aria-live="polite"></div>', { crumbs: '<a href="#/build">Build it step by step</a> / <a href="#/topic/' + w.t + '">' + A.nm(A.topic(w.t)) + '</a>' });
    function draw() {
      $$('.dots i').forEach(function (d, i) { d.className = i < n ? 'on' : ''; });
      var cur = n && w.steps[n - 1], nl = n && !w.erd && A.newLines(n > 1 ? w.steps[n - 2].add : '', cur.add), box = $('#wk .tw'), at = box ? box.scrollLeft : 0;
      $('#wk').innerHTML = n ? (w.erd ? A.erd(C.erd[w.erd], E.erd.sets(w.steps, n)) : A.code(cur.add, function (i) { return nl[i]; })) + '<p>' + md(cur.why) + '</p>' : '';
      if ((box = $('#wk .tw'))) box.scrollLeft = at; // keep the same part of a wide diagram in view
      if (n < w.steps.length) { $('#aq').innerHTML = '<p><strong>Step ' + (n + 1) + ' of ' + w.steps.length + '.</strong> ' + md(w.steps[n].ask) + '</p><div class="toolbar"><button class="btn primary" id="sh">I have my answer, show it</button>' + (n ? '<button class="btn" id="bk">Back a step</button>' : '') + '</div>'; $('#sh').onclick = function () { n++; draw(); }; if (n) $('#bk').onclick = function () { n--; draw(); }; }
      else { if (!S.built[id]) { S.built[id] = 1; A.save(); } $('#aq').innerHTML = w.end.map(block).join('') + '<div class="toolbar"><button class="btn" id="rs">Start again</button><a class="btn primary" href="#/build">More builds</a></div>'; $('#rs').onclick = function () { n = 0; draw(); }; }
    }
    draw();
  });

  /* ---------- write it yourself ---------- */
  A.route('write', function (id) {
    if (!id) { A.show('Write it yourself', '<p>Write your answer first, then compare it with a model answer and give yourself the marks. The marks are this site’s suggestion, because no marking scheme has been given.</p>' + C.topics.map(function (t) { var ws = C.wr.filter(function (w) { return w.t === t.id; }); return ws.length ? '<h2>' + md(t.title) + '</h2><ul class="list">' + ws.map(function (w) { var m = S.wr[w.id]; return li('#/write/' + w.id, md(w.title), m ? m.s + '/' + w.marks : w.marks + ' marks', m ? 1 : 2); }).join('') + '</ul>' : ''; }).join('')); return; }
    var w = A.byId(C.wr, id); if (!w) return false; var i = C.wr.indexOf(w), o = S.wr[id] || {};
    A.show(w.title, '<p><span class="pill">' + w.marks + ' marks, suggested</span><span class="pill">Written for this site</span></p>' + w.q.map(block).join('') + '<label for="ta" class="muted small">Your answer</label><textarea class="paper" id="ta" spellcheck="false" style="min-height:190px">' + esc(o.txt || '') + '</textarea><div class="toolbar"><button class="btn primary" id="cmp">Compare with the model answer</button></div><div id="md"></div><div class="navrow">' + (i ? '<a class="btn" href="#/write/' + C.wr[i - 1].id + '">← Previous</a>' : '<span></span>') + (C.wr[i + 1] ? '<a class="btn" href="#/write/' + C.wr[i + 1].id + '">Next →</a>' : '') + '</div>',
      { crumbs: '<a href="#/write">Write it yourself</a> / <a href="#/topic/' + w.t + '">' + A.nm(A.topic(w.t)) + '</a>' });
    $('#cmp').onclick = function () {
      var txt = $('#ta').value.trim(); if (txt.length < 15 && !$('#md').dataset.asked) { $('#md').dataset.asked = 1; $('#md').innerHTML = '<div class="note warn"><p>Write something first, even if you are unsure. You remember more that way. Press the button again to see the answer anyway.</p></div>'; return; }
      $('#md').innerHTML = '<h2>Model answer</h2><div class="card">' + w.model.map(block).join('') + '</div><h2>Give yourself the marks</h2><p>Tick what your answer has.</p><div class="scheme">' + w.points.map(function (p, n) { return '<label><input type="checkbox" data-m="' + p[0] + '" data-n="' + n + '"' + (o.on && o.on.indexOf(n) >= 0 ? ' checked' : '') + '><span class="g">' + md(p[1]) + '</span><span class="m">' + p[0] + '</span></label>'; }).join('') + '</div><p><strong id="tot"></strong></p>';
      var upd = function () { var s = 0, on = []; $$('#md input').forEach(function (c) { if (c.checked) { s += +c.dataset.m; on.push(+c.dataset.n); } }); $('#tot').textContent = 'Your mark: ' + s + ' out of ' + w.marks; o = S.wr[id] = { s: s, on: on, txt: $('#ta').value }; A.save(); };
      $$('#md input').forEach(function (c) { c.onchange = upd; }); upd();
    };
  });
})();
