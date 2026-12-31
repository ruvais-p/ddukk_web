export interface PageHeroConfig {
  pageKey: string;
  pageName: string;
  title: string;
  subtitle: string;
  image: string;
}

export const DEFAULT_PAGE_HEROES: Record<string, PageHeroConfig> = {
  about: {
    pageKey: 'about',
    pageName: 'About Department',
    title: 'ABOUT THE DEPARTMENT',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  people: {
    pageKey: 'people',
    pageName: 'People',
    title: 'PEOPLE',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  courses: {
    pageKey: 'courses',
    pageName: 'Programmes & Curriculum',
    title: 'ACADEMIC PROGRAMMES',
    subtitle: '',
    image: '/campus.jpg',
  },
  research: {
    pageKey: 'research',
    pageName: 'Research & Labs',
    title: 'RESEARCH & INNOVATION',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  facilities: {
    pageKey: 'facilities',
    pageName: 'Facilities',
    title: 'CAMPUS FACILITIES',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  journals: {
    pageKey: 'journals',
    pageName: 'Journals & Publications',
    title: 'PUBLICATIONS & JOURNALS',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  projects: {
    pageKey: 'projects',
    pageName: 'Projects & Grants',
    title: 'SPONSORED RESEARCH PROJECTS',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  events: {
    pageKey: 'events',
    pageName: 'Events & Workshops',
    title: 'DEPARTMENT EVENTS',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  news: {
    pageKey: 'news',
    pageName: 'News & Awards',
    title: 'DEPARTMENT NEWS & AWARDS',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  announcements: {
    pageKey: 'announcements',
    pageName: 'Announcements & Notices',
    title: 'ANNOUNCEMENTS & NOTICES',
    subtitle: '',
    image: '/campus.jpg',
  },
  contact: {
    pageKey: 'contact',
    pageName: 'Contact & Admissions',
    title: 'CONTACT US',
    subtitle: '',
    image: '/ddu/entrance.png',
  },
  alumni: {
    pageKey: 'alumni',
    pageName: 'Global Alumni',
    title: 'GLOBAL ALUMNI NETWORK',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  library: {
    pageKey: 'library',
    pageName: 'Department Library',
    title: 'DEPARTMENT LIBRARY',
    subtitle: '',
    image: '/ddu/hall.webp',
  },
  centres: {
    pageKey: 'centres',
    pageName: 'Associated Centres',
    title: 'ASSOCIATED RESEARCH CENTRES',
    subtitle: '',
    image: '/ddu/entrance.png',
  },
  clubs: {
    pageKey: 'clubs',
    pageName: 'Student Clubs',
    title: 'STUDENT CLUBS',
    subtitle: 'Entrepreneurship, community service, and student-led societies at DDU Kaushal Kendra.',
    image: '/ddu/archive/gallery4.webp',
  },
  gallery: {
    pageKey: 'gallery',
    pageName: 'Campus Gallery',
    title: 'CAMPUS GALLERY',
    subtitle: 'Moments from workshops, laboratories, industry visits, and student life at DDU Kaushal Kendra.',
    image: '/ddu/archive/gallery1.webp',
  },
  placement: {
    pageKey: 'placement',
    pageName: 'Placement Cell',
    title: 'PLACEMENT CELL',
    subtitle: 'Connecting DDU Kaushal Kendra graduates with leading employers through industry recruitment and career mentoring.',
    image: '/ddu/archive/gallery3.webp',
  },
  department: {
    pageKey: 'department',
    pageName: 'Department Records',
    title: 'DEPARTMENT RECORDS',
    subtitle: 'Governance, advisory committee leadership, and industry partnerships of DDU Kaushal Kendra, CUSAT.',
    image: '/ddu/archive/gallery2.webp',
  },
  admissions: {
    pageKey: 'admissions',
    pageName: 'Admissions',
    title: 'ADMISSIONS',
    subtitle: 'CUSAT CAT admission guidelines, programme eligibility, seat intake, and curriculum outcomes at DDUKK.',
    image: '/ddu/archive/gallery1.webp',
  },
  achievements: {
    pageKey: 'achievements',
    pageName: 'Achievements',
    title: 'STUDENT AND ALUMNI ACHIEVEMENTS',
    subtitle: 'Celebrating academic excellence, industry honours, and entrepreneurial milestones at DDU Kaushal Kendra.',
    image: '/ddu/archive/gallery0.webp',
  },
};
