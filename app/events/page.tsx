import EventsPageClient from '@/components/EventsPageClient';
import { prisma } from '@/lib/public-prisma';
import { getPageHero } from '@/lib/page-hero';

export const revalidate = 300;

export default async function EventsPage() {
  const [records, heroData] = await Promise.all([
    prisma.event.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        image: true,
        startDate: true,
        endDate: true,
        venue: true,
        brochure: true,
      },
      orderBy: { startDate: 'desc' },
    }).catch((error) => {
      console.error('Failed to fetch public events:', error);
      return [];
    }),
    getPageHero('events'),
  ]);

  const events = records.map(item => ({
    ...item,
    startDate: item.startDate.toISOString(),
    endDate: item.endDate?.toISOString(),
  }));

  return <EventsPageClient events={events} heroData={heroData} />;
}
