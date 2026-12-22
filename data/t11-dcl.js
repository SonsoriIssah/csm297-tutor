/* Week 11: SQL permissions. */
C.fill('dcl', {
  goal: 'How to give, take back and refuse permission to use a table, and how to work out who can do what.',
  src: 'outline week 11, study notes 6.1.2, word bank Lecture 6.',
  s: [
    { id: 'why', h: 'Who is allowed to do what', b: [
      'In a school database, a lecturer may change marks, a student may only look at their own, and a visitor may see nothing. The DBMS needs to know these rules. You state them with the **Data Control Language (DCL)**.',
      'A permission has three parts. Find them in every statement.',
      { tb: [['Part', 'Question', 'Examples'], ['Privilege', 'What may they do?', '`SELECT`, `INSERT`, `UPDATE`, `DELETE`'], ['Object', 'On what?', 'The table `STUDENT`, or a view'], ['Who', 'Who is it about?', 'A user, a role, or `PUBLIC`']] },
      'A **role** is a named group of users, such as Clerks. Give a permission to the role, and every member gets it. `PUBLIC` means every user.',
      { tip: 'At the start nobody has permission, except the owner of the table and the administrators. No permission means no.' } ] },
    { id: 'grant', h: 'GRANT gives permission', b: [
      { code: 'GRANT SELECT ON STUDENT TO Clerks;' },
      'Read it aloud: “give the permission to SELECT, on the table STUDENT, to Clerks”. Now every member of Clerks can read STUDENT. They still cannot change it.',
      'You can give several privileges at once.',
      { code: 'GRANT SELECT, INSERT, UPDATE ON STUDENT TO Ama;' } ] },
    { id: 'revoke', h: 'REVOKE removes an earlier decision', b: [
      { code: 'REVOKE SELECT ON STUDENT TO Clerks;' },
      'REVOKE takes away what an earlier statement set up, for the same privilege, object and person. It removes a GRANT. In SQL Server it also removes a DENY.',
      'After a REVOKE, it is as if nothing had been said for that person. They may still have the permission in another way, for example through a role.',
      { extra: 'In SQL Server you may write `REVOKE … TO` or `REVOKE … FROM`. Standard SQL uses `FROM`. Your notes use `TO`.' } ] },
    { id: 'deny', h: 'DENY refuses, and it wins', b: [
      { code: 'DENY SELECT ON STUDENT TO Yaw;' },
      'DENY blocks the permission, even if the person would get it from a role or from PUBLIC.',
      'Why have both REVOKE and DENY? Suppose the role Clerks can read STUDENT, and Yaw is a clerk. You want to stop only Yaw.',
      { tb: [['You write', 'Can Yaw read STUDENT?', 'Why'], ['`REVOKE SELECT ON STUDENT TO Yaw`', 'Yes', 'He never had his own GRANT. He still gets it from Clerks.'], ['`DENY SELECT ON STUDENT TO Yaw`', 'No', 'A DENY beats the GRANT that comes through Clerks.']] },
      { tip: 'REVOKE = “forget what I said”. DENY = “no, whatever anyone else says”.' },
      { extra: 'DENY belongs to SQL Server, the system your notes use. Standard SQL has only GRANT and REVOKE.' } ] },
    { id: 'trace', h: 'How to work out who has permission', b: [
      'Questions often give you a list of statements and ask what each person can do. Keep a small table and update it line by line.',
      { h: 'Worked example', p: 'Ama and Kofi are members of the role Clerks. Esi is not.' },
      { code: 'GRANT SELECT ON STUDENT TO Clerks;\nGRANT SELECT ON STUDENT TO Esi;\nDENY SELECT ON STUDENT TO Kofi;\nREVOKE SELECT ON STUDENT TO Esi;' },
      { tb: [['After line', 'Clerks', 'Esi', 'Kofi'], ['1', 'GRANT', '', ''], ['2', 'GRANT', 'GRANT', ''], ['3', 'GRANT', 'GRANT', 'DENY'], ['4', 'GRANT', '(nothing)', 'DENY']] },
      'Now answer for each person. Collect everything that reaches them: their own entry, the entries of their roles, and PUBLIC.',
      { ol: ['Is there a **DENY** among them? Then the answer is **no**.', 'If not, is there a **GRANT**? Then the answer is **yes**.', 'If there is neither, the answer is **no**.'] },
      { ul: ['**Ama**: GRANT through Clerks, no DENY. **Yes.**', '**Kofi**: GRANT through Clerks, but his own DENY wins. **No.**', '**Esi**: nothing is left. **No.**'] },
      'Practise this with new statements in the [permissions drill](#/drill/dcl).' ] },
    { id: 'option', h: 'Passing a permission on', b: [
      'Normally, a person who is given a permission cannot give it to somebody else. This version lets them.',
      { code: 'GRANT SELECT ON STUDENT TO Ama WITH GRANT OPTION;' },
      'Ama can now run her own `GRANT SELECT ON STUDENT TO …`.',
      { extra: '`WITH GRANT OPTION` is not in your notes. It is useful to recognise.' } ] }
  ],
  slips: ['Leaving out ON and the table name. The pattern is privilege, ON object, TO person.', 'Thinking that REVOKE always blocks someone. It only removes an earlier GRANT or DENY.', 'Forgetting that DENY beats a GRANT that comes from a role.', 'Calling GRANT a DDL statement. It is DCL.', 'Giving UPDATE when the person only needs to read. Reading is SELECT.'],
  terms: [['DCL', 'Data Control Language: GRANT, REVOKE and DENY.'], ['Privilege', 'The right to do one kind of thing, such as SELECT, on an object.'], ['`GRANT`', 'Gives a permission to a user, a role or PUBLIC.'], ['`REVOKE`', 'Removes a permission that was granted or denied earlier.'], ['`DENY`', 'Refuses a permission, even if it would come from a role or PUBLIC. It is found in SQL Server.'], ['Role', 'A named group of users. Its members get the permissions given to it.'], ['`PUBLIC`', 'Every user of the database.']]
});

C.q.push(
  { id: 'dcl1', t: 'dcl', s: 'deny', k: 'fill', from: 'wb', q: '___ removes a permission that was granted or denied earlier, and ___ refuses a permission.', a: ['REVOKE', 'DENY'], wrong: [['DROP|DELETE', 'That removes tables or rows, not permissions.']], why: 'REVOKE forgets an earlier decision. DENY is a decision: no.' },
  { id: 'dcl2', t: 'dcl', s: 'grant', k: 'fill', from: 'site', q: 'Complete the statement that lets Ama read the table: ___ SELECT ON STUDENT TO Ama.', a: ['GRANT'], wrong: [['ALLOW|GIVE|PERMIT', 'The meaning is right, but the SQL keyword is GRANT.']], why: 'GRANT gives a permission.' },
  { id: 'dcl3', t: 'dcl', s: 'why', k: 'fill', from: 'site', q: 'GRANT, REVOKE and DENY belong to the Data ___ Language.', a: ['Control'], wrong: [['Definition', 'That is DDL: CREATE, ALTER, DROP.'], ['Manipulation', 'That is DML: SELECT, INSERT, UPDATE, DELETE.']], why: 'DCL controls who may do what.' },
  { id: 'dcl4', t: 'dcl', s: 'why', k: 'fill', from: 'site', q: 'To give a permission to every user of the database, write TO ___.', a: ['PUBLIC'], wrong: [['ALL|everyone|users', 'The keyword is PUBLIC.']], why: 'For example: GRANT SELECT ON Customers TO PUBLIC.' },
  { id: 'dcl5', t: 'dcl', s: 'deny', k: 'mcq', q: 'The role Clerks can read STUDENT. Yaw is a clerk. You must stop Yaw, and only Yaw. What do you write?', opts: [['`DENY SELECT ON STUDENT TO Yaw`', 'DENY beats the permission he gets from the role.'], ['`REVOKE SELECT ON STUDENT TO Yaw`', 'He has no permission of his own to remove. He still gets it from Clerks.'], ['`REVOKE SELECT ON STUDENT TO Clerks`', 'That stops every clerk.'], ['`DROP TABLE STUDENT`', 'That destroys the table for everyone.']], why: 'To block one member of a role, use DENY.' },
  { id: 'dcl6', t: 'dcl', s: 'trace', k: 'mcq', q: 'Esi belongs to no role. After these statements, can she read PROJECT?', code: 'GRANT SELECT ON PROJECT TO PUBLIC;\nDENY SELECT ON PROJECT TO Esi;\nREVOKE SELECT ON PROJECT TO Esi;', opts: [['Yes, through PUBLIC', 'The REVOKE removed her DENY, and the grant to PUBLIC is still there.'], ['No, because of the DENY', 'The REVOKE removed it.'], ['No, because REVOKE blocks her', 'REVOKE only removes an earlier decision.'], ['Yes, because she was granted it by name', 'No GRANT names Esi.']], why: 'After the last line, only the grant to PUBLIC is left, and Esi is part of PUBLIC.', dcl: { user: 'Esi', roles: [], priv: 'SELECT', want: true } },
  { id: 'dcl7', t: 'dcl', s: 'grant', k: 'mcq', q: 'A clerk has to correct spelling mistakes in the names of students who are already in the table. Which privilege does the clerk need?', opts: [['`UPDATE`', 'It changes values in rows that exist.'], ['`INSERT`', 'It adds new rows.'], ['`DELETE`', 'It removes rows.'], ['`ALTER`', 'It changes the design of the table, not the data.']], why: 'In practice you would also give SELECT, so that the clerk can find the rows.' },
  { id: 'dcl8', t: 'dcl', s: 'grant', k: 'mcq', q: 'Which statement is written correctly?', opts: [['`GRANT UPDATE ON EMPLOYEE TO Kofi`', 'Privilege, ON object, TO person.'], ['`GRANT Kofi UPDATE ON EMPLOYEE`', 'The person comes last, after TO.'], ['`GRANT ON EMPLOYEE UPDATE TO Kofi`', 'The privilege comes before ON.'], ['`GRANT UPDATE TO EMPLOYEE ON Kofi`', 'ON goes with the table and TO goes with the person.']], why: 'The pattern is GRANT what ON which TO whom.' },
  { id: 'dcl9', t: 'dcl', s: 'revoke', k: 'mcq', q: 'Kofi is in no role. He was granted SELECT on EMPLOYEE by name, and PUBLIC was granted it too. You run `REVOKE SELECT ON EMPLOYEE TO Kofi`. Can he still read EMPLOYEE?', opts: [['Yes, through PUBLIC', 'Only his own grant was removed.'], ['No, REVOKE always blocks the user', 'It removes one entry. It does not block.'], ['No, because PUBLIC does not include named users', 'PUBLIC includes every user.'], ['Yes, because REVOKE needs a WHERE clause', 'REVOKE has no WHERE clause.']], why: 'To block him completely, you would use DENY.' },
  { id: 'dcl10', t: 'dcl', s: 'why', k: 'mcq', q: 'Why is it better to grant permissions to a role than to each user?', opts: [['You change the role once, and every member gets the change', 'New staff only need to be added to the role.'], ['Roles make queries run faster', 'Permissions do not change the speed of a query.'], ['A user cannot be given a permission directly', 'A user can. It is just more work.'], ['Only roles can be denied', 'Users can be denied too.']], why: 'A role is a group with a name.', extra: 'Your notes mention groups and roles once, in the DENY example.' }
);
