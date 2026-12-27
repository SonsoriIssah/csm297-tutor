/* Opens the real site in frames of three widths and clicks through it. Progress on this address is saved first and put back after. */
(async function () {
  const out = document.getElementById('out'), KEY = 'csm297-tutor-v1', keep = localStorage.getItem(KEY); localStorage.removeItem(KEY);
  const fails = []; let n = 0; const ok = (c, m) => { n++; if (!c) fails.push(m); }, tick = () => new Promise(r => setTimeout(r, 0));
  const open = w => new Promise(r => { const f = document.createElement('iframe'); f.style.width = w + 'px'; f.onload = () => r(f.contentWindow); f.src = '../index.html'; document.getElementById('frames').append(f); });
  const frames = []; for (const w of [360, 768, 1280]) { const x = await open(w); x.errs = []; x.addEventListener('error', e => x.errs.push(e.message)); frames.push([w, x]); }
  function go(x, r) { x.App.fake = r; x.App.go(); return x.document; }
  const { C, E } = frames[0][1].eval('({C:C,E:E})');
  if (/plant/.test(location.search)) { // faults on purpose, to prove that this test can fail
    for (const [, x] of frames) { const c = x.eval('C'); const st = x.document.createElement('style'); st.textContent = '#s-idea h2{min-width:1300px}'; x.document.head.append(st); x.eval('C').m[0].tip = 'see [this](#/topic/nowhere) **oops'; }
    const e = frames[0][1].eval('E'), old = e.same2; e.same2 = (a, b) => a.type === 'num' ? true : old(a, b); frames[0][1].document.documentElement.style.setProperty('--muted', '#bbb');
  }
  const routes = ['#/', '#/guide', '#/path', '#/mid', '#/bank', '#/drills', '#/build', '#/write', '#/mock', '#/sheet', '#/company', '#/glossary', '#/bookmarks', '#/search/key', '#/search/zzzz']
    .concat(C.topics.map(t => '#/topic/' + t.id), C.topics.filter(t => !t.soon).flatMap(t => ['#/test/' + t.id, '#/bank/' + t.id]), C.m.map(q => '#/m/' + q.id), C.q.map(q => '#/q/' + q.id), Object.keys(E.gen).map(g => '#/drill/' + g), C.w.map(w => '#/build/' + w.id), C.wr.map(w => '#/write/' + w.id));
  const look = (x, w, r) => {
    const d = x.document, main = d.getElementById('main'), t = main.textContent; ok(!/Page not found/.test(t), `${w}px ${r}: page not found`); ok(!/undefined|\[object|NaN/.test(t), `${w}px ${r}: bad text`); ok(!/\*\*|`/.test(t), `${w}px ${r}: raw marks in the text`);
    const over = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (over > 0) { const e = [...main.querySelectorAll('*')].find(e => e.getBoundingClientRect().right > w + 1 && !e.closest('.tw')); ok(false, `${w}px ${r}: ${over}px too wide (${e ? e.tagName + '.' + e.className : '?'})`); } else ok(true);
    if (w === 360) main.querySelectorAll('button,.btn,.opt,input:not([type=checkbox]),select').forEach(b => { const h = b.getBoundingClientRect().height; if (h) ok(h >= 38, `${r}: "${(b.textContent || b.placeholder).trim().slice(0, 25)}" is only ${Math.round(h)}px high`); });
    ok(d.querySelectorAll('h1').length === 1, r + ': needs one h1'); main.querySelectorAll('a[href^="#/"]').forEach(a => seen.add(a.getAttribute('href')));
  };
  const seen = new Set();
  for (const [w, x] of frames) for (const r of routes) { go(x, r); look(x, w, r); if (/^#\/m\//.test(r)) { x.document.getElementById('tm').click(); look(x, w, r + ' (lesson)'); } }
  const p = frames[0][1]; for (const r of seen) if (!routes.includes(r) && !/^#\/(topic\/\w+\/|search)/.test(r)) { go(p, r); ok(!/Page not found/.test(p.document.getElementById('main').textContent), 'dead link ' + r); }
  for (const r of seen) if (/^#\/topic\/\w+\/\w+/.test(r)) { const [, , t, s] = r.split('/'); go(p, '#/topic/' + t); ok(p.document.getElementById('s-' + s), 'dead link ' + r); }
  go(p, '#/nothing'); ok(/Page not found/.test(p.document.body.textContent), 'an unknown page should say so'); go(p, '#/constructor'); ok(/Page not found/.test(p.document.body.textContent), 'odd addresses are safe');

  /* ---------- type right and wrong answers, on the phone width ---------- */
  p.eval('Object.keys(App.S).forEach(function(k){App.S[k]=Array.isArray(App.S[k])?[]:{}})'); const S = p.App.S, $ = s => p.document.querySelector(s), $$ = s => [...p.document.querySelectorAll(s)];
  const submit = f => f.requestSubmit ? f.requestSubmit() : f.querySelector('button').click();
  for (const q of C.m.concat(C.q.filter(q => q.k === 'fill'))) for (const good of [0, 1]) {
    go(p, p.App.href(q)); const box = $$('#qb input'); ok(box.length === q.a.length, q.id + ': number of boxes'); box.forEach((b, i) => b.value = good ? E.alts(q.a[i])[0] : 'zebra'); submit($('#qb form'));
    ok(/Correct\./.test($('#qb .res').textContent) === !!good, `${q.id}: typed ${good ? 'right' : 'wrong'} answer is marked wrongly`); ok(S.ans[q.id].ok === good, q.id + ': not saved'); if (!q.k) { ok($('#ls h2'), q.id + ': the lesson did not open'); const pr = $$('#pr input'); pr.forEach((b, i) => b.value = E.alts(q.pr.a[i])[0]); submit($('#pr form')); ok(/Correct\./.test($('#pr .res').textContent) && $('#prs').textContent, q.id + ': practice question'); }
  }
  for (const q of C.q.filter(q => q.opts)) for (const pick of [0, 1]) { go(p, '#/q/' + q.id); $(`#qb .opt[data-ix="${pick}"]`).click(); ok(/Correct\./.test($('#qb .fb').textContent) === (pick === 0), q.id + ': objective marking'); ok($$('#qb .why').length === q.opts.length, q.id + ': every option needs its reason'); look(p, 360, '#/q/' + q.id + ' (answered)'); }
  go(p, '#/m/partial'); submit($('#qb form')); ok(/Type an answer/.test($('#qb .res').textContent), 'an empty answer should not count'); $('#qb input').value = 'primary'; submit($('#qb form')); ok(/no|none|own/.test($('#qb .res').textContent) && $('#qb .res').textContent.length > 60, 'a known wrong answer gets its reason');
  /* drills: all right, then all wrong */
  for (const g in E.gen) for (const good of [1, 0]) {
    let d; const G = p.eval('E').gen[g], mk = G.make; G.make = r => (d = mk(r)); go(p, '#/drill/' + g); G.make = mk;
    $$('#df .part').forEach((el, i) => { const f = el.querySelector('input,select'), a = d.parts[i]; f.value = good ? a.ans : a.type === 'num' ? a.ans + 7 : a.opts.find(o => o[0] !== a.ans)[0]; }); submit($('#df'));
    ok($$('#df .part.ok').length === (good ? d.parts.length : 0), `drill ${g}: marking`); ok(new RegExp(good ? `${d.parts.length} of ${d.parts.length} right` : '0 of ').test($('#dr').textContent), `drill ${g}: score`); look(p, 360, '#/drill/' + g + ' (marked)');
  }
  /* builds: to the end and back a step */
  for (const w of C.w) { go(p, '#/build/' + w.id); w.steps.forEach((s, i) => { $('#sh').click(); ok($$('#wk .new').length > 0, `${w.id} step ${i + 1}: nothing highlighted`); look(p, 360, `#/build/${w.id} step ${i + 1}`); }); ok($('#rs') && S.built[w.id], w.id + ': did not finish'); }
  go(p, '#/build/workson'); $('#sh').click(); $('#sh').click(); ok($$('#wk .ln.new').length === 2, 'the changed comma line and the new line are highlighted'); $('#bk').click(); ok($$('.dots .on').length === 1, 'back a step');
  /* drawings */
  go(p, '#/build/drawcompany'); $('#sh').click(); $('#sh').click(); $('#wk .tw').scrollLeft = 120; $('#sh').click(); ok(Math.abs($('#wk .tw').scrollLeft - 120) < 2, 'the diagram stays where you scrolled it'); $('#bk').click(); ok($$('.dots .on').length === 2, 'back a step in a drawing');
  for (const [w, x] of frames) { go(x, '#/topic/er'); const pics = [...x.document.querySelectorAll('.pic svg')]; ok(pics.length === 4, 'four diagrams in the ER lesson'); pics.forEach(s => { const t = s.querySelector('.t-att').getBoundingClientRect().height; ok(t >= 8.5, `${w}px: diagram text is only ${t.toFixed(1)}px high`); }); ok(x.document.querySelectorAll('.shapes svg').length === 13, 'thirteen symbols'); }
  /* written answers */
  for (const w of C.wr) { go(p, '#/write/' + w.id); $('#cmp').click(); ok(/Write something first/.test($('#md').textContent), w.id + ': should ask for an answer first'); $('#ta').value = 'My answer is long enough to compare.'; $('#cmp').click(); $$('#md input').forEach(c => c.click()); ok($('#tot').textContent.includes(`${w.marks} out of ${w.marks}`), w.id + ': total'); look(p, 360, '#/write/' + w.id + ' (marked)'); }
  /* stage test: fail, then pass, and the next stage opens */
  const rd = C.topics.filter(t => !t.soon); go(p, '#/path'); ok($$('.stage.locked').length === rd.length - 1, 'later stages start locked');
  const first = rd[0].id; ok(first === 'intro', 'the course starts at topic 1'); go(p, '#/'); ok($('#main .btn.primary').getAttribute('href') === '#/topic/intro', 'a new student starts at the introduction');
  for (const good of [0, 1]) { go(p, '#/test/' + first); $$('#tf .card').forEach(c => { const text = c.querySelector('.qtext').innerHTML, q = C.m.concat(C.q).find(q => q.t === first && p.App.md(q.q) === text || (() => { const e = document.createElement('p'); e.innerHTML = p.App.md(q.q); return q.t === first && e.innerHTML === text; })()); if (q.opts) c.querySelector(`.opt[data-ix="${good ? 0 : 1}"]`).click(); else c.querySelectorAll('input').forEach((b, i) => b.value = good ? E.alts(q.a[i])[0] : 'zebra'); }); submit($('#tf')); ok(new RegExp(good ? 'passed with 6 out of 6' : 'got 0 out of 6').test($('#tr').textContent), 'stage test ' + (good ? 'pass' : 'fail') + ': ' + $('#tr').textContent.slice(0, 60)); ok(!!p.App.passed(first) === !!good, 'stage ' + (good ? 'opens' : 'stays shut')); look(p, 360, '#/test/' + first + ' (marked)'); }
  go(p, '#/path'); ok($$('.stage.locked').length === rd.length - 2, 'passing opens the next stage'); $('[data-open]').click(); ok($$('.stage.locked').length === rd.length - 3, 'a stage can be opened early');
  /* the results, schemas and code of the new lessons */
  go(p, '#/topic/select'); ok($$('.out').length === 22 && $$('.out table').length === 22, 'the SELECT lesson shows 22 results');
  go(p, '#/topic/map'); ok($$('.schemas').length === 8 && $$('.pic svg').length === 6, 'the mapping lesson shows its schemas and diagrams: ' + $$('.schemas').length + ', ' + $$('.pic svg').length);
  /* the mock exam: all right, then all wrong, in both versions */
  function look2(v, ex) { for (const [wd, x] of frames.slice(1)) { x.App.S.exam = JSON.parse(JSON.stringify(ex)); go(x, '#/mock'); x.document.getElementById('cont').click(); look(x, wd, 'mock ' + v + ' (sitting)'); x.App.S.exam = {}; } }
  for (const v of ['short', 'long']) for (const good of [1, 0]) {
    go(p, '#/mock'); $(`[data-v="${v}"]`).click();
    const ex = S.exam, P = p.App.mockOpen(ex), max = p.App.mockMax(P), na = P.a.length, w = `mock ${v} ${good ? 'right' : 'wrong'}`; look(p, 360, w + ' (sitting)'); if (good) look2(v, ex);
    const cards = $$('#qa [data-q]'); ok(cards.length === na, w + ': number of questions');
    P.a.forEach((q, i) => { if (!i) return; if (q.opts) cards[i].querySelector(`.opt[data-ix="${good ? 0 : 1}"]`).click(); else cards[i].querySelectorAll('input').forEach((b, j) => { b.value = good ? E.alts(q.a[j])[0] : 'zebra'; b.dispatchEvent(new p.Event('input')); }); });
    P.b.forEach((d, n) => $$(`[data-prob="${n}"] .part`).forEach((el, i) => { const f = el.querySelector('input,select'), a = d.parts[i]; f.value = good ? a.ans : a.type === 'num' ? a.ans + 7 : a.opts.find(o => o[0] !== a.ans)[0]; f.dispatchEvent(new p.Event('input')); }));
    const ta = $('[data-w="0"]'); ta.value = 'SELECT <my> answer'; ta.dispatchEvent(new p.Event('input'));
    // leave, and come back
    go(p, '#/'); ok(/mock exam open/.test($('#main').textContent), w + ': the dashboard should say that an exam is open');
    go(p, '#/mock'); ok(/You have an exam open/.test($('#main').textContent), w + ': can be resumed'); $('#cont').click();
    ok($('[data-w="0"]').value === 'SELECT <my> answer' && $('#cn').textContent.indexOf(na - 1 + ' of ' + na) === 0, w + ': answers are kept'); ok(/^\d+:\d\d$/.test($('#tm').textContent), w + ': clock');
    $('#fin').click(); ok(/1 question in section A has no answer/.test($('#left').textContent) && S.exam.v, w + ': warns about the empty question'); $('#fin').click(); look(p, 360, w + ' (marking)');
    const sb = P.b.reduce((a, d) => a + d.parts.length, 0), sc = P.c.reduce((a, x) => a + x.marks, 0), got = good ? na - 1 + sb : 0;
    ok($('#main').textContent.includes(`Section A: ${good ? na - 1 : 0} out of ${na}`), w + ': section A'); ok($('#bh').textContent === `Section B: ${good ? sb : 0} out of ${sb}`, w + ': ' + $('#bh').textContent);
    ok($('.mine').textContent === 'SELECT <my> answer', w + ': shows your own answer'); ok($('#sofar').textContent === `${got} / ${max}`, w + ': marks before section C: ' + $('#sofar').textContent);
    if (good) { $$('.scheme input').forEach(c => c.click()); go(p, '#/mock'); ok($$('.scheme input:checked').length === $$('.scheme input').length, w + ': ticks are kept'); }
    ok($('#sofar').textContent === `${good ? got + sc : 0} / ${max}`, w + ': total'); $('#msv').click();
    ok($('#res').textContent.includes(`Your result: ${good ? got + sc : 0} out of ${max}`), w + ': result'); ok(!S.exam.v && S.mocks[S.mocks.length - 1].x === max, w + ': saved'); look(p, 360, w + ' (result)');
  }
  go(p, '#/mock'); ok($$('#main ul.list li').length === 4, 'four results are listed');
  $('[data-v="short"]').click(); S.exam.t0 -= 61 * 60000; go(p, '#/mock'); ok(/the time is over/.test($('#main').textContent), 'says that the time is over');
  $('#cont').click(); ok(/Time is up/.test($('#late').textContent) && $('#tm').textContent === '0:00', 'the clock stops at zero');
  go(p, '#/mock'); $('#drop').click(); ok(!S.exam.v && $('[data-v="long"]'), 'an exam can be thrown away');
  { const keepS = JSON.stringify(S.stage); rd.forEach(t => { S.stage[t.id] = { best: 6, passed: 1 }; }); go(p, '#/'); ok($('#main .btn.primary').getAttribute('href') === '#/mock', 'after the last stage, the dashboard sends you to the mock'); S.stage = JSON.parse(keepS); }
  /* bookmarks, search, theme, menu, saving */
  go(p, '#/topic/rel'); $('#star').click(); go(p, '#/bookmarks'); ok($$('#main ul.list a').length === 1, 'bookmark is kept'); ok(JSON.parse(localStorage.getItem(KEY)).bm['#/topic/rel'], 'progress is written to the browser');
  for (const w of ['foreign key', 'tuple', 'DENY', 'cartesian', 'drop table', 'miniworld', 'weak entity', 'three-schema', 'catalog', 'having', 'outer join', 'multivalued', 'mock']) { go(p, '#/search/' + encodeURIComponent(w)); ok($$('#main ul.list li').length > 0, 'search finds ' + w); }
  const d0 = p.document.documentElement, t0 = d0.dataset.theme; $('#themeBtn').click(); ok(d0.dataset.theme !== t0, 'theme button'); $('#themeBtn').click(); $('#menuBtn').click(); await new Promise(r => setTimeout(r, 400)); ok(Math.round($('#side').getBoundingClientRect().left) === 0, 'menu opens'); ok(p.document.elementFromPoint(40, 200).closest('#side'), 'the menu is on top'); $('#scrim').click(); ok(!p.document.body.classList.contains('menu'), 'menu closes');
  /* contrast in both themes */
  const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, bgOf = e => { for (; e; e = e.parentElement) { const b = p.getComputedStyle(e).backgroundColor; if (!/, 0\)|transparent/.test(b)) return b; } return 'rgb(255,255,255)'; };
  for (const th of ['light', 'dark']) { d0.dataset.theme = th; for (const r of ['#/', '#/topic/cons', '#/topic/ddl', '#/path', '#/m/entityset', '#/topic/intro', '#/topic/er', '#/build/drawreg', '#/drill/ratio', '#/topic/select', '#/topic/map', '#/drill/query', '#/drill/tables', '#/mock']) { go(p, r); if ($('#tm') && /^#.m/.test(r)) $('#tm').click(); if ($('#sh')) { $('#sh').click(); $('#sh').click(); } $$('#main svg text').forEach(e => { const a = lum(p.getComputedStyle(e).fill), b = lum(bgOf(e.closest('div,td'))), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); ok(c >= 4.5, `${th} ${r}: diagram contrast ${c.toFixed(1)}`); }); $$('#main *,.side *,header *').forEach(e => { if (![...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) || !e.getClientRects().length || e.closest('[aria-hidden]')) return; const a = lum(p.getComputedStyle(e).color), b = lum(bgOf(e)), c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); ok(c >= 4.5, `${th} ${r}: contrast ${c.toFixed(1)} on ${e.tagName}.${e.className} "${e.textContent.trim().slice(0, 20)}"`); }); } } d0.dataset.theme = t0;
  await tick(); frames.forEach(([w, x]) => x.errs.forEach(e => ok(false, `${w}px script error: ${e}`)));
  if (keep === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, keep);
  const u = [...new Set(fails)]; window.result = { checks: n, pages: routes.length, failed: u.length, fails: u.slice(0, 40) };
  out.textContent = (u.length ? `${u.length} FAILED of ${n}\n` + u.slice(0, 40).join('\n') : `all ${n} checks passed on ${routes.length} pages at 360, 768 and 1280 px`);
})().catch(e => { window.result = { crash: e.stack }; document.getElementById('out').textContent = 'CRASH ' + e.stack; });
