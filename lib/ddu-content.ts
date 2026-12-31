export const about = `CUSAT established DDU Kaushal Kendra in 2015 to bring university learning and workplace training together. Students work on industry projects, complete internships and build a portfolio of practical skills.

Under the University Grants Commission’s vocational education initiative, DDUKK combines classroom teaching with training from industry practitioners. Its programmes follow the National Skills Qualifications Framework (NSQF), with flexible entry and exit points and opportunities for assessment and certification through Sector Skill Councils. Students develop communication and digital skills alongside their professional training.

The centre offers an undergraduate degree in data science and analytics and postgraduate degrees in software application development and banking and finance.`;

export const programmes = [
  ['data','B.Voc. (Honours)','Data Science and Analytics','4 years','Work with data, build statistical models and communicate findings through visualisation.','B.Voc'],
  ['software','M.Voc.','Software Application Development','2 years','Learn to design, build and test software applications through practical development projects.','SAD'],
  ['finance','M.Voc.','Banking and Finance','2 years','Study banking operations, financial markets and risk through applied business problems.','B%26F'],
].map(([id,level,name,duration,description,pdf],sortOrder)=>({
  id,level,name,title:level+' '+name,duration,description,sortOrder,eligibility:'',highlights:[],
  schemes:[{year:level,scheme:'View syllabus',pdfUrl:'https://kaushalkendra.cusat.ac.in/Syllabus%20-%20'+pdf+'.pdf'}]
}));

export const facultyEmails: Record<string, string> = {
  director: 'drsan@cusat.ac.in', vinu: 'vinghese@cusat.ac.in', smitha: 'smithaxavier2024@gmail.com',
  keerthy: 'keerthytr@gmail.com', joanna: 'joannapaul1318@gmail.com', ebin: 'ebinmani@gmail.com', rinu: 'rinu.cv@cusat.ac.in',
};

export const facultyList = [
  ['director','Prof. (Dr.) Santhosh Kumar S'],['vinu','Mr. Vinu Varghese V. V.'],['smitha','Ms. Smitha Xavier P.'],
  ['keerthy','Dr. Keerthy T. R.'],['joanna','Ms. Joanna Paul'],['ebin','Dr. Ebin P Mani'],['rinu','Dr. Rinu C Varghese']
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
].map(event => ({...event, image: '/ddu/' + event.id + '.webp', archived: true}));
