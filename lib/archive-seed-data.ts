import archive from './department-archive.json';

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function makeIstMidday(year: number, monthIndex: number, day: number): Date {
  const safeDay = Math.min(Math.max(day, 1), 28);
  return new Date(Date.UTC(year, monthIndex, safeDay, 4, 30, 0));
}

export function parseArchiveDate(
  rawDate: string,
  title: string,
  fallbackDate: Date
): { startDate: Date; endDate: Date | null; note: string | null } {
  const text = rawDate.trim();
  const titleLower = title.toLowerCase();

  if (!text) {
    if (titleLower.includes("women's day")) {
      return { startDate: makeIstMidday(2023, 2, 8), endDate: null, note: null };
    }
    if (titleLower.includes('world youth skills day')) {
      return { startDate: makeIstMidday(2023, 6, 15), endDate: null, note: null };
    }
    if (titleLower.includes('independance day') || titleLower.includes('independence day')) {
      return { startDate: makeIstMidday(2023, 7, 15), endDate: null, note: null };
    }
    return { startDate: fallbackDate, endDate: null, note: null };
  }

  const yearMatch = text.match(/\b(20\d{2})\b/);
  if (!yearMatch) {
    return { startDate: fallbackDate, endDate: null, note: text };
  }
  const year = parseInt(yearMatch[1], 10);

  const monthMatches = Array.from(
    text.toLowerCase().matchAll(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\b/g
    )
  ).map((m) => MONTHS[m[1]]);

  if (monthMatches.length === 0) {
    return { startDate: makeIstMidday(year, 0, 15), endDate: null, note: text };
  }

  const withoutTime = text.replace(/\b\d{1,2}\.\d{2}\s*(to|-)\s*\d{1,2}\.\d{2}\s*(am|pm)?/gi, '');
  const withoutYear = withoutTime.replace(/\b20\d{2}\b/g, ' ');
  const dayMatches = Array.from(withoutYear.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\b/g)).map((m) =>
    parseInt(m[1], 10)
  );

  const firstMonth = monthMatches[0];
  const lastMonth = monthMatches[monthMatches.length - 1];
  const firstDay = dayMatches[0] ?? 1;
  const lastDay = dayMatches[dayMatches.length - 1] ?? firstDay;

  const startDate = makeIstMidday(year, firstMonth, firstDay);
  const endCandidate = makeIstMidday(year, lastMonth, lastDay);
  const endDate = endCandidate.getTime() > startDate.getTime() ? endCandidate : null;

  return { startDate, endDate, note: null };
}

export const DEFAULT_CONSULTING_CENTRE = {
  name: 'Centre for Technology & Management Consulting',
  description: `DDU Kaushal Kendra (DDUKK), CUSAT was established in 2015 to pioneer vocational education in Kerala. Operating across Technology & Management Consulting (TMC), Mobile Phone Application Development (MPAD), and Business Process & Data Analytics, the consulting division evolved into a dedicated Centre for Consulting delivering engineering, management, and social impact solutions in collaboration with CUSAT's academic departments and faculty.

## Focus Areas & Services

### Engineering Solutions
- Master Planning, Architectural, Structural & MEP Design
- Engineering Estimation, Electrical Design, HVAC, BMS & Fire Safety
- Project Management Consultancy (PMC), Ports & Logistics

### Management Solutions
- Business Project Counselling & Project Identification
- Techno-Economic Feasibility Reports (TEFR) & Detailed Project Reports (DPR)
- Market Studies, Marketing Strategies, Business Plans & Turnaround Strategy
- Logistics, Perception Measurement, Branding & Promotional Communication

### Supporting & Impact Solutions
- Energy Audits, Energy Conservation Studies & Asset Evaluation
- Operations & Maintenance Advisory, Office Efficiency & Productivity
- Management Information Systems (MIS) & Organizational Studies
- Social Research, Social Audits & Social Impact Studies`,
  image: '/ddu/hall.webp',
  website: null as string | null,
};

export function getArchivedNewsSeeds() {
  return archive.news.map((item, idx) => {
    const fallback = makeIstMidday(2023, Math.max(0, 11 - idx), 15);
    const { startDate } = parseArchiveDate(item.date, item.title, fallback);
    return {
      title: item.title.trim(),
      description: `${item.title.trim()}${item.date ? ` (${item.date.trim()})` : ''} at DDU Kaushal Kendra, CUSAT.`,
      image: item.image,
      date: startDate,
      link: item.href?.trim() || null,
    };
  });
}

export function getArchivedAwardSeeds() {
  return archive.awards.map((item, idx) => {
    const cleanTitle =
      item.title?.trim() || `Student Achievement Spotlight #${idx}`;
    const description =
      idx === 0
        ? 'Alumni Achievement Spotlight: Devaki R Menon — Revamping the way MSMEs function through expert management consultations.'
        : `Student & alumni excellence recognised at DDU Kaushal Kendra, CUSAT (Achievement #${idx}).`;
    return {
      title: cleanTitle,
      description,
      image: item.image,
      date: makeIstMidday(2023, idx % 12, Math.max(1, 25 - idx)),
      link: item.href?.trim() || null,
    };
  });
}

export const DEFAULT_ALUMNI_ACHIEVEMENT_SEED = {
  awardName: 'Alumni Excellence Spotlight — MSME Consulting',
  recipient: 'Devaki R Menon',
  batch: 'DDUKK Alumna',
  date: '2023',
  photo: '/ddu/archive/awards0.webp',
  desc: 'Revamping the way MSMEs function through expert management consultations.',
  sortOrder: 0,
};

export function getArchivedEventSeeds() {
  const buckets: Array<{
    entries: Array<{ image: string; title: string; date: string; href: string }>;
    fallbackYear: number;
    defaultVenue: string;
    categoryLabel: string;
  }> = [
    {
      entries: archive.events2023,
      fallbackYear: 2023,
      defaultVenue: 'DDU Kaushal Kendra, CUSAT',
      categoryLabel: 'Department Event',
    },
    {
      entries: archive.events2022,
      fallbackYear: 2021,
      defaultVenue: 'DDU Kaushal Kendra, CUSAT',
      categoryLabel: 'Seminar / Webinar',
    },
    {
      entries: archive.eventsworkshops,
      fallbackYear: 2022,
      defaultVenue: 'DDU Kaushal Kendra, CUSAT',
      categoryLabel: 'Skills Workshop',
    },
    {
      entries: archive['eventsstartup-stories'],
      fallbackYear: 2022,
      defaultVenue: 'Kaushal Ideate · DDUKK, CUSAT',
      categoryLabel: 'Startup Story Series',
    },
  ];

  const seen = new Set<string>();
  const records: Array<{
    title: string;
    description: string;
    image: string;
    startDate: Date;
    endDate: Date | null;
    venue: string;
    brochure: string | null;
  }> = [];

  for (const bucket of buckets) {
    bucket.entries.forEach((entry, idx) => {
      const normalizedTitle = entry.title
        .replace(/Independance/gi, 'Independence')
        .replace(/\s+/g, ' ')
        .trim();
      const dedupeKey = `${normalizedTitle.toLowerCase()}::${entry.image}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      const fallback = makeIstMidday(bucket.fallbackYear, Math.max(0, 11 - (idx % 12)), 10);
      const { startDate, endDate, note } = parseArchiveDate(
        entry.date,
        normalizedTitle,
        fallback
      );
      const isOnline = /online|webinar/i.test(normalizedTitle);
      const venue = isOnline ? 'Online · DDU Kaushal Kendra, CUSAT' : bucket.defaultVenue;
      const details = [
        normalizedTitle,
        `${bucket.categoryLabel} hosted by DDU Kaushal Kendra, CUSAT.`,
        note ? `Session details: ${note}.` : null,
      ]
        .filter(Boolean)
        .join(' — ');

      records.push({
        title: normalizedTitle,
        description: details,
        image: entry.image,
        startDate,
        endDate,
        venue,
        brochure: entry.href?.trim() || null,
      });
    });
  }

  return records;
}

export interface FacultySeedEntry {
  name: string;
  email: string;
  designation: string;
  department: string;
  qualification: string;
  room: string;
  bio: string;
  sortOrder: number;
  image: string;
  cv: string | null;
  profiles?: Record<string, unknown>;
  description: string;
  publications: Array<{
    title: string;
    journal: string;
    authors: string;
    publicationDate: string;
  }>;
}

export const DEFAULT_FACULTY_SEEDS: FacultySeedEntry[] = [
  {
    name: 'Prof. (Dr.) Santhosh Kumar S',
    email: 'drsan@cusat.ac.in',
    designation: 'Director',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: '',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Professor, School of Management Studies, CUSAT. His teaching and professional work cover corporate and personal finance, alternative finance, fintech and general management. He also leads workshops on finance and data analytics.',
    sortOrder: 1,
    image: '/ddu/director.webp',
    cv: '/ddu/Director.pdf',
    profiles: {
      custom: [
        {
          id: 'director-pdf',
          url: '/ddu/Director.pdf',
          name: 'Director’s profile (PDF)',
        },
      ],
    },
    description:
      '### Professional Summary\n\nProfessor of Finance, Accounting and Management with more than 28 years of experience, serving as **Director of Deen Dayal Upadhyay Kaushal Kendra (DDUKK)** and Professor at the School of Management Studies, CUSAT. Principal Investigator of Major and Minor Research Projects, trainer for finance and data analytics workshops, and resource person for national and international conferences.\n\n### Specialisation Areas\n- Corporate Finance, Personal Finance, Alternative Finance, FinTech & General Management\n\n### Academic Positions & Professional Associations\n1. Member, Academic Council, Cochin University of Science and Technology, Kochi\n2. NAAC Assessor, National Assessment and Accreditation Council (UGC, Ministry of Education)\n3. Subject Matter Expert, Academic Council, National Resource Centre in Commerce (UGC-HRDC), University of Kerala\n4. Member, Faculty of Social Science & Boards of Studies (Management, Commerce, Technology & Management Consulting), CUSAT\n5. Member, Board of Studies in Management, Mahatma Gandhi University, Kottayam\n6. Chairman, Academic Committee for Safety Management & Member for UG Programme in Nano Entrepreneurship, Sreenarayanaguru Open University\n7. AICTE Nominee, Board of Governors / Management (Vishwa Vishwani Institute of Systems & Management; Sadanam Institute of Commerce and Management Studies)\n8. Member, Boards of Studies in Commerce/Management at Marian College (Kuttikkanam), SB College (Changanassery), St. Teresa’s College (Ernakulam), and S.H. College (Thevara)\n\n### Academic Awards & Fellowships\n- Gold Medal for First Rank with First Class in M.Com., University of Kerala (1991)\n- Row Memorial Prize for highest mark in M.Com., Fatima Mata National College (1991)\n- Post-Doctoral Fellowship of ICSSR (2013)\n- First Best Paper Award, Annual International Seminar (DSPSR, New Delhi, 2014)\n- Best Paper Award, International Conference on Globalisation & MSMEs (Coimbatore)',
    publications: [],
  },
  {
    name: 'Mr. Vinu Varghese V. V.',
    email: 'vinghese@cusat.ac.in',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: 'Diploma (CSE), B.Tech (CSE), M.Tech (ISS)',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    sortOrder: 2,
    image: '/ddu/vinu.webp',
    cv: null,
    description:
      '### Areas of Special Interest\n- Pedagogy & Ed-Tech\n- Mobile Application Development\n- Data Mining\n- Computational Thinking\n\n### Experience\n1. **Industry Experience:** Software Development & Project Manager (5 years)\n2. **Teaching Experience:** CUSAT (SOE / DDUKK), Lecturer on Contract & Assistant Professor (8+ years)',
    publications: [
      {
        title: 'Design of Mini-Games for Assessing Computational Thinking',
        journal: 'Information and Communication Technology for Competitive Strategies (ICTCS 2021)',
        publicationDate: '2022-01-01T00:00:00.000Z',
        authors: 'V. V. Vinu Varghese, V. G. Renumol',
      },
      {
        title: 'Assessment Methods and Interventions to Develop Computational Thinking – A Literature Review',
        journal: 'International Conference on Innovative Trends in Information Technology (ICITIIT)',
        publicationDate: '2021-01-01T00:00:00.000Z',
        authors: 'V.V. Vinu Varghese, V.G. Renumol',
      },
      {
        title: 'Analyzing Airbnb Customer Experience Feedback Using Text Mining',
        journal:
          'Big Data and Innovation in Tourism, Travel, and Hospitality Managerial Approaches, Techniques, and Applications',
        publicationDate: '2019-01-01T00:00:00.000Z',
        authors: 'George Joseph, Vinu Varghese',
      },
      {
        title: 'Energy Management in Residential Electrical Installations with SPV Generation – A Simplified Approach',
        journal: 'Advances in Technology, Engineering and Computing - A Multinational Colloquium',
        publicationDate: '2017-01-01T00:00:00.000Z',
        authors: 'Vinod V Nair, Vinu Varghese V.V',
      },
    ],
  },
  {
    name: 'Ms. Smitha Xavier P.',
    email: 'smithaxavier2024@gmail.com',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: 'B.Sc. Physics, MBA, M.Com.',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    sortOrder: 3,
    image: '/ddu/smitha.webp',
    cv: null,
    description:
      '### Areas of Special Interest\n- Finance & Marketing\n- Consumer Behaviour & Online Marketing\n- Human-Computer Interaction & E-Commerce\n\n### Experience\n1. Assistant Professor at DDUKK, CUSAT (June 2022 – present)\n2. Assistant Professor (OC) at School of Management Studies, CUSAT (7 years)\n3. Industry Experience at HDFC Bank Ltd.',
    publications: [
      {
        title: 'Role of Temporal Construal on the Purchase Intention of Customers: In the context of Mobile Wallets',
        journal: 'Conference Proceedings, IIM Kozhikode',
        publicationDate: '2020-12-01T00:00:00.000Z',
        authors: 'Smitha Xavier P.',
      },
      {
        title: 'Information and Communication Technology, Financial Inclusion and Women Empowerment',
        journal: 'Journal of Women, Empowerment and Technology (WET), Vol. 2, No. 3',
        publicationDate: '2016-06-01T00:00:00.000Z',
        authors: 'Smitha Xavier P.',
      },
      {
        title: 'CSR: A Voluntary Proactive Approach Vs Mandatory Reactive Approach',
        journal: 'Dominican Discern - A Refereed Journal for Interdisciplinary Studies, Vol. 1, Issue 2',
        publicationDate: '2015-12-01T00:00:00.000Z',
        authors: 'Smitha Xavier P.',
      },
    ],
  },
  {
    name: 'Dr. Keerthy T. R.',
    email: 'keerthytr@gmail.com',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: '',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    sortOrder: 4,
    image: '/ddu/keerthy.webp',
    cv: null,
    description: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    publications: [],
  },
  {
    name: 'Ms. Joanna Paul',
    email: 'joannapaul1318@gmail.com',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: '',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    sortOrder: 5,
    image: '/ddu/joanna.webp',
    cv: null,
    description: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    publications: [],
  },
  {
    name: 'Dr. Ebin P Mani',
    email: 'ebinmani@gmail.com',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: '',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    sortOrder: 6,
    image: '/ddu/ebin.webp',
    cv: null,
    description: 'Assistant Professor at DDU Kaushal Kendra, CUSAT.',
    publications: [],
  },
  {
    name: 'Dr. Rinu C Varghese',
    email: 'rinu.cv@cusat.ac.in',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: '',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor and Placement Coordinator at DDU Kaushal Kendra, CUSAT.',
    sortOrder: 7,
    image: '/ddu/rinu.webp',
    cv: null,
    description: 'Assistant Professor and Placement Coordinator at DDU Kaushal Kendra, CUSAT.',
    publications: [],
  },
  {
    name: 'Mr. Shajin P',
    email: 'shasyed62@gmail.com',
    designation: 'Assistant Professor',
    department: 'DDU Kaushal Kendra, CUSAT',
    qualification: 'B.Sc., MBA–NET',
    room: 'DDU Kaushal Kendra, CUSAT',
    bio: 'Assistant Professor specializing in Human Resource Management and Operations Management.',
    sortOrder: 8,
    image: '/ddu/shajin.webp',
    cv: null,
    description:
      '### Areas of Special Interest\n- Human Resource Management\n- Operations Management\n\n### Experience\n1. Assistant Professor – MES College Marampally, Department of Vocational Studies (Logistics Management)\n2. HR Manager – YR Technologies Pvt Ltd, Technopark, Trivandrum\n3. HR Executive – SDS Consultants, Trivandrum\n4. Assistant Manager HR – Karshika Karma Sena, Agricultural Department, Govt. of Kerala\n\n### Certifications & Memberships\n- Life Member, Indian Society of Training and Development (ISTD), Kochi Chapter\n- MEPSC Certified Trainer (MEP/Q2604) V1.0, Grade ‘A’',
    publications: [
      {
        title: 'Business incubation and innovation speed: mediating role of absorptive capacity',
        journal: 'The Dynamic Relationships Management Journal, 10(1), 57-72',
        publicationDate: '2021-01-01T00:00:00.000Z',
        authors: 'Vincent, V. Z., & Zakkariya, K. A.',
      },
      {
        title: 'Entrepreneurial Orientation and Startup Performance in Technology Business Incubation: Mediating Role of Absorptive Capacity',
        journal: 'Journal of Small Business Strategy, 31(5), 100-116',
        publicationDate: '2021-01-01T00:00:00.000Z',
        authors: 'Vincent, V. Z., & Zakkariya, K. A.',
      },
      {
        title: 'Role of business incubation on the financial and non-financial performance of technology startups: a multivariate multiple regression analysis',
        journal: 'Journal of Entrepreneurship Education, 24(5), 1-16',
        publicationDate: '2021-01-01T00:00:00.000Z',
        authors: 'Vincent, V. Z., & Zakkariya, K. A.',
      },
      {
        title: 'Art-event image in city brand equity: mediating role of city brand attachment',
        journal: 'International Journal of Tourism Cities',
        publicationDate: '2020-01-01T00:00:00.000Z',
        authors: 'Jawahar, D., Vincent, V. Z., & Philip, A. V.',
      },
      {
        title: "Business Incubation and Technology Start-up's: A review of the concept, impact, benefits and challenges in Indian perspective",
        journal: 'Journal of Asia Entrepreneurship and Sustainability, 14(3), 44-77',
        publicationDate: '2018-01-01T00:00:00.000Z',
        authors: 'Vincent, V. Z., & Zakkariya, K. A.',
      },
    ],
  },
];
