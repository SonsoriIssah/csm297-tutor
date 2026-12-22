/* The COMPANY database: schema and one state, copied from Figures 4.2 to 4.4 of the study notes.
   The SQL types are this site's choice, because the notes do not give any. */
C.db = {
  schema: {
    EMPLOYEE: { cols: [['Fname', 'VARCHAR(15)', 'str'], ['Minit', 'CHAR(1)', 'str'], ['Lname', 'VARCHAR(15)', 'str'], ['Ssn', 'CHAR(9)', 'str'], ['Bdate', 'DATE', 'date'], ['Address', 'VARCHAR(30)', 'str'], ['Sex', 'CHAR(1)', 'str'], ['Salary', 'DECIMAL(10,2)', 'num'], ['Super_ssn', 'CHAR(9)', 'str'], ['Dno', 'INT', 'int']], pk: ['Ssn'], nn: ['Fname', 'Lname', 'Dno'], fk: [{ cols: ['Super_ssn'], ref: 'EMPLOYEE', to: ['Ssn'] }, { cols: ['Dno'], ref: 'DEPARTMENT', to: ['Dnumber'] }] },
    DEPARTMENT: { cols: [['Dname', 'VARCHAR(15)', 'str'], ['Dnumber', 'INT', 'int'], ['Mgr_ssn', 'CHAR(9)', 'str'], ['Mgr_start_date', 'DATE', 'date']], pk: ['Dnumber'], nn: ['Dname', 'Mgr_ssn'], uq: [['Dname']], fk: [{ cols: ['Mgr_ssn'], ref: 'EMPLOYEE', to: ['Ssn'] }] },
    DEPT_LOCATIONS: { cols: [['Dnumber', 'INT', 'int'], ['Dlocation', 'VARCHAR(15)', 'str']], pk: ['Dnumber', 'Dlocation'], fk: [{ cols: ['Dnumber'], ref: 'DEPARTMENT', to: ['Dnumber'] }] },
    PROJECT: { cols: [['Pname', 'VARCHAR(15)', 'str'], ['Pnumber', 'INT', 'int'], ['Plocation', 'VARCHAR(15)', 'str'], ['Dnum', 'INT', 'int']], pk: ['Pnumber'], nn: ['Pname', 'Dnum'], uq: [['Pname']], fk: [{ cols: ['Dnum'], ref: 'DEPARTMENT', to: ['Dnumber'] }] },
    WORKS_ON: { cols: [['Essn', 'CHAR(9)', 'str'], ['Pno', 'INT', 'int'], ['Hours', 'DECIMAL(3,1)', 'num']], pk: ['Essn', 'Pno'], fk: [{ cols: ['Essn'], ref: 'EMPLOYEE', to: ['Ssn'] }, { cols: ['Pno'], ref: 'PROJECT', to: ['Pnumber'] }] },
    DEPENDENT: { cols: [['Essn', 'CHAR(9)', 'str'], ['Dependent_name', 'VARCHAR(15)', 'str'], ['Sex', 'CHAR(1)', 'str'], ['Bdate', 'DATE', 'date'], ['Relationship', 'VARCHAR(8)', 'str']], pk: ['Essn', 'Dependent_name'], fk: [{ cols: ['Essn'], ref: 'EMPLOYEE', to: ['Ssn'] }] }
  },
  state: {
    EMPLOYEE: [
      ['John', 'B', 'Smith', '123456789', '1965-01-09', '731 Fondren, Houston, TX', 'M', 30000, '333445555', 5],
      ['Franklin', 'T', 'Wong', '333445555', '1955-12-08', '638 Voss, Houston, TX', 'M', 40000, '888665555', 5],
      ['Alicia', 'J', 'Zelaya', '999887777', '1968-01-19', '3321 Castle, Spring, TX', 'F', 25000, '987654321', 4],
      ['Jennifer', 'S', 'Wallace', '987654321', '1941-06-20', '291 Berry, Bellaire, TX', 'F', 43000, '888665555', 4],
      ['Ramesh', 'K', 'Narayan', '666884444', '1962-09-15', '975 Fire Oak, Humble, TX', 'M', 38000, '333445555', 5],
      ['Joyce', 'A', 'English', '453453453', '1972-07-31', '5631 Rice, Houston, TX', 'F', 25000, '333445555', 5],
      ['Ahmad', 'V', 'Jabbar', '987987987', '1969-03-29', '980 Dallas, Houston, TX', 'M', 25000, '987654321', 4],
      ['James', 'E', 'Borg', '888665555', '1937-11-10', '450 Stone, Houston, TX', 'M', 55000, null, 1]],
    DEPARTMENT: [['Research', 5, '333445555', '1988-05-22'], ['Administration', 4, '987654321', '1995-01-01'], ['Headquarters', 1, '888665555', '1981-06-19']],
    DEPT_LOCATIONS: [[1, 'Houston'], [4, 'Stafford'], [5, 'Bellaire'], [5, 'Sugarland'], [5, 'Houston']],
    PROJECT: [['ProductX', 1, 'Bellaire', 5], ['ProductY', 2, 'Sugarland', 5], ['ProductZ', 3, 'Houston', 5], ['Computerization', 10, 'Stafford', 4], ['Reorganization', 20, 'Houston', 1], ['Newbenefits', 30, 'Stafford', 4]],
    WORKS_ON: [['123456789', 1, 32.5], ['123456789', 2, 7.5], ['666884444', 3, 40], ['453453453', 1, 20], ['453453453', 2, 20], ['333445555', 2, 10], ['333445555', 3, 10], ['333445555', 10, 10], ['333445555', 20, 10], ['999887777', 30, 30], ['999887777', 10, 10], ['987987987', 10, 35], ['987987987', 30, 5], ['987654321', 30, 20], ['987654321', 20, 15], ['888665555', 20, null]],
    DEPENDENT: [['333445555', 'Alice', 'F', '1986-04-05', 'Daughter'], ['333445555', 'Theodore', 'M', '1983-10-25', 'Son'], ['333445555', 'Joy', 'F', '1958-05-03', 'Spouse'], ['987654321', 'Abner', 'M', '1942-02-28', 'Spouse'], ['123456789', 'Michael', 'M', '1988-01-04', 'Son'], ['123456789', 'Alice', 'F', '1988-12-30', 'Daughter'], ['123456789', 'Elizabeth', 'F', '1967-05-05', 'Spouse']]
  }
};
