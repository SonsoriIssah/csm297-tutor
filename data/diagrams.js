/* The ER diagrams, adapted from the midsem kit. The format is described in js/erd.js. */
C.erd = {
  hall: {
    id: 'hall', title: 'Students and halls', w: 760, h: 380,
    E: [{ id: 'HALL', n: 'HALL', x: 170, y: 200 }, { id: 'STU', n: 'STUDENT', x: 590, y: 200 }],
    R: [{ id: 'LI', n: 'LIVES_IN', x: 380, y: 200, ends: [{ e: 'STU', c: 'N', tot: 1 }, { e: 'HALL', c: '1' }] }],
    A: [['HALL', 'Hall_name', 'k', 250], ['HALL', 'Location', '', 180], ['HALL', 'Capacity', '', 110], ['STU', 'Index_no', 'k', 290], ['STU', 'Name', '', 0], ['STU', 'Programme', '', 70]]
  },
  reg: {
    id: 'reg', title: 'Students and courses', w: 800, h: 460,
    E: [{ id: 'STU', n: 'STUDENT', x: 180, y: 250 }, { id: 'CRS', n: 'COURSE', x: 620, y: 250 }],
    R: [{ id: 'REG', n: 'REGISTERS', x: 400, y: 250, ends: [{ e: 'STU', c: 'M', tot: 1 }, { e: 'CRS', c: 'N' }] }],
    A: [['STU', 'Index_no', 'k', 180], ['STU', 'Name', '', 250, 'sn'], ['sn', 'Fname'], ['sn', 'Lname'], ['STU', 'DOB', '', 125], ['STU', 'Age', 'd', 80], ['CRS', 'Course_code', 'k', 300], ['CRS', 'Title', '', 0], ['CRS', 'Credit_hours', '', 70], ['REG', 'Semester', '', 270], ['REG', 'Grade', '', 90]]
  },
  dept: {
    id: 'dept', title: 'Lecturers and departments', w: 800, h: 480,
    E: [{ id: 'LECT', n: 'LECTURER', x: 180, y: 240 }, { id: 'DEPT', n: 'DEPARTMENT', x: 620, y: 240 }],
    R: [{ id: 'WI', n: 'WORKS_IN', x: 400, y: 140, ends: [{ e: 'LECT', c: 'N', tot: 1 }, { e: 'DEPT', c: '1', tot: 1 }] },
      { id: 'HD', n: 'HEADS', x: 400, y: 350, ends: [{ e: 'LECT', c: '1' }, { e: 'DEPT', c: '1', tot: 1 }] }],
    A: [['LECT', 'Staff_id', 'k', 180], ['LECT', 'Name', '', 235], ['LECT', 'Rank', '', 125], ['DEPT', 'Dept_code', 'k', 0], ['DEPT', 'Dname', '', 305], ['DEPT', 'Phone', 'm', 55], ['HD', 'Start_date', '', 90]]
  },
  hostel: {
    id: 'hostel', title: 'Hostels and rooms', w: 800, h: 400,
    E: [{ id: 'HOS', n: 'HOSTEL', x: 180, y: 210 }, { id: 'ROOM', n: 'ROOM', x: 620, y: 210, weak: 1 }],
    R: [{ id: 'HR', n: 'HAS_ROOM', x: 400, y: 210, idf: 1, ends: [{ e: 'HOS', c: '1', tot: 1 }, { e: 'ROOM', c: 'N', tot: 1 }] }],
    A: [['HOS', 'Hostel_id', 'k', 180], ['HOS', 'Name', '', 250], ['HOS', 'Location', '', 110], ['ROOM', 'Room_no', 'p', 290], ['ROOM', 'Beds', '', 0], ['ROOM', 'Rent', '', 70]]
  },
  prereq: {
    id: 'prereq', title: 'Course prerequisites', w: 760, h: 420,
    E: [{ id: 'CRS', n: 'COURSE', x: 250, y: 190 }],
    R: [{ id: 'REQ', n: 'REQUIRES', x: 520, y: 310, ends: [{ e: 'CRS', c: 'M', role: 'course', ea: ['r', 8], ra: 't', rs: 1 }, { e: 'CRS', c: 'N', role: 'prerequisite', ea: ['b', 35], ra: 'l' }] }],
    A: [['CRS', 'Course_code', 'k', 180], ['CRS', 'Title', '', 250], ['CRS', 'Credit_hours', '', 125]]
  },
  league: {
    id: 'league', title: 'Football league', w: 1020, h: 480,
    E: [{ id: 'COACH', n: 'COACH', x: 160, y: 250 }, { id: 'TEAM', n: 'TEAM', x: 490, y: 250 }, { id: 'PLY', n: 'PLAYER', x: 830, y: 250 }],
    R: [{ id: 'MG', n: 'MANAGES', x: 325, y: 250, ends: [{ e: 'COACH', c: '1' }, { e: 'TEAM', c: '1', tot: 1 }] },
      { id: 'PF', n: 'PLAYS_FOR', x: 665, y: 150, ends: [{ e: 'PLY', c: 'N', tot: 1 }, { e: 'TEAM', c: '1', tot: 1 }] },
      { id: 'CP', n: 'CAPTAINS', x: 665, y: 350, ends: [{ e: 'PLY', c: '1' }, { e: 'TEAM', c: '1', tot: 1 }] }],
    A: [['COACH', 'Licence_no', 'k', 270], ['COACH', 'Name', '', 180], ['COACH', 'Experience', '', 90], ['TEAM', 'Team_name', 'k', 270], ['TEAM', 'Home_ground', '', 225], ['TEAM', 'Year_founded', '', 115], ['TEAM', 'Age', 'd', 70], ['PLY', 'Player_id', 'k', 290], ['PLY', 'Name', '', 345, 'pn'], ['pn', 'Fname'], ['pn', 'Lname'], ['PLY', 'Position', '', 30], ['PLY', 'Phone', 'm', 75], ['PF', 'Date_joined', '', 270]]
  },
  company: {
    id: 'company', title: 'The COMPANY database', w: 1000, h: 720,
    E: [{ id: 'EMP', n: 'EMPLOYEE', x: 290, y: 330 }, { id: 'DEPT', n: 'DEPARTMENT', x: 740, y: 330 }, { id: 'PROJ', n: 'PROJECT', x: 740, y: 590 }, { id: 'DEP', n: 'DEPENDENT', x: 290, y: 610, weak: 1 }],
    R: [{ id: 'MAN', n: 'MANAGES', x: 515, y: 200, ends: [{ e: 'EMP', c: '1' }, { e: 'DEPT', c: '1', tot: 1 }] },
      { id: 'WF', n: 'WORKS_FOR', x: 515, y: 330, ends: [{ e: 'EMP', c: 'N', tot: 1 }, { e: 'DEPT', c: '1', tot: 1 }] },
      { id: 'CTRL', n: 'CONTROLS', x: 740, y: 460, ends: [{ e: 'DEPT', c: '1' }, { e: 'PROJ', c: 'N', tot: 1 }] },
      { id: 'WO', n: 'WORKS_ON', x: 515, y: 480, ends: [{ e: 'EMP', c: 'M', tot: 1 }, { e: 'PROJ', c: 'N', tot: 1 }] },
      { id: 'SUP', n: 'SUPERVISION', x: 100, y: 480, ends: [{ e: 'EMP', c: '1', role: 'supervisor', ea: ['l', 8], ra: 't' }, { e: 'EMP', c: 'N', role: 'supervisee', ea: ['b', -30], ra: 'r' }] },
      { id: 'DO', n: 'DEPENDENTS_OF', x: 290, y: 480, idf: 1, ends: [{ e: 'EMP', c: '1' }, { e: 'DEP', c: 'N', tot: 1 }] }],
    A: [['EMP', 'Ssn', 'k', 180], ['EMP', 'Bdate', '', 205], ['EMP', 'Name', '', 232, 'en'], ['en', 'Fname'], ['en', 'Minit'], ['en', 'Lname'], ['EMP', 'Sex', '', 262], ['EMP', 'Address', '', 290], ['EMP', 'Salary', '', 318], ['DEPT', 'Dnumber', 'k', 300], ['DEPT', 'Dname', 'k', 255], ['DEPT', 'Locations', 'm', 340], ['DEPT', 'No_of_employees', 'd', 25], ['MAN', 'Start_date', '', 270], ['WO', 'Hours', '', 90], ['PROJ', 'Pnumber', 'k', 330], ['PROJ', 'Pname', 'k', 20], ['PROJ', 'Plocation', '', 80], ['DEP', 'Name', 'p', 180], ['DEP', 'Sex', '', 140], ['DEP', 'Birth_date', '', 40], ['DEP', 'Relationship', '', 0]]
  },
  wards: {
    id: 'wards', title: 'A hospital ward', w: 1000, h: 780,
    E: [{ id: 'WARD', n: 'WARD', x: 300, y: 125 }, { id: 'NUR', n: 'NURSE', x: 760, y: 125 }, { id: 'BED', n: 'BED', x: 300, y: 400, weak: 1 }, { id: 'PAT', n: 'PATIENT', x: 760, y: 400 }, { id: 'DOC', n: 'DOCTOR', x: 760, y: 665 }],
    R: [{ id: 'ASG', n: 'ASSIGNED_TO', x: 530, y: 125, ends: [{ e: 'NUR', c: 'N', tot: 1 }, { e: 'WARD', c: '1' }] },
      { id: 'CON', n: 'CONTAINS', x: 300, y: 262, idf: 1, ends: [{ e: 'WARD', c: '1', tot: 1 }, { e: 'BED', c: 'N', tot: 1 }] },
      { id: 'OCC', n: 'OCCUPIES', x: 530, y: 400, ends: [{ e: 'PAT', c: '1' }, { e: 'BED', c: '1' }] },
      { id: 'TR', n: 'TREATS', x: 760, y: 532, ends: [{ e: 'DOC', c: 'M' }, { e: 'PAT', c: 'N', tot: 1 }] }],
    A: [['WARD', 'Ward_no', 'k', 215], ['WARD', 'Ward_name', '', 270], ['WARD', 'Floor', '', 170], ['NUR', 'Nurse_id', 'k', 270], ['NUR', 'Name', '', 325], ['NUR', 'Grade', '', 25], ['BED', 'Bed_no', 'p', 180], ['BED', 'Bed_type', '', 130], ['PAT', 'Patient_id', 'k', 0], ['PAT', 'Name', '', 305, 'pn'], ['pn', 'Fname'], ['pn', 'Lname'], ['PAT', 'DOB', '', 35], ['PAT', 'Phone', 'm', 340], ['PAT', 'Age', 'd', 65], ['OCC', 'Admission_date', '', 90], ['TR', 'Date', '', 0], ['TR', 'Diagnosis', '', 180], ['DOC', 'Doctor_id', 'k', 180], ['DOC', 'Name', '', 90], ['DOC', 'Specialisation', '', 0]]
  },
  library: {
    id: 'library', title: 'A library', w: 1000, h: 760,
    E: [{ id: 'BOOK', n: 'BOOK', x: 480, y: 310 }, { id: 'AUTH', n: 'AUTHOR', x: 170, y: 175 }, { id: 'PUB', n: 'PUBLISHER', x: 800, y: 175 }, { id: 'COPY', n: 'COPY', x: 480, y: 600, weak: 1 }, { id: 'MEM', n: 'MEMBER', x: 870, y: 600 }],
    R: [{ id: 'WR', n: 'WRITES', x: 320, y: 245, ends: [{ e: 'AUTH', c: 'M', tot: 1 }, { e: 'BOOK', c: 'N', tot: 1 }] },
      { id: 'PB', n: 'PUBLISHES', x: 645, y: 245, ends: [{ e: 'PUB', c: '1' }, { e: 'BOOK', c: 'N', tot: 1 }] },
      { id: 'HC', n: 'HAS_COPY', x: 480, y: 455, idf: 1, ends: [{ e: 'BOOK', c: '1', tot: 1 }, { e: 'COPY', c: 'N', tot: 1 }] },
      { id: 'BO', n: 'BORROWS', x: 680, y: 600, ends: [{ e: 'MEM', c: '1' }, { e: 'COPY', c: 'N' }] }],
    A: [['BOOK', 'ISBN', 'k', 250], ['BOOK', 'Title', '', 290], ['BOOK', 'Edition', '', 180], ['BOOK', 'Year', '', 0], ['AUTH', 'Author_id', 'k', 180], ['AUTH', 'Name', '', 250, 'an'], ['an', 'Fname'], ['an', 'Lname'], ['AUTH', 'Nationality', '', 115], ['PUB', 'Pub_name', 'k', 270], ['PUB', 'Address', '', 330, 'pa'], ['pa', 'Street'], ['pa', 'City'], ['pa', 'Country'], ['PUB', 'Phone', 'm', 40], ['COPY', 'Copy_no', 'p', 180], ['COPY', 'Condition', '', 135], ['COPY', 'Shelf_location', '', 75], ['BO', 'Date_borrowed', '', 270], ['BO', 'Due_date', '', 90], ['MEM', 'Member_id', 'k', 300], ['MEM', 'Name', '', 255], ['MEM', 'Address', '', 60], ['MEM', 'Date_joined', '', 105], ['MEM', 'Phone', 'm', 0]]
  },
  shop: {
    id: 'shop', title: 'An online shop', w: 1000, h: 740,
    E: [{ id: 'CUST', n: 'CUSTOMER', x: 175, y: 190 }, { id: 'ORD', n: 'ORDER', x: 630, y: 190 }, { id: 'PROD', n: 'PRODUCT', x: 630, y: 480 }, { id: 'CAT', n: 'CATEGORY', x: 175, y: 480 }, { id: 'SUP', n: 'SUPPLIER', x: 860, y: 640 }],
    R: [{ id: 'PL', n: 'PLACES', x: 400, y: 190, ends: [{ e: 'CUST', c: '1' }, { e: 'ORD', c: 'N', tot: 1 }] },
      { id: 'CO', n: 'CONTAINS', x: 630, y: 335, ends: [{ e: 'ORD', c: 'M', tot: 1 }, { e: 'PROD', c: 'N' }] },
      { id: 'BL', n: 'BELONGS_TO', x: 400, y: 480, ends: [{ e: 'PROD', c: 'N', tot: 1 }, { e: 'CAT', c: '1' }] },
      { id: 'SU', n: 'SUPPLIES', x: 860, y: 480, ends: [{ e: 'SUP', c: 'M', tot: 1 }, { e: 'PROD', c: 'N', tot: 1 }] }],
    A: [['CUST', 'Customer_id', 'k', 270], ['CUST', 'Name', '', 215, 'cn'], ['cn', 'Fname'], ['cn', 'Lname'], ['CUST', 'Email', '', 155], ['CUST', 'Phone', 'm', 100], ['CUST', 'Address', '', 55], ['ORD', 'Order_no', 'k', 270], ['ORD', 'Order_date', '', 320], ['ORD', 'Status', '', 350], ['ORD', 'Total_amount', 'd', 22], ['CO', 'Quantity', '', 0], ['PROD', 'Product_id', 'k', 90], ['PROD', 'Name', '', 130], ['PROD', 'Unit_price', '', 55], ['PROD', 'Stock_qty', '', 160], ['CAT', 'Category_id', 'k', 250], ['CAT', 'Cat_name', '', 180], ['CAT', 'Description', '', 110], ['SU', 'Cost_price', '', 300], ['SUP', 'Supplier_id', 'k', 180], ['SUP', 'Name', '', 135], ['SUP', 'Phone', '', 90], ['SUP', 'Country', '', 40]]
  }
};
