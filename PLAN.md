# Plan and progress

## Decisions
- Exam: end of semester, whole course. The date, format and marking rules are not known, so marks are suggestions and the mock has a short and a long version. Its times (60 and 150 minutes) and marks are this site’s own choice, and the page says so.
- Midsem-style questions test the same ideas as the 2026 midsem in this site's own words: 41 different questions, 4 of which came up twice. Typed answers, because the midsem was fill-in.
- Each midsem-style question has a full lesson. Word bank questions and new questions have short explanations.
- Relational algebra, calculus and normal forms are in the study notes but not in the course outline. They will be marked "not in the outline".
- SQL follows the study notes, which use SQL Server words (DENY, REVOKE ... TO, ADD without COLUMN).
- Where two sources disagree, or a question has more than one good answer, the page says so.
- No MathJax and no rounding rules: there is no numerical work in the course.
- Public site: no names of other people, no contact details, no personal details. `noindex`. The older midsem kit stays online unchanged.

## How it is built
- Plain HTML, CSS and JavaScript, no build step. `index.html` lists every file in order.
- `js/engine.js` marks typed answers and works out constraints, keys, table changes and permissions for lessons, drills and tests. `js/erd.js` draws the diagrams (adapted from the midsem kit), and `js/early.js` holds the drills for weeks 1 to 6. `js/map.js` turns a diagram into tables by the rules of the lesson, and holds the drills for SELECT and for ER to tables. `js/app.js` is the core pages, `js/practice.js` the practice pages, `js/mock.js` the mock exam.
- `data/` holds the content. The format is described in `data/init.js`. `C.fill` turns a planned topic into a ready one.
- `tests/run.mjs` checks structure, links, known answers and random drills against a real SQLite database. Every query result shown on the site is run again there, and every set of tables made from a diagram is compared with the rules. To save time, run its parts side by side: `node tests/run.mjs 600 none` (everything except the drills) and `node tests/run.mjs 600 query,tables` (only those drills). `tests/ui.html` clicks through the site at three widths; `tests/ui.html?plant=1` puts faults in on purpose and must fail.
- `tests/private.local.txt` (not committed) lists words that must never be published.

## Progress
- [x] Batch 1: guide, 41 midsem-style lessons, relational model, keys and constraints, SQL tables (DDL), SQL permissions (DCL), 5 drills, 8 builds, 9 written questions
- [x] Batch 2: SQL SELECT queries (22 results shown), ER diagrams to tables. 2 drills, 5 builds, 10 written questions
- [x] Batch 3: introduction, architecture, ER model with ten diagrams. 6 drills, 11 builds (7 of them are drawings), 9 written questions. Done before batch 2, because the site now starts at topic 1
- [ ] Batch 4: normal forms, relational algebra (not in the outline)
- [x] Batch 5: mock exam (short and long)

## Not checked by a real database
- The words of the lessons for weeks 1 to 6 were compared with the notes by reading. The diagrams, the drills and the word bank answers are checked by the test.
- GRANT, REVOKE and DENY: SQLite has no permissions. Checked by a second method in the test instead.
- ON DELETE examples, and adding a foreign key with ALTER TABLE.
- `ANY` and `ALL`: SQLite does not have them. The lesson explains them in words and shows no result.
- SQL Server itself was never run.

## After every change
1. `node tests/run.mjs`
2. `node tests/serve.mjs`, then open `http://localhost:8297/tests/ui.html`
3. Commit and push. GitHub Pages publishes the main branch.
