import media from '@/lib/department-archive.json';
import { prisma } from '@/lib/public-prisma';
import type { PublicGalleryImage } from '@/components/PhotoGallerySection';
import { slugifyClubName } from '@/lib/club-utils';

export { slugifyClubName };

export interface PublicClubFaculty {
  id: string;
  name: string;
  email: string;
  designation: string | null;
  qualification: string | null;
  room: string | null;
  documents: { image: string | null } | null;
}

export interface PublicClub {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  category: string | null;
  description: string;
  image: string | null;
  coordinatorName: string | null;
  coordinatorEmail: string | null;
  joinLink: string | null;
  sortOrder: number;
  faculties: PublicClubFaculty[];
  images: PublicGalleryImage[];
}

const kaushalStories: PublicGalleryImage[] = media['eventsstartup-stories'].map((item, idx) => ({
  id: idx + 1,
  imagePath: item.image,
  sortOrder: idx + 1,
  caption: [item.title, item.date].filter(Boolean).join(' · ') || null,
}));

const nssGallery: PublicGalleryImage[] = media.service.map((item, idx) => ({
  id: 100 + idx + 1,
  imagePath: item.image,
  sortOrder: idx + 1,
  caption: [item.title, item.date].filter(Boolean).join(' · ') || null,
}));

export const DEFAULT_CLUBS: PublicClub[] = [
  {
    id: 'kaushal-ideate',
    slug: 'kaushal-ideate',
    name: 'Kaushal Ideate',
    tagline: 'Entrepreneurship Development Club',
    category: 'Entrepreneurship & Innovation',
    description: `Kaushal Ideate brings students, alumni and staff together to test ideas for businesses and social enterprises. Students can pitch to business leaders, meet founders and find collaborators before they graduate.

The club connects aspiring founders with university mentors, entrepreneurs in residence at CITTIC, incubator managers and the Kerala Startup Mission network.

### Signature Programmes
- **Startup Stories Series**: Interactive sessions with founders and industry leaders sharing first-hand lessons on building ventures.
- **Entrepreneurship Bootcamps**: Hands-on ideation, business modelling, and pitch workshops with practitioners.
- **Incubation Mentoring**: Guidance for student teams transitioning prototypes into viable startups.`,
    image: '/ddu/archive/gallery4.webp',
    coordinatorName: 'DDUKK Entrepreneurship Cell',
    coordinatorEmail: 'kaushalkendra@cusat.ac.in',
    joinLink: 'https://kaushalkendra.cusat.ac.in/kaushalideate.html',
    sortOrder: 1,
    faculties: [],
    images: kaushalStories,
  },
  {
    id: 'nss-unit-11',
    slug: 'nss-unit-11',
    name: 'National Service Scheme · Unit 11',
    tagline: 'Community Service & Outreach',
    category: 'Community Service',
    description: `Unit 11 began in 2022 with 109 B.Voc. and M.Voc. volunteers and programme officer Sukrutha A.K. Its first project was a two-day clean-up around the CIRM building on 30 and 31 March.

### Key Milestones & Activities
- **May 2022**: Ambily Rajesh represented the unit at the National Integration Camp in Peerumedu.
- **3–9 June 2022**: Volunteers planted saplings, distributed handmade paper bags and started a vegetable garden at the department.
- **International Day of Yoga**: Dr. Rani Mathews led a discussion on mental health during the pandemic, followed by a yoga session.
- **17 September 2022**: Thirteen volunteers joined a coastal clean-up organised by the Forest Department’s Social Forestry Division in Ernakulam.`,
    image: '/ddu/archive/service3.webp',
    coordinatorName: 'Sukrutha A.K. (Programme Officer)',
    coordinatorEmail: 'kaushalkendra@cusat.ac.in',
    joinLink: null,
    sortOrder: 2,
    faculties: [],
    images: nssGallery,
  },
];

const clubSelect = {
  id: true,
  slug: true,
  name: true,
  tagline: true,
  category: true,
  description: true,
  image: true,
  coordinatorName: true,
  coordinatorEmail: true,
  joinLink: true,
  sortOrder: true,
  faculties: {
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      email: true,
      designation: true,
      qualification: true,
      room: true,
      documents: { select: { image: true } },
    },
  },
  images: {
    orderBy: { sortOrder: 'asc' as const },
    select: {
      id: true,
      imagePath: true,
      sortOrder: true,
      caption: true,
    },
  },
};

export async function getPublicClubs(): Promise<PublicClub[]> {
  try {
    if (!prisma.club) {
      return DEFAULT_CLUBS;
    }

    const records = await prisma.club.findMany({
      where: { isActive: true },
      select: clubSelect,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    if (records.length > 0) {
      return records;
    }
  } catch (error) {
    console.error('Failed to fetch clubs from database:', error);
  }

  return DEFAULT_CLUBS;
}

export async function getPublicClubBySlug(slugOrId: string): Promise<PublicClub | null> {
  try {
    if (!prisma.club) {
      return DEFAULT_CLUBS.find((club) => club.slug === slugOrId || club.id === slugOrId) ?? null;
    }

    const record = await prisma.club.findFirst({
      where: {
        isActive: true,
        OR: [{ slug: slugOrId }, { id: slugOrId }],
      },
      select: clubSelect,
    });

    if (record) {
      return record;
    }

    const anyClub = await prisma.club.findFirst({ select: { id: true } });
    if (anyClub) {
      return null;
    }
  } catch (error) {
    console.error(`Failed to fetch club "${slugOrId}" from database:`, error);
  }

  return DEFAULT_CLUBS.find((club) => club.slug === slugOrId || club.id === slugOrId) ?? null;
}
