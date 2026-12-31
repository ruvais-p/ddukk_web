import { prisma } from '@/lib/public-prisma';
import { DEFAULT_PAGE_HEROES, type PageHeroConfig } from '@/lib/page-hero-defaults';

export { DEFAULT_PAGE_HEROES, type PageHeroConfig };

export async function getPageHero(pageKey: string): Promise<{
  title: string;
  subtitle: string;
  image: string;
}> {
  const defaults = DEFAULT_PAGE_HEROES[pageKey] || {
    pageKey,
    pageName: pageKey,
    title: pageKey.toUpperCase(),
    subtitle: '',
    image: '/campus.jpg',
  };

  try {
    const pageHero = prisma.pageHero;

    // A server process started before `prisma generate` may briefly retain an
    // older client during hot reload. Defaults keep public pages available.
    if (!pageHero) {
      return {
        title: defaults.title,
        subtitle: defaults.subtitle,
        image: defaults.image,
      };
    }

    const record = await pageHero.findUnique({
      where: { pageKey },
      select: { title: true, subtitle: true, image: true },
    });

    if (record) {
      return {
        title: record.title || defaults.title,
        subtitle: record.subtitle !== null && record.subtitle !== undefined ? record.subtitle : defaults.subtitle,
        image: record.image || defaults.image,
      };
    }
  } catch (error) {
    console.error(`Failed to fetch page hero for "${pageKey}":`, error);
  }

  return {
    title: defaults.title,
    subtitle: defaults.subtitle,
    image: defaults.image,
  };
}
