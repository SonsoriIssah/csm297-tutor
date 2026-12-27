/* ER diagram to tables, and the random drills for SELECT and for mapping. No page code, so tests/run.mjs can check it all.
   E.mapER(diagram, side) applies the mapping rules to a diagram from data/diagrams.js.
   `side` settles a 1:1 relationship where neither side is total: { relationshipId: entityId that gets the foreign key }.
   It returns tables: { name, cols:[names], pk:[..], nn:[..], uq:[[..]], fk:[{ cols, ref, to }], of:'entity'|'weak'|'mn'|'multi' } */
(function () {
  'use strict';
  var by = function (a, id) { return a.filter(function (x) { return x.id === id; })[0]; };
  E.mapER = function (sp, side) {
    side = side || {}; var T = {}, out = [];
    var atts = sp.A.map(function (a) { return { o: a[0], n: a[1], t: a[2] || '', id: a[4] }; });
    var simple = function (owner) { // plain columns of an owner: composite attributes give their parts, derived and multivalued ones give nothing here
      return [].concat.apply([], atts.filter(function (a) { return a.o === owner && a.t !== 'd' && a.t !== 'm'; }).map(function (a) { return a.id && atts.some(function (x) { return x.o === a.id; }) ? simple(a.id) : [a]; }));
    };
    var add = function (name, of) { var t = { name: name, cols: [], pk: [], nn: [], uq: [], fk: [], of: of }; out.push(t); return t; };
    var refer = function (t, to, role, must) { // put the primary key of `to` into t as a foreign key
      var cols = to.pk.map(function (c) { var n = t.cols.indexOf(c) < 0 ? c : (role ? role.charAt(0).toUpperCase() + role.slice(1) : to.name) + '_' + c; t.cols.push(n); if (must) t.nn.push(n); return n; });
      t.fk.push({ cols: cols, ref: to.name, to: to.pk.slice() }); return cols;
    };
    var own = function (t, e) { simple(e.id).forEach(function (a) { t.cols.push(a.n); if (a.t === 'k') { if (t.pk.length) t.uq.push([a.n]); else t.pk.push(a.n); } }); };
    sp.E.filter(function (e) { return !e.weak; }).forEach(function (e) { own(T[e.id] = add(e.n, 'entity'), e); });
    sp.R.filter(function (r) { return r.idf; }).forEach(function (r) { // weak entity types, after their owners
      var w = r.ends.filter(function (x) { return by(sp.E, x.e).weak; })[0], o = r.ends.filter(function (x) { return x !== w; })[0], t = T[w.e] = add(by(sp.E, w.e).n, 'weak');
      t.pk = refer(t, T[o.e], '', false).slice(); simple(w.e).forEach(function (a) { t.cols.push(a.n); if (a.t === 'p') t.pk.push(a.n); });
    });
    sp.R.filter(function (r) { return !r.idf; }).forEach(function (r) {
      var a = r.ends[0], b = r.ends[1], extra = simple(r.id).map(function (x) { return x.n; });
      if (a.c !== '1' && b.c !== '1') { // M:N: a table of its own
        var m = add(r.n, 'mn'); m.pk = refer(m, T[a.e], a.role).concat(refer(m, T[b.e], b.role)); m.cols = m.cols.concat(extra); return;
      }
      var many = a.c !== '1' ? a : b.c !== '1' ? b : side[r.id] ? (a.e === side[r.id] ? a : b) : a.tot && !b.tot ? a : b, one = many === a ? b : a, t = T[many.e], cols = refer(t, T[one.e], one.role, !!many.tot);
      t.cols = t.cols.concat(extra); if (a.c === '1' && b.c === '1') t.uq.push(cols);
    });
    atts.filter(function (a) { return a.t === 'm'; }).forEach(function (a) { var o = T[a.o], t = add(o.name + '_' + a.n.toUpperCase(), 'multi'); t.pk = refer(t, o).concat([a.n]); t.cols.push(a.n); });
    return out;
  };
  E.schemaLine = function (t) { return t.name + '(' + t.cols.map(function (c) { return t.pk.indexOf(c) >= 0 ? '__' + c + '__' : c; }).join(', ') + ')'; };
  E.fkLine = function (t, f) { var many = f.cols.length > 1, w = function (a) { return many ? '(' + a.join(', ') + ')' : a[0]; }; return t.name + '.' + w(f.cols) + ' -> ' + f.ref + '.' + w(f.to); };
  E.mapSQL = function (ts) { return ts.map(function (t) { return 'CREATE TABLE "' + t.name + '" (' + t.cols.map(function (c) { return c + ' VARCHAR(30)' + (t.pk.indexOf(c) >= 0 || t.nn.indexOf(c) >= 0 ? ' NOT NULL' : ''); }).concat(['PRIMARY KEY (' + t.pk.join(', ') + ')'], t.uq.map(function (u) { return 'UNIQUE (' + u.join(', ') + ')'; }), t.fk.map(function (f) { return 'FOREIGN KEY (' + f.cols.join(', ') + ') REFERENCES "' + f.ref + '" (' + f.to.join(', ') + ')'; })).join(', ') + ');'; }).join('\n'); };

  /* ---------- drills ---------- */
  var num = function (label, ans, why, more) { var p = { type: 'num', label: label, ans: ans, why: why }; Object.keys(more || {}).forEach(function (k) { p[k] = more[k]; }); return p; };
  var choice = function (label, opts, ans, why, more) { var p = num(label, ans, why, more); p.type = 'choice'; p.opts = opts; return p; };
  var names = function (rows) { return rows.length ? rows.map(function (x) { return x[1]; }).join(', ') : 'nobody'; };
  var FIRST = ['Ama', 'Kofi', 'Esi', 'Yaw', 'Abena', 'Kwame', 'Adwoa', 'Kojo', 'Efua', 'Yaa', 'Kwesi', 'Akua'];

  /* Each part holds the SQL it shows. The test runs that SQL in a real database and compares. get: 'rows' | 'value' | 'first' */
  E.gen.query = {
    topic: 'select', name: 'What does this query give?', time: 180,
    make: function (r) {
      for (var guard = 0; guard < 800; guard++) {
        var towns = r.sample(['Kumasi', 'Accra', 'Tamale', 'Ho'], 3), depts = [[10, 'Sales'], [20, 'Stores'], [30, 'Transport'], [40, 'Accounts']].slice(0, r.int(3, 4)), n = r.int(6, 7), who = r.sample(FIRST, n), pays = r.sample([12, 14, 15, 18, 20, 22, 24, 25, 28, 30, 32, 35], n);
        var none = r.n() < .5 ? r.int(0, n - 1) : -1, S = who.map(function (w, i) { return [i + 1, w, r.pick(towns), pays[i] * 100, i === none ? null : r.pick(depts.slice(0, 3))[0]]; });
        var t1 = r.pick(towns), cut = r.pick(pays) * 100, or = r.n() < .4, op = r.pick(['>', '<', '>=']), cmp = function (x) { return op === '>' ? x > cut : op === '<' ? x < cut : x >= cut; };
        var in1 = S.filter(function (x) { return or ? x[2] === t1 || cmp(x[3]) : x[2] === t1 && cmp(x[3]); }); if (!in1.length || in1.length === n) continue;
        var t2 = r.pick(towns), at = S.filter(function (x) { return x[2] === t2; }); if (at.length < 2) continue;
        var f = r.pick(['SUM', 'MAX', 'MIN', 'COUNT']), v = at.map(function (x) { return x[3]; }), agg = f === 'SUM' ? v.reduce(function (a, b) { return a + b; }, 0) : f === 'MAX' ? Math.max.apply(null, v) : f === 'MIN' ? Math.min.apply(null, v) : v.length;
        var groups = towns.map(function (t) { return [t, S.filter(function (x) { return x[2] === t; }).length]; }).filter(function (g) { return g[1]; }), hv = r.pick([0, 1, 2]), kept = groups.filter(function (g) { return g[1] > hv; }); if (!kept.length || (hv && kept.length === groups.length && r.n() < .7)) continue;
        var J = r.pick(['inner', 'inner', 'left', 'cross']), has = S.filter(function (x) { return x[4] !== null; }), jn = J === 'cross' ? n * depts.length : J === 'left' ? n : has.length;
        var desc = r.n() < .6, sorted = S.slice().sort(function (a, b) { return desc ? b[3] - a[3] : a[3] - b[3]; }), first = sorted[0];
        var show = function (x) { return x.map(function (y) { return y === null ? 'NULL' : String(y); }); };
        return {
          staff: S, depts: depts,
          ask: ['Use these two tables. The primary keys are underlined. `STAFF.DeptNo` refers to DEPT, and it may be NULL.', { h: 'STAFF', tb: [['__StaffNo__', 'Name', 'Town', 'Pay', 'DeptNo']].concat(S.map(show)) }, { h: 'DEPT', tb: [['__DeptNo__', 'Dname']].concat(depts.map(show)) }],
          parts: [
            num('How many rows does this give?', in1.length, 'The rows that pass are ' + names(in1) + '. With ' + (or ? 'OR, a row needs only one of the two conditions.' : 'AND, a row needs both conditions.'), { get: 'rows', code: "SELECT Name\nFROM   STAFF\nWHERE  Town = '" + t1 + "' " + (or ? 'OR' : 'AND') + ' Pay ' + op + ' ' + cut + ';' }),
            num('What number does this give?', agg, 'First WHERE keeps ' + names(at) + ', with pay ' + v.join(', ') + '. Then ' + f + ' gives ' + agg + '.', { get: 'value', code: 'SELECT ' + f + (f === 'COUNT' ? '(*)' : '(Pay)') + "\nFROM   STAFF\nWHERE  Town = '" + t2 + "';" }),
            num('How many rows does this give?', kept.length, 'There is one group for each town: ' + groups.map(function (g) { return g[0] + ' ' + g[1]; }).join(', ') + '. ' + (hv ? 'HAVING keeps the groups with more than ' + hv + ', which leaves ' + kept.length + '.' : 'One row comes out for each group.'), { get: 'rows', code: 'SELECT Town, COUNT(*)\nFROM   STAFF\nGROUP BY Town' + (hv ? '\nHAVING COUNT(*) > ' + hv : '') + ';' }),
            num('How many rows does this give?', jn, J === 'cross' ? 'There is no join condition, so every member of staff is paired with every department: ' + n + ' × ' + depts.length + ' = ' + jn + '.' : J === 'left' ? 'A left outer join keeps every row of STAFF, the table on the left. Each one matches at most one department, so there are ' + n + ' rows.' : has.length === n ? 'Every member of staff has a department, and each one matches exactly one, so there are ' + n + ' rows.' : S[none][1] + ' has NULL in DeptNo, so no department matches and that row is dropped. ' + n + ' − 1 = ' + jn + '.',
              { get: 'rows', code: J === 'cross' ? 'SELECT Name, Dname\nFROM   STAFF, DEPT;' : J === 'left' ? 'SELECT Name, Dname\nFROM   STAFF LEFT OUTER JOIN DEPT\n       ON STAFF.DeptNo = DEPT.DeptNo;' : r.n() < .5 ? 'SELECT Name, Dname\nFROM   STAFF, DEPT\nWHERE  STAFF.DeptNo = DEPT.DeptNo;' : 'SELECT Name, Dname\nFROM   STAFF JOIN DEPT\n       ON STAFF.DeptNo = DEPT.DeptNo;' }),
            choice('Who is in the first row?', r.shuffle(S).map(function (x) { return [x[1], x[1]]; }), first[1], (desc ? 'DESC puts the largest pay first. ' : 'No word after Pay means ASC, so the smallest pay comes first. ') + first[1] + ' has ' + first[3] + '.', { get: 'first', code: 'SELECT Name, Pay\nFROM   STAFF\nORDER BY Pay' + (desc ? ' DESC' : '') + ';' })
          ]
        };
      }
    }
  };

  var PAIR = [['DRIVER', 'DRIVES', 'BUS', 'Driver_id', 'Bus_no'], ['PLAYER', 'JOINS', 'TEAM', 'Player_id', 'Team_id'], ['DOCTOR', 'TREATS', 'PATIENT', 'Doctor_id', 'Patient_id'], ['NURSE', 'SERVES', 'WARD', 'Nurse_id', 'Ward_no'], ['TUTOR', 'TEACHES', 'CLASS', 'Tutor_id', 'Class_id'], ['VENDOR', 'RENTS', 'STALL', 'Vendor_id', 'Stall_no']];
  var WEAK = [['HOSTEL', 'HAS', 'ROOM', 'Hostel_id', 'Room_no'], ['BUS', 'HAS', 'SEAT', 'Bus_no', 'Seat_no'], ['BOOK', 'HAS', 'COPY', 'Book_id', 'Copy_no'], ['CINEMA', 'HAS', 'SCREEN', 'Cinema_id', 'Screen_no']];
  E.gen.tables = {
    topic: 'map', name: 'Turn a small ER diagram into tables', time: 150,
    make: function (r) {
      var kind = r.pick(['1N', 'N1', 'MN', 'MN', '11', 'weak']), P = r.pick(kind === 'weak' ? WEAK : PAIR), c = { '1N': ['1', 'N'], N1: ['N', '1'], MN: ['M', 'N'], '11': ['1', '1'], weak: ['1', 'N'] }[kind], one = r.n() < .5, tot = kind === '11' ? [one, !one] : kind === 'weak' ? [r.n() < .5, true] : [r.n() < .5, r.n() < .5];
      var multi = r.n() < .55, comp = r.n() < .5, der = r.n() < .5, date = kind !== 'weak' && r.n() < .6, ms = r.int(0, 1), A = [['L', P[3], 'k', 225], ['R', P[4], kind === 'weak' ? 'p' : 'k', 315]];
      A.push(comp ? ['L', 'Name', '', 130, 'ln'] : ['L', 'Name', '', 130]); if (comp) A.push(['ln', 'First'], ['ln', 'Last']); if (der) A.push(['L', 'Total', 'd', 60]);
      A.push(['R', 'Size', '', 45]); if (multi) A.push([ms ? 'R' : 'L', 'Contact', 'm', ms ? 120 : 285]); if (date) A.push(['X', 'Since', '', 90]);
      var sp = { id: ['tb', P[0], P[2], kind, tot.map(Number).join(''), +multi, +comp, +der, +date, ms].join('-'), title: P[0] + ' ' + P[1] + ' ' + P[2], w: 520, h: 340, E: [{ id: 'L', n: P[0], x: 100, y: 150 }, { id: 'R', n: P[2], x: 420, y: 150, weak: kind === 'weak' ? 1 : 0 }], R: [{ id: 'X', n: P[1], x: 260, y: 150, idf: kind === 'weak' ? 1 : 0, ends: [{ e: 'L', c: c[0], tot: tot[0] ? 1 : 0 }, { e: 'R', c: c[1], tot: tot[1] ? 1 : 0 }] }], A: A };
      var T = E.mapER(sp), L = T.filter(function (t) { return t.name === P[0]; })[0], fks = T.reduce(function (n, t) { return n + t.fk.length; }, 0), M = T.filter(function (t) { return t.of === 'multi'; })[0];
      var where = kind === 'MN' ? 'new' : L.fk.length ? 'L' : 'R', own = multi ? (ms ? P[2] : P[0]) : '';
      // ask for the primary key of one table, more often one of the extra tables
      var plain = function (i, k) { return [P[i], k, P[i ? 4 : 3] + ' is the key of ' + P[i] + ', and it stays the primary key. A foreign key in the table does not change that.']; }, may = [plain(0, 'L')];
      if (kind !== 'weak') may.push(plain(2, 'R'));
      if (kind === 'MN') may.push([P[1], 'LR', 'A many-to-many table needs both keys together: neither one is unique by itself.'], 0);
      if (kind === 'weak') may.push([P[2], 'LR', P[4] + ' is only a partial key. It needs the key of its owner, ' + P[0] + '.'], 0);
      if (multi) may.push(['the ' + own + ' contacts', 'M', 'One ' + own + ' has several contacts, so the key alone would repeat. Add the attribute itself.'], 0);
      var pk = r.int(0, may.length - 1), ask = may[pk] || may[pk - 1]; // 0 means: the one before it, again
      var opts = [['L', P[3]], ['R', P[4]], ['LR', P[3] + ' and ' + P[4] + ' together']]; if (multi) opts.push(['M', (own === P[0] ? P[3] : kind === 'weak' ? P[3] + ', ' + P[4] : P[4]) + ' and Contact together']);
      var bits = ['2 entity types']; if (kind === 'MN') bits.push('1 many-to-many relationship'); if (multi) bits.push('1 multivalued attribute');
      return {
        sp: sp, tables: T, ask: ['Apply the mapping rules to this diagram.', { erd: sp }],
        parts: [
          num('How many tables do you get?', T.length, 'One for each of these: ' + bits.join(', ') + '. That makes ' + T.length + '.'),
          choice('How do you store the relationship ' + P[1] + '?', [['L', 'A foreign key in ' + P[0]], ['R', 'A foreign key in ' + P[2]], ['new', 'A new table']], where, kind === 'MN' ? 'It is many-to-many, so it needs a table of its own with two foreign keys.' : kind === '11' ? 'It is one-to-one. Put the foreign key on the side with total participation (the double line), because it will never be NULL there.' : kind === 'weak' ? 'The weak entity type takes the key of its owner, and that is the foreign key.' : 'It is one-to-many. The foreign key goes on the N side, because each entity there has at most one partner.'),
          choice('What is the primary key of the table for ' + ask[0] + '?', opts, ask[1], ask[2]),
          num('How many columns does the table ' + P[0] + ' have?', L.cols.length, 'The columns are ' + L.cols.join(', ') + '.' + (comp ? ' The composite attribute Name gives its two parts.' : '') + (der ? ' Total is derived, so it is not stored.' : '') + (multi && !ms ? ' Contact is multivalued, so it has its own table.' : '')),
          num('How many foreign keys are there in all the tables together?', fks, T.filter(function (t) { return t.fk.length; }).map(function (t) { return t.name + ' has ' + t.fk.length; }).join(', ') + '.')
        ],
        after: [{ h: 'The tables', schemas: T.map(E.schemaLine), fks: [].concat.apply([], T.map(function (t) { return t.fk.map(function (f) { return E.fkLine(t, f); }); })) }]
      };
    }
  };
})();
