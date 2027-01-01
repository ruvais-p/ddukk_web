import PlacementPageClient from '@/components/PlacementPageClient';
import { getPageHero } from '@/lib/page-hero';
import { getPublicPlacementData } from '@/lib/placement';

export const revalidate = 300;

export const metadata = {
  title: 'Placement Cell',
  description:
    'Placement coordinators, recruiting partners, batch placement highlights, and placement brochures at DDU Kaushal Kendra, CUSAT.',
};

export default async function PlacementPage() {
  const [heroData, { recruiters, coordinators, photos, brochures }] = await Promise.all([
    getPageHero('placement'),
    getPublicPlacementData(),
  ]);

  return (
    <PlacementPageClient
      heroData={heroData}
      recruiters={recruiters}
      coordinators={coordinators}
      photos={photos}
      brochures={brochures}
    />
  );
}
