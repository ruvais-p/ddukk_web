import { CampusLife, type CampusClubCard, type CampusNewsItem } from '@/components/Department';
import DirectorMessage from '@/components/DirectorMessage';
import DduHero from '@/components/DduHero';
import DduProgrammes from '@/components/DduProgrammes';
import Recruiters from '@/components/Recruiters';
import { about } from '@/lib/ddu-content';
import Image from 'next/image';
import type { Slide } from '@/components/Hero';
import NotificationsTicker, { type NotificationItem } from '@/components/NotificationsTicker';
import HomeEvents, { type HomeEventItem } from '@/components/HomeEvents';
import { prisma } from '@/lib/public-prisma';
import { getPublicRecruiters } from '@/lib/placement';
import { sanitizeWebUrl } from '@/lib/url-security';
import { renderMarkdownText } from '@/lib/markdown';

export const revalidate = 300;

async function getHomeHeroSlides(): Promise<Slide[]> {
  try {
    const slides = await prisma.hero.findMany({
      where: { is_visible: true },
      select: { id: true, title: true, description: true, image: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });

    return slides.map((slide) => ({
      id: String(slide.id),
      title: [slide.title],
      subtitle: slide.description,
      image: slide.image,
    }));
  } catch (error) {
    console.error('Failed to fetch home page hero slides:', error);
    return [];
  }
}

async function getHomeNotifications(): Promise<NotificationItem[]> {
  try {
    const notifications = await prisma.notification.findMany({
      where: { isActive: true },
      select: { id: true, title: true, category: true, link: true, pdfUrl: true, date: true },
      orderBy: { date: 'desc' },
    });

    return notifications.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      link: item.pdfUrl || sanitizeWebUrl(item.link) || '#',
      date: item.date.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    }));
  } catch (error) {
    console.error('Failed to fetch home page notifications:', error);
    return [];
  }
}

async function getHomeEvents(): Promise<HomeEventItem[]> {
  try {
    const events = await prisma.event.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        image: true,
        startDate: true,
        endDate: true,
        venue: true,
        apply_link: true,
      },
      orderBy: { startDate: 'desc' },
      take: 3,
    });

    return events.map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      image: event.image,
      startDate: event.startDate.toISOString(),
      endDate: event.endDate?.toISOString() ?? null,
      date: event.startDate.toISOString(),
      venue: event.venue,
      apply_link: event.apply_link,
    }));
  } catch (error) {
    console.error('Failed to fetch home page events from the database:', error);
    return [];
  }
}

const DEFAULT_ABOUT_CONTENT = about;

async function getHomeAboutData(): Promise<{ content: string; image: string | null }> {
  try {
    const record = await prisma.aboutUs.findFirst({
      select: { content: true, image: true },
      orderBy: { id: 'asc' },
    });

    if (record && record.content && record.content.trim().length > 0) {
      return {
        content: record.content,
        image: record.image || null,
      };
    }
  } catch (error) {
    console.error('Failed to fetch About Us data for home page:', error);
  }

  return {
    content: DEFAULT_ABOUT_CONTENT,
    image: '/ddu/hall.webp',
  };
}

async function getHomeExtras(): Promise<{
  latestNews: CampusNewsItem[];
  clubs: CampusClubCard[];
  latestAwardImage: string | null;
  director: { name: string; designation: string | null; image: string | null } | null;
}> {
  try {
    const [newsRows, clubRows, awardRow, directorRow] = await Promise.all([
      prisma.news.findMany({
        select: { title: true, date: true, image: true, link: true },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 3,
      }),
      prisma.club.findMany({
        where: { isActive: true },
        select: { slug: true, name: true, tagline: true, category: true, image: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        take: 2,
      }),
      prisma.award.findFirst({
        select: { image: true },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.faculty.findFirst({
        where: { isActive: true, designation: { contains: 'Director', mode: 'insensitive' } },
        select: {
          name: true,
          designation: true,
          documents: { select: { image: true } },
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    return {
      latestNews: newsRows.map((item) => ({
        title: item.title,
        image: item.image || '/ddu/hall.webp',
        date: new Date(item.date).toLocaleDateString('en-US', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        href: sanitizeWebUrl(item.link, true) || '/news',
      })),
      clubs: clubRows.map((club) => ({
        href: `/clubs/${club.slug}`,
        name: club.name,
        label: club.tagline || club.category || 'Student Club',
        image: club.image || '/ddu/archive/gallery4.webp',
      })),
      latestAwardImage: awardRow?.image || null,
      director: directorRow
        ? {
            name: directorRow.name,
            designation: directorRow.designation,
            image: directorRow.documents?.image || null,
          }
        : null,
    };
  } catch (error) {
    console.error('Failed to fetch homepage campus life & director data:', error);
    return { latestNews: [], clubs: [], latestAwardImage: null, director: null };
  }
}

export default async function HomePage() {
  const [heroSlides, notifications, homeEvents, aboutData, recruiters, extras] = await Promise.all([
    getHomeHeroSlides(),
    getHomeNotifications(),
    getHomeEvents(),
    getHomeAboutData(),
    getPublicRecruiters(),
    getHomeExtras(),
  ]);

  const aboutImageSrc = aboutData.image || '/ddu/entrance.png';

  return (
    <div className="home">
      <DduHero heroSlides={heroSlides} />
      <DirectorMessage director={extras.director} />
      <NotificationsTicker notifications={notifications} />
      <section className="wrap home-block intro" id="about" aria-labelledby="about-heading">
        <div className="intro-image">
          <div className="campus-photo">
            <Image
              src={aboutImageSrc}
              alt="Entrance to DDU Kaushal Kendra at CUSAT"
              fill
              unoptimized={aboutImageSrc.startsWith('/uploads/')}
              sizes="(max-width:800px) 100vw, 45vw"
            />
          </div>
        </div>
        <div>
          <div className="eyebrow">About the department</div>
          <h2 id="about-heading">DDUKK at <em>CUSAT</em></h2>
          {renderMarkdownText(aboutData.content, null, { paragraphClassName: '', inlineOptions: { showExternalIcon: false } })}
        </div>
      </section>

      <DduProgrammes />

      <HomeEvents events={homeEvents} />
      <Recruiters recruiters={recruiters} />
      <CampusLife
        latestNews={extras.latestNews}
        clubs={extras.clubs}
        latestAwardImage={extras.latestAwardImage}
      />
    </div>
  );
}
