'use client';

import { useEffect, useMemo, useState } from 'react';
import { Images } from 'lucide-react';
import Hero from '@/components/Hero';
import PhotoGallerySection from '@/components/PhotoGallerySection';
import type { PublicGalleryAlbum } from '@/lib/gallery';

interface GalleryPageClientProps {
  albums: PublicGalleryAlbum[];
  heroData: {
    title: string;
    subtitle: string;
    image: string;
  };
}

export default function GalleryPageClient({ albums, heroData }: GalleryPageClientProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all');

  useEffect(() => {
    const syncFromHash = () => {
      const hashSlug = window.location.hash.replace(/^#/, '').trim();
      if (hashSlug && albums.some((a) => a.slug === hashSlug)) {
        setSelectedSlug(hashSlug);
      } else if (!hashSlug) {
        setSelectedSlug('all');
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [albums]);

  const totalPhotos = useMemo(
    () => albums.reduce((sum, album) => sum + album.images.length, 0),
    [albums]
  );

  const activeAlbum = useMemo(
    () => albums.find((album) => album.slug === selectedSlug) ?? null,
    [albums, selectedSlug]
  );

  const visibleImages = useMemo(() => {
    if (activeAlbum) return activeAlbum.images;
    return albums.flatMap((album) => album.images);
  }, [activeAlbum, albums]);

  const handleSelectAlbum = (slug: string) => {
    setSelectedSlug(slug);
    if (typeof window !== 'undefined') {
      const nextUrl = slug === 'all' ? window.location.pathname : `#${slug}`;
      window.history.replaceState(null, '', nextUrl);
    }
  };

  return (
    <div className="pb-24 relative bg-slate-50/50 font-sans">
      <Hero
        title={heroData.title}
        badge="HOME > CAMPUS GALLERY"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      {albums.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-center pt-6">
          <div className="section-tabs flex-wrap justify-center">
            <button
              type="button"
              onClick={() => handleSelectAlbum('all')}
              className={`px-5 sm:px-6 py-2.5 rounded-xl sm:rounded-2xl text-sm sm:text-base font-bold tracking-wide transition-all duration-300 cursor-pointer ${
                selectedSlug === 'all'
                  ? 'bg-cyan-accent text-white shadow-md'
                  : 'text-oxford hover:text-cyan-accent hover:bg-slate-50'
              }`}
            >
              All Photos ({totalPhotos})
            </button>
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => handleSelectAlbum(album.slug)}
                className={`px-5 sm:px-6 py-2.5 rounded-xl sm:rounded-2xl text-sm sm:text-base font-bold tracking-wide transition-all duration-300 cursor-pointer ${
                  selectedSlug === album.slug
                    ? 'bg-cyan-accent text-white shadow-md'
                    : 'text-oxford hover:text-cyan-accent hover:bg-slate-50'
                }`}
              >
                {album.name} ({album.images.length})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 pt-12">
        {visibleImages.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
              <Images className="w-7 h-7" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-oxford">
              Gallery Photos Coming Soon
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              No photographs are currently published in the campus gallery.
            </p>
          </div>
        ) : (
          <div className="space-y-6 animate-fadeIn">
            {activeAlbum?.description && (
              <div className="pb-4 border-b border-slate-200">
                <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
                  {activeAlbum.description}
                </p>
              </div>
            )}
            <PhotoGallerySection
              title={activeAlbum ? activeAlbum.name : 'Life at DDUKK'}
              itemTitle={activeAlbum ? activeAlbum.name : 'Campus Gallery'}
              images={visibleImages}
            />
          </div>
        )}
      </div>
    </div>
  );
}
