/* Core pages: dashboard, guide, checklist, lessons, question bank, look-ups and search. */
(function () {
  'use strict';
  var KEY = 'csm297-tutor-v1', main, side, routes = {};
  var A = window.App = {};
  var $ = A.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = A.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- saved progress ---------- */
  var S = A.S = { ans: {}, stage: {}, open: {}, wr: {}, built: {}, bm: {}, drill: {}, read: {}, exam: {}, mocks: [], used: {} };
  try { var old = JSON.parse(localStorage.getItem(KEY)); if (old) Object.keys(S).forEach(function (k) { if (old[k]) S[k] = old[k]; }); } catch (e) { }
  A.save = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } nav(); };
  A.mark = function (id, ok) { S.ans[id] = { ok: ok ? 1 : 0 }; A.save(); };

  /* ---------- text, SQL and tables ---------- */
  var esc = A.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var md = A.md = function (s) {
    var codes = [];
    s = esc(s).replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return '\u0001' + (codes.length - 1) + '\u0001'; });
    s = s.replace(/___/g, '<span class="blank">?</span>').replace(/__([^_]+(?:_[^_]+)*)__/g, '<u class="pk">$1</u>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((#\/[^)]*|https:[^)]*)\)/g, '<a href="$2">$1</a>').replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    return s.replace(/\u0001(\d+)\u0001/g, function (_, i) { return '<code>' + codes[i] + '</code>'; });
  };
  A.plain = function (s) { return String(s).replace(/___/g, '…').replace(/[`*]|__/g, ''); };
  var KW = 'add all alter and any as asc avg between by cascade check column constraint count create default delete deny desc distinct drop exists foreign from full grant group having in inner insert into is join key left like max min no not null on option or order outer primary public references revoke right role select set sum table to union unique update use values view where with action'.split(' ');
  var TY = 'int integer smallint bigint decimal numeric float real char varchar nchar nvarchar date time datetime bit boolean'.split(' ');
  var RX = /(--.*$)|('(?:[^']|'')*')|\b([A-Za-z_][\w$]*)\b|\b(\d[\w.]*)/g;
  function hl(line) {
    var out = '', at = 0, m; RX.lastIndex = 0;
    while ((m = RX.exec(line))) {
      out += esc(line.slice(at, m.index)); at = m.index + m[0].length;
      var w = m[3] && m[3].toLowerCase(), up = m[3] && m[3] === m[3].toUpperCase();
      var c = m[1] ? 'c' : m[2] ? 's' : m[4] ? 'n' : up && KW.indexOf(w) >= 0 ? 'k' : up && TY.indexOf(w) >= 0 ? 'ty' : '';
      out += c ? '<span class="' + c + '">' + esc(m[0]) + '</span>' : esc(m[0]);
    }
    return out + esc(line.slice(at));
  }
  var code = A.code = function (src, isNew) {
    return '<div class="code">' + src.replace(/\s+$/, '').split('\n').map(function (l, i) {
      var ind = l.match(/^ */)[0].length;
      return '<span class="ln' + (isNew && isNew(i) ? ' new' : '') + '" style="--in:' + ind + 'ch">' + hl(l.slice(ind)) + '</span>';
    }).join('') + '</div>';
  };
  var table = A.table = function (tb, cls) {
    return '<div class="tw' + (cls ? ' ' + cls : '') + '"' + (cls ? ' tabindex="0"' : '') + '><table><thead><tr>' + tb[0].map(function (x) { return '<th>' + md(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + tb.slice(1).map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + md(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  };
  A.rel = function (name, only) { // one COMPANY table; `only` limits the columns shown
    var sc = C.db.schema[name], cs = only || sc.cols.map(function (c) { return c[0]; });
    return '<div class="rel"><h4>' + name + '</h4>' + table([cs.map(function (c) { return sc.pk.indexOf(c) >= 0 ? '__' + c + '__' : c; })].concat(C.db.state[name].map(function (r) { return E.proj(sc, r, cs).map(function (v) { return v === null ? 'NULL' : String(v); }); })), 'rel') + '</div>';
  };
  A.out = function (b) { // the result of a query; n is the full number of rows when only some are shown
    var k = b.out.length - 1, n = b.n || k; return '<div class="out"><p>Result: ' + (n ? n + ' row' + (n > 1 ? 's' : '') + (n > k ? ', the first ' + k + ' are shown' : '') : 'no rows') + '</p>' + (k ? table(b.out, 'rel') : '') + '</div>';
  };
  A.schemas = function (b) { // relation schemas with underlined keys, then the foreign keys
    var li = function (x) { return '<li>' + md(x) + '</li>'; };
    return '<ul class="schemas">' + b.schemas.map(function (x) { return li(x.replace(/^(\w+)/, '**$1**')); }).join('') + '</ul>' + (b.fks && b.fks.length ? '<p class="fkh">Foreign key' + (b.fks.length > 1 ? 's' : '') + ':</p><ul class="fks">' + b.fks.map(function (x) { return li('`' + x.replace(' -> ', '` → `') + '`'); }).join('') + '</ul>' : '');
  };
  A.erd = function (sp, st) { return '<div class="tw pic" tabindex="0" style="--w:' + E.erd.layout(sp).W + 'px">' + E.erd.svg(sp, st) + '</div>' + (E.erd.layout(sp).W > 480 ? '<p class="swipe small muted">Swipe the diagram sideways to see all of it.</p>' : ''); };
  var shapes = function () { return '<table class="shapes"><thead><tr><th>Draw this</th><th>To show this</th></tr></thead><tbody>' + E.erd.symbols.map(function (x) { return '<tr><td>' + E.erd.symbol(x[0]) + '</td><td><strong>' + x[1] + '</strong><br>' + x[2] + '</td></tr>'; }).join('') + '</tbody></table>'; };
  var NOTE = { tip: ['', '<strong>Remember:</strong> '], warn: [' warn', '<strong>Careful:</strong> '], extra: [' warn', '<strong>Added, not in your notes:</strong> '], clash: [' warn', '<strong>Your materials disagree:</strong> '], src: ['', '<strong>In your notes:</strong> '] };
  var block = A.block = function (b) {
    if (typeof b === 'string') return '<p>' + md(b) + '</p>';
    if (Array.isArray(b)) return b.map(block).join('');
    var h = '';
    if (b.h) h += '<h3>' + md(b.h) + '</h3>';
    if (b.p) h += '<p>' + md(b.p) + '</p>';
    if (b.ul) h += '<ul>' + b.ul.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>';
    if (b.ol) h += '<ol class="steps">' + b.ol.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ol>';
    if (b.tb) h += table(b.tb, b.wide || b.h === undefined && b.data ? 'rel' : '');
    if (b.code) h += code(b.code);
    if (b.out) h += A.out(b);
    if (b.schemas) h += A.schemas(b);
    if (b.rel) h += A.rel(b.rel, b.cols);
    if (b.erd) h += A.erd(typeof b.erd === 'string' ? C.erd[b.erd] : b.erd); // a diagram from data/diagrams.js, or a whole one
    if (b.fig) h += '<div class="figbox">' + E.erd.fig(b.fig) + '</div>';
    if (b.links) h += '<div class="figbox">' + E.erd.links(b.links) + '</div>';
    if (b.shapes) h += shapes();
    Object.keys(NOTE).forEach(function (k) { if (b[k]) h += '<div class="note' + NOTE[k][0] + '"><p>' + NOTE[k][1] + md(b[k]) + '</p></div>'; });
    return h;
  };
  var byId = A.byId = function (arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; };
  A.topic = function (id) { return byId(C.topics, id); };
  A.ready = function () { return C.topics.filter(function (t) { return !t.soon; }); };
  var nm = A.nm = function (t) { return md(t.short || t.title); };
  var pct = A.pct = function (a, b) { return b ? Math.round(100 * a / b) : 0; };
  A.gens = function (t) { var o = C.topics.map(function (x) { return x.id; }); return Object.keys(E.gen).filter(function (g) { return !t || E.gen[g].topic === t; }).sort(function (a, b) { return o.indexOf(E.gen[a].topic) - o.indexOf(E.gen[b].topic); }); }; // drills in course order
  A.pool = function (t) { return C.m.concat(C.q).filter(function (q) { return q.t === t; }); };
  A.href = function (q) { return '#/' + (q.k ? 'q' : 'm') + '/' + q.id; };
  A.tag = function (q) { return q.k ? q.from === 'wb' ? '<span class="pill">From your word bank</span>' : '<span class="pill">Written for this site</span>' : '<span class="pill acc">Midsem-style, reworded</span>' + (q.twice ? '<span class="pill warn">Tested twice</span>' : ''); };
  A.stats = function (t) { var qs = A.pool(t), r = 0, d = 0; qs.forEach(function (q) { var a = S.ans[q.id]; if (a) { d++; if (a.ok) r++; } }); return { n: qs.length, tried: d, right: r }; };
  A.passed = function (t) { return !!(S.stage[t] && S.stage[t].passed); };
  A.isOpen = function (t) { var r = A.ready(), i = r.indexOf(t); return i <= 0 || A.passed(r[i - 1].id) || !!S.open[t.id] || A.passed(t.id); };
  var st = A.st = function (d) { return '<span class="st ' + (d === 1 ? 'ok">✓' : d === 0 ? 'bad">✗' : '">○') + '</span>'; };
  A.li = function (href, text, right, d) { return '<li>' + (d === undefined ? '' : st(d)) + '<a class="grow" href="' + href + '">' + text + '</a>' + (right ? '<span class="muted small">' + right + '</span>' : '') + '</li>'; };

  /* ---------- side menu ---------- */
  function nav() {
    if (!side) return; var h = A.at();
    function a(href, label, cnt) { return '<a href="' + href + '"' + (h === href ? ' class="active" aria-current="page"' : '') + '><span>' + label + '</span>' + (cnt ? '<span class="count">' + cnt + '</span>' : '') + '</a>'; }
    side.innerHTML = '<h3>Start here</h3>' + a('#/', 'Dashboard') + a('#/guide', 'Exam guide') + a('#/path', 'Checklist') +
      '<h3>Topics</h3>' + C.topics.map(function (t) { var s = A.stats(t.id); return a('#/topic/' + t.id, nm(t), A.passed(t.id) ? '✓' : s.tried ? s.right + '/' + s.n : t.soon ? s.n ? 'questions only' : 'later' : ''); }).join('') +
      '<h3>Practice</h3>' + a('#/mid', 'Midsem-style questions', C.m.length) + a('#/bank', 'Question bank', C.m.length + C.q.length) + a('#/drills', 'Timed drills', Object.keys(E.gen).length) + a('#/build', 'Build it step by step', C.w.length) + a('#/write', 'Write it yourself', C.wr.length) + a('#/mock', 'Mock exam', S.exam.v ? 'open' : S.mocks.length || '') +
      '<h3>Look things up</h3>' + a('#/sheet', 'SQL and symbol sheet') + a('#/company', 'COMPANY database') + a('#/glossary', 'Glossary') + a('#/bookmarks', 'Bookmarks', Object.keys(S.bm).length || '');
  }

  /* ---------- page frame ---------- */
  A.show = function (title, html, opt) {
    opt = opt || {}; var here = A.at(), plain = A.plain(title);
    document.title = plain + ' · CSM 297 Tutor';
    main.innerHTML = (opt.crumbs ? '<div class="crumbs">' + opt.crumbs + '</div>' : '') + '<div class="head"><h1>' + md(title) + '</h1>' + (opt.star === false ? '' : '<button class="iconbtn star' + (S.bm[here] ? ' on' : '') + '" id="star" aria-pressed="' + !!S.bm[here] + '" aria-label="Bookmark this page">★</button>') + '</div>' + html;
    var b = $('#star'); if (b) b.onclick = function () { if (S.bm[here]) delete S.bm[here]; else S.bm[here] = opt.bm || plain; b.classList.toggle('on', !!S.bm[here]); b.setAttribute('aria-pressed', !!S.bm[here]); A.save(); };
  };
  A.route = function (name, fn) { routes[name] = fn; };
  A.at = function () { return A.fake || location.hash || '#/'; }; // the browser test sets A.fake to visit pages
  var go = A.go = function () {
    clearInterval(A.tick);
    var parts = A.at().slice(2).split('?')[0].split('/'), fn; try { parts = parts.map(decodeURIComponent); } catch (e) { } fn = Object.prototype.hasOwnProperty.call(routes, parts[0] || 'home') && routes[parts[0] || 'home'];
    document.body.classList.remove('menu'); $('#menuBtn').setAttribute('aria-expanded', 'false');
    if (!(fn && fn.apply(null, parts.slice(1)) !== false)) A.show('Page not found', '<p>That page does not exist. <a href="#/">Go to the dashboard</a>.</p>', { star: false });
    nav(); window.scrollTo(0, 0); if (A.started) main.focus({ preventScroll: true }); A.started = true;
  };
  A.start = function () {
    main = $('#main'); side = $('#side');
    $('#menuBtn').onclick = function () { this.setAttribute('aria-expanded', document.body.classList.toggle('menu')); };
    $('#scrim').onclick = function () { document.body.classList.remove('menu'); $('#menuBtn').setAttribute('aria-expanded', 'false'); };
    $('#themeBtn').onclick = function () { var d = document.documentElement, t = d.dataset.theme === 'dark' ? 'light' : 'dark'; d.dataset.theme = t; try { localStorage.setItem('csm297-theme', t); } catch (e) { } };
    $('#search').addEventListener('keydown', function (e) { if (e.key === 'Enter' && this.value.trim()) location.hash = '#/search/' + encodeURIComponent(this.value.trim()); });
    side.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === A.at()) document.body.classList.remove('menu'); });
    window.addEventListener('hashchange', go); go();
  };

  /* ---------- dashboard ---------- */
  A.route('home', function () {
    var rd = A.ready(), next = rd.filter(function (t) { return !A.passed(t.id); })[0] || rd[rd.length - 1], done = rd.filter(function (t) { return A.passed(t.id); }).length;
    var ids = Object.keys(S.ans), right = ids.filter(function (k) { return S.ans[k].ok; }).length, all = C.m.length + C.q.length, mids = C.m.filter(function (q) { return S.ans[q.id] && S.ans[q.id].ok; }).length;
    var weak = C.topics.map(function (t) { var s = A.stats(t.id); return { t: t, s: s, p: pct(s.right, s.tried) }; }).filter(function (x) { return x.s.tried >= 3 && x.p < 75; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 3);
    A.show(ids.length || done ? 'Welcome back' : 'Learn databases from zero', (ids.length || done ? '' : '<p>This site teaches CSM 297 as if nobody has explained it to you before. Read a lesson, answer the questions, then pass a short test to open the next stage.</p>') +
      (S.exam.v ? '<div class="card"><p><strong>You have a mock exam open.</strong></p><div class="toolbar"><a class="btn primary" href="#/mock">Go back to it</a></div></div>' : '') +
      (done === rd.length ? '<div class="card"><p><strong>You have passed every stage.</strong><br><span class="muted">Now sit a mock exam, and go back to the topics where you lose marks.</span></p><div class="toolbar"><a class="btn primary" href="#/mock">Go to the mock exam</a></div></div>' : '<div class="card"><p><strong>' + (S.read[next.id] ? 'Carry on: ' : 'Next: ') + md(next.title) + '</strong><br><span class="muted">' + md(next.goal) + '</span></p><div class="toolbar"><a class="btn primary" href="#/topic/' + next.id + '">Open the lesson</a><a class="btn" href="#/test/' + next.id + '">Take the stage test</a></div></div>') +
      '<div class="grid">' + [['#/path', done + ' of ' + rd.length + ' stages passed', pct(done, rd.length), 'Checklist'], ['#/mid', mids + ' of ' + C.m.length + ' midsem-style right', pct(mids, C.m.length), 'Each one has its own lesson'], ['#/bank', ids.length + ' of ' + all + ' questions tried', pct(ids.length, all), ids.length ? pct(right, ids.length) + '% right on the last try' : 'Question bank']].map(function (x) { return '<a class="tile" href="' + x[0] + '"><b>' + x[1] + '</b><div class="bar"><i style="width:' + x[2] + '%"></i></div><span>' + x[3] + '</span></a>'; }).join('') + '</div>' +
      (weak.length ? '<h2>Go over these again</h2><ul class="list">' + weak.map(function (w) { return A.li('#/topic/' + w.t.id, nm(w.t), w.s.right + ' of ' + w.s.tried + ' right'); }).join('') + '</ul>' : '') +
      '<h2>Ways to practise</h2><div class="grid"><a class="tile" href="#/drills"><b>Timed drills</b><span>New tables and numbers every time</span></a><a class="tile" href="#/build"><b>Build it step by step</b><span>Think first, then see one more line</span></a><a class="tile" href="#/write"><b>Write it yourself</b><span>Then compare with a model answer</span></a><a class="tile" href="#/mock"><b>Mock exam</b><span>A full paper against the clock</span></a></div>' +
      '<h2>What this site covers</h2><p>' + md(C.guide.soon) + '</p>' +
      '<p class="small muted" style="margin-top:28px">Your progress is saved in this browser only. <button class="btn" id="reset">Clear my progress</button></p>', { star: false });
    $('#reset').onclick = function () { if (confirm('Clear all saved answers, stages and bookmarks on this device?')) { localStorage.removeItem(KEY); location.reload(); } };
  });
  A.route('guide', function () { A.show(C.guide.title, C.guide.b.map(block).join('')); });

  /* ---------- checklist ---------- */
  A.route('path', function () {
    var rd = A.ready(), soon = C.topics.filter(function (t) { return t.soon; });
    A.show('Checklist', '<p>Work down the list. Getting 5 out of 6 in a stage test opens the next stage. If you already know a topic, open it early.</p>' + rd.map(function (t, i) {
      var s = A.stats(t.id), open = A.isOpen(t), best = S.stage[t.id], gs = A.gens(t.id), gd = gs.filter(function (g) { return S.drill[g] && S.drill[g].full; }).length;
      return '<section class="stage ' + (A.passed(t.id) ? 'done' : open ? 'now' : 'locked') + '"><div class="num">' + (i + 1) + '</div><div class="grow"><h3>' + md(t.title) + '</h3><span class="muted small">Outline week ' + t.wk + '</span>' + (open ?
        '<ul class="list">' + A.li('#/topic/' + t.id, 'Read the lesson', '', S.read[t.id] ? 1 : 2) + A.li('#/bank/' + t.id, 'Answer the questions', s.tried + '/' + s.n, s.tried >= s.n ? 1 : 2) + (gs.length ? A.li('#/drill/' + gs[0], 'Get full marks in a drill', gd + '/' + gs.length, gd >= gs.length ? 1 : 2) : '') + A.li('#/test/' + t.id, 'Pass the stage test', best ? 'best ' + best.best + '/6' : '', A.passed(t.id) ? 1 : 2) + '</ul>' :
        '<p class="small muted">Opens when you pass stage ' + i + '. <button class="btn" data-open="' + t.id + '">Open it early</button></p>') + '</div></section>';
    }).join('') + '<h2>Not in the outline</h2><p>These two topics are in your study notes and in the word bank, but not in the course outline. Their lessons are not written yet.</p><ul class="list">' + soon.map(function (t) { var s = A.stats(t.id); return s.n ? A.li('#/topic/' + t.id, md(t.title), s.n + ' questions') : '<li><span class="grow">' + md(t.title) + '</span><span class="muted small">not written yet</span></li>'; }).join('') + '</ul>');
    $$('[data-open]').forEach(function (b) { b.onclick = function () { S.open[b.dataset.open] = 1; A.save(); routes.path(); }; });
  });

  /* ---------- lesson ---------- */
  A.route('topic', function (id, sec) {
    var t = A.topic(id); if (!t) return false;
    var ms = C.m.filter(function (q) { return q.t === id; }), qs = C.q.filter(function (q) { return q.t === id; });
    var mlist = ms.length ? '<h2>Midsem-style questions on this</h2><ul class="list">' + ms.map(function (q) { var a = S.ans[q.id]; return A.li('#/m/' + q.id, md(q.q), '', a ? a.ok : 2); }).join('') + '</ul>' : '';
    if (t.soon) { A.show(t.title, '<p>' + md(t.goal) + '</p><div class="note"><p>The lesson for this topic is not written yet.' + (ms.length ? ' Each question below already has its own full lesson.' : '') + (t.kit ? ' Until then, the <a href="/csm297-midsem-kit/">midsem kit</a> covers it.' : '') + '</p></div>' + mlist, { crumbs: '<a href="#/path">Checklist</a>' }); return; }
    var rd = A.ready(), i = rd.indexOf(t), gs = A.gens(id), ws = C.w.filter(function (w) { return w.t === id; }), wr = C.wr.filter(function (w) { return w.t === id; });
    A.show(t.title, '<p>' + md(t.goal) + '</p>' + (t.src ? '<p class="small muted">Sources: ' + md(t.src) + '</p>' : '') +
      '<details><summary>In this lesson</summary><div><ol>' + t.s.map(function (s) { return '<li><a href="#/topic/' + id + '/' + s.id + '">' + md(s.h) + '</a></li>'; }).join('') + '</ol></div></details>' +
      t.s.map(function (s) { return '<section id="s-' + s.id + '"><h2>' + md(s.h) + '</h2>' + s.b.map(block).join('') + '</section>'; }).join('') +
      '<h2>Slips that lose marks</h2><ul>' + t.slips.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>' +
      '<h2>Words to know</h2><dl>' + t.terms.map(function (x) { return '<dt>' + md(x[0]) + '</dt><dd>' + md(x[1]) + '</dd>'; }).join('') + '</dl>' + mlist +
      '<h2>Now practise</h2><ul class="list">' + A.li('#/bank/' + id, 'Answer the questions', ms.length + qs.length + '') + gs.map(function (g) { return A.li('#/drill/' + g, 'Drill: ' + md(E.gen[g].name)); }).join('') + ws.map(function (w) { return A.li('#/build/' + w.id, 'Build it: ' + md(w.title)); }).join('') + wr.map(function (w) { return A.li('#/write/' + w.id, 'Write it: ' + md(w.title), w.marks + ' marks'); }).join('') + '</ul>' +
      '<div class="toolbar"><a class="btn primary" href="#/test/' + id + '">Take the stage test</a></div>' +
      '<div class="navrow">' + (i ? '<a class="btn" href="#/topic/' + rd[i - 1].id + '">← ' + nm(rd[i - 1]) + '</a>' : '<span></span>') + (rd[i + 1] ? '<a class="btn" href="#/topic/' + rd[i + 1].id + '">' + nm(rd[i + 1]) + ' →</a>' : '') + '</div>',
      { crumbs: '<a href="#/path">Checklist</a> / stage ' + (i + 1) + ', outline week ' + t.wk });
    if (!S.read[id]) { S.read[id] = 1; A.save(); }
    if (sec) setTimeout(function () { var e = $('#s-' + sec); if (e) window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 70); }, 0);
  });

  /* ---------- lists of questions ---------- */
  function filtered(box, groups) { // groups: [[heading html, questions]]
    var f = 'all', F = [['all', 'All'], ['new', 'Not tried'], ['bad', 'Got wrong']];
    box.innerHTML = '<div class="toolbar" role="group" aria-label="Filter">' + F.map(function (x) { return '<button class="btn" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div id="list"></div>';
    function draw() {
      $$('[data-f]').forEach(function (b) { b.classList.toggle('on', b.dataset.f === f); b.setAttribute('aria-pressed', b.dataset.f === f); });
      $('#list').innerHTML = groups.map(function (g) {
        var qs = g[1].filter(function (q) { var a = S.ans[q.id]; return f === 'all' || (f === 'new' ? !a : a && !a.ok); });
        return qs.length ? g[0] + '<ul class="list">' + qs.map(function (q) { var a = S.ans[q.id]; return A.li(A.href(q), md(q.name || q.q), q.k ? '' : q.twice ? 'midsem ×2' : 'midsem', a ? a.ok : 2); }).join('') + '</ul>' : '';
      }).join('') || '<p class="muted">Nothing here with that filter.</p>';
    }
    $$('[data-f]').forEach(function (b) { b.onclick = function () { f = b.dataset.f; draw(); }; }); draw();
  }
  A.route('mid', function () {
    A.show('Midsem-style questions', '<p>These ' + C.m.length + ' questions test the same points as the 2026 midsem, in this site’s own words. Each one has a full lesson and one new practice question. ' + C.m.filter(function (q) { return q.twice; }).length + ' of them came up twice.</p><div id="fl"></div>');
    filtered($('#fl'), C.topics.map(function (t) { return ['<h2>' + md(t.title) + '</h2>', C.m.filter(function (q) { return q.t === t.id; })]; }).filter(function (g) { return g[1].length; }));
  });
  A.route('bank', function (id) {
    var t = id && A.topic(id); if (id && !t) return false;
    A.show(t ? 'Questions: ' + (t.short || t.title) : 'Question bank', (t ? '' : '<p>Every question on the site, by topic. Midsem-style ones come first in each topic.</p>') + '<div id="fl"></div>', { crumbs: t ? '<a href="#/bank">Question bank</a>' : '' });
    filtered($('#fl'), (t ? [t] : C.topics).map(function (x) { return [t ? '' : '<h2><a href="#/bank/' + x.id + '">' + md(x.title) + '</a></h2>', A.pool(x.id)]; }).filter(function (g) { return g[1].length; }));
  });

  /* ---------- look things up ---------- */
  A.route('sheet', function () { A.show('SQL and symbol sheet', '<p>The shapes and rules to know by heart.</p>' + C.sheet.map(function (s) { return '<section><h2>' + md(s.h) + '</h2>' + s.b.map(block).join('') + '</section>'; }).join('')); });
  A.route('company', function () { A.show('COMPANY database', '<p>The course uses this one database for most examples. Underlined attributes are primary keys. Swipe a table sideways to see every column.</p>' + block({ h: 'The six relation schemas', ul: Object.keys(C.db.schema).map(function (r) { return '**' + r + '**(' + C.db.schema[r].cols.map(function (c) { return C.db.schema[r].pk.indexOf(c[0]) >= 0 ? '__' + c[0] + '__' : c[0]; }).join(', ') + ')'; }) }) + block({ h: 'The foreign keys', ul: [].concat.apply([], Object.keys(C.db.schema).map(function (r) { return (C.db.schema[r].fk || []).map(function (f) { return '`' + r + '.' + f.cols[0] + '` → `' + f.ref + '.' + f.to[0] + '`'; }); })) }) + '<h2>One possible state</h2>' + block({ clash: 'Zelaya’s birth date is 1968-01-19 in the figure of the whole database, but 1968-07-19 in the EMP_DEPT figure. This site uses the first one. No answer here depends on it.' }) + Object.keys(C.db.schema).map(function (r) { return A.rel(r); }).join('')); });
  A.route('glossary', function () {
    var all = {}; C.topics.forEach(function (t) { (t.terms || []).forEach(function (x) { if (!all[x[0]]) all[x[0]] = [x[1], t]; }); });
    A.show('Glossary', '<p><label for="gf">Filter</label> <input id="gf" type="search" class="btn" style="cursor:text"></p><dl id="gl"></dl>');
    var k = function (x) { return A.plain(x).toLowerCase(); };
    function draw(f) { $('#gl').innerHTML = Object.keys(all).sort(function (a, b) { return k(a) < k(b) ? -1 : 1; }).filter(function (x) { return !f || k(x + all[x][0]).indexOf(f) >= 0; }).map(function (x) { return '<dt>' + md(x) + '</dt><dd>' + md(all[x][0]) + ' <a class="small" href="#/topic/' + all[x][1].id + '">Lesson</a></dd>'; }).join('') || '<p class="muted">No matching word.</p>'; }
    $('#gf').oninput = function () { draw(this.value.trim().toLowerCase()); }; draw('');
  });
  A.route('bookmarks', function () { var k = Object.keys(S.bm); A.show('Bookmarks', k.length ? '<ul class="list">' + k.map(function (r) { return A.li(esc(r), esc(S.bm[r])); }).join('') + '</ul>' : '<p>Nothing saved yet. Press the ★ at the top of any page to keep it here.</p>', { star: false }); });
  A.index = function () {
    if (A._ix) return A._ix; var ix = [], js = JSON.stringify, add = function (r, t, kind, txt) { ix.push({ r: r, t: t, k: kind, x: A.plain(t + ' ' + txt).toLowerCase() }); };
    C.topics.forEach(function (t) { (t.s || []).forEach(function (s) { add('#/topic/' + t.id + '/' + s.id, s.h, 'Lesson: ' + (t.short || t.title), js(s.b)); }); (t.terms || []).forEach(function (x) { add('#/topic/' + t.id, x[0], 'Word', x[1]); }); if (t.soon) add('#/topic/' + t.id, t.title, 'Topic', t.goal); });
    C.m.forEach(function (q) { add('#/m/' + q.id, q.q, 'Midsem-style', js([q.ask, q.idea, q.tip])); });
    C.q.forEach(function (q) { add('#/q/' + q.id, q.q, 'Question', js([q.code || '', q.opts || ''])); });
    C.w.forEach(function (w) { add('#/build/' + w.id, w.title, 'Build it', w.intro); }); C.wr.forEach(function (w) { add('#/write/' + w.id, w.title, 'Write it', js(w.q)); });
    Object.keys(E.gen).forEach(function (g) { add('#/drill/' + g, E.gen[g].name, 'Drill', ''); }); C.sheet.forEach(function (s) { add('#/sheet', s.h, 'SQL sheet', js(s.b)); });
    add('#/mock', 'Mock exam', 'Practice', 'mock exam paper timed'); add('#/company', 'COMPANY database', 'Data', Object.keys(C.db.schema).join(' ')); return (A._ix = ix);
  };
  A.route('search', function (q) {
    q = (q || '').trim(); var ws = q.toLowerCase().split(/\s+/).filter(Boolean), hits = A.index().map(function (e) { var s = 0, tl = A.plain(e.t).toLowerCase(); for (var i = 0; i < ws.length; i++) { if (e.x.indexOf(ws[i]) < 0) return null; s += tl.indexOf(ws[i]) >= 0 ? 5 : 1; } if (/^(Lesson|Word)/.test(e.k)) s += 2; return { e: e, s: s }; }).filter(Boolean).sort(function (a, b) { return b.s - a.s; });
    $('#search').value = q;
    A.show('Search: ' + q.replace(/[`*_\[\]]/g, ''), hits.length && ws.length ? '<p class="muted">' + hits.length + ' result' + (hits.length > 1 ? 's' : '') + (hits.length > 40 ? ', showing the best 40' : '') + '</p><ul class="list">' + hits.slice(0, 40).map(function (h) { return A.li(h.e.r, md(h.e.t), md(h.e.k)); }).join('') + '</ul>' : '<p>Nothing found. Try one simple word, such as <a href="#/search/key">key</a> or <a href="#/search/tuple">tuple</a>.</p>', { star: false });
  });
  A.routes = routes;
})();
