import { Collection, DepartmentPage } from '@/components/Department';
import media from '@/lib/department-archive.json';
import { getPageHero } from '@/lib/page-hero';
import { prisma } from '@/lib/public-prisma';
import { sanitizeWebUrl } from '@/lib/url-security';

export const revalidate = 300;

export const metadata = { title: 'Student and alumni achievements | DDUKK, CUSAT' };

export default async function AchievementsPage() {
  const [awards, alumniSpotlight, heroData] = await Promise.all([
    prisma.award
      .findMany({
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      })
      .catch(() => []),
    prisma.alumniAchievement
      .findFirst({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      })
      .catch(() => null),
    getPageHero('achievements'),
  ]);

  const items =
    awards.length > 0
      ? awards.slice(alumniSpotlight ? 1 : 0).map((item) => ({
          image: item.image || '/ddu/archive/awards0.webp',
          title: item.title,
          date: item.date
            ? new Date(item.date).toLocaleDateString('en-US', {
                month: 'short',
                year: 'numeric',
              })
            : '',
          href: (item.link && sanitizeWebUrl(item.link, true)) || '',
        }))
      : media.awards.slice(1);

  return (
    <DepartmentPage title={heroData.title} subtitle={heroData.subtitle} image={heroData.image}>
      <section>
        <h2>Alumni spotlight</h2>
        <p>
          {alumniSpotlight
            ? `${alumniSpotlight.recipient} — ${alumniSpotlight.desc}`
            : 'Devaki R Menon works with micro, small and medium enterprises on management challenges.'}
        </p>
      </section>
      <Collection title="Student achievements" items={items} />
    </DepartmentPage>
  );
}
