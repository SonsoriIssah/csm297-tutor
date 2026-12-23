// Checks everything that can be checked without a browser. Run: node tests/run.mjs   (Node 22.5 or newer)
// The second, independent calculation is a real SQL database (SQLite, built into Node).
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
process.removeAllListeners('warning'); process.on('warning', () => {});
const { DatabaseSync } = await import('node:sqlite');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let pass = 0; const fails = []; const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const N = +process.argv[2] || 600; // random problems per drill

/* ---------- load the site's own files, in the page's order ---------- */
const html = read('index.html'), files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
files.concat('styles.css').forEach(f => ok(fs.existsSync(path.join(root, f)), 'missing file ' + f));
ok(/noindex/.test(html), 'index.html must have noindex');
const box = vm.createContext({}); files.filter(f => !/app|practice|mock/.test(f)).forEach(f => vm.runInContext(read(f), box, { filename: f }));
const { C, E } = vm.runInContext('({C:C,E:E})', box), T = id => C.topics.find(t => t.id === id);

/* ---------- 1. structure: nothing missing, nothing broken ---------- */
const ids = {}; [['m', C.m], ['q', C.q], ['build', C.w], ['write', C.wr], ['topic', C.topics]].forEach(([k, a]) => a.forEach(x => { ok(!ids[k + x.id], `duplicate id ${k}/${x.id}`); ids[k + x.id] = 1; }));
const blanks = s => (s.match(/___/g) || []).length;
function fill(q, where) {
  ok(blanks(q.q) === q.a.length, `${where}: ${blanks(q.q)} blanks but ${q.a.length} answers`);
  const right = q.a.map(a => E.alts(a)[0]); ok(E.check(q, right).ok, where + ': own answer is refused');
  q.a.forEach((a, i) => E.alts(a).forEach(x => [x, x.toUpperCase(), ' ' + x.toLowerCase() + ' ', x + '.'].forEach(y => { const t = right.slice(); t[i] = y; ok(E.check(q, t).ok, `${where}: "${y}" should be accepted`); })));
  (q.wrong || []).forEach(w => { ok(w[1] && w[1].length > 15, where + ': no reason for ' + w[0]); E.alts(w[0]).forEach(x => q.a.forEach((_, i) => { const t = right.slice(); t[i] = x; const r = E.check(q, t); ok(!r.blanks[i].ok || q.a.length > 1, `${where}: "${x}" is listed as wrong but is accepted`); })); });
  ['', '   ', 'zzzz', '42x'].forEach(x => ok(!E.check(q, q.a.map(() => x)).ok, `${where}: nonsense "${x}" is accepted`));
}
C.m.forEach(q => {
  ['ask', 'need', 'idea', 'steps', 'wrong', 'tip', 'src', 'pr'].forEach(k => ok(q[k] && q[k].length !== 0, `m/${q.id}: lesson has no ${k}`));
  ok(T(q.t), `m/${q.id}: no topic ${q.t}`); fill(q, 'm/' + q.id); ok(q.wrong.length >= 2, `m/${q.id}: needs two wrong answers explained`); ok(q.pr.hint && q.pr.sol, `m/${q.id}: practice needs a hint and a solution`); fill(q.pr, `m/${q.id} practice`);
  ok(E.norm(q.pr.sol).includes(E.norm(E.alts(q.pr.a[0])[0])) || E.norm(q.pr.sol).replace(/ /g, '').includes(E.norm(E.alts(q.pr.a[0])[0]).replace(/ /g, '')), `m/${q.id}: the practice solution does not state the answer`);
});
C.q.forEach(q => {
  const t = T(q.t), w = 'q/' + q.id; ok(t && !t.soon, w + ': no lesson'); ok(t && t.s && t.s.some(s => s.id === q.s), `${w}: no section ${q.s}`); ok(q.why, w + ': no reason');
  if (q.k === 'fill') { fill(q, w); ok(q.from, w + ': no source label'); } else { ok(q.opts.length >= 4, w + ': needs four options'); ok(new Set(q.opts.map(o => o[0])).size === q.opts.length, w + ': repeated option'); q.opts.forEach(o => ok(o[1], `${w}: no reason for "${o[0]}"`)); }
});
C.topics.filter(t => !t.soon).forEach(t => { ['title', 'goal', 'wk', 's', 'slips', 'terms', 'src'].forEach(k => ok(t[k] && t[k].length, `topic ${t.id}: no ${k}`)); ok(C.m.concat(C.q).filter(q => q.t === t.id).length >= 10, `topic ${t.id}: too few questions for a stage test`); ok(Object.values(E.gen).some(g => g.topic === t.id), `topic ${t.id}: no drill`); ok(C.w.some(w => w.t === t.id), `topic ${t.id}: no build`); ok(C.wr.some(w => w.t === t.id), `topic ${t.id}: no written question`); });
Object.keys(E.gen).forEach(g => ok(T(E.gen[g].topic), 'drill ' + g + ': no topic'));
C.w.forEach(w => { ok(T(w.t), 'build ' + w.id); ok(w.steps.length >= 3 && w.end.length, 'build ' + w.id + ': too short'); w.steps.forEach((s, i) => { ok(s.ask && (w.erd ? s.draw && s.draw.length : s.add) && s.why, `build ${w.id} step ${i + 1}: something is missing`); ok(!i || w.erd || s.add !== w.steps[i - 1].add, `build ${w.id} step ${i + 1}: nothing new`); }); });
C.wr.forEach(w => ok(w.points.reduce((a, p) => a + p[0], 0) === w.marks, `write/${w.id}: the points do not add up to ${w.marks}`));
// every internal link in the content and the pages
const all = files.filter(f => /^(data|js)/.test(f)).map(read).join('\n'), kinds = { topic: T, m: i => C.m.find(x => x.id === i), q: i => C.q.find(x => x.id === i), build: i => C.w.find(x => x.id === i), write: i => C.wr.find(x => x.id === i), drill: i => E.gen[i], test: T, bank: T };
let links = 0; for (const m of all.matchAll(/#\/([a-z]+)(?:\/([a-z0-9]+))?(?:\/([a-z0-9]+))?(?=[)"'])/g)) { if (!m[2]) { ok(new RegExp(`route\\('${m[1]}'`).test(all), 'broken link ' + m[0]); links++; continue; } if (m[1] === 'search') continue; const x = kinds[m[1]] && kinds[m[1]](m[2]); ok(x, 'broken link ' + m[0]); if (m[3]) ok(x && x.s.some(s => s.id === m[3]), 'broken link ' + m[0]); links++; }
// text that the page cannot show properly
JSON.stringify(C, (k, v) => { if (typeof v === 'string' && !/^(code|add|setup)$/.test(k)) { ok((v.match(/`/g) || []).length % 2 === 0, 'unclosed ` in: ' + v.slice(0, 60)); ok((v.match(/\*\*/g) || []).length % 2 === 0, 'unclosed ** in: ' + v.slice(0, 60)); ok(!/undefined|TODO|lorem/i.test(v), 'leftover text: ' + v.slice(0, 60)); } return v; });

/* ---------- 2. answers fixed by the materials ---------- */
const KEY = { incompatible: 'incompatible', sixties: '1960s', independence: 'independence', fileproc: 'file', adhoc: 'ad hoc', declarative: 'declarative', metadata: 'metadata', miniworld: 'mini-world', active: 'active', concurrency: 'concurrency', consistent: 'consistent', manipulate: 'manipulate', isolation: 'transaction', implicit: 'implicit', durability: 'durability', parallel: 'parallel', fixed: 'fixed', logically: 'logically', year1970: '1970', integrity: 'integrity', initial: 'initial', partial: 'partial', reltype: 'relationship', multivalued: 'multivalued', conceptual: 'conceptual', entityset: 'set', manages: 'MANAGES', relset: 'set', interview: 'interview', valueset: 'value', composite: 'composite', underlined: 'underlined', rowids: 'row-ids', six: '6', fourtuple: '4', attrname: 'attribute', setsidea: 'sets', relstate: 'relation', referential: 'referential', primary: 'primary', threekinds: 'referential' };
ok(Object.keys(KEY).length === 41 && C.m.length === 41, 'there must be 41 midsem-style questions'); ok(C.m.filter(q => q.twice).length === 4, 'four questions came up twice');
Object.keys(KEY).forEach(k => { const q = C.m.find(x => x.id === k); ok(q && E.check(q, [KEY[k]]).ok, `m/${k}: the paper’s answer "${KEY[k]}" is refused`); });
const cnt = t => C.m.filter(q => t.includes(q.t)).length, gt = C.guide.b.find(b => b.tb && b.tb[0][1] === 'Different questions').tb; ok([['intro'], ['er'], ['rel', 'cons'], ['arch']].every((t, i) => +gt[i + 1][1] === cnt(t)), 'the guide’s table does not match the questions');
const WB = { int1: ['related'], int2: ['facts'], int3: ['DBMS'], int4: ['Database system'], int5: ['construct'], int6: ['modification'], int7: ['concurrent'], int8: ['entities'], int9: ['relationship'], int10: ['catalog'], int11: ['views'], int12: ['dependence'], int13: ['duplication'], int14: ['recovery'], int15: ['OLTP'], int16: ['hierarchical', 'network'],
  arc1: ['data model'], arc2: ['user-defined'], arc3: ['Conceptual'], arc4: ['Physical'], arc5: ['Implementation'], arc6: ['schema'], arc7: ['diagram'], arc8: ['construct'], arc9: ['valid'], arc10: ['intension', 'extension'], arc11: ['internal'], arc12: ['conceptual'], arc13: ['External'], arc14: ['Mappings'], arc15: ['centralized'], arc16: ['transaction'], arc17: ['Connectivity'], arc18: ['business logic'], arc19: ['security'],
  er1: ['applications'], er2: ['Entities'], er3: ['Attributes'], er4: ['simple'], er5: ['type'], er6: ['key'], er7: ['rectangle', 'ovals'], er8: ['DEPENDENT'], er9: ['degree'], er10: ['binary'], er11: ['recursive'], er12: ['supervisee'], er13: ['weak'], er14: ['identifying'], er15: ['maximum'], er16: ['minimum'], er17: ['double', 'single'],
  rel1: ['Codd', '1970'], rel2: ['table'], rel3: ['domain'], rel4: ['angled'], rel5: ['schema', 'state'], rel6: ['atomic'], rel7: ['null'], con1: ['null'], con2: ['two'], con3: ['PK'], con4: ['arc'], con5: ['smallest'], con6: ['domain'], con7: ['set'], ddl1: ['DROP'], ddl2: ['DML'], ddl3: ['tuple'], ddl4: ['UNIQUE'], ddl5: ['null'], ddl6: ['constraint'], ddl7: ['default'], dcl1: ['REVOKE', 'DENY'] };
C.q.filter(q => q.from === 'wb').forEach(q => ok(WB[q.id] && E.check(q, WB[q.id]).ok, `q/${q.id}: the word bank’s answer is refused`));
ok(/before loading/.test(E.check(C.m.find(q => q.id === 'initial'), ['empty']).blanks[0].why), 'a known wrong answer should get its own reason');
ok(E.check(C.m.find(q => q.id === 'referential'), ['refrential']).blanks[0].near === true, 'a small spelling slip should be noticed'); ok(!E.check(C.m.find(q => q.id === 'referential'), ['entity']).blanks[0].near, 'entity is not a spelling of referential');

/* ---------- 2b. the ER diagrams: complete, readable, and the same as the notes ---------- */
const D = E.erd; let shapes = 0; for (const k in C.erd) {
  const sp = C.erd[k], w = 'diagram ' + k, L = D.layout(sp), S = Object.values(L.sh).concat(L.labels), nm = s => s.n || s.text; shapes += S.length; ok(sp.id === k && sp.title, w + ': id or title');
  S.forEach((a, i) => { ok(a.x - a.hw >= 0 && a.x + a.hw <= sp.w && a.y - a.hh >= 0 && a.y + a.hh <= sp.h, `${w}: ${nm(a)} is outside the page`); ok(a.x - a.hw >= L.X + 10 && a.x + a.hw <= L.X + L.W - 10 && a.y - a.hh >= L.Y + 10 && a.y + a.hh <= L.Y + L.H - 10, `${w}: ${nm(a)} is cut off at the edge`); S.slice(i + 1).forEach(b => ok(!D.overlap(a, b, 2), `${w}: ${nm(a)} covers ${nm(b)}`)); });
  L.segs.forEach((g, i) => { S.forEach(s => ok(g.own.includes(s.id) || !D.through(g.a, g.b, s, 1), `${w}: the line ${g.own} goes through ${nm(s)}`)); L.segs.slice(i + 1).forEach(q => ok(!D.cross(g.a, g.b, q.a, q.b), `${w}: the lines ${g.own} and ${q.own} cross`)); });
  sp.E.forEach(e => { const t = sp.A.filter(a => a[0] === e.id).map(a => a[2]); ok(e.weak ? t.includes('p') && !t.includes('k') : t.includes('k'), `${w}: ${e.n} has the wrong kind of key`); });
  sp.R.forEach(r => { ok(r.ends.length === 2 && r.ends.every(x => /^[1NM]$/.test(x.c)) && !(r.ends[0].c === 'N' && r.ends[1].c === 'N'), `${w}: ${r.n} ratio`); if (r.idf) ok(r.ends.some(x => sp.E.find(e => e.id === x.e).weak && x.tot && x.c === 'N'), `${w}: ${r.n} must join a weak entity type, total`); });
  ok((D.svg(sp).match(/<text class="t-(ent|rel|att)/g) || []).length === sp.E.length + sp.R.length + sp.A.length, w + ': a name is missing from the drawing');
}
const part = k => { const sp = C.erd[k]; return Object.fromEntries(sp.R.map(r => [r.n, r.ends.map(x => sp.E.find(e => e.id === x.e).n + ' ' + x.c + ' ' + (x.tot ? 'total' : 'partial'))])); };
const notes = { MANAGES: ['EMPLOYEE 1 partial', 'DEPARTMENT 1 total'], WORKS_FOR: ['EMPLOYEE N total', 'DEPARTMENT 1 total'], CONTROLS: ['DEPARTMENT 1 partial', 'PROJECT N total'], WORKS_ON: ['EMPLOYEE M total', 'PROJECT N total'], SUPERVISION: ['EMPLOYEE 1 partial', 'EMPLOYEE N partial'], DEPENDENTS_OF: ['EMPLOYEE 1 partial', 'DEPENDENT N total'] }; // study notes 3.5
ok(JSON.stringify(part('company')) === JSON.stringify(notes), 'the COMPANY diagram differs from the notes');
T('er').s.find(s => s.id === 'draw').b.find(b => b.tb).tb.slice(1).forEach(([n, ratio, who]) => { const e = notes[n].map(x => x.split(' ')); ok(ratio.includes(` ${e[0][1]}:${e[1][1]} `), `lesson er/draw: ratio of ${n}`); if (n !== 'SUPERVISION') ok(e.every(x => /Both total/.test(who) ? x[2] === 'total' : who.includes(x[0] + ' ' + x[2])), `lesson er/draw: participation in ${n}`); });
C.w.filter(w => w.erd).forEach(w => { // each part is drawn once, after the part it is joined to, and nothing is left out
  const sp = C.erd[w.erd], need = sp.E.flatMap(e => ['E:' + e.id].concat(e.weak ? 'W:' + e.id : [])).concat(sp.R.flatMap(r => ['R:' + r.id, 'C:' + r.id].concat(r.idf ? 'W:' + r.id : [], r.ends.some(e => e.tot) ? 'P:' + r.id : []))).concat(sp.A.flatMap(a => { const id = a[4] || a[0] + '.' + a[1]; return ['A:' + id].concat('kp'.includes(a[2] || '-') ? 'K:' + id : 'md'.includes(a[2] || '-') ? 'T:' + id : []); }));
  const got = w.steps.flatMap(s => s.draw), extra = got.filter(t => !need.includes(t) && !(t[0] === 'P' && sp.R.some(r => 'P:' + r.id === t))); ok(!extra.length && new Set(got).size === got.length, `build ${w.id}: unknown or repeated parts ${extra}`); ok(need.every(t => got.includes(t)), `build ${w.id}: never draws ${need.filter(t => !got.includes(t))}`);
  const at = t => w.steps.findIndex(s => s.draw.includes(t)); sp.A.forEach(a => { const id = a[4] || a[0] + '.' + a[1], own = ['E:', 'R:', 'A:'].map(p => at(p + a[0])).find(i => i >= 0); ok(at('A:' + id) >= own, `build ${w.id}: ${id} is drawn before its owner`); }); sp.R.forEach(r => r.ends.forEach(e => ok(at('R:' + r.id) >= at('E:' + e.e), `build ${w.id}: ${r.n} is drawn too early`)));
  w.steps.forEach((s, i) => ok(/new/.test(D.svg(sp, D.sets(w.steps, i + 1))), `build ${w.id} step ${i + 1}: nothing new is drawn`)); ok(D.svg(sp, D.sets(w.steps, w.steps.length)).replace(/ new|<g class="new">|<\/g>|aria-label="[^"]*"/g, '') === D.svg(sp).replace(/aria-label="[^"]*"/, ''), `build ${w.id}: the last step is not the whole diagram`);
});
JSON.stringify(C, (k, v) => { if (k === 'erd' && typeof v === 'string') ok(C.erd[v], 'no diagram ' + v); if (k === 'fig') ok(D.figs[v] && D.fig(v).includes('<svg'), 'no figure ' + v); return v; }); D.symbols.forEach(x => ok(D.symbol(x[0]).length > 150, 'symbol ' + x[0]));

/* ---------- 3. a real database as the second opinion ---------- */
const typ = { int: c => `typeof(${c})='integer'`, num: c => `typeof(${c}) IN ('integer','real')`, str: c => `typeof(${c})='text'`, date: c => `typeof(${c})='text' AND ${c} LIKE '____-__-__'` };
function build(schema, state, { notNull = true } = {}) { // enforce constraints exactly as declared, checking foreign keys at the end of each statement
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys=OFF');
  for (const n in schema) { const s = schema[n]; db.exec(`CREATE TABLE ${n} (${s.cols.map(c => `${c[0]} BLOB ${s.pk.includes(c[0]) || (notNull && (s.nn || []).includes(c[0])) ? 'NOT NULL' : ''} CONSTRAINT dom_${c[0]} CHECK (${c[0]} IS NULL OR (${typ[c[2]](c[0])}))`).join(', ')}, PRIMARY KEY (${s.pk})${(s.uq || []).map(u => `, UNIQUE (${u})`).join('')}${(s.fk || []).map(f => `, FOREIGN KEY (${f.cols}) REFERENCES ${f.ref} (${f.to})`).join('')})`); }
  for (const n in state) state[n].forEach(r => db.exec(`INSERT INTO ${n} VALUES (${r.map(E.lit)})`)); // written as SQL text, so that 5 stays a whole number
  const bad = db.prepare('PRAGMA foreign_key_check').all(); db.exec('PRAGMA foreign_keys=ON'); db.bad = bad; return db;
}
function verdict(db, sql) { // run it, see what the database says, and undo it
  db.exec('BEGIN'); let v = 'ok'; try { db.exec(sql); } catch (e) { const m = e.message; v = /FOREIGN KEY/.test(m) ? 'ref' : /UNIQUE/.test(m) ? 'key' : /NOT NULL/.test(m) ? 'null' : /CHECK/.test(m) ? 'domain' : 'other: ' + m; } if (db.isTransaction) db.exec('ROLLBACK'); return v;
}
const kinds1 = v => [...new Set(v.map(x => x.k))].sort().join() || 'ok';
const co = build(C.db.schema, C.db.state); ok(co.bad.length === 0, 'the COMPANY data breaks its own foreign keys');
const counts = { EMPLOYEE: [10, 8], DEPARTMENT: [4, 3], DEPT_LOCATIONS: [2, 5], PROJECT: [4, 6], WORKS_ON: [3, 16], DEPENDENT: [5, 7] }; // read off Figures 4.2 and 4.3
for (const n in counts) ok(C.db.schema[n].cols.length === counts[n][0] && C.db.state[n].length === counts[n][1], n + ': size differs from the figure');
ok(co.prepare("SELECT SUM(Salary) s, MAX(Salary) a, MIN(Salary) i, AVG(Salary) v FROM EMPLOYEE").get().s === 281000, 'COMPANY salaries');
ok(co.prepare("SELECT Bdate b, Address a FROM EMPLOYEE WHERE Fname='John' AND Minit='B' AND Lname='Smith'").get().a === '731 Fondren, Houston, TX', 'notes Q1');
ok(co.prepare("SELECT COUNT(*) n FROM EMPLOYEE, DEPARTMENT WHERE Dno=Dnumber AND Dname='Research'").get().n === 4, 'notes Q11');
ok(Object.values(C.db.schema).reduce((a, s) => a + (s.fk || []).length, 0) === 8, 'Figure 4.4 has eight arrows');
let judged = 0; const judge = (c, where) => { const v = E.violations(C.db.schema, C.db.state, c); ok(kinds1(v) === (c.want.slice().sort().join() || 'ok'), `${where}: the engine says ${kinds1(v)}, the page says ${c.want}`); const d = verdict(co, E.sql(C.db.schema, c)); ok(d === 'ok' ? !v.length : v.some(x => x.k === d || (x.k === 'entity' && d === 'null')), `${where}: the database says ${d}`); judged++; };
C.q.filter(q => q.check).forEach(q => judge(q.check, 'q/' + q.id)); C.w.filter(w => w.check).forEach(w => judge(w.check, 'build/' + w.id)); C.wr.filter(w => w.check).forEach(w => w.check.forEach(c => judge(c, 'write/' + w.id)));
judge({ op: 'insert', rel: 'EMPLOYEE', row: ['Kofi', 'A', 'Mensah', '111111111', null, null, 'M', 1, null, 99], want: ['ref'] }, 'notes, “Dno = 99”'); judge({ op: 'insert', rel: 'PROJECT', row: ['ProductQ', 3, 'Accra', 7], want: ['key', 'ref'] }, 'lesson, worked INSERT');
[['DEPENDENT', ['987654321', 'Abner'], []], ['PROJECT', [1], ['ref']], ['DEPARTMENT', [1], ['ref']], ['EMPLOYEE', ['333445555'], ['ref']], ['DEPARTMENT', [5], ['ref']]].forEach(([rel, key, want]) => judge({ op: 'delete', rel, key, want }, 'delete ' + rel));
{ const v = E.violations(C.db.schema, C.db.state, { op: 'delete', rel: 'EMPLOYEE', key: ['987654321'] }), n = f => (v.find(x => x.from === f) || {}).n; ok(n('EMPLOYEE') === 2 && n('DEPARTMENT') === 1 && n('WORKS_ON') === 2 && n('DEPENDENT') === 1, 'write/whichbreak (c): the counts in the model answer'); }
// permissions written in the content
const perm = src => src.trim().split('\n').map(l => l.match(/^(GRANT|REVOKE|DENY)\s+(\w+) ON \w+ (?:TO|FROM) (\w+)/)).map(m => ({ k: m[1], priv: m[2], who: m[3] }));
C.q.filter(q => q.dcl).forEach(q => ok(E.can(perm(q.code), q.dcl.user, q.dcl.roles, q.dcl.priv).ok === q.dcl.want, 'q/' + q.id + ': permission answer'));
C.w.filter(w => w.dcl).forEach(w => { const s = perm(w.intro.find(b => b.code).code); for (const u in w.dcl.want) ['SELECT', 'UPDATE'].forEach((p, i) => ok(E.can(s, u, w.dcl.roles[u], p).ok === w.dcl.want[u][i], `build/${w.id}: ${u} ${p}`)); });
C.wr.filter(w => w.dcl).forEach(w => ok(E.can(w.dcl.steps, w.dcl.user, w.dcl.roles, w.dcl.priv).ok === w.dcl.want, 'write/' + w.id));
{ const s = perm(T('dcl').s.find(x => x.id === 'trace').b.find(b => b.code).code); ok(E.can(s, 'Ama', ['Clerks'], 'SELECT').ok && !E.can(s, 'Kofi', ['Clerks'], 'SELECT').ok && !E.can(s, 'Esi', [], 'SELECT').ok, 'lesson dcl/trace'); }

/* ---------- 4. every SQL statement marked run:1 must run; the broken one must not ---------- */
let ran = 0; const exec = (db, sql, where) => { try { db.exec(sql); ran++; ok(true); } catch (e) { ok(false, `${where}: ${e.message}`); } };
C.topics.filter(t => t.s).forEach(t => { const db = new DatabaseSync(':memory:'); t.s.forEach(s => s.b.forEach(b => { if (b && b.run) exec(db, b.code, `topic ${t.id}/${s.id}`); })); });
const plain = s => s.replace(/ALTER TABLE (\w+)\s+ADD CONSTRAINT[^;]*;/g, ''); // SQLite cannot add a foreign key to a table that exists, so that one line is not run
C.w.filter(w => w.run).forEach(w => { const db = new DatabaseSync(':memory:'); if (w.setup) db.exec(w.setup); exec(db, plain(w.steps[w.steps.length - 1].add), 'build/' + w.id); });
C.wr.filter(w => w.run).forEach(w => { const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys=ON'); exec(db, w.model.find(b => b.code).code, 'write/' + w.id); db.exec("INSERT INTO MEMBER VALUES (1,'Ama','0244000000'); INSERT INTO LOAN (MemberID,BookNo,LoanDate) VALUES (1,7,'2026-01-05'); INSERT INTO LOAN (MemberID,BookNo,LoanDate) VALUES (1,7,'2026-02-05')"); ok(db.prepare('SELECT SUM(Fine) f, COUNT(*) n FROM LOAN').get().n === 2 && db.prepare('SELECT MAX(Fine) f FROM LOAN').get().f === 0, 'write/createlib: the tables do not do what the question asks'); ok(verdict(db, "INSERT INTO LOAN VALUES (9,1,'2026-01-01',0)") === 'ref' && verdict(db, "INSERT INTO LOAN VALUES (1,7,'2026-01-05',0)") === 'key' && verdict(db, "INSERT INTO MEMBER VALUES (2,NULL,'1')") === 'null' && verdict(db, "INSERT INTO MEMBER VALUES (2,'Yaw','0244000000')") === 'key', 'write/createlib: a rule is not enforced'); });
// SQLite forgives a missing comma between constraints. SQL Server and examiners do not, so check the commas here.
const commas = src => { // returns the items that hold two things
  const bad = []; for (const m of src.replace(/--.*$/gm, '').matchAll(/CREATE TABLE \w+ \(([\s\S]*?)\n\);/g)) {
    let d = 0, item = '', items = []; for (const c of m[1]) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { items.push(item); item = ''; } else item += c; } items.push(item);
    items.map(x => x.trim()).forEach((x, i) => { if (!x && m[1].trim()) bad.push('an empty item (extra comma)'); const n = (x.match(/\b(PRIMARY KEY|FOREIGN KEY|UNIQUE|CHECK)\s*\(/g) || []).length, starts = /^(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK)\b/.test(x); if (n > 1 || (n && !starts)) bad.push(x); });
  } return bad; };
JSON.stringify(C, (k, v) => { if (v && v.bad) return undefined; if (typeof v === 'string' && /CREATE TABLE \w+ \(\n/.test(v)) { const b = commas(v); ok(!b.length, 'missing or extra comma near: ' + String(b[0]).replace(/\s+/g, ' ').slice(0, 70)); } return v; });
C.q.filter(q => q.bad).forEach(q => { let failed = false; try { new DatabaseSync(':memory:').exec(q.code); } catch { failed = true; } ok(failed, `q/${q.id}: the “wrong” code runs`); });

/* ---------- 5. hundreds of random drill problems, each checked a second way ---------- */
const tot = {}; for (const g in E.gen) {
  tot[g] = 0; for (let s = 1; s <= N; s++) {
    const d = E.gen[g].make(E.rng(s * 7919)); if (!d) { ok(false, `${g} seed ${s}: no problem was made`); continue; } tot[g]++;
    const a = d.parts.map(p => p.ans), w = `${g} seed ${s}`;
    d.parts.forEach(p => { ok(p.why && !/undefined|NaN|null/.test(p.why + p.label), w + ': bad text: ' + p.why); ok(p.type === 'num' ? Number.isInteger(p.ans) : p.opts.some(o => o[0] === p.ans), w + ': bad answer'); ok(E.same2(p, String(p.ans)) && !E.same2(p, '') && !E.same2(p, p.type === 'num' ? p.ans + 1 : 'zz'), w + ': marking'); });
    if (g === 'count') {
      const db = new DatabaseSync(':memory:'); d.at.forEach((c, i) => { db.exec(`CREATE TABLE d${i}(v)`); for (let k = 0; k < d.sz[i]; k++) db.exec(`INSERT INTO d${i} VALUES (${k})`); });
      const cross = d.at.map((_, i) => 'd' + i).join(','); ok(db.prepare(`SELECT COUNT(*) n FROM ${cross}`).get().n === a[2], w + ': product'); ok(a[0] === d.at.length && a[1] === d.at.length, w + ': degree');
      db.exec(`CREATE TABLE r(k PRIMARY KEY)`); let k = 0; for (; k < d.rows + d.add; k++) db.exec(`INSERT INTO r VALUES (${k})`); if (d.dup) db.exec('INSERT OR IGNORE INTO r VALUES (0)'); ok(db.prepare('SELECT COUNT(*) n FROM r').get().n === a[3], w + ': tuples'); db.close();
    } else if (g === 'key') {
      const db = new DatabaseSync(':memory:'); db.exec(`CREATE TABLE t(${d.cols})`); d.rows.forEach(r => db.exec(`INSERT INTO t VALUES (${r.map(E.lit)})`)); const uniq = set => !db.prepare(`SELECT 1 FROM t GROUP BY ${set} HAVING COUNT(*)>1`).get();
      d.sets.forEach((set, i) => { const want = !uniq(set) ? 'not' : set.length > 1 && set.some(c => uniq(set.filter(x => x !== c))) ? 'super' : 'cand'; ok(want === a[i], `${w}: {${set}} is ${want}, not ${a[i]}`); }); db.close();
    } else if (g === 'viol') {
      const db = build(d.schema, d.state); ok(!db.bad.length, w + ': the starting tables are already invalid'); d.ops.forEach((o, i) => { let v = verdict(db, E.sql(d.schema, o.op)); if (v === 'null') v = 'entity'; ok(v === a[i], `${w}: ${E.sql(d.schema, o.op)}: database ${v}, engine ${a[i]}`); }); db.close();
    } else if (g === 'ddl') {
      const db = new DatabaseSync(':memory:'); d.steps.forEach((x, i) => { db.exec(E.ddlSQL(d.table, x)); const cols = db.prepare(`SELECT name FROM pragma_table_info('${d.table}')`).all().map(c => c.name); ok(cols.join() === d.log[i].cols.join(), `${w} line ${i + 1}: columns`); if (cols.length) ok(JSON.stringify(db.prepare(`SELECT * FROM ${d.table}`).all().map(r => Object.values(r))) === JSON.stringify(d.log[i].rows), `${w} line ${i + 1}: rows`); });
      const cols = db.prepare(`SELECT COUNT(*) n FROM pragma_table_info('${d.table}')`).get().n; ok((cols ? 'yes' : 'no') === a[0] && cols === a[1], w + ': end'); ok((cols ? db.prepare(`SELECT COUNT(*) n FROM ${d.table}`).get().n : 0) === a[2], w + ': rows at the end'); db.close();
    } else if (g === 'dcl') { // second method: for each name that reaches the user, find the last statement about it
      d.qs.forEach((q, i) => { const last = [q.u, ...d.roles[q.u], 'PUBLIC'].map(n => { for (let j = d.steps.length - 1; j >= 0; j--) if (d.steps[j].who === n && d.steps[j].priv === q.p) return d.steps[j].k; return ''; }); ok((last.includes('DENY') ? 'no' : last.includes('GRANT') ? 'yes' : 'no') === a[i], `${w}: ${q.u} ${q.p}`); });
    } else if (g === 'files') {
      const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE f(o,no,phone)'); d.rows.forEach(r => db.exec(`INSERT INTO f VALUES (${r.o},${r.no},'${r.phone}')`)); const q = sql => Object.values(db.prepare(sql).get())[0];
      ok(q('SELECT COUNT(*) FROM f') === a[0] && q('SELECT COUNT(DISTINCT no) FROM f') === a[1] && q('SELECT SUM(n-1) FROM (SELECT COUNT(*) n FROM f GROUP BY no)') === a[2], w + ': counts'); ok(q('SELECT COUNT(*) FROM (SELECT no FROM f GROUP BY no HAVING COUNT(DISTINCT phone)>1)') === a[3], w + ': inconsistent');
      const x = db.prepare('SELECT COUNT(*) n, COUNT(DISTINCT phone) p FROM f WHERE no=' + d.who).get(); ok((x.n === 1 ? 'once' : x.p === 1 ? 'same' : 'diff') === a[4], w + ': one student'); ok(d.ask.filter(b => b.tb).reduce((t, b) => t + b.tb.length - 1, 0) === a[0] && q('SELECT COUNT(*) FROM (SELECT DISTINCT o,no FROM f)') === a[0], w + ': tables shown'); db.close();
    } else if (g === 'trace') {
      const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE s(id,course,year); CREATE TABLE g(st,sec,grade)'); d.sec.forEach(x => db.exec(`INSERT INTO s VALUES (${x.map(E.lit)})`)); d.gr.forEach(x => db.exec(`INSERT INTO g VALUES (${x.map(E.lit)})`)); const J = 'FROM g JOIN s ON g.sec=s.id ', q = d.q;
      const hit = db.prepare(`SELECT grade, year ${J} WHERE st=${q.who} AND course='${q.course}'`).all(); ok(hit.length === 1 && hit[0].grade === a[0] && hit[0].year === a[1], w + ': grade'); ok(db.prepare(`SELECT COUNT(DISTINCT course) n, COUNT(*) m ${J} WHERE st=${q.who}`).get().n === a[2], w + ': courses taken'); ok(db.prepare(`SELECT COUNT(*) n FROM s WHERE course='${q.c2}'`).get().n === a[3], w + ': sections'); ok(db.prepare(`SELECT COUNT(DISTINCT st) n ${J} WHERE course='${q.c2}'`).get().n === a[4], w + ': students'); db.close();
    } else if (g === 'levels') { // second method: decide from the words alone
      d.parts.forEach((p, i) => { const t = p.label; ok((i < 3 ? /\b(index|disk|blocks?)\b/i.test(t) ? 'int' : /\b(sees?|screen)\b/i.test(t) ? 'ext' : /\b(table|tables|constraint|data type)\b/i.test(t) ? 'con' : '?' : /\b(index|disk|compressed)\b/i.test(t) ? 'phy' : /new (table|constraint|relationship)|column/i.test(t) ? 'log' : /updated|entered|deleted|corrected/i.test(t) ? 'sta' : '?') === a[i], `${w}: ${t}`); }); ok(new Set(d.parts.map(p => p.label)).size === 6, w + ': repeated line');
    } else if (g === 'states') { // second method: really do it to a table
      const db = new DatabaseSync(':memory:'), rows = () => db.prepare('SELECT COUNT(*) n FROM t').get().n, sch = () => db.prepare("SELECT GROUP_CONCAT(name) s, COUNT(*) n FROM pragma_table_info('t')").get(); db.exec(`CREATE TABLE t(Student_ID INTEGER PRIMARY KEY, ${d.cols})`); ok(rows() === a[0], w + ': empty'); const add = n => { for (let k = 0; k < n; k++) db.exec(`INSERT INTO t(${d.cols[0]}) VALUES ('x')`); }; add(d.load); ok(rows() === a[1], w + ': initial'); let changed = 0;
      d.ev.forEach(e => { const b = sch().s, m = +(e.text.match(/^\d+/) || [0])[0]; if (/added\.$/.test(e.text) && m) add(m); else if (/deleted\.$/.test(e.text)) db.exec(`DELETE FROM t WHERE Student_ID IN (SELECT Student_ID FROM t LIMIT ${m})`); else if (/is added to the table/.test(e.text)) db.exec('ALTER TABLE t ADD ' + e.text.split(' ')[2]); else if (/is removed/.test(e.text)) db.exec('ALTER TABLE t DROP COLUMN ' + e.text.split(' ')[2]); else ok(/is corrected/.test(e.text), w + ': ' + e.text); if (sch().s !== b) changed++; }); ok(changed === a[2] && rows() === a[3] && sch().n === a[4], w + ': end'); db.close();
    } else if (g === 'ratio') {
      const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE k(l,r)'); d.links.forEach(x => db.exec(`INSERT INTO k VALUES (${x})`)); const top = (x, y) => db.prepare(`SELECT MAX(n) m, COUNT(*) c FROM (SELECT COUNT(DISTINCT ${y}) n FROM k GROUP BY ${x})`).get(), L = top('l', 'r'), R = top('r', 'l');
      ok((L.m > 1 ? R.m > 1 ? 'M:N' : '1:N' : R.m > 1 ? 'N:1' : '1:1') === a[0], w + ': ratio'); ok((L.c === d.l.length ? 'total' : 'partial') === a[1] && (R.c === d.r.length ? 'total' : 'partial') === a[2], w + ': participation'); ok((D.links(d.ask[1].links).match(/<line/g) || []).length === d.links.length && new Set(d.l.concat(d.r)).size === d.l.length + d.r.length, w + ': picture'); db.close();
    } else if (g === 'readerd') { // second method: read the answers off the finished picture
      const v = D.svg(d.sp), num1 = (t, k) => +t.match(new RegExp(' ' + k + '="([-\\d.]+)"'))[1], dia = v.match(/<polygon class="dia" points="([^"]+)"/)[1].split(' ').map(p => +p.split(',')[0]), cx = (Math.min(...dia) + Math.max(...dia)) / 2, cards = [...v.matchAll(/<text class="t-card"[^>]*>(.)</g)].map(m => [num1(m[0], 'x'), m[1]]), side = s => cards.filter(c => (c[0] < cx) === s); ok(cards.length === 2 && side(true).length === 1, w + ': numbers'); ok((side(false)[0][1] === '1' ? 'one' : 'many') === a[0] && (side(true)[0][1] === '1' ? 'one' : 'many') === a[1], w + ': maximum');
      const tip = x => [...v.matchAll(/<line class="ln"[^>]*>/g)].filter(m => ['x1', 'x2'].some(k => Math.abs(num1(m[0], k) - x) < 3)).length; ok((tip(Math.min(...dia)) === 2 ? 'yes' : 'no') === a[2] && (tip(Math.max(...dia)) === 2 ? 'yes' : 'no') === a[3], w + ': participation');
      const an = d.parts[4].label.match(/is (\w+)\?/)[1], seg = v.slice(0, v.indexOf('>' + an + '<')), mine = seg.slice(Math.max(seg.lastIndexOf('</text>'), 0)), after = v.slice(v.indexOf('>' + an + '<') + an.length + 8, v.indexOf('>' + an + '<') + an.length + 60); ok((/class="att der"/.test(mine) ? 'd' : /<ellipse class="in"/.test(mine) ? 'm' : /^<line class="ul"/.test(after) ? 'k' : 'plain') === a[4], w + ': attribute');
    } else ok(false, 'drill ' + g + ' has no second check');
  }
}
{ // which answers actually turn up, so that no option is a giveaway
  for (const g of ['viol', 'key', 'dcl', 'ddl']) { const seen = {}; for (let s = 1; s <= 300; s++) E.gen[g].make(E.rng(s)).parts.forEach(p => { if (p.type === 'choice') seen[p.ans] = (seen[p.ans] || 0) + 1; }); const all1 = Object.values(seen), o = E.gen[g].make(E.rng(1)).parts.find(p => p.type === 'choice').opts.length; ok(all1.length === o && Math.min(...all1) >= 30, `${g}: some answers almost never come up ${JSON.stringify(seen)}`); }
  for (const g of ['files', 'trace', 'levels', 'ratio', 'readerd']) { const seen = {}; for (let s = 1; s <= 400; s++) E.gen[g].make(E.rng(s)).parts.forEach(p => { if (p.type === 'choice') { const k = p.opts.map(o => o[0]).join(); seen[k] = seen[k] || {}; p.opts.forEach(o => { seen[k][o[0]] = (seen[k][o[0]] || 0) + (o[0] === p.ans); }); } }); for (const k in seen) { const v = Object.values(seen[k]), t = v.reduce((a, b) => a + b, 0); ok(Math.min(...v) / t > .5 / v.length, `${g}: an answer almost never comes up ${JSON.stringify(seen[k])}`); } }
}
/* ---------- 6. privacy: the site and repository are public ---------- */
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => /^(\.git|\.claude|node_modules)$|\.local\./.test(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const priv = path.join(root, 'tests/private.local.txt'), words = fs.existsSync(priv) ? fs.readFileSync(priv, 'utf8').split(/\r?\n/).filter(Boolean) : []; // kept on this computer only, never committed
if (!words.length) console.log('note: tests/private.local.txt is missing, so private names were not checked');
walk('.').forEach(f => { const s = read(f), low = s.toLowerCase(); words.forEach(w => ok(!low.includes(w.toLowerCase()), f + ' contains a private word')); if (!/run\.mjs$/.test(f)) { ok(!/[\w.-]+@[\w-]+\.\w+/.test(s), f + ' contains an email address'); ok(!/C:[\\/]Users/i.test(s), f + ' contains a path on this computer'); } });
console.log(`${files.length} files, ${C.m.length} midsem-style lessons, ${C.q.length} questions, ${C.w.length} builds, ${Object.keys(C.erd).length} diagrams with ${shapes} shapes, ${C.wr.length} written, ${links} links, ${judged} worked cases, ${ran} SQL blocks run`);
console.log('random drill problems checked a second way:', JSON.stringify(tot));
if (fails.length) { console.log(`\n${fails.length} FAILED of ${pass + fails.length}`); [...new Set(fails)].slice(0, 40).forEach(f => console.log(' - ' + f)); process.exit(1); }
console.log(`all ${pass} checks passed`);
