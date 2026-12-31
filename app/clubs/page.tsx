import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Images, Sparkles } from 'lucide-react';
import Hero from '@/components/Hero';
import { getPageHero } from '@/lib/page-hero';
import { getPublicClubs } from '@/lib/clubs';

export const revalidate = 300;

export const metadata = {
  title: 'Student Clubs | DDUKK, CUSAT',
  description:
    'Explore student clubs, entrepreneurship initiatives, and community service societies at DDU Kaushal Kendra, CUSAT.',
};

function excerpt(markdown: string): string {
  const plain = markdown
    .replace(/^#+\s+.*$/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

  return plain.length > 155 ? `${plain.slice(0, 152)}...` : plain;
}

export default async function ClubsPage() {
  const [clubs, heroData] = await Promise.all([getPublicClubs(), getPageHero('clubs')]);

  return (
    <div className="pb-20">
      <Hero
        title={heroData.title}
        badge="Home > Clubs"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      <section className="wrap py-12 sm:py-16 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="eyebrow">Campus life</div>
            <h2 className="text-3xl sm:text-4xl font-bold text-oxford">
              Clubs &amp; <em>Societies</em>
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 max-w-md">
            Select any club to view its activities, coordinators, and photo gallery.
          </p>
        </div>

        {clubs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-base font-semibold text-slate-800">No clubs published yet</p>
            <p className="text-sm text-slate-500">
              Clubs added from the department dashboard will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="ddu-cards">
            {clubs.map((club) => (
              <Link
                key={club.id}
                href={`/clubs/${club.slug}`}
                className="group flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[1.48] w-full overflow-hidden rounded-[15px] mb-6 bg-slate-900">
                    <Image
                      src={club.image || '/ddu/archive/gallery4.webp'}
                      alt={club.name}
                      fill
                      sizes="(max-width: 760px) 92vw, 30vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <small className="text-emerald-800">
                      {club.tagline || club.category || 'Student Club'}
                    </small>
                    {club.images.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                        <Images className="w-3.5 h-3.5" />
                        {club.images.length}
                      </span>
                    )}
                  </div>
                  <h3>{club.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700 line-clamp-3">
                    {excerpt(club.description)}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900">
                  <span>Explore club</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
