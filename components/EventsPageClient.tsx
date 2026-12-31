import { EventHistory } from './Department';
﻿import Hero from '@/components/Hero';
import HomeEvents, { type HomeEventItem } from '@/components/HomeEvents';

export default function EventsPageClient({ events, heroData }: {
  events: HomeEventItem[];
  heroData: { title: string; subtitle: string; image: string };
}) {
  return (
    <>
      <Hero title={heroData.title} badge="HOME > EVENTS" subtitle={heroData.subtitle} bgImage={heroData.image} />
      <HomeEvents events={events} directory />
      {events.length === 0 && <EventHistory />}
    </>
  );
}
