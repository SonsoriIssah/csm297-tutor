/* Pictures: ER diagrams, the small ER symbols, and the two architecture figures. Adapted from the midsem kit.
   No page code, so tests/run.mjs can check every diagram for overlaps, crossing lines and missing parts.
   A diagram: { id, title, w, h, E:[{ id, n, x, y, weak }], R:[{ id, n, x, y, idf, ends:[{ e, c, tot, role, ea, ra, rs }] }],
                A:[[owner, name, type, angle, id]] }   type: k key, p partial key, m multivalued, d derived, '' plain
   ea and ra fix where a line leaves the entity and meets the diamond. rs is the side of the line for a role name.
   Steps of a build reveal tokens: E:, A:, K: (underline), T: (double or dashed oval), R:, C: (1, N, M), P: (double lines), W: (double border). */
(function () {
  'use strict';
  var D = E.erd = {};
  /* Widths of Arial letters, in thousandths. With textLength, every device draws the text at exactly this width. */
  var AW = { i: 222, j: 222, l: 222, f: 278, t: 278, r: 333, c: 500, k: 500, s: 500, v: 500, x: 500, y: 500, z: 500, w: 722, m: 833, I: 278, J: 500, L: 556, F: 611, T: 611, Z: 611, A: 667, B: 667, E: 667, K: 667, P: 667, S: 667, V: 667, X: 667, Y: 667, G: 778, O: 778, Q: 778, M: 833, W: 944, ' ': 278, ',': 278, '.': 278, '(': 333, ')': 333 };
  var width = D.width = function (t, size, bold) { var n = 0; for (var i = 0; i < t.length; i++) n += AW[t[i]] || (/[A-Z]/.test(t[i]) ? 722 : 556); return n / 1000 * size * (bold ? 1.08 : 1); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var r1 = function (n) { return Math.round(n * 10) / 10; };

  /* ---------- geometry ---------- */
  function inside(s, x, y, m) { var dx = Math.abs(x - s.x), dy = Math.abs(y - s.y), a = s.hw + m, b = s.hh + m; if (s.type === 'rect') return dx <= a && dy <= b; if (s.type === 'dia') return dx / (s.hw + m * 1.4) + dy / (s.hh + m * 1.4) <= 1; return dx * dx / (a * a) + dy * dy / (b * b) <= 1; }
  function reach(s, ux, uy) { var ax = Math.abs(ux), ay = Math.abs(uy); if (s.type === 'rect') return Math.min(ax > 1e-9 ? s.hw / ax : Infinity, ay > 1e-9 ? s.hh / ay : Infinity); if (s.type === 'dia') return 1 / (ax / s.hw + ay / s.hh); return 1 / Math.sqrt(ux * ux / (s.hw * s.hw) + uy * uy / (s.hh * s.hh)); }
  function edge(s, tx, ty) { var dx = tx - s.x, dy = ty - s.y, L = Math.hypot(dx, dy) || 1, d = reach(s, dx / L, dy / L); return { x: s.x + dx / L * d, y: s.y + dy / L * d }; }
  function rim(s, m) { var t = { type: s.type, hw: s.hw + m, hh: s.hh + m }, p = []; for (var i = 0; i < 28; i++) { var a = i / 14 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), d = reach(t, ux, uy); p.push([s.x + ux * d, s.y + uy * d]); } if (s.type === 'rect') p.push([s.x - t.hw, s.y - t.hh], [s.x + t.hw, s.y - t.hh], [s.x - t.hw, s.y + t.hh], [s.x + t.hw, s.y + t.hh]); return p; }
  var overlap = D.overlap = function (a, b, m) { if (Math.abs(a.x - b.x) > a.hw + b.hw + m + 2 || Math.abs(a.y - b.y) > a.hh + b.hh + m + 2) return false; var hit = function (p, s) { return p.some(function (q) { return inside(s, q[0], q[1], 0); }); }; return hit(rim(a, m), b) || hit(rim(b, m), a) || inside(b, a.x, a.y, 0) || inside(a, b.x, b.y, 0); };
  var through = D.through = function (a, b, s, m) { if (Math.max(a.x, b.x) < s.x - s.hw - m || Math.min(a.x, b.x) > s.x + s.hw + m || Math.max(a.y, b.y) < s.y - s.hh - m || Math.min(a.y, b.y) > s.y + s.hh + m) return false; var n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4)); for (var i = 1; i < n; i++) if (inside(s, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, m)) return true; return false; };
  var turn = function (o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); };
  var cross = D.cross = function (a, b, c, d) { return turn(c, d, a) * turn(c, d, b) < 0 && turn(a, b, c) * turn(a, b, d) < 0; };

  /* ---------- where everything goes: entities and diamonds are placed by hand, ovals and labels find a free place ---------- */
  var done = {};
  D.layout = function (sp) {
    if (done[sp.id]) return done[sp.id];
    var W = sp.w, H = sp.h, sh = {}, obs = [], segs = [], labels = [];
    sp.E.forEach(function (e) { obs.push(sh[e.id] = { id: e.id, kind: 'E', type: 'rect', x: e.x, y: e.y, hw: Math.max(54, width(e.n, 13, 1) / 2 + 18), hh: 21, weak: !!e.weak, n: e.n }); });
    sp.R.forEach(function (r) { obs.push(sh[r.id] = { id: r.id, kind: 'R', type: 'dia', x: r.x, y: r.y, hw: Math.max(52, width(r.n, 11.5, 1) / 2 + 30), hh: 28, idf: !!r.idf, n: r.n }); });
    var side = function (s, a) { var o = a[1] || 0; return a[0] === 'l' ? { x: s.x - s.hw, y: s.y + o } : a[0] === 'r' ? { x: s.x + s.hw, y: s.y + o } : a[0] === 't' ? { x: s.x + o, y: s.y - s.hh } : { x: s.x + o, y: s.y + s.hh }; };
    var ends = [];
    sp.R.forEach(function (r) {
      var R = sh[r.id]; r.ends.forEach(function (en) {
        var X = sh[en.e], q = en.ra ? side(R, [en.ra]) : null, p = en.ea ? side(X, en.ea) : edge(X, q ? q.x : R.x, q ? q.y : R.y); if (!q) q = edge(R, p.x, p.y);
        var g = { a: p, b: q, own: [X.id, R.id], tot: !!en.tot, kind: 'rel' }; segs.push(g); ends.push({ r: r, en: en, g: g, R: R });
      });
    });
    ends.forEach(function (z) {
      var g = z.g, p = g.a, q = g.b, en = z.en, dx = p.x - q.x, dy = p.y - q.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, pref = en.ls || 1;
      var free = function (b) { return !obs.some(function (o) { return overlap(b, o, 2); }) && !segs.some(function (s) { return through(s.a, s.b, b, s === g ? 1 : 2); }); };
      var place = function (hw, hh, sides, dists, kind, text) {
        var first = null; for (var i = 0; i < sides.length; i++) for (var j = 0; j < dists.length; j++) {
          var nx = -uy * sides[i], ny = ux * sides[i], off = Math.abs(nx) * hw + Math.abs(ny) * hh + 4, b = { type: 'rect', x: q.x + ux * dists[j] + nx * off, y: q.y + uy * dists[j] + ny * off, hw: hw, hh: hh, text: text, kind: kind, rid: z.r.id };
          if (free(b)) return b; if (!first && !overlap(b, z.R, 2)) first = b;
        } return first || { type: 'rect', x: q.x + ux * 16 - uy * 12, y: q.y + uy * 16 + ux * 12, hw: hw, hh: hh, text: text, kind: kind, rid: z.r.id };
      };
      var ds = [], d; for (d = 10; d <= Math.max(12, L * .55); d += 2) ds.push(d);
      var lab = place(6, 8, [pref, -pref], ds, 'card', en.c); labels.push(lab); obs.push(lab);
      if (en.role) { var rl = place(width(en.role, 11) / 2 + 2, 7, en.rs ? [en.rs, -en.rs] : [-pref, pref], [.62, .5, .72, .4, .82].map(function (f) { return f * L; }), 'role', en.role); labels.push(rl); obs.push(rl); }
    });
    var list = sp.A.map(function (a) { return { o: a[0], n: a[1], t: a[2] || '', ang: a[3], id: a[4] || a[0] + '.' + a[1] }; });
    list.forEach(function (a) {
      var O = sh[a.o], w = width(a.n, 12, a.t === 'k' || a.t === 'p'), m2 = a.t === 'm', rx = Math.max(27, w / 2 + 12) + (m2 ? 4 : 0), ry = 15 + (m2 ? 3 : 0), th0 = a.ang, sub = O.kind === 'A', best = null;
      if (th0 === undefined) { var sib = list.filter(function (x) { return x.o === a.o; }), i = sib.indexOf(a), n = sib.length, spread = Math.min(48 * (n - 1), 120); th0 = sub ? O.ang - spread / 2 + (n > 1 ? spread * i / (n - 1) : 0) : 270; }
      for (var gi = 0; gi < 9; gi++) {
        for (var k = 0; k <= 30; k++) for (var sg = 1; sg >= (k ? -1 : 1); sg -= 2) {
          var thd = th0 + sg * k * 6, th = thd * Math.PI / 180, ux = Math.cos(th), uy = Math.sin(th), d0 = reach(O, ux, uy), e = 1 / Math.sqrt(ux * ux / (rx * rx) + uy * uy / (ry * ry)), far = d0 + (sub ? 12 : 18) + gi * 16 + e;
          var s = { type: 'ell', x: O.x + ux * far, y: O.y + uy * far, hw: rx, hh: ry }; if (s.x - rx < 6 || s.x + rx > W - 6 || s.y - ry < 6 || s.y + ry > H - 6) continue;
          var a1 = { x: O.x + ux * d0, y: O.y + uy * d0 }, b1 = { x: s.x - ux * e, y: s.y - uy * e };
          if (obs.some(function (o) { return overlap(s, o, 7) || (o !== O && through(a1, b1, o, 3)); }) || segs.some(function (g) { return through(g.a, g.b, s, 3); })) continue;
          var score = k * 6 + gi * 16 + 140 * segs.filter(function (g) { return cross(a1, b1, g.a, g.b); }).length; if (!best || score < best.score) best = { score: score, s: s, a: a1, b: b1, th: thd };
        }
        if (best && best.score < (gi + 1) * 16) break;
      }
      if (!best) throw new Error('no room for ' + a.id + ' in diagram ' + sp.id);
      var z = best.s; z.kind = 'A'; z.id = a.id; z.n = a.n; z.t = a.t; z.ang = best.th; sh[a.id] = z; obs.push(z); segs.push({ a: best.a, b: best.b, own: [a.o, a.id], kind: 'attr' });
    });
    var ed = function (k, h, s) { return s * Math.max.apply(null, obs.map(function (o) { return s * o[k] + o[h]; })); }, x0 = Math.floor(ed('x', 'hw', -1)) - 14, y0 = Math.floor(ed('y', 'hh', -1)) - 14; // cut away the empty edges
    return (done[sp.id] = { X: x0, Y: y0, W: Math.ceil(ed('x', 'hw', 1)) + 14 - x0, H: Math.ceil(ed('y', 'hh', 1)) + 14 - y0, sh: sh, segs: segs, labels: labels });
  };

  /* ---------- drawing ---------- */
  var text = function (cls, x, y, t, size, bold) { return '<text class="' + cls + '" x="' + r1(x) + '" y="' + r1(y) + '" textLength="' + r1(width(t, size, bold)) + '" lengthAdjust="spacingAndGlyphs">' + esc(t) + '</text>'; };
  var line = function (a, b, cls) { return '<line class="' + cls + '" x1="' + r1(a.x) + '" y1="' + r1(a.y) + '" x2="' + r1(b.x) + '" y2="' + r1(b.y) + '"/>'; };
  var twin = function (a, b, cls) { var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 2.4, ny = dx / L * 2.4; return line({ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }, cls) + line({ x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny }, cls); };
  var shape = function (s) {
    var x = r1(s.x), y = r1(s.y), o;
    if (s.kind === 'E') { var box = function (c, m) { return '<rect class="' + c + '" x="' + r1(s.x - s.hw + m) + '" y="' + r1(s.y - s.hh + m) + '" width="' + r1(2 * (s.hw - m)) + '" height="' + r1(2 * (s.hh - m)) + '"/>'; }; return box('ent', 0) + (s.weak ? box('in', 4) : '') + text('t-ent', s.x, s.y + 4.6, s.n, 13, 1); }
    if (s.kind === 'R') { var dia = function (c, a, b) { return '<polygon class="' + c + '" points="' + [x + ',' + r1(s.y - s.hh + b), r1(s.x + s.hw - a) + ',' + y, x + ',' + r1(s.y + s.hh - b), r1(s.x - s.hw + a) + ',' + y].join(' ') + '"/>'; }; return dia('dia', 0, 0) + (s.idf ? dia('in', 9, 5.5) : '') + text('t-rel', s.x, s.y + 4, s.n, 11.5, 1); }
    var ov = function (c, m) { return '<ellipse class="' + c + '" cx="' + x + '" cy="' + y + '" rx="' + r1(s.hw - m) + '" ry="' + r1(s.hh - m) + '"/>'; }, key = s.t === 'k' || s.t === 'p';
    o = ov(s.t === 'd' ? 'att der' : 'att', 0) + (s.t === 'm' ? ov('in', 4) : '') + text(key ? 't-att key' : 't-att', s.x, s.y + 4.2, s.n, 12, key);
    if (key) { var w = width(s.n, 12, 1) / 2; o += line({ x: s.x - w, y: s.y + 8 }, { x: s.x + w, y: s.y + 8 }, s.t === 'p' ? 'ul dash' : 'ul'); } return o;
  };
  /* what is on the paper after n steps (all of it when there are no steps), and what the last step added */
  D.sets = function (steps, n) { var V = {}, H = {}; steps.slice(0, n).forEach(function (s, i) { s.draw.forEach(function (t) { V[t] = 1; if (i === n - 1) H[t] = 1; }); }); return { V: V, H: H }; };
  D.svg = function (sp, st) {
    var L = D.layout(sp), v = function (t) { return !st || st.V[t]; }, h = function () { return !!st && Array.prototype.some.call(arguments, function (t) { return st.H[t]; }); }, o = '', id;
    L.segs.forEach(function (g) { var k = g.own[1]; if (g.kind === 'attr') { if (v('A:' + k)) o += line(g.a, g.b, h('A:' + k) ? 'ln new' : 'ln'); return; } if (!v('R:' + k)) return; var two = g.tot && v('P:' + k), c = h('R:' + k) || (two && h('P:' + k)) ? 'ln new' : 'ln'; o += (two ? twin : line)(g.a, g.b, c); });
    for (id in L.sh) {
      var s = L.sh[id], c = {}, k; for (k in s) c[k] = s[k]; if (!v(s.kind + ':' + id)) continue;
      if (s.kind === 'E') c.weak = s.weak && v('W:' + id); else if (s.kind === 'R') c.idf = s.idf && v('W:' + id); else c.t = s.t && v((s.t === 'k' || s.t === 'p' ? 'K:' : 'T:') + id) ? s.t : '';
      o += h(s.kind + ':' + id, 'W:' + id, 'K:' + id, 'T:' + id) ? '<g class="new">' + shape(c) + '</g>' : shape(c);
    }
    L.labels.forEach(function (l) { if (v('C:' + l.rid)) o += text((l.kind === 'card' ? 't-card' : 't-role') + (h('C:' + l.rid) ? ' new' : ''), l.x, l.y + (l.kind === 'card' ? 5 : 4), l.text, l.kind === 'card' ? 14 : 11, l.kind === 'card'); });
    return '<svg class="erd" viewBox="' + L.X + ' ' + L.Y + ' ' + L.W + ' ' + L.H + '" role="img" aria-label="' + esc((st ? 'The ER diagram so far: ' : 'ER diagram: ') + sp.title + '. ' + (st ? '' : D.say(sp))) + '">' + o + '</svg>';
  };
  D.say = function (sp) { // the relationships in words, for screen readers and for the lists under a diagram
    return D.facts(sp).map(function (f) { return f.name + ': ' + f.ratio + ', ' + f.part + '.'; }).join(' ');
  };
  D.facts = function (sp) {
    var nm = function (id) { return sp.E.filter(function (e) { return e.id === id; })[0].n; };
    return sp.R.map(function (r) { var w = function (x) { return nm(x.e) + (x.role ? ' (' + x.role + ')' : ''); }; return { name: r.n, idf: !!r.idf, ratio: r.ends.map(w).join(' to ') + ' is ' + r.ends.map(function (x) { return x.c; }).join(':'), part: r.ends.map(function (x) { return w(x) + ' ' + (x.tot ? 'total' : 'partial'); }).join(', ') }; });
  };

  /* ---------- one small picture for each symbol ---------- */
  D.symbol = function (k) {
    var E1 = function (n, x, hw, weak) { return shape({ kind: 'E', x: x, y: 28, hw: hw, hh: 17, n: n, weak: weak }); }, R = function (n, x, hw, idf) { return shape({ kind: 'R', x: x, y: 28, hw: hw, hh: 22, n: n, idf: idf }); }, A = function (n, t, y, x, rx) { return shape({ kind: 'A', x: x || 70, y: y || 28, hw: rx || width(n, 12, 1) / 2 + 14, hh: t === 'm' ? 18 : 14, n: n, t: t || '' }); };
    var P = { x: 48, y: 28 }, Q = { x: 82, y: 28 }, S = { ent: function () { return E1('EMPLOYEE', 70, 50); }, weak: function () { return E1('DEPENDENT', 70, 56, 1); }, rel: function () { return R('MANAGES', 70, 62); }, idf: function () { return R('HAS_ROOM', 70, 68, 1); }, att: function () { return A('Salary'); }, key: function () { return A('Ssn', 'k'); }, pkey: function () { return A('Name', 'p'); }, multi: function () { return A('Locations', 'm'); }, der: function () { return A('Age', 'd'); },
      comp: function () { return line({ x: 52, y: 20 }, { x: 40, y: 36 }, 'ln') + line({ x: 88, y: 20 }, { x: 100, y: 36 }, 'ln') + A('Name', '', 13, 70, 28).replace('ry="14"', 'ry="11"') + A('Fname', '', 44, 34, 30).replace('ry="14"', 'ry="11"') + A('Lname', '', 44, 106, 30).replace('ry="14"', 'ry="11"'); },
      tot: function () { return twin(P, Q, 'ln') + E1('E', 26, 22) + R('R', 108, 27); }, par: function () { return line(P, Q, 'ln') + E1('E', 26, 22) + R('R', 108, 27); }, card: function () { return line(P, Q, 'ln') + E1('E', 26, 22) + R('R', 108, 27) + text('t-card', 65, 21, 'N', 14, 1); } };
    return '<svg class="erd sym" viewBox="0 0 140 56" width="140" height="56" aria-hidden="true">' + S[k]() + '</svg>';
  };

  D.symbols = [['ent', 'Entity type', 'A rectangle'], ['weak', 'Weak entity type', 'A double rectangle'], ['rel', 'Relationship type', 'A diamond'], ['idf', 'Identifying relationship type', 'A double diamond'], ['att', 'Attribute', 'An oval'], ['key', 'Key attribute', 'The name is underlined'], ['pkey', 'Partial key', 'A dashed underline'], ['multi', 'Multivalued attribute', 'A double oval'], ['comp', 'Composite attribute', 'Ovals joined to an oval'], ['der', 'Derived attribute', 'A dashed oval'], ['tot', 'Total participation', 'A double line'], ['par', 'Partial participation', 'A single line'], ['card', 'Cardinality', '1, N or M on the line']];

  /* ---------- links between single entities, for the ratio drill ---------- */
  D.links = function (o) {
    var gap = 38, top = 48, h = top + gap * Math.max(o.l.length, o.r.length), y = function (a, i) { return top + (h - top - gap * a.length) / 2 + gap * i + 12; }, t = '';
    o.p.forEach(function (p) { t += line({ x: 96, y: y(o.l, p[0]) }, { x: 234, y: y(o.r, p[1]) }, 'ln'); });
    [[o.l, 96, 62], [o.r, 234, 268]].forEach(function (z) { z[0].forEach(function (n, i) { t += '<circle class="dot" cx="' + z[1] + '" cy="' + y(z[0], i) + '" r="5"/>' + text('t-att', z[2], y(z[0], i) + 4, n, 12); }); });
    t += text('t-ent', 62, 20, o.n[0], 13, 1) + text('t-rel', 165, 20, o.n[1], 11.5, 1) + text('t-ent', 268, 20, o.n[2], 13, 1);
    return '<svg class="erd fig" viewBox="0 0 330 ' + h + '" role="img" aria-label="' + esc('Links of ' + o.n[1] + ': ' + (o.p.map(function (p) { return o.l[p[0]] + ' to ' + o.r[p[1]]; }).join(', ')) + '. ' + o.n[0] + ' has ' + o.l.join(', ') + '. ' + o.n[2] + ' has ' + o.r.join(', ') + '.') + '">' + t + '</svg>';
  };

  /* ---------- the two architecture figures ---------- */
  var box = function (x, y, w, h, t, sub, cls) { return '<rect class="' + (cls || 'ent') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/>' + text('t-ent', x + w / 2, y + h / 2 + (sub ? -3 : 5), t, 13, 1) + (sub ? text('t-att', x + w / 2, y + h / 2 + 13, sub, 12) : ''); };
  var arrow = function (x, a, b) { return line({ x: x, y: a }, { x: x, y: b }, 'ln') + '<path class="ln" d="M' + (x - 4) + ' ' + (a + 6) + 'L' + x + ' ' + a + 'L' + (x + 4) + ' ' + (a + 6) + 'M' + (x - 4) + ' ' + (b - 6) + 'L' + x + ' ' + b + 'L' + (x + 4) + ' ' + (b - 6) + '"/>'; };
  D.figs = {
    levels: ['The three levels. Two or more user views at the external level are joined by mappings to one conceptual schema, which is joined by a mapping to one internal schema, which describes the stored database.', 330, 318, function () {
      return text('t-role', 165, 14, 'External level: what each group sees', 12) + box(8, 24, 98, 44, 'Lecturer', 'results') + box(116, 24, 98, 44, 'Accountant', 'fees') + box(224, 24, 98, 44, 'Registrar', 'all students') +
        arrow(57, 70, 126) + arrow(165, 70, 126) + arrow(273, 70, 126) + text('t-role', 218, 101, 'mappings', 12) + box(8, 128, 314, 48, 'Conceptual schema', 'the whole database: tables, types, rules', 'dia') + arrow(165, 178, 226) + text('t-role', 204, 206, 'mapping', 12) + box(8, 228, 314, 48, 'Internal schema', 'files, blocks and indexes', 'att') + text('t-role', 165, 304, 'Below this is the stored data on the disk', 12);
    }],
    tiers: ['Two tiers compared with three tiers. In two tiers the client, with the user interface and the business logic, is joined directly to the database server. In three tiers the client is joined to an application server with the business logic, and only that server is joined to the database server.', 330, 270, function () {
      return text('t-role', 78, 14, 'Two-tier', 12) + text('t-role', 252, 14, 'Three-tier', 12) + box(4, 24, 148, 62, 'Client', 'screens and rules') + arrow(78, 88, 194) + text('t-role', 108, 146, 'SQL', 12) + box(4, 196, 148, 50, 'Database server', 'DBMS and data', 'att') +
        box(178, 24, 148, 44, 'Client', 'screens only') + arrow(252, 70, 108) + box(178, 110, 148, 50, 'Application server', 'rules and checks', 'dia') + arrow(252, 162, 194) + box(178, 196, 148, 50, 'Database server', 'DBMS and data', 'att');
    }]
  };
  D.fig = function (k) { var f = D.figs[k]; return '<svg class="erd fig" viewBox="0 0 ' + f[1] + ' ' + f[2] + '" role="img" aria-label="' + esc(f[0]) + '">' + f[3]() + '</svg>'; };
})();
