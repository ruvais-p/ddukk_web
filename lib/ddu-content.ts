export const about = `CUSAT established Deen Dayal Upadhyay Kaushal Kendra (DDUKK) in 2015 under the University Grants Commission's vocational education initiative to bring university learning and workplace training together. Students work on industry projects, complete internships, and build a portfolio of practical skills.

Combining formal classroom education with training from industry practitioners, DDUKK's programmes follow the National Skills Qualifications Framework (NSQF) and National Credit Framework (NCrF) with flexible entry and exit points and Sector Skill Council assessment and certification.

### Objectives of Kaushal Kendra
- **Skilled Manpower:** Create skilled manpower for industry requirements at various levels of expertise.
- **Vertical & Horizontal Mobility:** Provide vertical and horizontal mobility from short-term diploma programmes through postgraduate degrees.
- **Supplementary Modular Training:** Deliver modular training for job roles at NSQF Level 5 onwards with Sector Skill Council certification, combining domain skills with core soft, communication, and ICT skills.
- **Judicious Mix of Skills:** Combine professional vocational training with general education and pre-defined multiple entry and exit pathways.
- **NSQF Integration:** Integrate the National Skills Qualifications Framework into higher education to enhance graduate employability.`;

export const programmes = [
  {
    id: 'data',
    code: 'DDUKK-BVOC-DSA',
    level: 'B.Voc. (Honours)',
    name: 'Data Science and Analytics',
    title: 'B.Voc. (Honours) Data Science and Analytics',
    duration: '4 years',
    intake: 40,
    fees: '',
    eligibility:
      'Pass 10+2 from a recognised board with at least 50% marks and Mathematics (basic or advanced), Applied Mathematics, Business Mathematics, or Statistics. Admission via CUSAT CAT (Test Code 103).',
    description:
      'Designed in accordance with the Kerala State Higher Education Council (2025) and UGC National Credit Framework (NCrF), combining mathematics, statistics, computing, and business analytics with Sector Skill Council aligned training and industry internships.\n\nOffers flexible exit options: UG Certificate (Year 1), UG Diploma (Year 2), B.Voc. Degree (Year 3), and B.Voc. Honours (Year 4).',
    highlights: [
      'Python, R, SQL, Cloud Computing, Big Data, NLP & Deep Learning',
      'Predictive Modelling, Econometrics, Data Visualization & Data Mining',
      'Enterprise Information Systems, HR Analytics & Business Strategy',
      'Sector Skill Council aligned NOS/QP certifications & industry internships',
    ],
    sortOrder: 0,
    schemes: [
      { year: '2026 Onwards Scheme', scheme: 'View Syllabus (PDF)', pdfUrl: '/ddu/syllabus-bvoc.pdf', sortOrder: 1 },
      { year: '2018–2020 Archive Scheme', scheme: 'View 2018–2020 Syllabus (PDF)', pdfUrl: '/ddu/syllabus-bvoc-2018.pdf', sortOrder: 2 },
    ],
  },
  {
    id: 'software',
    code: 'DDUKK-MVOC-SAD',
    level: 'M.Voc.',
    name: 'Software Application Development',
    title: 'M.Voc. Software Application Development',
    duration: '2 years',
    intake: 40,
    fees: '',
    eligibility:
      'At least 50% marks or equivalent CGPA in B.Tech./B.E. (IT, CS, ECE) or Bachelor’s degree in Computer Science, Computer Applications, IT, Electronics, Software Development, or relevant B.Voc. degrees (Software, AI/ML, Data, Cloud, IT Infrastructure, Cybersecurity).',
    description:
      'A four-semester vocational postgraduate programme building expertise in modern full-stack web engineering, mobile application development (Android & iOS), cloud services, and agile product delivery.\n\nAligned with SSC & TSSC frameworks, with an optional PG Diploma exit after two semesters and a mandatory industry internship and live final project.',
    highlights: [
      'Full Stack Web Development (MEAN & MERN) and Backend Databases',
      'Mobile Application Development (Android, iOS, Swift, Cross-Platform)',
      'Java OOP, Data Structures & Algorithms with Python, Unity & C#',
      'UI/UX Design, Cloud Technologies, Entrepreneurship & Industry Internship',
    ],
    sortOrder: 1,
    schemes: [
      { year: '2025 Onwards Scheme', scheme: 'View Syllabus (PDF)', pdfUrl: '/ddu/syllabus-sad.pdf', sortOrder: 1 },
    ],
  },
  {
    id: 'finance',
    code: 'DDUKK-MVOC-BF',
    level: 'M.Voc.',
    name: 'Banking and Finance',
    title: 'M.Voc. Banking and Finance',
    duration: '2 years',
    intake: 40,
    fees: '',
    eligibility:
      'Bachelor’s degree in any discipline from a recognised university with at least 50% marks or equivalent CGPA. Selection is based on CUSAT CAT.',
    description:
      'A two-year, four-semester postgraduate programme structured under NCrF 2023, NHEQF, NSQF, OBE, and CBCS to prepare industry-ready professionals for the Banking, Financial Services, and Insurance (BFSI) sector.\n\nIncludes 60–65% skill-based modules combining corporate and digital banking, Python & AI financial analytics, short-term skill workshops, and a full-semester industry internship.',
    highlights: [
      'Corporate Finance, International Banking, Investment Services & Risk Management',
      'FinTech Tools: Python, AI, Analytics & Financial Data Visualization',
      'Electives in Sustainable Green Finance, Wealth Management, Financial Modelling & Credit Analysis',
      'Multiple short-term internships plus a full-semester BFSI industry internship',
    ],
    sortOrder: 2,
    schemes: [
      { year: '2025 Onwards Scheme', scheme: 'View Syllabus (PDF)', pdfUrl: '/ddu/syllabus-bf.pdf', sortOrder: 1 },
    ],
  },
];

export const facultyEmails: Record<string, string> = {
  director: 'drsan@cusat.ac.in',
  vinu: 'vinghese@cusat.ac.in',
  smitha: 'smithaxavier2024@gmail.com',
  keerthy: 'keerthytr@gmail.com',
  joanna: 'joannapaul1318@gmail.com',
  ebin: 'ebinmani@gmail.com',
  rinu: 'rinu.cv@cusat.ac.in',
  shajin: 'shasyed62@gmail.com',
};

export const facultyList = [
  ['director', 'Prof. (Dr.) Santhosh Kumar S'],
  ['vinu', 'Mr. Vinu Varghese V. V.'],
  ['smitha', 'Ms. Smitha Xavier P.'],
  ['keerthy', 'Dr. Keerthy T. R.'],
  ['joanna', 'Ms. Joanna Paul'],
  ['ebin', 'Dr. Ebin P Mani'],
  ['rinu', 'Dr. Rinu C Varghese'],
  ['shajin', 'Mr. Shajin P'],
];

export const archive = [
  {
    id: 'seminar', title: 'Emerging trends in management consulting',
    description: 'A national seminar with Dr. P. G. Sankaran and keynote speaker Dr. Aneeta Madhok.',
    startDate: '2024-01-24', venue: 'Seminar Complex, CUSAT',
  },
  {
    id: 'bootcamp', title: 'Entrepreneurship bootcamp',
    description: 'Two sessions with entrepreneurs S. R. Nair and M. Santhosh V. Pillai, organised by the Entrepreneurship Development Club.',
    startDate: '2024-01-18',
  },
  {
    id: 'workshop', title: 'Business communication skills',
    description: 'A five-day workshop held on 12, 15, 16, 17 and 19 January.',
    startDate: '2024-01-12', endDate: '2024-01-19',
  },
].map(event => ({ ...event, image: '/ddu/' + event.id + '.webp', archived: true }));
