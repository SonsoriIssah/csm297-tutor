/* Week 12: from an ER diagram to tables. A block with `schemas` lists relation schemas and foreign keys.
   is:'reg' says that they are the complete answer for that diagram. tests/run.mjs works the answer out again with E.mapER and compares.
   In a list, some:'reg' means that they are only a part of the answer. */
C.fill('map', {
  goal: 'The rules that turn each part of an ER diagram into tables, with the right primary and foreign keys, and then into SQL.',
  src: 'outline week 12, study notes 3.1 (step 3 of database design), 4.2 and Figures 4.2 and 4.4. The rules follow the course’s recommended textbook, Elmasri and Navathe.',
  s: [
    { id: 'why', h: 'Why the diagram has to be changed', b: [
      'An ER diagram is a drawing for people. A relational DBMS understands only tables. So the diagram must be turned into **relation schemas**. This is step 3 of the [four design steps](#/topic/er/design). It is called **logical design**, or data model mapping.',
      'You do not invent anything in this step. Each part of the diagram has a rule. Follow the rules, and the tables come out.',
      { tb: [['In the diagram', 'In the tables'], ['Entity type', 'A table'], ['Plain attribute', 'A column'], ['Key attribute', 'The primary key'], ['1:N relationship', 'A foreign key on the N side'], ['1:1 relationship', 'A foreign key on one side, with no repeats'], ['M:N relationship', '**A new table** with two foreign keys'], ['Multivalued attribute', '**A new table**'], ['Weak entity type', 'A table whose key starts with the owner’s key']] },
      { extra: 'Your notes name this step, but they do not list the rules. The outline has “ER-to-relational mapping” in week 12, so these are the standard rules from the textbook.' },
      'Your lecture notes sum it up like this: entities become tables, relationships become foreign keys, and attributes become columns. That is a good first sentence. The rest of this lesson is about the cases where it is not enough.',
      { tip: 'Boxes first, then lines, then double ovals. Only two things give you an extra table: **M:N** and **multivalued**.' } ] },

    { id: 'entity', h: 'Rule 1: an entity type becomes a table', b: [
      'Take this diagram of students and courses. Look only at the two rectangles for now.',
      { erd: 'reg' },
      'Make one table for each rectangle. Then go round its ovals.',
      { tb: [['Kind of attribute', 'What you do', 'Here'], ['Key (underlined)', 'It becomes the primary key', '`Index_no`, `Course_code`'], ['Plain', 'It becomes a column', '`DOB`, `Title`, `Credit_hours`'], ['Composite', 'Only its **parts** become columns', 'Name gives `Fname` and `Lname`'], ['Derived (dashed)', 'Leave it out. It can be worked out.', 'Age comes from DOB'], ['Multivalued (double)', 'Not here. See [rule 5](#/topic/map/multi).', '']] },
      { some: 'reg', schemas: ['STUDENT(__Index_no__, Fname, Lname, DOB)', 'COURSE(__Course_code__, Title, Credit_hours)'] },
      'If an entity type has two keys, choose one as the primary key. The other one gets `UNIQUE`. DEPARTMENT in COMPANY is like this: Dnumber is the primary key, and Dname is unique.',
      { warn: 'There is no column called Name. A composite attribute is only a heading for its parts.' } ] },

    { id: 'onemany', h: 'Rule 2: a 1:N relationship becomes a foreign key', b: [
      'A student lives in one hall. A hall has many students.',
      { erd: 'hall' },
      'Put the key of the **1** side into the table of the **N** side.',
      { is: 'hall', schemas: ['HALL(__Hall_name__, Location, Capacity)', 'STUDENT(__Index_no__, Name, Programme, Hall_name)'], fks: ['STUDENT.Hall_name -> HALL.Hall_name'] },
      { h: 'Why on the N side?', p: 'Each student has one hall, so one column is enough. If you did it the other way, a hall with 300 students would need 300 values in one cell. A cell holds only one value.' },
      { ul: ['If the relationship has an attribute, put it beside the foreign key.', 'If the N side is **total** (a double line), the foreign key is `NOT NULL`. Here every student must have a hall.', 'If the N side is partial, the foreign key may be NULL.'] },
      { tip: 'The foreign key goes to the side with the N on its line.' } ] },

    { id: 'oneone', h: 'Rule 3: a 1:1 relationship also becomes a foreign key', b: [
      'Now the foreign key could go on either side. Look at HEADS: one lecturer heads one department.',
      { erd: 'dept' },
      'Choose the side with **total** participation. Every department must have a head, so DEPARTMENT is total. Most lecturers do not head anything.',
      { tb: [['Foreign key in', 'What happens'], ['DEPARTMENT', 'Every row has a value. Good.'], ['LECTURER', 'Almost every row has NULL. It works, but it wastes space.']] },
      'So DEPARTMENT gets the key of the lecturer. It also gets `Start_date`, which is an attribute of the relationship. The foreign key can have a better name than the key it refers to: `Head_id` says more than `Staff_id`.',
      { some: 'dept', schemas: ['DEPARTMENT(__Dept_code__, Dname, Head_id, Start_date)'], fks: ['DEPARTMENT.Head_id -> LECTURER.Staff_id'] },
      { warn: 'Add `UNIQUE (Head_id)`. Without it, one lecturer could head two departments, and the relationship would be 1:N.' } ] },

    { id: 'manymany', h: 'Rule 4: an M:N relationship becomes a table', b: [
      'A student takes many courses, and a course has many students. A foreign key in STUDENT could hold only one course. A foreign key in COURSE could hold only one student. So neither side works.',
      'Make a new table for the relationship. It gets the keys of **both** sides, and the attributes of the relationship.',
      { is: 'reg', schemas: ['STUDENT(__Index_no__, Fname, Lname, DOB)', 'COURSE(__Course_code__, Title, Credit_hours)', 'REGISTERS(__Index_no__, __Course_code__, Semester, Grade)'], fks: ['REGISTERS.Index_no -> STUDENT.Index_no', 'REGISTERS.Course_code -> COURSE.Course_code'] },
      { ul: ['The primary key is the two keys **together**. Index_no repeats, because a student takes many courses. Course_code repeats too. The pair does not.', 'Each part is also a foreign key.', 'One row means “this student takes this course”.'] },
      { warn: 'If the same student can take the same course again in another semester, the pair repeats. Then Semester must be part of the primary key as well. Read the story, not only the diagram.' } ] },

    { id: 'multi', h: 'Rule 5: a multivalued attribute becomes a table', b: [
      'A department has several phone numbers. One cell cannot hold a list, so Phone gets its own table. It holds the key of the owner and one value.',
      { is: 'dept', schemas: ['LECTURER(__Staff_id__, Name, Rank, Dept_code)', 'DEPARTMENT(__Dept_code__, Dname, Head_id, Start_date)', 'DEPT_PHONE(__Dept_code__, __Phone__)'], fks: ['LECTURER.Dept_code -> DEPARTMENT.Dept_code', 'DEPARTMENT.Head_id -> LECTURER.Staff_id', 'DEPT_PHONE.Dept_code -> DEPARTMENT.Dept_code'] },
      'The primary key is **both** columns. The department repeats, once for each of its phones. This is the whole answer for the diagram above: rule 1, rule 2 for WORKS_IN, rule 3 for HEADS, and rule 5 for Phone.',
      { warn: 'Do not write columns Phone1, Phone2, Phone3. Some departments would leave them empty, and one day a department has four.' } ] },

    { id: 'weak', h: 'Rule 6: a weak entity type borrows a key', b: [
      'Room 5 exists in many hostels, so Room_no alone is not a key. A weak entity type is identified by its owner and its partial key together.',
      { erd: 'hostel' },
      { is: 'hostel', schemas: ['HOSTEL(__Hostel_id__, Name, Location)', 'ROOM(__Hostel_id__, __Room_no__, Beds, Rent)'], fks: ['ROOM.Hostel_id -> HOSTEL.Hostel_id'] },
      { ul: ['Hostel_id in ROOM is part of the primary key **and** a foreign key.', 'You do not need anything more for the double diamond. This foreign key already stores it.'] },
      { tip: 'Weak table: key of the owner + partial key.' } ] },

    { id: 'self', h: 'A relationship with itself', b: [
      'In a recursive relationship, both ends are the same entity type. The rules are the same. Only the names need care, because one table cannot have two columns with the same name.',
      { h: '1:N, as in SUPERVISION', p: 'An employee has one supervisor. The foreign key goes on the N side, which is EMPLOYEE itself: `Super_ssn` refers to `Ssn` in the same table.' },
      { h: 'M:N, as in course prerequisites', p: 'A course can need several others, and it can be needed by several others.' },
      { erd: 'prereq' },
      { is: 'prereq', schemas: ['COURSE(__Course_code__, Title, Credit_hours)', 'REQUIRES(__Course_code__, __Prereq_code__)'], fks: ['REQUIRES.Course_code -> COURSE.Course_code', 'REQUIRES.Prereq_code -> COURSE.Course_code'] },
      { tip: 'Name the column after the role: the supervisor, the prerequisite.' } ] },

    { id: 'company', h: 'All the rules at once: COMPANY', b: [
      'You know these tables already. Now you can see where they come from.',
      { erd: 'company' },
      { tb: [['In the diagram', 'Rule', 'What it gives'], ['EMPLOYEE, DEPARTMENT, PROJECT', '1', 'Three tables'], ['Name (composite)', '1', 'Fname, Minit and Lname'], ['No_of_employees (derived)', '1', 'Nothing'], ['WORKS_FOR, 1:N', '2', 'EMPLOYEE.Dno'], ['CONTROLS, 1:N', '2', 'PROJECT.Dnum'], ['SUPERVISION, 1:N with itself', '2', 'EMPLOYEE.Super_ssn'], ['MANAGES, 1:1', '3', 'DEPARTMENT.Mgr_ssn and Mgr_start_date'], ['WORKS_ON, M:N', '4', 'The table WORKS_ON, with Hours'], ['Locations (multivalued)', '5', 'The table DEPT_LOCATIONS'], ['DEPENDENT (weak)', '6', 'The table DEPENDENT, with the key {Essn, Dependent_name}']] },
      { is: 'company', schemas: ['EMPLOYEE(Fname, Minit, Lname, __Ssn__, Bdate, Address, Sex, Salary, Super_ssn, Dno)', 'DEPARTMENT(Dname, __Dnumber__, Mgr_ssn, Mgr_start_date)', 'DEPT_LOCATIONS(__Dnumber__, __Dlocation__)', 'PROJECT(Pname, __Pnumber__, Plocation, Dnum)', 'WORKS_ON(__Essn__, __Pno__, Hours)', 'DEPENDENT(__Essn__, __Dependent_name__, Sex, Bdate, Relationship)'], fks: ['EMPLOYEE.Super_ssn -> EMPLOYEE.Ssn', 'EMPLOYEE.Dno -> DEPARTMENT.Dnumber', 'DEPARTMENT.Mgr_ssn -> EMPLOYEE.Ssn', 'DEPT_LOCATIONS.Dnumber -> DEPARTMENT.Dnumber', 'PROJECT.Dnum -> DEPARTMENT.Dnumber', 'WORKS_ON.Essn -> EMPLOYEE.Ssn', 'WORKS_ON.Pno -> PROJECT.Pnumber', 'DEPENDENT.Essn -> EMPLOYEE.Ssn'] },
      'Count them: 3 entity types + 1 weak entity type + 1 M:N relationship + 1 multivalued attribute = **6 tables**. These are Figure 4.2 of your study notes, and the eight arrows of Figure 4.4. Do it again on paper with the [COMPANY build](#/build/mapcompany).',
      { tip: 'Before you write anything, count: entity types + weak entity types + M:N + multivalued. Then you know how many tables to expect.' } ] },

    { id: 'sql', h: 'From the schemas to SQL', b: [
      'The last step is `CREATE TABLE`, which you know from [week 10](#/topic/ddl). The diagram also tells you which constraints to write.',
      { tb: [['The diagram says', 'You write'], ['Key attribute', '`PRIMARY KEY`'], ['A second key', '`UNIQUE`'], ['N side is total', 'The foreign key is `NOT NULL`'], ['1:1', '`UNIQUE` on the foreign key'], ['M:N, weak, or multivalued', '`PRIMARY KEY (a, b)` in one line']] },
      { h: 'Students and halls', code: 'CREATE TABLE HALL (\n  Hall_name VARCHAR(30) NOT NULL,\n  Location  VARCHAR(30),\n  Capacity  INT,\n  PRIMARY KEY (Hall_name)\n);\nCREATE TABLE STUDENT (\n  Index_no  CHAR(8)     NOT NULL,\n  Name      VARCHAR(40),\n  Programme VARCHAR(30),\n  Hall_name VARCHAR(30) NOT NULL,\n  PRIMARY KEY (Index_no),\n  FOREIGN KEY (Hall_name) REFERENCES HALL (Hall_name)\n);', run: 1, maps: 'hall' },
      'HALL comes first, because STUDENT refers to it. A diagram has no data types, so you choose sensible ones. A foreign key must have the same type as the key it refers to.',
      { h: 'What the tables cannot show', p: 'Some rules of the diagram are lost. For example, “every course has at least one student” cannot be written with these constraints. A program has to check it. If the question asks for assumptions or limits, say this.' },
      { extra: 'For a relationship with three entity types, make a table with all three keys. This is rare in exams.' } ] }
  ],
  slips: ['Putting the foreign key on the 1 side. It goes on the N side.', 'Making a table for a 1:N relationship. A foreign key is enough.', 'Storing an M:N relationship as a foreign key in one of the two tables.', 'Giving an M:N table only one of the two keys as its primary key.', 'Keeping a column for the composite attribute as well as for its parts.', 'Making a column for a derived attribute.', 'Forgetting the attributes that hang on the diamond. They go where the foreign key goes.', 'Forgetting the owner’s key in the table of a weak entity type.', 'Leaving out the arrows. Say what each foreign key refers to.'],
  terms: [['Mapping (ER to relational)', 'Turning an ER diagram into relation schemas, one rule for each part of the diagram.'], ['Logical design', 'Step 3 of database design: turning the conceptual schema into tables.'], ['Junction table', 'A table that stores an M:N relationship. It holds the keys of both sides.'], ['N side', 'The entity type whose line has the N on it. In a 1:N relationship it gets the foreign key.']]
});

C.q.push(
  { id: 'map1', t: 'map', s: 'onemany', k: 'fill', from: 'site', q: 'A 1:N relationship is stored as a foreign key in the table of the ___ side.', a: ['N|many'], wrong: [['1|one', 'Then one row would need a list of values.'], ['total', 'That is how you choose for a 1:1 relationship.']], why: 'Each entity on the N side has at most one partner, so one column is enough.' },
  { id: 'map2', t: 'map', s: 'manymany', k: 'fill', from: 'site', q: 'To store an M:N relationship you need a new ___.', a: ['table|relation'], wrong: [['column|attribute', 'One column can hold only one partner.'], ['foreign key', 'One foreign key is not enough. You need two of them, in a place of their own.']], why: 'It holds the primary keys of both entity types.' },
  { id: 'map3', t: 'map', s: 'weak', k: 'fill', from: 'site', q: 'The primary key of a weak entity’s table is its partial key together with the primary key of its ___.', a: ['owner|identifying entity type|owner entity type'], wrong: [['dependent', 'The dependent is the weak entity itself.']], why: 'For example: ROOM(Hostel_id, Room_no, …).' },
  { id: 'map4', t: 'map', s: 'entity', k: 'fill', from: 'site', q: 'An attribute with a dashed oval gets no column, because it is ___.', a: ['derived'], wrong: [['multivalued', 'That is a double oval, and it gets a table of its own.'], ['composite', 'A composite attribute has smaller ovals joined to it. Its parts become columns.']], why: 'It can be worked out from other data when you need it.' },
  { id: 'map5', t: 'map', s: 'oneone', k: 'fill', from: 'site', q: 'For a 1:1 relationship, put the foreign key on the side whose participation is ___.', a: ['total'], wrong: [['partial', 'Then many rows would have NULL.']], why: 'Every row on that side has a partner, so the foreign key is never NULL.' },
  { id: 'map6', t: 'map', s: 'why', k: 'fill', from: 'site', q: 'Turning the ER diagram into tables is the step of database design called ___ design.', a: ['logical'], wrong: [['conceptual', 'That is the step before, in which you draw the diagram.'], ['physical', 'That is the step after, in which you choose files and indexes.']], why: 'It is also called data model mapping.' },
  { id: 'map7', t: 'map', s: 'company', k: 'mcq', q: 'A diagram has 4 ordinary entity types, 1 weak entity type, 2 M:N relationships, 3 1:N relationships and 1 multivalued attribute. How many tables do you get?', opts: [['8', '4 + 1 + 2 + 1. The 1:N relationships are foreign keys, not tables.'], ['11', 'You counted the three 1:N relationships. They do not get tables.'], ['5', 'You counted only the entity types.'], ['7', 'You forgot the multivalued attribute.']], count: [4, 1, 2, 1], why: 'Entity types + weak entity types + M:N + multivalued.' },
  { id: 'map8', t: 'map', s: 'onemany', k: 'mcq', q: 'A lecturer teaches many courses. Each course is taught by exactly one lecturer. Where does the foreign key go?', opts: [['In COURSE, referring to LECTURER', 'COURSE is the N side, and each course has one lecturer.'], ['In LECTURER, referring to COURSE', 'One lecturer has many courses, and one cell cannot hold them all.'], ['In both tables', 'The same fact would be stored twice.'], ['In a new table TEACHES', 'That is for M:N. Here a foreign key is enough.']], why: 'Ask which side has only one partner. That side gets the column.' },
  { id: 'map9', t: 'map', s: 'manymany', k: 'mcq', q: 'An actor plays in many films, and a film has many actors. The relationship PLAYS_IN has the attribute Role. Which schema is right?', opts: [['PLAYS_IN(__Actor_id__, __Film_id__, Role)', 'Both keys together, and the attribute of the relationship.'], ['PLAYS_IN(__Actor_id__, Film_id, Role)', 'Then each actor could play in only one film.'], ['PLAYS_IN(__Actor_id__, __Film_id__)', 'The attribute Role is missing.'], ['ACTOR(__Actor_id__, Name, Film_id, Role)', 'Then each actor has only one film.']], why: 'The key of an M:N table is made of both keys.', extra: 'If an actor can play two roles in one film, Role must be part of the key too.' },
  { id: 'map10', t: 'map', s: 'multi', k: 'mcq', q: 'EMPLOYEE has the multivalued attribute Skill. Each employee can have several skills, and several employees can have the same skill. What is the primary key of EMP_SKILL?', opts: [['{Ssn, Skill}', 'The employee repeats and the skill repeats, but the pair does not.'], ['{Ssn}', 'Then each employee could have only one skill.'], ['{Skill}', 'Then each skill could belong to only one employee.'], ['It needs none, because it is not an entity type', 'Every table needs a primary key.']], why: 'Key of the owner + the attribute itself.' },
  { id: 'map11', t: 'map', s: 'entity', k: 'mcq', q: 'PATIENT has the attributes Patient_id (key), Name (made of Fname and Lname), DOB, Age (derived) and Phone (multivalued). Which columns does the table PATIENT have?', opts: [['Patient_id, Fname, Lname, DOB', 'Name gives its parts. Age is not stored. Phone gets its own table.'], ['Patient_id, Name, DOB, Age, Phone', 'Each oval was copied without using the rules.'], ['Patient_id, Name, Fname, Lname, DOB', 'Keep only the parts, not the composite attribute itself.'], ['Patient_id, Fname, Lname, DOB, Phone', 'Phone is multivalued, so one cell cannot hold it.']], why: 'Composite: parts only. Derived: nothing. Multivalued: a new table.' },
  { id: 'map12', t: 'map', s: 'sql', k: 'mcq', q: 'In the diagram, NURSE has a double line to WORKS_IN, and WARD is on the 1 side. Which line belongs in CREATE TABLE NURSE?', opts: [['`Ward_no INT NOT NULL`', 'The double line means that every nurse must have a ward.'], ['`Ward_no INT NULL`', 'That is for a single line, where a nurse may have no ward.'], ['`Ward_no INT UNIQUE`', 'Then each ward could have only one nurse. That is for 1:1.'], ['`PRIMARY KEY (Ward_no)`', 'Then also only one nurse for each ward.']], why: 'Total participation on the N side means that the foreign key is NOT NULL.' },
  { id: 'map13', t: 'map', s: 'oneone', k: 'mcq', q: 'Each car has exactly one parking space. A space may be empty, and it holds at most one car. Which design is best?', opts: [['Space_no in CAR, with `NOT NULL` and `UNIQUE`', 'Every car has a space, so there is no NULL, and no two cars share one.'], ['Car_no in SPACE, with `NOT NULL`', 'An empty space has no car, so it needs NULL.'], ['Space_no in CAR, with nothing more', 'Without UNIQUE, two cars could have the same space.'], ['A new table with the primary key {Car_no, Space_no}', 'Then a car could have two spaces.']], why: '1:1: foreign key on the total side, and UNIQUE.' },
  { id: 'map14', t: 'map', s: 'self', k: 'mcq', q: 'A person can have one mentor, who is also a person. A mentor can have many people. How do you store this?', opts: [['A column Mentor_id in PERSON that refers to PERSON', 'It is 1:N with itself, so the foreign key stays in the same table.'], ['A second table MENTOR with all the same columns', 'The same person would be stored twice.'], ['A new table with two foreign keys', 'That is for M:N. Each person has only one mentor.'], ['It cannot be stored, because a table cannot refer to itself', 'It can. Super_ssn in EMPLOYEE does it.']], why: 'Name the column after the role, here the mentor.' }
);
