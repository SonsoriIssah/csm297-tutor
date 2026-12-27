/* All content hangs off C. Add a file, list it in index.html, and the site and the tests pick it up.
   Text supports `code`, **bold**, *italic*, __underline__ (primary keys) and [links](#/topic/rel).

   C.topics  a lesson. { id, title, short, wk, goal, src, s:[{ id, h, b:[blocks] }], slips:[..], terms:[[word, meaning]] }
             soon:n means the lesson arrives in batch n; its midsem-style questions already work.
   C.m       a midsem-style question with its own full lesson:
             { id, t, q:'text with ___', a:['answer|also accepted'], twice, ask, need:[..], idea:[blocks], steps:[..], wrong:[[answer, why]], tip, note, src, pr:{ q, a, hint, sol } }
   C.q       a practice question. Fill: { id, t, s, k:'fill', q, a, why, wrong, from:'wb'|'site' }   Objective: { id, t, s, k:'mcq', q, code, opts:[[text, why]] } (first is right)
   C.w       build it step by step: { id, t, title, intro, src, steps:[{ ask, add:'full working so far', why }], end }
             or a drawing: { id, t, erd:'hall', title, intro, steps:[{ ask, draw:['E:HALL', …], why }], end } (parts are listed in js/erd.js)
   C.erd     the ER diagrams (data/diagrams.js; the format is in js/erd.js)
   C.wr      write it yourself: { id, t, title, marks, q:[blocks], model:[blocks], points:[[marks, text]] }
             g:'sql'|'design' puts it in that part of the mock exam's section C; the others are theory
   Blocks    'paragraph' | { h, ul, ol, tb:[[head],[row]], code, tip, warn, extra, clash, rel:'EMPLOYEE', erd:'company', fig:'levels'|'tiers', shapes:1 }
             out:[[head],[row]] is the result of code (n = the full number of rows, if some are left out)
             schemas:['HALL(__Hall_name__, Location)'], fks:['STUDENT.Hall_name -> HALL.Hall_name'] are tables made from the diagram named in is: (all of it) or some: (a part)
   The test runs every out, and compares every schemas with the rules in js/map.js. More marks for the test: see the top of data/t11-select.js and data/builds-late.js. */
var C = { topics: [], m: [], q: [], w: [], wr: [], guide: null, sheet: [] };
C.fill = function (id, o) { var t = C.topics.filter(function (x) { return x.id === id; })[0]; Object.keys(o).forEach(function (k) { t[k] = o[k]; }); delete t.soon; };
