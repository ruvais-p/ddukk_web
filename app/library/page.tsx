import Hero from '@/components/Hero';
import { getPageHero } from '@/lib/page-hero';

export const metadata = {
  title: 'Library | DDU Kaushal Kendra, CUSAT',
  description: 'Explore library resources, reference collections, and digital access portals at the DDU Kaushal Kendra, CUSAT.',
};

export const revalidate = 300;

export default async function LibraryPage() {
  const heroData = await getPageHero('library');

  return (
    <div className="pb-24 relative bg-surface-canvas text-oxford min-h-screen">
      
      {/* Hero Header matching main homepage design */}
      <Hero
        title={heroData.title}
        badge="HOME > LIBRARY"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      {/* Main Content Area */}
      <section className="max-w-6xl mx-auto px-6 sm:px-12 lg:px-20 py-16">
        <div className="max-w-4xl space-y-8 text-left">
          {/* Color Accent line */}
          <div className="w-16 h-1 bg-cyan-accent rounded-full" />
          
          <h2 className="text-4xl">CUSAT University Library</h2>
          <p>Find books, journals and digital resources for your coursework and research through the university library.</p>
          <a className="more" href="https://library.cusat.ac.in/">Visit the library ↗</a>
        </div>
      </section>

    </div>
  );
}
