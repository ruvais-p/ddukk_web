import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Images,
  Mail,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import Hero from '@/components/Hero';
import FacultyCard from '@/components/FacultyCard';
import PhotoGallerySection from '@/components/PhotoGallerySection';
import { DEFAULT_CLUBS, getPublicClubBySlug, getPublicClubs } from '@/lib/clubs';
import type { FacultyMember } from '@/lib/data';
import { renderMarkdownText } from '@/lib/markdown';
import { sanitizeWebUrl } from '@/lib/url-security';

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const clubs = await getPublicClubs();
    const slugs = new Set([...DEFAULT_CLUBS.map((c) => c.slug), ...clubs.map((c) => c.slug)]);
    return Array.from(slugs).map((slug) => ({ slug }));
  } catch (error) {
    console.error('Failed to generate club routes:', error);
    return DEFAULT_CLUBS.map((c) => ({ slug: c.slug }));
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const club = await getPublicClubBySlug(slug);
  if (!club) {
    return { title: 'Club Not Found | DDUKK, CUSAT' };
  }
  return {
    title: `${club.name} | DDUKK, CUSAT`,
    description: club.tagline || `${club.name} at DDU Kaushal Kendra, CUSAT.`,
  };
}

export default async function ClubDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const club = await getPublicClubBySlug(slug);

  if (!club) {
    notFound();
  }

  const joinHref = club.joinLink ? sanitizeWebUrl(club.joinLink, true) : null;
  const heroImage = club.image || '/ddu/archive/gallery4.webp';

  return (
    <div className="pb-20">
      <Hero
        title={club.name}
        badge={`Home > Clubs > ${club.name}`}
        subtitle={club.tagline || undefined}
        bgImage={heroImage}
      />

      <div className="wrap py-10 sm:py-14 space-y-12">
        {/* Club Metadata Strip */}
        {(club.category || club.coordinatorName || club.coordinatorEmail || joinHref) && (
          <div className="flex flex-wrap items-center justify-between gap-6 pb-8 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-6 sm:gap-10">
              {club.category && (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Focus Area
                    </span>
                    <span className="text-base font-bold text-oxford">{club.category}</span>
                  </div>
                </div>
              )}

              {club.coordinatorName && (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Coordinator
                    </span>
                    <span className="text-base font-bold text-oxford">{club.coordinatorName}</span>
                  </div>
                </div>
              )}

              {club.coordinatorEmail && (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Contact
                    </span>
                    <a
                      href={`mailto:${club.coordinatorEmail}`}
                      className="text-base font-bold text-emerald-800 hover:underline"
                    >
                      {club.coordinatorEmail}
                    </a>
                  </div>
                </div>
              )}
            </div>

            {joinHref && (
              <a
                href={joinHref}
                target={joinHref.startsWith('http') ? '_blank' : undefined}
                rel={joinHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="action inline-flex items-center gap-2 px-5 py-2.5 bg-oxford text-white text-sm font-semibold hover:bg-emerald-900 transition-colors"
              >
                <span>Club Details / Join</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        )}

        {/* About the Club */}
        <section className="max-w-4xl space-y-4">
          <div className="eyebrow">Overview</div>
          <div className="text-slate-700 leading-relaxed">
            {renderMarkdownText(club.description, 'Club overview will be updated soon.')}
          </div>
        </section>

        {/* Faculty Advisors */}
        {club.faculties.length > 0 && (
          <section className="space-y-6 pt-8 border-t border-slate-200">
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6 text-oxford" />
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                Faculty Advisors
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 sm:gap-6">
              {club.faculties.map((fac) => {
                const person: FacultyMember = {
                  id: fac.id,
                  name: fac.name,
                  designation: fac.designation || 'Faculty Advisor',
                  qualification: fac.qualification || '',
                  email: fac.email,
                  phone: '',
                  room: fac.room || '',
                  researchFocus: [],
                  bio: '',
                  publicationsCount: 0,
                  citations: 0,
                  image: fac.documents?.image || '/faculty.png',
                  type: 'faculty',
                };

                return (
                  <Link key={fac.id} href={`/people/${fac.id}`} className="block h-full">
                    <FacultyCard person={person} compact />
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Photo Gallery Section */}
        <section className="pt-8 border-t border-slate-200">
          {club.images.length > 0 ? (
            <PhotoGallerySection
              title="Photo Gallery"
              itemTitle={club.name}
              images={club.images}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Images className="w-6 h-6 text-oxford" />
                <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                  Photo Gallery
                </h2>
              </div>
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
                <p className="text-sm font-medium text-slate-600">
                  No gallery photos have been uploaded for this club yet.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Back to All Clubs */}
        <div className="pt-8 border-t border-slate-200">
          <Link
            href="/clubs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-oxford text-oxford hover:text-white border border-slate-200 hover:border-oxford text-sm font-semibold shadow-xs transition-all duration-200 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>View All Clubs</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
