/* Random drills for weeks 1 to 6. tests/run.mjs works out every answer a second way. */
(function () {
  'use strict';
  var FIRST = ['Ama', 'Kofi', 'Esi', 'Yaw', 'Abena', 'Kwame', 'Adwoa', 'Kojo', 'Efua', 'Yaa', 'Kwesi', 'Akua'];
  var num = function (label, ans, why) { return { type: 'num', label: label, ans: ans, why: why }; };
  var choice = function (label, opts, ans, why) { return { type: 'choice', label: label, opts: opts, ans: ans, why: why }; };
  var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
  var s = function (n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); };
  var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };

  /* ---------- three files that hold the same facts ---------- */
  E.gen.files = {
    topic: 'intro', name: 'Find the repeated and inconsistent data', time: 120,
    make: function (r) {
      var off = ['Admissions', 'Accounts', 'Library'];
      for (var guard = 0; guard < 500; guard++) {
        var people = r.sample(FIRST, r.int(5, 6)).map(function (n, i) { return { no: 101 + i, name: n, phone: r.pick(['0244', '0201', '0550']) + ' ' + r.int(100, 999) }; }), rows = [];
        people.forEach(function (p) {
          var at = r.sample([0, 1, 2], r.pick([1, 2, 2, 3, 3])).sort(), odd = at.length > 1 && r.n() < .45 ? r.pick(at) : -1, other = p.phone.slice(0, 5) + (100 + (+p.phone.slice(5) - 100 + r.int(11, 800)) % 900);
          at.forEach(function (o) { rows.push({ o: o, no: p.no, name: p.name, phone: o === odd ? other : p.phone }); });
        });
        var of = function (p) { return rows.filter(function (x) { return x.no === p.no; }); }, dis = people.filter(function (p) { return uniq(of(p).map(function (x) { return x.phone; })).length > 1; });
        if (dis.length < 1 || dis.length > 3 || [0, 1, 2].some(function (o) { return rows.filter(function (x) { return x.o === o; }).length < 2; })) continue;
        var who = r.pick(people), w = of(who), kind = w.length === 1 ? 'once' : dis.indexOf(who) >= 0 ? 'diff' : 'same';
        return {
          rows: rows, who: who.no,
          ask: ['Three offices keep their own files about the same students.'].concat(off.map(function (n, o) { return { h: n, tb: [['No', 'Name', 'Phone']].concat(rows.filter(function (x) { return x.o === o; }).map(function (x) { return [String(x.no), x.name, x.phone]; })) }; })),
          parts: [
            num('How many phone values are stored in the three files?', rows.length, 'Count every row in every file: ' + off.map(function (_, o) { return rows.filter(function (x) { return x.o === o; }).length; }).join(' + ') + ' = ' + rows.length + '.'),
            num('How many different students are there?', people.length, 'Count each student number once: ' + people.length + '.'),
            num('How many of the phone values are extra copies?', rows.length - people.length, 'One value for each student is enough. ' + rows.length + ' − ' + people.length + ' = ' + (rows.length - people.length) + '. This is the redundancy.'),
            num('How many students have phone numbers that disagree?', dis.length, list(dis.map(function (p) { return p.name; })) + '. The copies differ, so the data is inconsistent.'),
            choice('What is true about ' + who.name + '’s phone number?', [['once', 'It is stored once'], ['same', 'It is repeated, and the copies agree'], ['diff', 'It is repeated, and the copies disagree']], kind, who.name + ' is in ' + s(w.length, 'file') + ' (' + list(w.map(function (x) { return off[x.o]; })) + ')' + (kind === 'once' ? ', so nothing can disagree.' : kind === 'same' ? ', with the same number each time.' : ', and the numbers are not all the same.'))
          ],
          after: [{ tip: 'In one shared database, each of these phone numbers would be stored once.' }]
        };
      }
    }
  };

  /* ---------- follow the shared numbers through three tables ---------- */
  E.gen.trace = {
    topic: 'intro', name: 'Follow the links between tables', time: 150,
    make: function (r) {
      for (var guard = 0; guard < 500; guard++) {
        var st = r.sample(FIRST, 3).map(function (n, i) { return [n, [8, 17, 23][i]]; }), cs = r.sample(['CS1310', 'CS3320', 'CS3380', 'MATH2410'], 3), ids = r.sample([85, 92, 102, 112, 119, 135], 5).sort(function (a, b) { return a - b; });
        var sec = ids.map(function (id) { return [id, r.pick(cs), r.pick([2025, 2026])]; }), gr = [];
        st.forEach(function (p) { var seen = {}; r.shuffle(sec.slice()).slice(0, r.int(2, 4)).forEach(function (c) { if (!seen[c[1]]) { seen[c[1]] = 1; gr.push([p[1], c[0], r.pick(['A', 'B', 'C', 'D'])]); } }); });
        var S1 = function (id) { return sec.filter(function (c) { return c[0] === id; })[0]; };
        if (uniq(sec.map(function (c) { return c[1]; })).length < 3 || gr.length < 6 || gr.length > 8) continue;
        gr = r.shuffle(gr); var g = r.pick(gr), who = st.filter(function (p) { return p[1] === g[0]; })[0], sc = S1(g[1]), mine = gr.filter(function (x) { return x[0] === g[0]; });
        if (mine.length < 2 || uniq(mine.map(function (x) { return x[2]; })).length < 2) continue;
        var c2 = r.pick(cs), of2 = sec.filter(function (c) { return c[1] === c2; }), took = uniq(gr.filter(function (x) { return S1(x[1])[1] === c2; }).map(function (x) { return x[0]; }));
        return {
          st: st, sec: sec, gr: gr, q: { who: who[1], course: sc[1], c2: c2 },
          ask: [{ h: 'STUDENT', tb: [['Name', 'Student_number']].concat(st.map(function (x) { return x.map(String); })) }, { h: 'SECTION', tb: [['Section_identifier', 'Course_number', 'Year']].concat(sec.map(function (x) { return x.map(String); })) }, { h: 'GRADE_REPORT', tb: [['Student_number', 'Section_identifier', 'Grade']].concat(gr.map(function (x) { return x.map(String); })) }],
          parts: [
            choice('Which grade did ' + who[0] + ' get in ' + sc[1] + '?', ['A', 'B', 'C', 'D'].map(function (x) { return [x, x]; }), g[2], who[0] + ' is number ' + who[1] + '. Among the sections of ' + who[1] + ', section ' + sc[0] + ' is ' + sc[1] + ', and the grade there is ' + g[2] + '.'),
            num('In which year was that?', sc[2], 'SECTION says that section ' + sc[0] + ' was in ' + sc[2] + '.'),
            num('How many courses did ' + who[0] + ' take?', mine.length, 'Number ' + who[1] + ' has ' + mine.length + ' rows in GRADE_REPORT: sections ' + list(mine.map(function (x) { return String(x[1]); })) + '.'),
            num('How many sections of ' + c2 + ' were there?', of2.length, 'In SECTION, ' + c2 + ' has ' + s(of2.length, 'row') + ': ' + list(of2.map(function (c) { return String(c[0]); })) + '.'),
            num('How many students took ' + c2 + '?', took.length, took.length ? 'Look for ' + (of2.length > 1 ? 'those sections' : 'that section') + ' in GRADE_REPORT. The student numbers are ' + list(took.map(String)) + '.' : 'No row of GRADE_REPORT has ' + (of2.length > 1 ? 'those sections' : 'that section') + '.')
          ]
        };
      }
    }
  };

  /* ---------- which level, and which kind of independence ---------- */
  var LEVEL = [
    ['ext', 'The lecturer sees only names and results', 'It is what one group of users sees.'], ['ext', 'A screen where the cashier sees names and fees', 'It is what one group of users sees.'], ['ext', 'What the registrar’s office sees of the database', 'It is what one group of users sees.'], ['ext', 'The parent’s page, where a parent sees one student’s results', 'It is made for one kind of user.'],
    ['con', 'The table STUDENT(Student_ID, Name, Programme)', 'A table with its columns is part of the logical design of the whole database.'], ['con', 'The constraint that every Student_ID is unique', 'Constraints are part of the logical design.'], ['con', 'The relationship between the tables STUDENT and COURSE', 'Relationships are part of the logical design.'], ['con', 'The data type of the column Birth_date', 'Data types are part of the logical design.'],
    ['int', 'An index on Student_ID', 'An index is an access path, which is a storage detail.'], ['int', 'The order in which records are kept on the disk', 'Record order is a storage detail.'], ['int', 'The size of the blocks in a data file', 'Files and blocks are storage details.'], ['int', 'Which disk holds each file', 'It says where the data is stored.']
  ], CHANGE = [
    ['phy', 'An index on Name is added', 'An index belongs to the internal schema. The tables did not change.'], ['phy', 'The data files are moved to a faster disk', 'Only the storage changed.'], ['phy', 'The records are put in a different order on the disk', 'Only the storage changed.'], ['phy', 'The files are compressed to save space', 'Only the storage changed.'],
    ['log', 'A new table HOSTEL is added', 'A new table changes the conceptual schema. Views that do not use it stay the same.'], ['log', 'A column Email is added to STUDENT', 'A new column changes the conceptual schema. Views that do not use it stay the same.'], ['log', 'A new constraint is added: Fees cannot be negative', 'A constraint belongs to the conceptual schema.'], ['log', 'A new relationship between LECTURER and OFFICE is added', 'A relationship belongs to the conceptual schema.'],
    ['sta', 'Ama pays her fees, and her balance is updated', 'Only the data changed. No schema did.'], ['sta', 'Forty new students are entered', 'Only the data changed. No schema did.'], ['sta', 'The rows of last year’s graduates are deleted', 'Only the data changed. No schema did.'], ['sta', 'Kofi’s phone number is corrected', 'Only the data changed. No schema did.']
  ];
  E.gen.levels = {
    topic: 'arch', name: 'Which level, and what changed?', time: 90, pool: [LEVEL, CHANGE],
    make: function (r) {
      var a = r.sample(LEVEL, 3), b = r.sample(CHANGE, 3);
      return {
        ask: ['The database of a college has three schema levels. In every change below, the programs still work afterwards.'],
        parts: a.map(function (x) { return choice(x[1] + '. Which level?', [['ext', 'External'], ['con', 'Conceptual'], ['int', 'Internal']], x[0], x[2]); }).concat(b.map(function (x) { return choice(x[1] + '. What does this show?', [['phy', 'Physical data independence'], ['log', 'Logical data independence'], ['sta', 'Neither: only the state changed']], x[0], x[2]); }))
      };
    }
  };

  /* ---------- the life of a database: schema and state ---------- */
  E.gen.states = {
    topic: 'arch', name: 'Schema or state? Follow the changes', time: 100,
    make: function (r) {
      var cols = r.sample(['Name', 'Programme', 'Hall', 'Phone', 'Birth_date'], r.int(2, 3)), more = r.shuffle(['Email', 'Level', 'Gender', 'Town']), load = r.int(5, 40), rows = load, nc = cols.length + 1, ev = [], n = r.int(5, 6);
      for (var i = 0; i < n; i++) {
        var k = r.pick(['add', 'add', 'del', 'chg', 'col', 'col', 'drop']), m = 1;
        if (k === 'drop' && !ev.some(function (e) { return e.k === 'col' && !e.gone; })) k = 'col'; if (k === 'col' && !more.length) k = 'add';
        if (k === 'add') { m = r.int(1, 9); rows += m; ev.push({ k: k, m: m, text: s(m, 'new student is', 'new students are') + ' added.' }); }
        else if (k === 'del') { m = r.int(1, Math.min(4, rows - 1)); rows -= m; ev.push({ k: k, m: m, text: s(m, 'student leaves, and the row is', 'students leave, and their rows are') + ' deleted.' }); }
        else if (k === 'chg') ev.push({ k: k, text: 'One student’s ' + r.pick(cols).toLowerCase().replace('_', ' ') + ' is corrected.' });
        else if (k === 'col') { var c = more.pop(); nc++; ev.push({ k: k, col: c, text: 'The column ' + c + ' is added to the table.' }); }
        else { var e = ev.filter(function (x) { return x.k === 'col' && !x.gone; })[0]; e.gone = 1; nc--; ev.push({ k: k, col: e.col, text: 'The column ' + e.col + ' is removed from the table.' }); }
      }
      var sch = ev.filter(function (x) { return x.k === 'col' || x.k === 'drop'; }), up = ev.filter(function (x) { return x.k === 'add'; }), dn = ev.filter(function (x) { return x.k === 'del'; });
      return {
        cols: cols, load: load, ev: ev,
        ask: ['A table is defined: `STUDENT(' + ['Student_ID'].concat(cols).join(', ') + ')`. Then ' + load + ' students are loaded. After that, this happens:', { ol: ev.map(function (x) { return x.text; }) }],
        parts: [
          num('How many rows are in the empty state?', 0, 'The table is defined, but nothing is loaded yet.'),
          num('How many rows are in the initial state?', load, 'The initial state is the state after the first load: ' + load + ' rows.'),
          num('How many of the ' + ev.length + ' changes changed the schema?', sch.length, sch.length ? 'Only the ones that add or remove a column: ' + list(sch.map(function (x) { return x.col; })) + '.' : 'None of them adds or removes a column. They only change the data.'),
          num('How many rows are there at the end?', rows, load + up.map(function (x) { return ' + ' + x.m; }).join('') + dn.map(function (x) { return ' − ' + x.m; }).join('') + ' = ' + rows + '. Corrections and columns do not change the number of rows.'),
          num('How many columns are there at the end?', nc, 'It started with ' + (cols.length + 1) + ' columns, counting Student_ID.' + (sch.length ? ' ' + s(sch.filter(function (x) { return x.k === 'col'; }).length, 'was', 'were') + ' added and ' + s(sch.filter(function (x) { return x.k === 'drop'; }).length, 'was', 'were') + ' removed.' : ' That did not change.'))
        ],
        after: [{ tip: 'Rows are the state. Columns are the schema.' }]
      };
    }
  };

  /* ---------- from the links to the ratio ---------- */
  var PAIRS = [['NURSE', 'WORKS_IN', 'WARD'], ['DOCTOR', 'TREATS', 'PATIENT'], ['LECTURER', 'TEACHES', 'COURSE'], ['CUSTOMER', 'PLACES', 'ORDER'], ['DRIVER', 'DRIVES', 'BUS'], ['TENANT', 'RENTS', 'ROOM'], ['STUDENT', 'JOINS', 'CLUB'], ['COACH', 'TRAINS', 'TEAM']];
  E.gen.ratio = {
    topic: 'er', name: 'From links to ratio and participation', time: 90,
    make: function (r) {
      var P = r.pick(PAIRS), want = r.pick(['1:1', '1:N', 'N:1', 'M:N']), tl = r.n() < .5, tr = r.n() < .5;
      for (var guard = 0; guard < 4000; guard++) {
        var a = r.int(3, 5), b = r.int(3, 5), p = [], i, j;
        if (want === 'M:N') { for (i = 0; i < a; i++) for (j = 0; j < b; j++) if (r.n() < .4) p.push([i, j]); }
        else if (want === 'N:1') { for (i = 0; i < a; i++) if (r.n() < .8) p.push([i, r.int(0, b - 1)]); } // each one on the left has at most one
        else for (j = 0; j < b; j++) if (r.n() < .8) p.push([r.int(0, a - 1), j]);
        var L = [], R = []; for (i = 0; i < a; i++) L.push(p.filter(function (x) { return x[0] === i; }).length); for (j = 0; j < b; j++) R.push(p.filter(function (x) { return x[1] === j; }).length);
        var ml = Math.max.apply(null, L), mr = Math.max.apply(null, R); if (!ml) continue; var got = ml > 1 && mr > 1 ? 'M:N' : (mr > 1 ? 'N' : '1') + ':' + (ml > 1 ? 'N' : '1');
        if (got !== want || L.every(Boolean) !== tl || R.every(Boolean) !== tr) continue;
        var ln = L.map(function (_, i) { return P[0][0].toLowerCase() + (i + 1); }), rn = R.map(function (_, i) { return (P[2][0] === P[0][0] ? P[2].slice(0, 2) : P[2][0]).toLowerCase() + (i + 1); });
        var bl = ln.filter(function (_, i) { return !L[i]; }), br = rn.filter(function (_, i) { return !R[i]; }), part = function (n, t, none) { return choice('Participation of ' + n, [['total', 'Total (double line)'], ['partial', 'Partial (single line)']], t ? 'total' : 'partial', t ? 'Every ' + n + ' has at least one line.' : list(none) + (none.length > 1 ? ' have' : ' has') + ' no line.'); };
        return {
          p: P, l: ln, r: rn, links: p,
          ask: ['Each line is one link: one instance of **' + P[1] + '**. Suppose that these links show exactly what the rules allow.', { links: { n: P, l: ln, r: rn, p: p } }],
          parts: [
            choice('What is the ratio ' + P[0] + ' to ' + P[2] + '?', [['1:1', '1:1'], ['1:N', '1:N'], ['N:1', 'N:1'], ['M:N', 'M:N']], want, 'One ' + P[0] + ' has at most ' + s(ml, 'line') + ', so write ' + (ml > 1 ? 'N' : '1') + ' for ' + P[2] + '. One ' + P[2] + ' has at most ' + s(mr, 'line') + ', so write ' + (mr > 1 ? ml > 1 ? 'M' : 'N' : '1') + ' for ' + P[0] + '.'),
            part(P[0], tl, bl), part(P[2], tr, br)
          ],
          after: [{ warn: 'In a real design, you get the ratio by asking people about the rules. The data on one day can show that a ratio is wrong, but it cannot prove that it is right.' }]
        };
      }
    }
  };

  /* ---------- read a diagram ---------- */
  E.gen.readerd = {
    topic: 'er', name: 'Read an ER diagram', time: 90,
    make: function (r) {
      var P = r.pick(PAIRS), many = [r.n() < .5, r.n() < .5], c = [many[0] ? many[1] ? 'M' : 'N' : '1', many[1] ? 'N' : '1'], t = [r.n() < .5, r.n() < .5], ty = r.pick(['', 'k', 'm', 'd']), an = r.pick(['Contact', 'Level', 'Code', 'Score']), sd = r.int(0, 1), A = [['L', 'Id', ty === 'k' && !sd ? '' : 'k', 225], ['R', 'Id', ty === 'k' && sd ? '' : 'k', 315], [sd ? 'R' : 'L', an, ty, sd ? 45 : 135]];
      var sp = { id: ['rd', P[0], c.join(''), t.map(Number).join(''), ty, an, sd].join('-'), title: P[0] + ' ' + P[1] + ' ' + P[2], w: 480, h: 230, E: [{ id: 'L', n: P[0], x: 76, y: 115 }, { id: 'R', n: P[2], x: 404, y: 115 }], R: [{ id: 'X', n: P[1], x: 240, y: 115, ends: [{ e: 'L', c: c[0], tot: t[0] }, { e: 'R', c: c[1], tot: t[1] }] }], A: A };
      var most = function (a, b, i) { return choice('One ' + P[a] + ' is linked to at most how many ' + P[b] + ' entities?', [['one', 'One'], ['many', 'Many']], many[i] ? 'many' : 'one', 'Read the ' + P[b] + ' line. It has ' + c[i] + ' on it.'); };
      var must = function (a, i) { return choice('Must every ' + P[a] + ' take part?', [['yes', 'Yes'], ['no', 'No']], t[i] ? 'yes' : 'no', 'The ' + P[a] + ' line is ' + (t[i] ? 'double, so participation is total.' : 'single, so participation is partial.')); };
      return {
        sp: sp, ask: [{ erd: sp }],
        parts: [most(0, 2, 1), most(2, 0, 0), must(0, 0), must(2, 1), choice('What kind of attribute is ' + an + '?', [['plain', 'Plain'], ['k', 'Key'], ['m', 'Multivalued'], ['d', 'Derived']], ty || 'plain', { '': 'One line around it and no underline: a plain attribute.', k: 'Its name is underlined.', m: 'It has a double oval.', d: 'Its oval is dashed.' }[ty])]
      };
    }
  };
})();
