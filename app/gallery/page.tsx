import GalleryPageClient from '@/components/GalleryPageClient';
import { getPublicGalleryAlbums } from '@/lib/gallery';
import { getPageHero } from '@/lib/page-hero';

export const revalidate = 300;

export const metadata = {
  title: 'Campus Gallery',
  description:
    'Explore photographs from workshops, laboratories, student events, and campus life at DDU Kaushal Kendra, CUSAT.',
};

export default async function GalleryPage() {
  const [heroData, albums] = await Promise.all([
    getPageHero('gallery'),
    getPublicGalleryAlbums(),
  ]);

  return <GalleryPageClient albums={albums} heroData={heroData} />;
}
