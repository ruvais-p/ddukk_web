import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DEFAULT_CLUBS } from '../lib/clubs';
import { DEFAULT_GALLERY_ALBUMS } from '../lib/gallery';
import { DEFAULT_PLACEMENT_ITEMS, DEFAULT_RECRUITERS } from '../lib/placement-defaults';
import {
  DEFAULT_ALUMNI_ACHIEVEMENT_SEED,
  DEFAULT_CONSULTING_CENTRE,
  getArchivedAwardSeeds,
  getArchivedEventSeeds,
  getArchivedNewsSeeds,
} from '../lib/archive-seed-data';
import { about as defaultAboutContent, programmes as defaultProgrammes } from '../lib/ddu-content';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail || adminPassword) {
    if (!adminEmail || !adminPassword || adminPassword.length < 12 || adminPassword.length > 128) {
      throw new Error('ADMIN_EMAIL and an ADMIN_PASSWORD of 12-128 characters are both required.');
    }

    const existingAdmin = await prisma.admin.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 12);
      await prisma.admin.create({
        data: { email: adminEmail, password: hashedPassword, name: 'Head Admin' },
      });
      console.log(`[SEED] Created configured admin user: ${adminEmail}`);
    } else {
      console.log('[SEED] Configured admin user already exists.');
    }
  } else {
    console.log('[SEED] ADMIN_EMAIL/ADMIN_PASSWORD not set; skipped admin account creation.');
  }

  // Seed sample initial notifications if table is empty
  const count = await prisma.notification.count();
  if (count === 0) {
    await prisma.notification.createMany({
      data: [
        {
          title: 'B.Voc. & M.Voc. Semester Examination Schedule Released',
          category: 'Notice',
          link: '/courses',
          isActive: true,
        },
        {
          title: 'Annual Industry Conclave on Data Science & FinTech Innovation',
          category: 'Event',
          link: '/events',
          isActive: true,
        },
        {
          title: 'Admissions Open 2026 — DDU Kaushal Kendra, CUSAT',
          category: 'Admissions',
          link: '/admissions',
          isActive: true,
        },
      ],
    });
    console.log('[SEED] Created initial sample notifications.');
  }

  // Seed sample faculty member
  if (process.env.SEED_SAMPLE_FACULTY === 'true') {
    const sampleFacultyEmail = process.env.SAMPLE_FACULTY_EMAIL?.trim().toLowerCase();
    const sampleFacultyPassword = process.env.SAMPLE_FACULTY_PASSWORD;
    if (!sampleFacultyEmail || !sampleFacultyPassword || sampleFacultyPassword.length < 12 || sampleFacultyPassword.length > 128) {
      throw new Error('SAMPLE_FACULTY_EMAIL and a SAMPLE_FACULTY_PASSWORD of 12-128 characters are required.');
    }

    const existingFaculty = await prisma.faculty.findUnique({ where: { email: sampleFacultyEmail } });
    if (!existingFaculty) {
      const hashedFacultyPassword = await bcrypt.hash(sampleFacultyPassword, 12);
      await prisma.faculty.create({
        data: {
          name: 'Sample Faculty',
          email: sampleFacultyEmail,
          password: hashedFacultyPassword,
          designation: 'Assistant Professor',
          department: 'DDU Kaushal Kendra, CUSAT',
          qualification: 'Ph.D.',
          room: 'DDUKK Block, CUSAT',
          mustChangePassword: true,
        },
      });
      console.log(`[SEED] Created configured sample faculty user: ${sampleFacultyEmail}`);
    }
  }

  // Seed default courses and schemes
  const courseCount = await prisma.course.count();
  if (courseCount === 0) {
    console.log('[SEED] Seeding initial DDUKK programmes and curriculum schemes...');

    for (const prog of defaultProgrammes) {
      await prisma.course.create({
        data: {
          id: prog.id,
          code: prog.code,
          title: prog.title,
          level: prog.level,
          duration: prog.duration,
          intake: prog.intake,
          fees: prog.fees,
          eligibility: prog.eligibility,
          description: prog.description,
          highlights: prog.highlights,
          sortOrder: prog.sortOrder + 1,
          schemes: {
            create: prog.schemes.map((scheme, idx) => ({
              year: scheme.year,
              scheme: scheme.scheme,
              pdfUrl: scheme.pdfUrl || '/placeholder.pdf',
              sortOrder: scheme.sortOrder ?? idx + 1,
            })),
          },
        },
      });
    }

    console.log('[SEED] Default courses and schemes seeded successfully.');
  }

  // Seed default research laboratories
  const labCount = await prisma.researchLab.count();
  if (labCount === 0) {
    console.log('[SEED] Seeding initial DDUKK laboratories...');
    const faculty = await prisma.faculty.findFirst();

    const labsData = [
      {
        id: 'l1',
        name: 'Data Science & Analytics Laboratory',
        category: 'Data Science',
        image: '/ddu/hall.webp',
        description: `# Data Science & Analytics Laboratory

The **Data Science & Analytics Laboratory** supports applied research and practical training in statistical modeling, machine learning, big data engineering, and interactive visual analytics.

## Key Focus Areas
- **Predictive Modeling & Machine Learning**: Supervised and unsupervised learning pipelines using Python, scikit-learn, and PyTorch.
- **Big Data & Cloud Engineering**: Distributed data processing, SQL/NoSQL warehousing, and cloud-native analytics workflows.
- **Data Visualisation & Decision Systems**: Business intelligence dashboards and storytelling with real-world industry datasets.
`,
      },
      {
        id: 'l2',
        name: 'Software Application Development Studio',
        category: 'Software Engineering',
        image: '/ddu/workshop.webp',
        description: `# Software Application Development Studio

The **Software Application Development Studio** provides students with an industry-grade engineering environment for full-stack web, mobile, cloud, and DevOps project delivery.

## Core Themes
1. **Modern Full-Stack Architecture**: TypeScript, React, Next.js, Node.js, and REST/GraphQL API engineering.
2. **Quality & Automated Testing**: CI/CD pipelines, containerization, and security-first software practices.
3. **Industry Capstone Projects**: Collaborative product builds mentored by industry practitioners.
`,
      },
      {
        id: 'l3',
        name: 'Banking, Finance & FinTech Analytics Lab',
        category: 'Banking & Finance',
        image: '/ddu/seminar.webp',
        description: `# Banking, Finance & FinTech Analytics Lab

The **Banking, Finance & FinTech Analytics Lab** bridges financial market operations, risk management, and quantitative financial technology.

## Core Specializations
* **Financial Modeling & Risk Analysis**: Portfolio analytics, credit risk scoring, and corporate valuation workflows.
* **Banking Operations & Compliance**: Retail/corporate banking systems, regulatory frameworks, and digital payment architectures.
* **FinTech Innovation**: Algorithmic financial workflows and enterprise analytics tools.
`,
      },
    ];

    for (const lab of labsData) {
      await prisma.researchLab.create({
        data: {
          ...lab,
          faculties: faculty ? { connect: [{ id: faculty.id }] } : undefined,
        },
      });
    }

    console.log('[SEED] Research laboratories seeded successfully.');
  }

  // Seed default facilities
  const facilityCount = await prisma.facility.count();
  if (facilityCount === 0) {
    console.log('[SEED] Seeding initial DDUKK facilities...');
    const faculty = await prisma.faculty.findFirst();

    const facilitiesData = [
      {
        id: 'fac1',
        name: 'CUSAT University Library Access',
        image: '/ddu/facilities/library.webp',
        description: `# University Library Access

The Cochin University Library, established in 1975, serves as the central knowledge hub for CUSAT's academic community, providing extensive physical collections, academic journals, and modern digital library portals.

## Highlights
- Central reference and lending collections across computing, management, finance, and data science
- Digital access to journals, e-books, and scholarly repositories via CUSAT Library portals
`,
      },
      {
        id: 'fac2',
        name: 'DDUKK Computing & Skill Labs',
        image: '/ddu/facilities/lab.webp',
        description: `# DDUKK Computing & Skill Labs

Dedicated computing laboratories at DDU Kaushal Kendra equipped for practical coursework, full-stack web & mobile application development, statistical computing, and industry capstone projects.

## Highlights
- Networked workstations supporting Python, R, SQL, Java, Android/iOS, MEAN/MERN, and analytics suites
- Supervised hands-on lab sessions and project-based learning modules
`,
      },
      {
        id: 'fac3',
        name: 'Campus Wi-Fi Network',
        image: '/ddu/facilities/wifi.webp',
        description: `# Campus Wi-Fi Network

Wi-Fi access points across the campus provide high-speed wireless connectivity to all CUSAT students and staff using an active university mail account.

## Registration
Students and staff can register and manage their campus wireless credentials through the university LDAP portal at [ldap.cusat.ac.in](http://ldap.cusat.ac.in).
`,
      },
      {
        id: 'fac4',
        name: 'University Hostels',
        image: '/ddu/facilities/hostel.webp',
        description: `# University Hostels

Cochin University Hostels provide safe residential accommodation and community living for students from across India.

## Administration
Student hostel admissions are managed through the Central Office for University Hostels (Common Facility Centre) under CUSAT Hostel Rules and the Hostel Advisory Committee.
`,
      },
    ];

    for (const fac of facilitiesData) {
      await prisma.facility.create({
        data: {
          ...fac,
          faculties: faculty ? { connect: [{ id: faculty.id }] } : undefined,
        },
      });
    }

    console.log('[SEED] Facilities seeded successfully.');
  }

  // Seed default department events
  const eventCount = await prisma.event.count();
  if (eventCount === 0) {
    console.log('[SEED] Seeding initial DDUKK events...');
    const eventsData = [
      {
        title: 'Emerging Trends in Management Consulting',
        description: 'A national seminar with Dr. P. G. Sankaran and keynote speaker Dr. Aneeta Madhok exploring modern consulting practices and industry readiness.',
        image: '/ddu/seminar.webp',
        startDate: new Date('2026-07-19T10:00:00.000Z'),
        venue: 'Seminar Complex, CUSAT',
        broadcastToTv: true,
      },
      {
        title: 'Entrepreneurship Bootcamp',
        description: 'Interactive sessions with industry leaders and startup founders organised by Kaushal Ideate, the DDUKK Entrepreneurship Development Club.',
        image: '/ddu/bootcamp.webp',
        startDate: new Date('2026-08-06T09:30:00.000Z'),
        venue: 'DDU Kaushal Kendra, CUSAT',
        broadcastToTv: true,
      },
      {
        title: 'Business Communication & Workplace Skills Workshop',
        description: 'A five-day practical workshop preparing students for corporate communication, technical presentations, and campus placements.',
        image: '/ddu/workshop.webp',
        startDate: new Date('2026-08-22T10:00:00.000Z'),
        venue: 'DDUKK Hall, CUSAT',
        broadcastToTv: false,
      },
    ];

    for (const ev of eventsData) {
      await prisma.event.create({ data: ev });
    }
    console.log('[SEED] Events seeded successfully.');
  }

  // Seed default news
  const newsCount = await prisma.news.count();
  if (newsCount === 0) {
    console.log('[SEED] Seeding initial news...');
    await prisma.news.createMany({
      data: [
        {
          title: 'DDU Kaushal Kendra Welcomes Incoming 2026 Batch of B.Voc. & M.Voc. Students',
          description: 'An orientation programme introduced newly admitted students to NSQF-aligned vocational training, industry internships, and student clubs at DDUKK.',
          image: '/ddu/entrance.png',
          date: new Date('2026-07-16T00:00:00.000Z'),
        },
        {
          title: 'Campus Placement Drive Sees Strong Hiring Across Analytics, Software & FinTech',
          description: 'Leading technology and financial services recruiters conducted campus interviews for graduating DDUKK students.',
          image: '/ddu/hall.webp',
          date: new Date('2026-06-25T00:00:00.000Z'),
        },
      ],
    });
    console.log('[SEED] Initial news seeded successfully.');
  }

  // Seed default awards
  const awardCount = await prisma.award.count();
  if (awardCount === 0) {
    console.log('[SEED] Seeding initial awards...');
    await prisma.award.createMany({
      data: [
        {
          title: 'UGC Recognition for Vocational Excellence',
          description: 'Recognized for integrating academic curricula with industry apprenticeships, live workplace projects, and high graduate employability.',
          date: new Date('2026-01-01T00:00:00.000Z'),
        },
        {
          title: 'Best Industry-Academia Collaboration Initiative',
          description: 'Honored for sustained corporate partnerships supporting internships, mentoring, and placement outcomes across data science, software, and finance.',
          date: new Date('2025-01-01T00:00:00.000Z'),
        },
      ],
    });
    console.log('[SEED] Initial awards seeded successfully.');
  }

  // Seed default alumni data
  const execCount = await prisma.alumniExecutive.count();
  if (execCount === 0) {
    console.log('[SEED] Seeding alumni executives, achievements, and programs...');
    const executives = [
      {
        name: 'Prof. (Dr.) Santhosh Kumar S',
        role: 'Patron & Director',
        batch: 'Director, DDUKK · CUSAT',
        image: '/ddu/director.webp',
        sortOrder: 1,
        isActive: true,
      },
      {
        name: 'Arjun Menon',
        role: 'President',
        batch: 'Class of 2019 · M.Voc. Software Application Development',
        image: null,
        sortOrder: 2,
        isActive: true,
      },
      {
        name: 'Anjali Nair',
        role: 'Secretary',
        batch: 'Class of 2020 · M.Voc. Banking & Finance',
        image: null,
        sortOrder: 3,
        isActive: true,
      },
    ];

    for (const exec of executives) {
      await prisma.alumniExecutive.create({ data: exec });
    }

    const achievements = [
      {
        awardName: 'National FinTech Innovation Award',
        recipient: 'Anjali Nair',
        batch: 'Class of 2020 · M.Voc. Banking & Finance',
        date: '14 September 2025',
        photo: null,
        desc: 'Recognized for leading digital credit risk modeling initiatives in retail banking systems.',
        sortOrder: 1,
      },
      {
        awardName: 'Young Software Architect Distinction',
        recipient: 'Arjun Menon',
        batch: 'Class of 2019 · M.Voc. Software Application Development',
        date: '22 January 2025',
        photo: null,
        desc: 'Honored for engineering scalable cloud-native enterprise platforms and mentoring DDUKK student interns.',
        sortOrder: 2,
      },
    ];

    for (const ach of achievements) {
      await prisma.alumniAchievement.create({ data: ach });
    }

    const programs = [
      {
        programName: 'DDUKK Alumni Industry Mentorship & Placement Drive',
        nature: 'Award',
        date: 'Instituted 2024 · Annual',
        photo: null,
        sponsor: 'DDUKK Alumni Association',
        desc: 'Annual career mentorship, mock interview series, and merit awards supporting graduating B.Voc. and M.Voc. students.',
        isRecurring: true,
        proofUrl: null,
        sortOrder: 1,
      },
      {
        programName: 'Kaushal Ideate Student Startup Seed Grant',
        nature: 'Donation',
        date: 'August 2025',
        photo: null,
        sponsor: 'DDUKK Alumni Entrepreneurship Network',
        desc: 'Seed support and cloud credits enabling student teams at DDUKK to prototype software and analytics ventures.',
        isRecurring: false,
        proofUrl: null,
        sortOrder: 2,
      },
    ];

    for (const prog of programs) {
      await prisma.alumniSponsoredProgram.create({ data: prog });
    }

    console.log('[SEED] Alumni data seeded successfully.');
  }

  // Seed default About Us content
  const aboutCount = await prisma.aboutUs.count();
  if (aboutCount === 0) {
    console.log('[SEED] Seeding About Us content...');
    await prisma.aboutUs.create({
      data: {
        content: defaultAboutContent,
        image: '/ddu/entrance.png',
      },
    });
    console.log('[SEED] About Us content seeded successfully.');
  }

  // Seed default homepage hero slides
  const heroCount = await prisma.hero.count();
  if (heroCount === 0) {
    console.log('[SEED] Seeding home hero slides...');
    await prisma.hero.createMany({
      data: [
        {
          title: 'DDU Kaushal Kendra at CUSAT',
          description: 'Bringing university learning and workplace training together through NSQF-aligned programmes in Data Science, Software Development, and Banking & Finance.',
          image: '/ddu/entrance.png',
          order: 1,
          is_visible: true,
        },
        {
          title: 'Industry-Aligned Vocational Excellence',
          description: 'Hands-on internships, live industry projects, and practical skill development preparing graduates for modern careers.',
          image: '/ddu/hall.webp',
          order: 2,
          is_visible: true,
        },
      ],
    });
    console.log('[SEED] Home hero slides seeded successfully.');
  }

  // Seed default office/administrative staff
  const staffCount = await prisma.staff.count();
  if (staffCount === 0) {
    console.log('[SEED] Seeding administrative office staff...');
    await prisma.staff.create({
      data: {
        name: 'DDUKK Office Administration',
        designation: 'Office Superintendent',
        email: 'kaushalkendra@cusat.ac.in',
        phone: '+91 484 2862839',
        room: 'Computer Centre, CUSAT',
        sortOrder: 1,
        isActive: true,
      },
    });
    console.log('[SEED] Administrative staff seeded successfully.');
  }

  // Seed default general settings
  const settingsCount = await prisma.generalSettings.count();
  if (settingsCount === 0) {
    console.log('[SEED] Seeding default general settings...');
    await prisma.generalSettings.create({
      data: {
        id: 'general',
        departmentEmail: 'kaushalkendra@cusat.ac.in',
        hodEmail: 'drsan@cusat.ac.in',
      },
    });
    console.log('[SEED] General settings seeded successfully.');
  }

  // Seed sample faculty member & projects/publications if none exist
  const facultyCount = await prisma.faculty.count();
  let defaultFaculty = await prisma.faculty.findFirst();

  if (facultyCount === 0) {
    console.log('[SEED] Seeding initial DDUKK faculty member...');
    const defaultPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
    defaultFaculty = await prisma.faculty.create({
      data: {
        name: 'Prof. (Dr.) Santhosh Kumar S',
        email: 'drsan@cusat.ac.in',
        password: defaultPassword,
        designation: 'Director & Professor',
        department: 'DDU Kaushal Kendra, CUSAT',
        qualification: 'Ph.D.',
        room: 'Director Office, DDUKK',
        bio: 'Director of Deen Dayal Upadhyay Kaushal Kendra (DDUKK) at Cochin University of Science and Technology (CUSAT), leading industry-integrated vocational education.',
        isActive: true,
        mustChangePassword: true,
      },
    });
    console.log('[SEED] Initial faculty member seeded successfully.');
  }

  if (defaultFaculty) {
    const projectCount = await prisma.facultyProject.count();
    if (projectCount === 0) {
      console.log('[SEED] Seeding sample sponsored projects...');
      const sampleProjects = [
        {
          title: 'Industry-Aligned Skill Development & Analytics Training Initiative',
          description: 'Developing applied training modules, industry capstone projects, and workforce readiness benchmarks under the NSQF framework.',
          agency: 'University Grants Commission (UGC)',
          role: 'Principal Investigator',
          funding: '₹45.0 Lakhs',
          startDate: new Date('2024-04-01T00:00:00.000Z'),
          endDate: new Date('2027-03-31T00:00:00.000Z'),
          externalLink: 'https://kaushalkendra.cusat.ac.in',
          otherFaculty: 'DDUKK Faculty Team',
          status: 'Ongoing',
          facultyId: defaultFaculty.id,
        },
      ];

      for (const proj of sampleProjects) {
        await prisma.facultyProject.create({ data: proj });
      }
      console.log('[SEED] Sample projects seeded successfully.');
    }

    const pubCount = await prisma.facultyPublication.count();
    if (pubCount === 0) {
      console.log('[SEED] Seeding sample publications...');
      const samplePublications = [
        {
          title: 'Work-Integrated Vocational Higher Education Models in Emerging Technology Domains',
          authors: 'Santhosh Kumar S, Vinu Varghese V. V.',
          journal: 'Journal of Vocational Education & Training',
          publicationDate: new Date('2024-03-15T00:00:00.000Z'),
          doi: '10.1000/ddukk.2024.001',
          category: 'Journal Article',
          description: 'Evaluating curriculum alignment, apprenticeship outcomes, and industry partnerships at DDU Kaushal Kendra.',
          facultyId: defaultFaculty.id,
        },
      ];

      for (const pub of samplePublications) {
        await prisma.facultyPublication.create({ data: pub });
      }
      console.log('[SEED] Sample publications seeded successfully.');
    }

    const profileCount = await prisma.facultyProfile.count();
    if (profileCount === 0) {
      console.log('[SEED] Seeding faculty profile links...');
      await prisma.facultyProfile.create({
        data: {
          facultyId: defaultFaculty.id,
          phone: '+91 484 2862839',
          profiles: {
            personal_website: 'https://kaushalkendra.cusat.ac.in',
          },
        },
      });
      console.log('[SEED] Faculty profile links seeded successfully.');
    }

    const descCount = await prisma.facultyDescription.count();
    if (descCount === 0) {
      console.log('[SEED] Seeding faculty extended description...');
      await prisma.facultyDescription.create({
        data: {
          facultyId: defaultFaculty.id,
          description: `### Academic & Leadership Profile

Faculty member at **Deen Dayal Upadhyay Kaushal Kendra (DDUKK)**, Cochin University of Science and Technology (CUSAT), focusing on industry-integrated education, applied research, and student mentorship.`,
        },
      });
      console.log('[SEED] Faculty extended description seeded successfully.');
    }

    const docCount = await prisma.facultyDocument.count();
    if (docCount === 0) {
      console.log('[SEED] Seeding faculty documents...');
      await prisma.facultyDocument.create({
        data: {
          facultyId: defaultFaculty.id,
          image: '/ddu/director.webp',
          cv: '/ddu/Director.pdf',
        },
      });
      console.log('[SEED] Faculty documents seeded successfully.');
    }

    const studentCount = await prisma.facultyStudent.count();
    if (studentCount === 0) {
      console.log('[SEED] Seeding sample scholars...');
      await prisma.facultyStudent.createMany({
        data: [
          {
            facultyId: defaultFaculty.id,
            name: 'Ananya S. Pillai',
            description: 'Research Scholar · Applied Data Science & Predictive Analytics',
            image: null,
          },
          {
            facultyId: defaultFaculty.id,
            name: 'K. V. Rahul',
            description: 'Research Scholar · Financial Systems & Risk Modeling',
            image: null,
          },
        ],
      });
      console.log('[SEED] Sample scholars seeded successfully.');
    }
  }

  const clubCount = await prisma.club.count();
  if (clubCount === 0) {
    console.log('[SEED] Seeding default DDUKK clubs and galleries...');
    for (const club of DEFAULT_CLUBS) {
      await prisma.club.create({
        data: {
          slug: club.slug,
          name: club.name,
          tagline: club.tagline,
          category: club.category,
          description: club.description,
          image: club.image,
          coordinatorName: club.coordinatorName,
          coordinatorEmail: club.coordinatorEmail,
          joinLink: club.joinLink,
          isActive: true,
          sortOrder: club.sortOrder,
          images: {
            create: club.images.map((img) => ({
              imagePath: img.imagePath,
              sortOrder: img.sortOrder,
              caption: img.caption ?? null,
            })),
          },
        },
      });
    }
    console.log('[SEED] Default clubs seeded successfully.');
  }

  const galleryAlbumCount = await prisma.galleryAlbum.count();
  if (galleryAlbumCount === 0) {
    console.log('[SEED] Seeding default DDUKK photo gallery album...');
    for (const album of DEFAULT_GALLERY_ALBUMS) {
      await prisma.galleryAlbum.create({
        data: {
          slug: album.slug,
          name: album.name,
          description: album.description,
          sortOrder: album.sortOrder,
          isActive: true,
          images: {
            create: album.images.map((img) => ({
              imagePath: img.imagePath,
              caption: img.caption,
              sortOrder: img.sortOrder,
              isVisible: true,
            })),
          },
        },
      });
    }
    console.log('[SEED] Default photo gallery seeded successfully.');
  }

  const recruiterCount = await prisma.placementRecruiter.count();
  if (recruiterCount === 0) {
    console.log('[SEED] Seeding default recruiting partners...');
    await prisma.placementRecruiter.createMany({
      data: DEFAULT_RECRUITERS.map((r) => ({
        name: r.name,
        logoPath: r.logoPath,
        websiteUrl: r.websiteUrl,
        sortOrder: r.sortOrder,
        isVisible: true,
      })),
    });
  }

  const placementItemCount = await prisma.placementItem.count();
  if (placementItemCount === 0) {
    console.log('[SEED] Seeding default placement coordinators, highlights, and brochures...');
    await prisma.placementItem.createMany({
      data: DEFAULT_PLACEMENT_ITEMS.map((item) => ({
        type: item.type,
        title: item.title,
        subtitle: item.subtitle,
        batch: item.batch,
        filePath: item.filePath,
        contactEmail: item.contactEmail,
        sortOrder: item.sortOrder,
        isVisible: true,
      })),
    });
  }

  if ((await prisma.news.count()) === 0) {
    await prisma.news.createMany({ data: getArchivedNewsSeeds() });
  }
  if ((await prisma.award.count()) === 0) {
    await prisma.award.createMany({ data: getArchivedAwardSeeds() });
  }
  if ((await prisma.event.count()) === 0) {
    await prisma.event.createMany({ data: getArchivedEventSeeds() });
  }
  if ((await prisma.associatedCentre.count()) === 0) {
    await prisma.associatedCentre.create({ data: DEFAULT_CONSULTING_CENTRE });
  }
  if ((await prisma.alumniAchievement.count()) === 0) {
    await prisma.alumniAchievement.create({ data: DEFAULT_ALUMNI_ACHIEVEMENT_SEED });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
