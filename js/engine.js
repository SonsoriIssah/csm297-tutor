/* The one shared engine. Lessons, drills, step-by-step builds, tests and (later) the mock all use it,
   so they always agree. No page code in here: it also runs in Node for tests/run.mjs. */
(function (root) {
  'use strict';
  var E = {};

  /* ---------- random numbers that can be repeated from a seed ---------- */
  E.rng = function (seed) {
    var s = seed >>> 0;
    var r = {
      n: function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
      int: function (a, b) { return a + Math.floor(r.n() * (b - a + 1)); },
      pick: function (a) { return a[r.int(0, a.length - 1)]; },
      shuffle: function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = r.int(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
      sample: function (a, k) { return r.shuffle(a).slice(0, k); }
    };
    return r;
  };

  /* ---------- checking a typed answer ---------- */
  E.norm = function (s) {
    return String(s).toLowerCase().replace(/[\u2018\u2019'`"]/g, '').replace(/[\u2010-\u2015\-_\/]/g, ' ').replace(/[^a-z0-9#*+.<>= ]/g, ' ')
      .replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|an|the) (?=.)/, '');
  };
  var squash = function (s) { return E.norm(s).replace(/ /g, ''); };
  var stem = function (s) { return s.length > 3 && /s$/.test(s) && !/ss$/.test(s) ? s.slice(0, -1) : s; };
  function dist(a, b) { // edit distance, counting a swap of two neighbours as one slip
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? 0 : j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  E.alts = function (a) { return a.split('|'); };
  E.same = function (x, y) { return stem(squash(x)) === stem(squash(y)); };
  /* q.a holds one string per blank; '|' separates answers that are all accepted. The first is the one shown.
     Returns, for each blank: ok, near (right word, wrong spelling), or why (a reason for a known wrong answer). */
  E.check = function (q, typed) {
    var res = q.a.map(function (a, i) {
      var t = typed[i] || '', al = E.alts(a), s = stem(squash(t));
      if (!s) return { ok: false, empty: true };
      if (al.some(function (x) { return E.same(x, t); })) return { ok: true };
      var known = (q.wrong || []).filter(function (w) { return E.alts(w[0]).some(function (x) { return E.same(x, t); }); })[0];
      if (known) return { ok: false, why: known[1] };
      var near = al.some(function (x) { var y = stem(squash(x)); return /^[a-z]+$/.test(y) && y.length >= 5 && dist(s, y) <= (y.length >= 11 ? 2 : 1); });
      return { ok: false, near: near };
    });
    // two blanks that can go in either order
    if (q.any && q.a.length === 2 && !res.every(function (r) { return r.ok; })) {
      if (E.alts(q.a[1]).some(function (x) { return E.same(x, typed[0] || ''); }) && E.alts(q.a[0]).some(function (x) { return E.same(x, typed[1] || ''); })) res = [{ ok: true }, { ok: true }];
    }
    return { ok: res.every(function (r) { return r.ok; }), blanks: res };
  };
  E.fill = function (q) { var i = 0; return q.q.replace(/___/g, function (_, at) { var w = E.alts(q.a[i++])[0], code = q.q.slice(0, at).split('`').length % 2 === 0; return code ? w : '**' + w + '**'; }); }; // no ** inside `code`

  /* ---------- relations: a schema, a state, and what each operation would break ----------
     schema: { NAME: { cols: [[name, sqlType, 'int'|'num'|'str'|'date']], pk: [..], nn: [..], uq: [[..]], fk: [{ cols, ref, to }] } }
     state:  { NAME: [ [values in column order] ] }   NULL is null */
  var ix = function (sc, c) { for (var i = 0; i < sc.cols.length; i++) if (sc.cols[i][0] === c) return i; throw new Error('no column ' + c); };
  E.col = ix;
  E.proj = function (sc, row, cols) { return cols.map(function (c) { return row[ix(sc, c)]; }); };
  var has = function (sc, rows, cols, vals) { return rows.some(function (r) { return E.proj(sc, r, cols).every(function (v, i) { return v === vals[i]; }); }); };
  E.inDomain = function (kind, v) {
    if (v === null) return true;
    if (kind === 'int') return typeof v === 'number' && Math.floor(v) === v;
    if (kind === 'num') return typeof v === 'number';
    if (kind === 'date') return typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
    return typeof v === 'string';
  };
  function rowCheck(schema, state, name, row, rest) { // rest = the other rows of the same relation
    var sc = schema[name], out = [];
    sc.cols.forEach(function (c, i) { if (!E.inDomain(c[2], row[i])) out.push({ k: 'domain', cols: [c[0]], v: row[i] }); });
    var pk = E.proj(sc, row, sc.pk);
    if (pk.some(function (v) { return v === null; })) out.push({ k: 'entity', cols: sc.pk.filter(function (c, i) { return pk[i] === null; }) });
    else if (has(sc, rest, sc.pk, pk)) out.push({ k: 'key', cols: sc.pk, v: pk });
    (sc.uq || []).forEach(function (u) { var v = E.proj(sc, row, u); if (v.every(function (x) { return x !== null; }) && has(sc, rest, u, v)) out.push({ k: 'key', cols: u, v: v }); });
    (sc.nn || []).forEach(function (c) { if (sc.pk.indexOf(c) < 0 && row[ix(sc, c)] === null) out.push({ k: 'null', cols: [c] }); });
    (sc.fk || []).forEach(function (f) {
      var v = E.proj(sc, row, f.cols); if (v.some(function (x) { return x === null; })) return;
      var target = f.ref === name ? rest.concat([row]) : state[f.ref];
      if (!has(schema[f.ref], target, f.to, v)) out.push({ k: 'ref', cols: f.cols, v: v, ref: f.ref, to: f.to });
    });
    return out;
  }
  function pointing(schema, state, name, row, skip) { // rows in any relation whose foreign key holds this row's key
    var out = [];
    Object.keys(schema).forEach(function (r) {
      (schema[r].fk || []).forEach(function (f) {
        if (f.ref !== name) return;
        var v = E.proj(schema[name], row, f.to), n = state[r].filter(function (x) { return !(r === name && x === skip) && E.proj(schema[r], x, f.cols).every(function (y, i) { return y === v[i]; }); }).length;
        if (n) out.push({ k: 'ref', cols: f.cols, from: r, n: n, v: v, ref: name });
      });
    });
    return out;
  }
  /* op: {op:'insert',rel,row} | {op:'delete',rel,key:[..]} | {op:'update',rel,key:[..],set:{col:value}} */
  E.violations = function (schema, state, op) {
    var sc = schema[op.rel], rows = state[op.rel];
    if (op.op === 'insert') return rowCheck(schema, state, op.rel, op.row, rows);
    var row = rows.filter(function (r) { return E.proj(sc, r, sc.pk).every(function (v, i) { return v === op.key[i]; }); })[0];
    if (!row) return [];
    if (op.op === 'delete') return pointing(schema, state, op.rel, row, row);
    var next = row.slice(); Object.keys(op.set).forEach(function (c) { next[ix(sc, c)] = op.set[c]; });
    var out = rowCheck(schema, state, op.rel, next, rows.filter(function (r) { return r !== row; }));
    (function () { // changing a key that other rows still point at
      var changed = pointing(schema, state, op.rel, row, null).filter(function (p) {
        var f = schema[p.from].fk.filter(function (x) { return x.cols === p.cols; })[0];
        return f.to.some(function (c) { return Object.prototype.hasOwnProperty.call(op.set, c) && op.set[c] !== row[ix(sc, c)]; });
      });
      out = out.concat(changed);
    })();
    return out;
  };
  E.apply = function (schema, state, op) {
    var sc = schema[op.rel], s = {}; Object.keys(state).forEach(function (k) { s[k] = state[k].slice(); });
    var is = function (r) { return E.proj(sc, r, sc.pk).every(function (v, i) { return v === op.key[i]; }); };
    if (op.op === 'insert') s[op.rel].push(op.row);
    else if (op.op === 'delete') s[op.rel] = s[op.rel].filter(function (r) { return !is(r); });
    else s[op.rel] = s[op.rel].map(function (r) { if (!is(r)) return r; r = r.slice(); Object.keys(op.set).forEach(function (c) { r[ix(sc, c)] = op.set[c]; }); return r; });
    return s;
  };
  E.KINDS = { ok: 'No constraint is broken', domain: 'Domain constraint', key: 'Key constraint', entity: 'Entity integrity', ref: 'Referential integrity', 'null': 'NOT NULL constraint' };
  E.lit = function (v) { return v === null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; };
  E.tup = function (row) { return '<' + row.map(function (v) { return v === null ? 'NULL' : typeof v === 'number' ? v : "'" + v + "'"; }).join(', ') + '>'; };
  E.sql = function (schema, op) {
    var sc = schema[op.rel], w = function () { return sc.pk.map(function (c, i) { return c + ' = ' + E.lit(op.key[i]); }).join(' AND '); };
    if (op.op === 'insert') return 'INSERT INTO ' + op.rel + ' VALUES (' + op.row.map(E.lit).join(', ') + ')';
    if (op.op === 'delete') return 'DELETE FROM ' + op.rel + ' WHERE ' + w();
    return 'UPDATE ' + op.rel + ' SET ' + Object.keys(op.set).map(function (c) { return c + ' = ' + E.lit(op.set[c]); }).join(', ') + ' WHERE ' + w();
  };
  var list = function (a) { return '{' + a.join(', ') + '}'; };
  E.because = function (schema, state, op, v) { // one plain sentence for a violation
    var pk = schema[op.rel].pk;
    if (v.k === 'domain') return '`' + E.lit(v.v) + '` is not in the domain of `' + v.cols[0] + '`.';
    if (v.k === 'entity') return '`' + v.cols.join(', ') + '` is part of the primary key of ' + op.rel + ', and no part of a primary key may be NULL.';
    if (v.k === 'null') return '`' + v.cols[0] + '` is declared NOT NULL.';
    if (v.k === 'key') return op.rel + ' already has a tuple with ' + v.cols.map(function (c, i) { return '`' + c + ' = ' + E.lit(v.v[i]) + '`'; }).join(' and ') + ', and ' + (v.cols.join() === pk.join() ? 'the primary key' : 'the key') + ' `' + list(v.cols) + '` must be unique.';
    if (v.from) return v.n + ' tuple' + (v.n > 1 ? 's' : '') + ' in ' + v.from + ' still point' + (v.n > 1 ? '' : 's') + ' at it through `' + v.from + '.' + v.cols.join(', ') + '`.';
    return '`' + v.cols.map(function (c, i) { return c + ' = ' + E.lit(v.v[i]); }).join(', ') + '` points at a tuple of ' + v.ref + ' that does not exist.';
  };

  /* ---------- could this set of attributes be a key, judging by these rows? ---------- */
  E.unique = function (cols, rows, set) {
    var seen = {}; return rows.every(function (r) { var k = JSON.stringify(set.map(function (c) { return r[cols.indexOf(c)]; })); if (seen[k]) return false; return (seen[k] = true); });
  };
  E.subsets = function (a) { var out = []; for (var m = 1; m < (1 << a.length); m++) out.push(a.filter(function (_, i) { return m & (1 << i); })); return out; };
  E.keyKind = function (cols, rows, set) { // 'not' | 'super' (unique, but not minimal) | 'cand'
    if (!E.unique(cols, rows, set)) return 'not';
    return E.subsets(set).some(function (s) { return s.length < set.length && E.unique(cols, rows, s); }) ? 'super' : 'cand';
  };
  E.clash = function (cols, rows, set) { for (var i = 0; i < rows.length; i++) for (var j = i + 1; j < rows.length; j++) if (E.unique(cols, [rows[i], rows[j]], set) === false) return [i, j]; return null; };

  /* ---------- running CREATE, INSERT, ALTER, DELETE and DROP on one table ---------- */
  E.runDDL = function (steps) {
    var t = null, log = [];
    steps.forEach(function (s) {
      var err = null;
      if (s.k === 'create') { if (t) err = 'exists'; else t = { cols: s.cols.map(function (c) { return c[0]; }), rows: [] }; }
      else if (!t) err = 'no table';
      else if (s.k === 'insert') t.rows.push(s.row.slice());
      else if (s.k === 'add') { t.cols.push(s.col[0]); t.rows.forEach(function (r) { r.push(null); }); }
      else if (s.k === 'dropcol') { var i = t.cols.indexOf(s.col); t.cols.splice(i, 1); t.rows.forEach(function (r) { r.splice(i, 1); }); }
      else if (s.k === 'delete') { var j = s.where ? t.cols.indexOf(s.where[0]) : -1; t.rows = s.where ? t.rows.filter(function (r) { return r[j] !== s.where[1]; }) : []; }
      else if (s.k === 'drop') t = null;
      log.push({ err: err, exists: !!t, cols: t ? t.cols.slice() : [], rows: t ? t.rows.map(function (r) { return r.slice(); }) : [] });
    });
    return log;
  };
  E.ddlSQL = function (name, s) {
    if (s.k === 'create') return 'CREATE TABLE ' + name + ' (\n' + s.cols.map(function (c) { return '  ' + c[0] + ' ' + c[1]; }).join(',\n') + '\n)';
    if (s.k === 'insert') return 'INSERT INTO ' + name + ' VALUES (' + s.row.map(E.lit).join(', ') + ')';
    if (s.k === 'add') return 'ALTER TABLE ' + name + ' ADD ' + s.col[0] + ' ' + s.col[1] + ' NULL';
    if (s.k === 'dropcol') return 'ALTER TABLE ' + name + ' DROP COLUMN ' + s.col;
    if (s.k === 'delete') return 'DELETE FROM ' + name + (s.where ? ' WHERE ' + s.where[0] + ' = ' + E.lit(s.where[1]) : '');
    return 'DROP TABLE ' + name;
  };

  /* ---------- GRANT, REVOKE and DENY (SQL Server rules, as in the notes) ----------
     Each statement sets one entry: who + privilege. DENY beats GRANT when the entries that reach a user disagree. */
  E.runDCL = function (steps) {
    var m = {}; steps.forEach(function (s) { var k = s.who + '|' + s.priv; if (s.k === 'REVOKE') delete m[k]; else m[k] = s.k; }); return m;
  };
  E.can = function (steps, user, roles, priv) {
    var m = E.runDCL(steps), from = [user].concat(roles, ['PUBLIC']).map(function (w) { return { who: w, e: m[w + '|' + priv] }; }).filter(function (x) { return x.e; });
    var deny = from.filter(function (x) { return x.e === 'DENY'; })[0], grant = from.filter(function (x) { return x.e === 'GRANT'; })[0];
    return { ok: !deny && !!grant, deny: deny && deny.who, grant: grant && grant.who };
  };
  E.dclSQL = function (s, obj) { return s.k + ' ' + s.priv + ' ON ' + obj + ' TO ' + s.who; };

  /* ---------- drills: each one makes a new problem from a seed ---------- */
  E.gen = {};
  var FIRST = ['Ama', 'Kofi', 'Esi', 'Yaw', 'Abena', 'Kwame', 'Adwoa', 'Kojo', 'Efua', 'Yaa', 'Kwesi', 'Akua'];
  var num = function (label, ans, why) { return { type: 'num', label: label, ans: ans, why: why }; };
  var choice = function (label, opts, ans, why) { return { type: 'choice', label: label, opts: opts, ans: ans, why: why }; };

  E.gen.count = {
    topic: 'rel', name: 'Count a relation: degree, tuples and Cartesian product', time: 90,
    make: function (r) {
      var S = r.pick([['ENROLMENT', ['Student', 'Course', 'Grade', 'Level', 'Hall']], ['BOOKING', ['Guest', 'Room', 'Day', 'Meal', 'Floor']], ['TICKET', ['Route', 'Seat', 'Class', 'Day', 'Bus']]]);
      var deg = r.int(3, 5), at = S[1].slice(0, deg), sz = at.map(function () { return r.int(2, 6); }), prod = sz.reduce(function (a, b) { return a * b; }, 1);
      var rows = r.int(3, Math.min(12, prod)), add = r.int(1, 3), dup = r.int(0, 1);
      return {
        name: S[0], at: at, sz: sz, rows: rows, add: add, dup: dup,
        ask: ['The relation schema is `' + S[0] + '(' + at.join(', ') + ')`.', { ul: at.map(function (a, i) { return 'dom(' + a + ') has ' + sz[i] + ' values.'; }) }, 'The current state holds ' + rows + ' tuples.'],
        parts: [
          num('Degree of the relation', deg, 'Degree = number of attributes. Count them: ' + at.join(', ') + '.'),
          num('Each row is a ?-tuple', deg, 'A tuple has one value for each attribute, so a row here is a ' + deg + '-tuple.'),
          num('Number of tuples in the Cartesian product of the domains', prod, 'Multiply the domain sizes: ' + sz.join(' × ') + ' = ' + prod + '. This is the largest number of different tuples that could exist.'),
          num('Tuples in the state after inserting ' + add + ' new tuple' + (add > 1 ? 's' : '') + (dup ? ', then trying to insert one that is already there' : ''), rows + add, rows + ' + ' + add + ' = ' + (rows + add) + '.' + (dup ? ' The repeated tuple is refused: a relation is a set, so it cannot hold the same tuple twice.' : ''))
        ]
      };
    }
  };

  E.gen.key = {
    topic: 'cons', name: 'Key hunt: which sets of attributes could be a key?', time: 120,
    make: function (r) {
      for (var guard = 0; guard < 400; guard++) {
        var cols = ['Matric', 'Name', 'Hall', 'Room'], n = r.int(5, 6), names = r.sample(FIRST, 4), halls = ['Unity', 'Queens', 'Indece'], rooms = [101, 102, 103];
        var base = r.int(20, 60) * 100, rows = [], used = {};
        for (var i = 0; i < n; i++) rows.push([base + (i + 1) * r.int(1, 2) + i, r.pick(names), r.pick(halls), r.pick(rooms)]);
        if (!E.unique(cols, rows, ['Matric'])) continue;
        var sets = E.subsets(cols), by = { not: [], super: [], cand: [] };
        sets.forEach(function (s) { if (s.length < 4) by[E.keyKind(cols, rows, s)].push(s); });
        if (by.not.length < 2 || by.cand.length < 2 || by.super.length < 1) continue;
        var ask = r.shuffle([r.pick(by.not), r.pick(by.cand), r.pick(by.super)].concat([r.pick(by.not.concat(by.cand, by.super))]).filter(function (s) { var k = s.join(); if (used[k]) return false; return (used[k] = 1); }));
        return {
          cols: cols, rows: rows, sets: ask,
          ask: ['Look only at these rows of `RESIDENT(' + cols.join(', ') + ')`. For each set of attributes, decide what the rows allow.', { tb: [cols].concat(rows.map(function (x) { return x.map(String); })) }],
          parts: ask.map(function (s) {
            var k = E.keyKind(cols, rows, s), c = E.clash(cols, rows, s), small = k === 'super' && E.subsets(s).filter(function (x) { return x.length < s.length && E.unique(cols, rows, x); })[0];
            return choice('{' + s.join(', ') + '}', [['not', 'Not a key: values repeat'], ['cand', 'Could be a candidate key'], ['super', 'Superkey only: something can be removed']], k,
              k === 'not' ? 'Rows ' + (c[0] + 1) + ' and ' + (c[1] + 1) + ' have the same value: ' + s.map(function (a) { return a + ' = ' + rows[c[0]][cols.indexOf(a)]; }).join(', ') + '.' :
                k === 'cand' ? 'No two rows agree on ' + (s.length > 1 ? 'all of these, and removing any attribute makes rows repeat. ' : 'this, and there is nothing to remove. ') + 'These rows allow it, but only the rules of the miniworld can prove it is a key.' :
                  'It is unique, but {' + small.join(', ') + '} is already unique without the rest, so it is not minimal.');
          })
        };
      }
    }
  };

  var SCHOOL = {
    DEPT: { cols: [['Dcode', 'CHAR(3)', 'str'], ['Dname', 'VARCHAR(30)', 'str']], pk: ['Dcode'] },
    STUDENT: { cols: [['Matric', 'INT', 'int'], ['Name', 'VARCHAR(30)', 'str'], ['Dcode', 'CHAR(3)', 'str']], pk: ['Matric'], fk: [{ cols: ['Dcode'], ref: 'DEPT', to: ['Dcode'] }] },
    ENROL: { cols: [['Matric', 'INT', 'int'], ['Course', 'CHAR(6)', 'str'], ['Mark', 'INT', 'int']], pk: ['Matric', 'Course'], fk: [{ cols: ['Matric'], ref: 'STUDENT', to: ['Matric'] }] }
  };
  E.SCHOOL = SCHOOL;
  E.gen.viol = {
    topic: 'cons', name: 'Which constraint does it break?', time: 150,
    make: function (r) {
      var ds = r.sample([['CSC', 'Computer Science'], ['MTH', 'Mathematics'], ['PHY', 'Physics'], ['CHM', 'Chemistry'], ['BIO', 'Biology']], 5), depts = ds.slice(0, 3), noDept = ds[3][0];
      var nm = r.sample(FIRST, 6), b = r.int(20, 80) * 100, id = b, st = [0, 1, 2, 3].map(function (i) { id += r.int(1, 7); return [id, nm[i], i === 3 ? null : depts[r.int(0, 1)][0]]; });
      var cs = ['CSM297', 'CSM281', 'CSM273'], en = [[st[0][0], cs[0], r.int(40, 90)], [st[0][0], cs[1], r.int(40, 90)], [st[1][0], cs[0], r.int(40, 90)]];
      var state = { DEPT: depts, STUDENT: st, ENROL: en }, free = b + 60 + r.int(1, 30), usedDept = st[0][2];
      var pool = {
        ok: [
          { op: 'insert', rel: 'STUDENT', row: [free, nm[4], depts[2][0]] }, { op: 'insert', rel: 'STUDENT', row: [free, nm[5], null] }, { op: 'insert', rel: 'ENROL', row: [st[1][0], cs[1], r.int(40, 90)] },
          { op: 'delete', rel: 'DEPT', key: [depts[2][0]] }, { op: 'delete', rel: 'STUDENT', key: [st[2][0]] }, { op: 'update', rel: 'STUDENT', key: [st[0][0]], set: { Name: st[1][1] } }],
        domain: [{ op: 'insert', rel: 'ENROL', row: [st[2][0], cs[2], 'absent'] }, { op: 'update', rel: 'ENROL', key: [en[0][0], en[0][1]], set: { Mark: 'pass' } }, { op: 'insert', rel: 'STUDENT', row: ['two hundred', nm[4], depts[0][0]] }],
        key: [{ op: 'insert', rel: 'STUDENT', row: [st[1][0], nm[4], depts[0][0]] }, { op: 'insert', rel: 'ENROL', row: [en[1][0], en[1][1], r.int(40, 90)] }, { op: 'insert', rel: 'DEPT', row: [depts[1][0], ds[3][1]] }],
        entity: [{ op: 'insert', rel: 'STUDENT', row: [null, nm[4], depts[1][0]] }, { op: 'insert', rel: 'ENROL', row: [st[2][0], null, r.int(40, 90)] }, { op: 'insert', rel: 'DEPT', row: [null, ds[4][1]] }],
        ref: [{ op: 'insert', rel: 'STUDENT', row: [free, nm[4], noDept] }, { op: 'insert', rel: 'ENROL', row: [free, cs[2], r.int(40, 90)] }, { op: 'delete', rel: 'DEPT', key: [usedDept] }, { op: 'delete', rel: 'STUDENT', key: [st[0][0]] }, { op: 'update', rel: 'STUDENT', key: [st[2][0]], set: { Dcode: noDept } }]
      };
      var kinds = r.shuffle(r.sample(['domain', 'key', 'entity', 'ref'], 3).concat(['ok', 'ref'])).slice(0, 4);
      var seen = {}, ops = kinds.map(function (k) { var o = r.pick(pool[k].filter(function (x) { return !seen[E.sql(SCHOOL, x)]; })); seen[E.sql(SCHOOL, o)] = 1; return { want: k, op: o, v: E.violations(SCHOOL, state, o) }; });
      var tb = function (n) { return { h: n, tb: [SCHOOL[n].cols.map(function (c) { return SCHOOL[n].pk.indexOf(c[0]) >= 0 ? '__' + c[0] + '__' : c[0]; })].concat(state[n].map(function (x) { return x.map(function (v) { return v === null ? 'NULL' : String(v); }); })) }; };
      return {
        schema: SCHOOL, state: state, ops: ops,
        ask: ['Underlined attributes are primary keys. `STUDENT.Dcode` references DEPT and may be NULL. `ENROL.Matric` references STUDENT. `Matric` and `Mark` are integers.', tb('DEPT'), tb('STUDENT'), tb('ENROL'), 'Judge each statement **on its own**, against the tables above. A delete or change that would leave a foreign key pointing at nothing counts as breaking a constraint.'],
        parts: ops.map(function (o) {
          return choice('`' + E.sql(SCHOOL, o.op) + '`', ['ok', 'domain', 'key', 'entity', 'ref'].map(function (k) { return [k, E.KINDS[k]]; }), o.v.length ? o.v[0].k : 'ok',
            o.v.length ? E.because(SCHOOL, state, o.op, o.v[0]) : o.op.op === 'delete' ? 'Nothing points at that tuple, so it can go.' : o.op.op === 'update' ? 'Name is not a key, so two students may share a name.' : o.op.row[2] === null ? 'A foreign key may be NULL when the column allows it. It means “no department yet”.' : 'Every value is in its domain, the key is new and not NULL, and the foreign key points at a tuple that exists.');
        })
      };
    }
  };

  E.gen.ddl = {
    topic: 'ddl', name: 'Trace the statements: columns, rows, table', time: 120,
    make: function (r) {
      var T = r.pick([['STAFF', [['StaffID', 'INT NOT NULL'], ['Name', 'VARCHAR(30) NOT NULL'], ['Town', 'VARCHAR(20)'], ['Pay', 'INT']], ['Kumasi', 'Accra', 'Tamale'], [['Phone', 'VARCHAR(15)'], ['StartDate', 'DATE']]], ['BOOK', [['BookID', 'INT NOT NULL'], ['Title', 'VARCHAR(40) NOT NULL'], ['Shelf', 'VARCHAR(5)'], ['Copies', 'INT']], ['A1', 'B2', 'C3'], [['Publisher', 'VARCHAR(30)'], ['Year', 'INT']]]]);
      var W = T[0] === 'STAFF' ? FIRST : ['Data', 'Logic', 'Nets', 'Java', 'Ethics', 'Graphs', 'Systems', 'Circuits', 'Models', 'Queries', 'Views', 'Keys'];
      var cols = T[1].slice(0, r.int(3, 4)), names = r.sample(W, 9), id = 0, steps = [{ k: 'create', cols: cols }], live = cols.map(function (c) { return c[0]; }), extra = T[3].slice(), townAt = 2;
      var ins = function () { id++; var row = live.map(function (c) { return c === cols[0][0] ? id : c === cols[1][0] ? names[id - 1] : c === T[1][2][0] ? r.pick(T[2]) : c === 'Phone' ? '024' + r.int(1000000, 9999999) : c === 'Publisher' ? 'Sankofa' : c === 'StartDate' ? '2026-0' + r.int(1, 9) + '-15' : r.int(2, 90); }); steps.push({ k: 'insert', row: row }); };
      var i, k = r.int(3, 4); for (i = 0; i < k; i++) ins();
      var mid = r.shuffle(['add', 'dropcol', 'where']).slice(0, 2);
      mid.forEach(function (m) {
        if (m === 'add') { var c = extra.shift(); steps.push({ k: 'add', col: c }); live.push(c[0]); }
        else if (m === 'dropcol') { var last = live[live.length - 1]; if (live.length > 3 && last !== T[1][2][0]) { steps.push({ k: 'dropcol', col: last }); live.pop(); } else { var c2 = extra.shift(); steps.push({ k: 'add', col: c2 }); live.push(c2[0]); } }
        else steps.push({ k: 'delete', where: [T[1][2][0], r.pick(T[2])] });
      });
      ins();
      var end = r.pick(['none', 'none', 'all', 'drop']); if (end === 'all') steps.push({ k: 'delete' }); if (end === 'drop') steps.push({ k: 'drop' });
      var log = E.runDDL(steps), z = log[log.length - 1], show = function (l) { return l.exists ? l.cols.length + ' columns, ' + l.rows.length + ' rows' : 'no table'; };
      return {
        table: T[0], steps: steps, log: log,
        ask: ['Run these statements in order.', { code: steps.map(function (s) { return E.ddlSQL(T[0], s) + ';'; }).join('\n') }],
        parts: [
          choice('Does the table ' + T[0] + ' still exist?', [['yes', 'Yes'], ['no', 'No']], z.exists ? 'yes' : 'no', end === 'drop' ? 'DROP TABLE removes the table itself.' : end === 'all' ? 'DELETE without WHERE removes every row, but the empty table stays.' : 'Nothing dropped it. DELETE only removes rows.'),
          num('Columns at the end (0 if there is no table)', z.cols.length, z.exists ? 'The columns are ' + z.cols.join(', ') + '. Only CREATE and ALTER change columns.' : 'There is no table, so there are no columns.'),
          num('Rows at the end (0 if there is no table)', z.rows.length, z.exists ? z.rows.length ? 'Rows left: ' + z.rows.map(function (x) { return x[1]; }).join(', ') + '.' : 'Every row was deleted.' : 'The rows went with the table.')
        ],
        after: { tb: [['After', 'The table has']].concat(steps.map(function (s, n) { return ['`' + E.ddlSQL(T[0], s).split('\n')[0].replace(/ \($/, '') + '`', show(log[n])]; })) }
      };
    }
  };

  E.gen.dcl = {
    topic: 'dcl', name: 'Who has permission? GRANT, REVOKE and DENY', time: 120,
    make: function (r) {
      var obj = r.pick(['STUDENT', 'EMPLOYEE', 'GRADE_REPORT', 'PROJECT']), role = r.pick(['Clerks', 'Tutors', 'Auditors']), u = r.sample(FIRST, 3), roles = {}; roles[u[0]] = [role]; roles[u[1]] = [role]; roles[u[2]] = [];
      for (var guard = 0; guard < 300; guard++) {
        var who = [role, u[0], u[1], u[2], 'PUBLIC'], n = r.int(4, 5), steps = [], priv = ['SELECT', r.pick(['UPDATE', 'INSERT', 'DELETE'])];
        for (var i = 0; i < n; i++) steps.push({ k: r.pick(i ? ['GRANT', 'GRANT', 'REVOKE', 'DENY'] : ['GRANT']), priv: priv[r.n() < .7 ? 0 : 1], who: r.pick(who) });
        // every REVOKE must remove something, and no statement may repeat the one that is already in force
        var fine = steps.every(function (s, i) { var e = E.runDCL(steps.slice(0, i))[s.who + '|' + s.priv]; return s.k === 'REVOKE' ? !!e : e !== s.k; });
        var qs = u.map(function (x) { return { u: x, p: 'SELECT' }; }).concat([{ u: u[r.int(0, 1)], p: priv[1] }]), ans = qs.map(function (q) { return E.can(steps, q.u, roles[q.u], q.p); });
        var yes = ans.filter(function (a) { return a.ok; }).length;
        if (!fine || yes === 0 || yes === 4 || !steps.some(function (s) { return s.k === 'DENY'; })) continue;
        return {
          steps: steps, roles: roles, qs: qs, obj: obj,
          ask: ['**' + u[0] + '** and **' + u[1] + '** are members of the role `' + role + '`. **' + u[2] + '** is not. Every user belongs to `PUBLIC`. Nobody had any permission before these statements ran.', { code: steps.map(function (s) { return E.dclSQL(s, obj) + ';'; }).join('\n') }],
          parts: qs.map(function (q, i) {
            var a = ans[i], nm = function (w) { return w === q.u ? q.u + ' directly' : '`' + w + '`'; };
            return choice('Can ' + q.u + ' use ' + q.p + ' on ' + obj + '?', [['yes', 'Yes'], ['no', 'No']], a.ok ? 'yes' : 'no',
              a.ok ? 'The permission is granted to ' + nm(a.grant) + ' and nothing that reaches ' + q.u + ' denies it.' : a.deny ? q.p + ' is denied to ' + nm(a.deny) + '. DENY wins' + (a.grant ? ', even though ' + nm(a.grant) + ' was granted it.' : '.') : 'No GRANT of ' + q.p + ' reaches ' + q.u + ' at the end. No permission means no.');
          })
        };
      }
    }
  };
  E.same2 = function (part, v) { return part.type === 'num' ? String(v).trim() !== '' && Number(v) === part.ans : v === part.ans; };

  root.E = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof globalThis !== 'undefined' ? globalThis : this);
