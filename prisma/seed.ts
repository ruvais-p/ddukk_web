import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DEFAULT_CLUBS } from '../lib/clubs';
import { about as defaultAboutContent, programmes as defaultProgrammes } from '../lib/ddu-content';
import { DEFAULT_GALLERY_ALBUMS } from '../lib/gallery';
import { DEFAULT_PLACEMENT_ITEMS, DEFAULT_RECRUITERS } from '../lib/placement-defaults';
import {
  DEFAULT_ALUMNI_ACHIEVEMENT_SEED,
  DEFAULT_CONSULTING_CENTRE,
  DEFAULT_FACULTY_SEEDS,
  getArchivedAwardSeeds,
  getArchivedEventSeeds,
  getArchivedNewsSeeds,
} from '../lib/archive-seed-data';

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

  // General settings
  if ((await prisma.generalSettings.count()) === 0) {
    await prisma.generalSettings.create({
      data: {
        id: 'general',
        departmentEmail: 'kaushalkendra@cusat.ac.in',
        hodEmail: 'drsan@cusat.ac.in',
      },
    });
    console.log('[SEED] General settings seeded.');
  }

  // About Us
  if ((await prisma.aboutUs.count()) === 0) {
    await prisma.aboutUs.create({
      data: {
        content: defaultAboutContent,
        image: '/ddu/entrance.png',
      },
    });
    console.log('[SEED] About Us content seeded.');
  }

  // Programmes & curriculum schemes
  if ((await prisma.course.count()) === 0) {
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
              pdfUrl: scheme.pdfUrl || '/ddu/syllabus-bvoc.pdf',
              sortOrder: scheme.sortOrder ?? idx + 1,
            })),
          },
        },
      });
    }
    console.log('[SEED] Courses and curriculum schemes seeded.');
  }

  // Faculty & their documents, descriptions, profiles, and publications
  if ((await prisma.faculty.count()) === 0) {
    for (const f of DEFAULT_FACULTY_SEEDS) {
      const randomPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
      await prisma.faculty.create({
        data: {
          name: f.name,
          email: f.email,
          password: randomPassword,
          designation: f.designation,
          department: f.department,
          qualification: f.qualification,
          room: f.room,
          bio: f.bio,
          isActive: true,
          mustChangePassword: true,
          sortOrder: f.sortOrder,
          documents: {
            create: {
              image: f.image,
              cv: f.cv,
            },
          },
          descriptionRecord: {
            create: {
              description: f.description,
            },
          },
          ...(f.profiles
            ? {
                profile: {
                  create: {
                    profiles: f.profiles as object,
                  },
                },
              }
            : {}),
          ...(f.publications.length > 0
            ? {
                publications: {
                  create: f.publications.map((pub) => ({
                    title: pub.title,
                    journal: pub.journal,
                    authors: pub.authors,
                    publicationDate: new Date(pub.publicationDate),
                    category: 'Journal Article',
                  })),
                },
              }
            : {}),
        },
      });
    }
    console.log(`[SEED] Seeded ${DEFAULT_FACULTY_SEEDS.length} DDUKK faculty members.`);
  }

  // Facilities
  if ((await prisma.facility.count()) === 0) {
    const firstFaculty = await prisma.faculty.findFirst({ orderBy: { sortOrder: 'asc' } });
    const facilitiesData = [
      {
        id: 'fac1',
        name: 'CUSAT University Library Access',
        image: '/ddu/facilities/library.webp',
        sortOrder: 1,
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
        sortOrder: 2,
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
        sortOrder: 3,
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
        sortOrder: 4,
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
          faculties: firstFaculty ? { connect: [{ id: firstFaculty.id }] } : undefined,
        },
      });
    }
    console.log('[SEED] Facilities seeded.');
  }

  // Associated Centre (Consulting)
  if ((await prisma.associatedCentre.count()) === 0) {
    await prisma.associatedCentre.create({ data: DEFAULT_CONSULTING_CENTRE });
    console.log('[SEED] Consulting centre seeded.');
  }

  // Student Clubs
  if ((await prisma.club.count()) === 0) {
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
    console.log('[SEED] Clubs seeded.');
  }

  // Campus Photo Gallery (2 tables)
  if ((await prisma.galleryAlbum.count()) === 0) {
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
    console.log('[SEED] Photo gallery seeded.');
  }

  // Placement Cell & Recruiters (2 tables)
  if ((await prisma.placementRecruiter.count()) === 0) {
    await prisma.placementRecruiter.createMany({
      data: DEFAULT_RECRUITERS.map((r) => ({
        name: r.name,
        logoPath: r.logoPath,
        websiteUrl: r.websiteUrl,
        sortOrder: r.sortOrder,
        isVisible: true,
      })),
    });
    console.log('[SEED] Placement recruiters seeded.');
  }

  if ((await prisma.placementItem.count()) === 0) {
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
    console.log('[SEED] Placement coordinators, photos, and brochures seeded.');
  }

  // Archived News, Awards, Events, and Alumni Spotlight
  if ((await prisma.news.count()) === 0) {
    await prisma.news.createMany({ data: getArchivedNewsSeeds() });
    console.log('[SEED] Archived news seeded.');
  }

  if ((await prisma.award.count()) === 0) {
    await prisma.award.createMany({ data: getArchivedAwardSeeds() });
    console.log('[SEED] Archived awards seeded.');
  }

  if ((await prisma.event.count()) === 0) {
    await prisma.event.createMany({ data: getArchivedEventSeeds() });
    console.log('[SEED] Archived events seeded.');
  }

  if ((await prisma.alumniAchievement.count()) === 0) {
    await prisma.alumniAchievement.create({ data: DEFAULT_ALUMNI_ACHIEVEMENT_SEED });
    console.log('[SEED] Alumni achievement spotlight seeded.');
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
