import { CampusLife } from '@/components/Department';
import DirectorMessage from '@/components/DirectorMessage';
import DduHero from '@/components/DduHero';
import DduProgrammes from '@/components/DduProgrammes';
import Recruiters from '@/components/Recruiters';
import { about } from '@/lib/ddu-content';
import Image from 'next/image';
import Hero, { type Slide } from '@/components/Hero';
import NotificationsTicker, { type NotificationItem } from '@/components/NotificationsTicker';
import HomeEvents, { type HomeEventItem } from '@/components/HomeEvents';
import { prisma } from '@/lib/public-prisma';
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

export default async function HomePage() {
  const [heroSlides, notifications, homeEvents, aboutData] = await Promise.all([
    getHomeHeroSlides(),
    getHomeNotifications(),
    getHomeEvents(),
    getHomeAboutData(),
  ]);

  return (
    <div className="home">
      <DduHero />
      <DirectorMessage />
      <NotificationsTicker notifications={notifications} />
      {heroSlides.length > 0 && <Hero slides={heroSlides} />}
      <section className="wrap home-block intro" id="about" aria-labelledby="about-heading">
        <div className="intro-image">
          <div className="campus-photo">
            <Image src="/ddu/entrance.png" alt="Entrance to DDU Kaushal Kendra at CUSAT" fill sizes="(max-width:800px) 100vw, 45vw" />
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
      <Recruiters />
      <CampusLife />
    </div>
  );
}
