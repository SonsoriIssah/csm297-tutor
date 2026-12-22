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
C.w.forEach(w => { ok(T(w.t), 'build ' + w.id); ok(w.steps.length >= 3 && w.end.length, 'build ' + w.id + ': too short'); w.steps.forEach((s, i) => { ok(s.ask && s.add && s.why, `build ${w.id} step ${i + 1}: something is missing`); ok(!i || s.add !== w.steps[i - 1].add, `build ${w.id} step ${i + 1}: nothing new`); }); });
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
const WB = { rel1: ['Codd', '1970'], rel2: ['table'], rel3: ['domain'], rel4: ['angled'], rel5: ['schema', 'state'], rel6: ['atomic'], rel7: ['null'], con1: ['null'], con2: ['two'], con3: ['PK'], con4: ['arc'], con5: ['smallest'], con6: ['domain'], con7: ['set'], ddl1: ['DROP'], ddl2: ['DML'], ddl3: ['tuple'], ddl4: ['UNIQUE'], ddl5: ['null'], ddl6: ['constraint'], ddl7: ['default'], dcl1: ['REVOKE', 'DENY'] };
C.q.filter(q => q.from === 'wb').forEach(q => ok(WB[q.id] && E.check(q, WB[q.id]).ok, `q/${q.id}: the word bank’s answer is refused`));
ok(/before loading/.test(E.check(C.m.find(q => q.id === 'initial'), ['empty']).blanks[0].why), 'a known wrong answer should get its own reason');
ok(E.check(C.m.find(q => q.id === 'referential'), ['refrential']).blanks[0].near === true, 'a small spelling slip should be noticed'); ok(!E.check(C.m.find(q => q.id === 'referential'), ['entity']).blanks[0].near, 'entity is not a spelling of referential');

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
    } else ok(false, 'drill ' + g + ' has no second check');
  }
}
{ // which answers actually turn up, so that no option is a giveaway
  for (const g of ['viol', 'key', 'dcl', 'ddl']) { const seen = {}; for (let s = 1; s <= 300; s++) E.gen[g].make(E.rng(s)).parts.forEach(p => { if (p.type === 'choice') seen[p.ans] = (seen[p.ans] || 0) + 1; }); const all1 = Object.values(seen), o = E.gen[g].make(E.rng(1)).parts.find(p => p.type === 'choice').opts.length; ok(all1.length === o && Math.min(...all1) >= 30, `${g}: some answers almost never come up ${JSON.stringify(seen)}`); }
}
/* ---------- 6. privacy: the site and repository are public ---------- */
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => /^(\.git|\.claude|node_modules)$|\.local\./.test(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const priv = path.join(root, 'tests/private.local.txt'), words = fs.existsSync(priv) ? fs.readFileSync(priv, 'utf8').split(/\r?\n/).filter(Boolean) : []; // kept on this computer only, never committed
if (!words.length) console.log('note: tests/private.local.txt is missing, so private names were not checked');
walk('.').forEach(f => { const s = read(f), low = s.toLowerCase(); words.forEach(w => ok(!low.includes(w.toLowerCase()), f + ' contains a private word')); if (!/run\.mjs$/.test(f)) { ok(!/[\w.-]+@[\w-]+\.\w+/.test(s), f + ' contains an email address'); ok(!/C:[\\/]Users/i.test(s), f + ' contains a path on this computer'); } });
console.log(`${files.length} files, ${C.m.length} midsem-style lessons, ${C.q.length} questions, ${C.w.length} builds, ${C.wr.length} written, ${links} links, ${judged} worked cases, ${ran} SQL blocks run`);
console.log('random drill problems checked a second way:', JSON.stringify(tot));
if (fails.length) { console.log(`\n${fails.length} FAILED of ${pass + fails.length}`); [...new Set(fails)].slice(0, 40).forEach(f => console.log(' - ' + f)); process.exit(1); }
console.log(`all ${pass} checks passed`);
