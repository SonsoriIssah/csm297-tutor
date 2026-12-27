/* The mock exam: choose a version, sit it against the clock, mark it, review it.
   A started exam is kept in S.exam, so closing the page does not lose it. S.used counts how often each question
   has come, so that the next paper prefers new ones. Only topics whose lesson is ready are used. */
(function () {
  'use strict';
  var A = App, $ = A.$, $$ = A.$$, md = A.md, block = A.block, S = A.S, esc = A.esc;
  // a = short questions in section A, b = problems with new data in section B, c = the kinds of written question in section C
  var V = {
    short: { name: 'Short version', mins: 60, a: 20, b: 1, c: ['sql'] },
    long: { name: 'Long version', mins: 150, a: 40, b: 2, c: ['theory', 'sql', 'design'] }
  };
  var KIND = { theory: 'Theory', sql: 'SQL', design: 'Design' };
  A.mockVersions = Object.keys(V); A.V = V;
  var hrs = function (m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && r ? ' ' : '') + (r || !h ? r + ' minutes' : ''); };
  var sum = function (l) { return l.reduce(function (a, b) { return a + b; }, 0); };

  /* ---------- put a paper together ---------- */
  function least(arr, key, r) { return r.shuffle(arr).sort(function (a, b) { return (S.used[key(a)] || 0) - (S.used[key(b)] || 0); }); } // the least used ones first
  var qkey = function (q) { return (q.k ? 'q:' : 'm:') + q.id; }, find = function (k) { return A.byId(k[0] === 'm' ? C.m : C.q, k.slice(2)); };
  A.mockBuild = function (v, seed) {
    var x = V[v], r = E.rng(seed), rd = A.ready(), need = {}, order = r.shuffle(rd), a = [], b = [], c = [], i;
    for (i = 0; i < x.a; i++) { var t = order[i % order.length].id; need[t] = (need[t] || 0) + 1; } // every topic gets a fair share
    Object.keys(need).forEach(function (tp) { least(A.pool(tp), qkey, r).slice(0, need[tp]).forEach(function (q) { a.push(qkey(q)); }); });
    least(A.gens(), function (g) { return 'g:' + g; }, r).forEach(function (g) { if (b.length < x.b && !b.some(function (y) { return E.gen[y[0]].topic === E.gen[g].topic; })) b.push([g, (r.n() * 4294967296) >>> 0]); });
    x.c.forEach(function (kind) { c.push(least(C.wr.filter(function (w) { return (w.g || 'theory') === kind; }), function (w) { return 'w:' + w.id; }, r)[0].id); });
    return { v: v, seed: seed, t0: Date.now(), a: r.shuffle(a), b: b, c: c, pick: {}, txt: {}, part: {}, wr: {} };
  };
  function open(ex) { // turn the saved names back into full questions
    return {
      a: ex.a.map(find), ord: function (q, i) { return E.rng(ex.seed + i * 101).shuffle(q.opts.map(function (_, n) { return n; })); },
      b: ex.b.map(function (y) { var d = E.gen[y[0]].make(E.rng(y[1])); d.g = y[0]; return d; }), c: ex.c.map(function (id) { return A.byId(C.wr, id); })
    };
  }
  A.mockOpen = open;
  A.mockMax = function (P) { return P.a.length + sum(P.b.map(function (d) { return d.parts.length; })) + sum(P.c.map(function (w) { return w.marks; })); };
  var ask = function (d) { return d.ask.map(function (b) { return b.tb ? (b.h ? '<div class="rel"><h4>' + b.h + '</h4>' : '') + A.table(b.tb, 'rel') + (b.h ? '</div>' : '') : block(b); }).join(''); };

  /* ---------- choose ---------- */
  A.route('mock', function () {
    if (S.exam.v && V[S.exam.v]) return S.exam.t1 ? mark() : resume();
    A.show('Mock exam', '<p>Every paper has different questions, from all the topics that are ready. Sit it like the real thing: phone away, no notes, pen and paper for section C.</p><div class="note"><p>The format of your real exam has not been given to this site. So there are two versions, and the marks and times are this site’s own choice.</p></div>' +
      A.mockVersions.map(function (v) { var x = V[v]; return '<div class="card"><h2 style="margin-top:0">' + x.name + '</h2><p>' + hrs(x.mins) + '</p><ul><li><strong>Section A:</strong> ' + x.a + ' short questions, 1 mark each. In some you choose the answer, and in others you type the missing word, as in the midsem.</li><li><strong>Section B:</strong> ' + (x.b > 1 ? x.b + ' problems' : '1 problem') + ' with new data, 1 mark for each part</li><li><strong>Section C:</strong> ' + (x.c.length > 1 ? 'three questions to write: theory, SQL, and design' : 'one SQL question to write') + '</li></ul><button class="btn primary" data-v="' + v + '">Start the ' + x.name.toLowerCase() + '</button></div>'; }).join('') +
      (S.mocks.length ? '<h2>Your results</h2><ul class="list">' + S.mocks.slice().reverse().map(function (m) { return '<li><span class="grow">' + esc(m.d) + ', ' + esc(m.v) + '<br><span class="small muted">' + m.p.map(function (p) { return esc(p[0]) + ' ' + p[1] + '/' + p[2]; }).join(', ') + '</span></span><strong>' + m.s + ' / ' + m.x + '</strong></li>'; }).join('') + '</ul>' : ''));
    $$('[data-v]').forEach(function (b) {
      b.onclick = function () {
        var ex = S.exam = A.mockBuild(b.dataset.v, A.seed()); ex.a.concat(ex.b.map(function (y) { return 'g:' + y[0]; }), ex.c.map(function (id) { return 'w:' + id; })).forEach(function (k) { S.used[k] = (S.used[k] || 0) + 1; });
        A.save(); sit(); window.scrollTo(0, 0);
      };
    });
  });
  function resume() {
    var x = V[S.exam.v], left = x.mins - Math.floor((Date.now() - S.exam.t0) / 60000);
    A.show('Mock exam', '<div class="card"><p><strong>You have an exam open:</strong> ' + x.name.toLowerCase() + ', ' + (left > 0 ? hrs(left) + ' left.' : 'the time is over.') + ' The clock keeps running while you are away.</p><div class="toolbar"><button class="btn primary" id="cont">Go back to it</button><button class="btn" id="drop">Throw it away</button></div></div>', { star: false });
    $('#cont').onclick = function () { sit(); window.scrollTo(0, 0); };
    $('#drop').onclick = function () { S.exam = {}; A.save(); A.go(); };
  }

  /* ---------- sit ---------- */
  function sit() {
    var ex = S.exam, x = V[ex.v], P = open(ex), late;
    A.show('Mock exam: ' + x.name.toLowerCase(), '<div class="mockbar"><span class="grow">Time left <span class="timer" id="tm"></span></span><span class="muted" id="cn"></span></div><p id="late" aria-live="polite"></p><p>This paper has ' + A.mockMax(P) + ' marks. Answer everything. Your answers are saved as you go.</p>' +
      '<h2>Section A: short questions (' + P.a.length + ' marks)</h2><div id="qa">' + P.a.map(function (q, i) { return '<div class="card" data-q="' + i + '"><h3>' + (i + 1) + '.</h3><p class="qtext">' + md(q.q) + '</p>' + (q.opts ? '<div class="ob"></div>' : '<div class="ask">' + A.inputs(q, 'a' + i) + '</div>') + '</div>'; }).join('') + '</div>' +
      '<h2>Section B: work it out (' + sum(P.b.map(function (d) { return d.parts.length; })) + ' marks)</h2>' + P.b.map(function (d, n) { return '<div class="card" data-prob="' + n + '"><h3>Problem ' + (n + 1) + '</h3>' + ask(d) + d.parts.map(function (p, i) { return A.partHTML(p, i, 'b' + n + 'p'); }).join('') + '</div>'; }).join('') +
      '<h2>Section C: write your answer (' + sum(P.c.map(function (w) { return w.marks; })) + ' marks)</h2>' + P.c.map(function (w, i) { return '<div class="card"><h3>Question ' + (i + 1) + ' <span class="muted">(' + w.marks + ' marks)</span></h3>' + w.q.map(block).join('') + '<details' + (ex.wr[i] ? ' open' : '') + '><summary>Type your answer here instead of on paper</summary><div><textarea class="paper" data-w="' + i + '" aria-label="Answer to question ' + (i + 1) + '" spellcheck="false" autocapitalize="off" autocomplete="off">' + esc(ex.wr[i] || '') + '</textarea></div></details></div>'; }).join('') +
      '<div class="toolbar"><button class="btn primary" id="fin">Finish and mark</button></div><p id="left" aria-live="polite"></p>', { star: false });
    var soon = function () { clearTimeout(late); late = setTimeout(A.save, 400); };
    var open_ = function () { return P.a.filter(function (q, i) { return q.opts ? ex.pick[i] === undefined : !(ex.txt[i] || []).some(function (t) { return t && t.trim(); }); }).length; }, count = function () { $('#cn').textContent = P.a.length - open_() + ' of ' + P.a.length + ' in section A'; }; count();
    $$('#qa [data-q]').forEach(function (card, i) {
      var q = P.a[i];
      if (q.opts) { var ord = P.ord(q, i), draw = function () { $('.ob', card).innerHTML = A.opts(q, ord, { pick: ex.pick[i] }); $$('.opt', card).forEach(function (b) { b.onclick = function () { ex.pick[i] = +b.dataset.ix; draw(); count(); A.save(); var s = $('.opt.sel', card); if (s) s.focus({ preventScroll: true }); }; }); }; draw(); }
      else $$('input', card).forEach(function (b, j) { b.value = (ex.txt[i] || [])[j] || ''; b.oninput = function () { (ex.txt[i] = ex.txt[i] || [])[j] = b.value; count(); soon(); }; });
    });
    $$('[data-prob]').forEach(function (card, n) { $$('input,select', card).forEach(function (b, i) { b.value = (ex.part[n] || [])[i] || ''; b.oninput = b.onchange = function () { (ex.part[n] = ex.part[n] || [])[i] = b.value; soon(); }; }); });
    $$('[data-w]').forEach(function (t) { t.oninput = function () { ex.wr[t.dataset.w] = t.value; soon(); }; });
    clearInterval(A.tick);
    var show = function () {
      var el = $('#tm'); if (!el) return; var s = Math.max(0, x.mins * 60 - Math.floor((Date.now() - ex.t0) / 1000)); el.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); el.classList.toggle('low', s < 300);
      if (!s && !$('#late').innerHTML) $('#late').innerHTML = '<strong>Time is up.</strong> In the real exam you would stop here. Draw a line under your work. Anything after the line does not count.';
    }; show(); A.tick = setInterval(show, 500);
    $('#fin').onclick = function () {
      var n = open_(); if (n && !this.dataset.sure) { this.dataset.sure = 1; $('#left').textContent = n + ' question' + (n > 1 ? 's' : '') + ' in section A ' + (n > 1 ? 'have' : 'has') + ' no answer. Press again to finish anyway.'; return; }
      clearTimeout(late); ex.t1 = Date.now(); P.a.forEach(function (q, i) { S.ans[q.id] = { ok: right(ex, q, i) ? 1 : 0 }; }); A.save(); mark(); window.scrollTo(0, 0);
    };
  }
  function right(ex, q, i) { return q.opts ? ex.pick[i] === 0 : E.check(q, ex.txt[i] || []).ok; }

  /* ---------- mark and review ---------- */
  function mark() {
    var ex = S.exam, x = V[ex.v], P = open(ex), max = A.mockMax(P), secs = Math.round((ex.t1 - ex.t0) / 1000), lost = {}, a = 0, b = 0;
    var link = function (t) { return '<a href="#/topic/' + t + '">' + A.nm(A.topic(t)) + '</a>'; }, miss = function (t, n) { if (n) lost[t] = (lost[t] || 0) + n; };
    clearInterval(A.tick); ex.on = ex.on || {};
    P.a.forEach(function (q, i) { if (right(ex, q, i)) a++; else miss(q.t, 1); });
    var again = function (q, i) {
      var ok = right(ex, q, i), r = q.opts ? null : E.check(q, ex.txt[i] || []), none = q.opts ? ex.pick[i] === undefined : r.blanks.every(function (y) { return y.empty; });
      return '<details' + (ok ? '' : ' open') + '><summary><span class="st ' + (ok ? 'ok">✓' : 'bad">✗') + '</span> Question ' + (i + 1) + ': ' + A.nm(A.topic(q.t)) + (none ? ' (no answer)' : '') + '</summary><div><p class="qtext">' + md(q.q) + '</p>' +
        (q.opts ? A.opts(q, P.ord(q, i), { pick: ex.pick[i], reveal: true }) : (none ? '' : '<p>You typed: ' + ex.txt[i].map(function (t) { return '“' + esc(t || '') + '”'; }).join(' and ') + '</p>') + '<p>The answer: ' + md(E.fill(q)) + '</p>' + (ok ? '' : A.whyWrong(q, r))) +
        (q.why ? '<p>' + md(q.why) + '</p>' : '') + '<p class="small"><a href="' + (q.k ? '#/topic/' + q.t + '/' + q.s : '#/m/' + q.id) + '">Learn this one</a></p></div></details>';
    };
    A.show('Mark your exam', '<div class="mockbar"><span class="grow">Marks so far <strong id="sofar"></strong></span><span class="muted">Time used ' + Math.floor(secs / 60) + ' min</span></div>' + (secs > x.mins * 60 ? '<div class="note warn"><p>You went over the time by ' + Math.ceil(secs / 60 - x.mins) + ' min. For section C, count only what you wrote before the time was up.</p></div>' : '') +
      '<p>Sections A and B are marked for you. For section C, compare your paper with the model answer and tick only what you really wrote. Then save your marks.</p>' +
      '<h2>Section C: mark your own writing</h2>' + P.c.map(function (w, i) {
        return '<div class="card" data-c="' + i + '"><h3>Question ' + (i + 1) + ': ' + md(w.title) + '</h3><details><summary>Show the question again</summary><div>' + w.q.map(block).join('') + '</div></details>' + (ex.wr[i] ? '<h3>Your answer</h3><pre class="mine">' + esc(ex.wr[i]) + '</pre>' : '') + '<h3>Model answer</h3>' + w.model.map(block).join('') +
          '<h3>Give yourself the marks</h3><div class="scheme">' + w.points.map(function (p, n) { return '<label><input type="checkbox" data-m="' + p[0] + '" data-n="' + n + '"' + ((ex.on[i] || []).indexOf(n) >= 0 ? ' checked' : '') + '><span class="g">' + md(p[1]) + '</span><span class="m">' + p[0] + '</span></label>'; }).join('') + '</div><p class="small">Lesson: ' + link(w.t) + '</p></div>';
      }).join('') +
      '<div id="res" aria-live="polite"><div class="toolbar"><button class="btn primary" id="msv">Save my marks</button></div></div>' +
      '<h2 id="bh">Section B</h2>' + P.b.map(function (d, n) { return '<div class="card" data-prob="' + n + '"><h3>Problem ' + (n + 1) + ': ' + md(E.gen[d.g].name) + '</h3>' + ask(d) + d.parts.map(function (p, i) { return A.partHTML(p, i, 'b' + n + 'p'); }).join('') + (d.after ? block(d.after) : '') + '<p class="small">Lesson: ' + link(E.gen[d.g].topic) + '</p></div>'; }).join('') +
      '<h2>Section A: ' + a + ' out of ' + P.a.length + '</h2><p>The ones you missed are open. Press any other question to see it again.</p>' + P.a.map(again).join(''), { star: false });
    var bmax = sum(P.b.map(function (d) { return d.parts.length; }));
    $$('[data-prob]').forEach(function (card, n) { $$('input,select', card).forEach(function (f, i) { f.value = (ex.part[n] || [])[i] || ''; }); var got = A.markParts(card, P.b[n]); b += got; miss(E.gen[P.b[n].g].topic, P.b[n].parts.length - got); });
    $('#bh').textContent = 'Section B: ' + b + ' out of ' + bmax;
    var each = function () { return $$('[data-c]').map(function (c) { return sum($$('.scheme input', c).map(function (y) { return y.checked ? +y.dataset.m : 0; })); }); };
    var total = function () { $('#sofar').textContent = a + b + sum(each()) + ' / ' + max; }; total();
    $$('.scheme input').forEach(function (y) { y.onchange = function () { $$('[data-c]').forEach(function (c, i) { ex.on[i] = $$('.scheme input', c).filter(function (z) { return z.checked; }).map(function (z) { return +z.dataset.n; }); }); A.save(); total(); }; });
    $('#msv').onclick = function () {
      var e = each(), c = sum(e), s = a + b + c; P.c.forEach(function (w, i) { miss(w.t, w.marks - e[i]); });
      var parts = [['Section A', a, P.a.length], ['Section B', b, bmax], ['Section C', c, sum(P.c.map(function (w) { return w.marks; }))]], weak = Object.keys(lost).sort(function (p, q) { return lost[q] - lost[p]; }).slice(0, 4), low = P.c.filter(function (w, i) { return e[i] < w.marks * .6; });
      S.mocks.push({ d: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), v: x.name.toLowerCase(), s: s, x: max, p: parts }); S.exam = {}; A.save(); $$('.scheme input').forEach(function (y) { y.disabled = true; });
      $('#res').innerHTML = '<h2>Your result: ' + s + ' out of ' + max + ' (' + Math.round(100 * s / max) + '%)</h2>' + A.table([['Part', 'Marks', 'Out of']].concat(parts.slice(0, 2).map(function (p) { return p.map(String); }), P.c.map(function (w, i) { return ['Section C, ' + KIND[w.g || 'theory'] + ': ' + w.title, String(e[i]), String(w.marks)]; }))) +
        (weak.length ? '<h3>Where you lost the most marks</h3><ul>' + weak.map(function (t) { return '<li>' + link(t) + ': ' + lost[t] + ' mark' + (lost[t] > 1 ? 's' : '') + '</li>'; }).join('') + '</ul>' : '') + (low.length ? '<h3>Write these again tomorrow, without looking</h3><ul>' + low.map(function (w) { return '<li><a href="#/write/' + w.id + '">' + md(w.title) + '</a></li>'; }).join('') + '</ul>' : '') +
        '<div class="toolbar"><a class="btn primary" href="#/">Go to the dashboard</a><button class="btn" id="again">New mock exam</button></div>';
      $('#again').onclick = function () { A.go(); };
    };
  }
})();
