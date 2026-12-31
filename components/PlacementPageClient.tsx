/* eslint-disable @next/next/no-img-element */
'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, Briefcase, FileText, Mail, Users } from 'lucide-react';
import Hero from '@/components/Hero';
import PhotoGallerySection, { type PublicGalleryImage } from '@/components/PhotoGallerySection';
import Recruiters from '@/components/Recruiters';
import type { PlacementEntryItem, PlacementRecruiterItem } from '@/lib/placement-defaults';
import { sanitizeWebUrl } from '@/lib/url-security';

interface PlacementPageClientProps {
  heroData: {
    title: string;
    subtitle: string;
    image: string;
  };
  recruiters: PlacementRecruiterItem[];
  coordinators: PlacementEntryItem[];
  photos: PlacementEntryItem[];
  brochures: PlacementEntryItem[];
}

export default function PlacementPageClient({
  heroData,
  recruiters,
  coordinators,
  photos,
  brochures,
}: PlacementPageClientProps) {
  const batches = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    photos.forEach((item) => {
      const label = item.batch?.trim() || 'Campus Placements';
      if (!seen.has(label)) {
        seen.add(label);
        list.push(label);
      }
    });
    return list;
  }, [photos]);

  const [selectedBatch, setSelectedBatch] = useState<string>('all');

  const galleryImages = useMemo<PublicGalleryImage[]>(() => {
    const filtered =
      selectedBatch === 'all'
        ? photos
        : photos.filter((item) => (item.batch?.trim() || 'Campus Placements') === selectedBatch);

    return filtered.map((item) => ({
      id: item.id,
      imagePath: item.filePath,
      sortOrder: item.sortOrder,
      caption: item.batch ? `${item.title} (${item.batch})` : item.title,
    }));
  }, [photos, selectedBatch]);

  const contactCoordinator = useMemo(
    () => coordinators.find((c) => Boolean(c.contactEmail)) ?? coordinators[0] ?? null,
    [coordinators]
  );

  return (
    <div className="pb-24 relative bg-slate-50/50 font-sans">
      <Hero
        title={heroData.title}
        badge="HOME > PLACEMENT CELL"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 pt-12 space-y-16">
        {/* Placement Support & Contact Banner */}
        <section className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-dark bg-cyan-accent/10 px-3 py-1 rounded-full">
              <Briefcase className="w-3.5 h-3.5" />
              Career &amp; Campus Recruitment
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
              Placement Support
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              The Placement Cell at DDU Kaushal Kendra connects employers with vocational
              graduates throughout the academic year. Faculty and student coordinators assist
              with campus drives, pre-placement training, and internship-to-hire pathways.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            {contactCoordinator?.contactEmail && (
              <a
                href={`mailto:${contactCoordinator.contactEmail}`}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-oxford text-white font-semibold text-sm hover:bg-oxford/90 transition-colors shadow-xs"
              >
                <Mail className="w-4 h-4" />
                <span>{contactCoordinator.contactEmail}</span>
              </a>
            )}
            <a
              href="#recruiters"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-oxford font-semibold text-sm hover:bg-slate-100 transition-colors"
            >
              <span>Companies hiring from DDUKK</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </section>

        {/* Coordinators */}
        {coordinators.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6 text-oxford" />
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                Placement Coordinators
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {coordinators.map((person) => (
                <article
                  key={person.id}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                    <img
                      src={person.filePath}
                      alt={person.title}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="p-4 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif font-bold text-base text-oxford leading-snug">
                        {person.title}
                      </h3>
                      {person.subtitle && (
                        <p className="text-xs text-slate-600 mt-1 leading-snug">
                          {person.subtitle}
                        </p>
                      )}
                    </div>
                    {person.contactEmail && (
                      <a
                        href={`mailto:${person.contactEmail}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-dark hover:underline pt-2 break-all"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span>{person.contactEmail}</span>
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Placement Gallery by Batch */}
        {photos.length > 0 && (
          <section className="space-y-6">
            {batches.length > 1 && (
              <div className="flex justify-center">
                <div className="section-tabs flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => setSelectedBatch('all')}
                    className={`px-5 py-2.5 rounded-xl sm:rounded-2xl text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer ${
                      selectedBatch === 'all'
                        ? 'bg-cyan-accent text-white shadow-md'
                        : 'text-oxford hover:text-cyan-accent hover:bg-slate-50'
                    }`}
                  >
                    All Batches ({photos.length})
                  </button>
                  {batches.map((batch) => {
                    const count = photos.filter(
                      (p) => (p.batch?.trim() || 'Campus Placements') === batch
                    ).length;
                    return (
                      <button
                        key={batch}
                        type="button"
                        onClick={() => setSelectedBatch(batch)}
                        className={`px-5 py-2.5 rounded-xl sm:rounded-2xl text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer ${
                          selectedBatch === batch
                            ? 'bg-cyan-accent text-white shadow-md'
                            : 'text-oxford hover:text-cyan-accent hover:bg-slate-50'
                        }`}
                      >
                        {batch} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <PhotoGallerySection
              title={
                selectedBatch === 'all'
                  ? 'Placement Highlights'
                  : `Placements · ${selectedBatch}`
              }
              itemTitle="Placement Highlights"
              images={galleryImages}
            />
          </section>
        )}

        {/* Past & Current Placement Brochures */}
        {brochures.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-oxford" />
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                Placement Brochures
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {brochures.map((doc) => {
                const href = sanitizeWebUrl(doc.filePath, true) || doc.filePath;
                return (
                  <a
                    key={doc.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-5 rounded-2xl bg-white border border-slate-200 hover:border-oxford/40 shadow-xs hover:shadow-md transition-all flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-oxford/10 text-oxford flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif font-bold text-base text-oxford group-hover:text-cyan-dark transition-colors">
                          {doc.title}
                        </h3>
                        {doc.subtitle && (
                          <p className="text-xs text-slate-500 mt-1">{doc.subtitle}</p>
                        )}
                        <span className="inline-block text-xs font-semibold text-cyan-dark mt-2">
                          View PDF Brochure
                        </span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-oxford shrink-0" />
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Recruiting Partners */}
      <div className="pt-8">
        <Recruiters recruiters={recruiters} />
      </div>
    </div>
  );
}
