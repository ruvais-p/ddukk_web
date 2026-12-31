'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { paintPhoto } from './paintPhoto';
import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './DduHero.module.css';

const departmentUrl = 'https://kaushalkendra.cusat.ac.in/index.html#.';
const socials = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/ddukkcusat/',
    path: 'M14 23V13h3.4l.5-4H14V6.5C14 5.3 14.4 4.5 16 4.5h2V1.1C17.5 1 16.4 1 15.1 1 12 1 10 2.9 10 6.2V9H6.5v4H10v10Z',
  },
  {
    name: 'Twitter',
    href: departmentUrl,
    path: 'M23.95 4.57a10 10 0 0 1-2.83.78 4.93 4.93 0 0 0 2.16-2.72 9.86 9.86 0 0 1-3.13 1.2A4.92 4.92 0 0 0 11.76 8.32 13.96 13.96 0 0 1 1.62 3.18a4.92 4.92 0 0 0 1.52 6.57 4.9 4.9 0 0 1-2.23-.62 4.93 4.93 0 0 0 3.95 4.89 4.94 4.94 0 0 1-2.22.08 4.93 4.93 0 0 0 4.6 3.42A9.88 9.88 0 0 1 0 19.56 13.94 13.94 0 0 0 21.46 7.14a10 10 0 0 0 2.49-2.57Z',
  },
  {
    name: 'Google',
    href: departmentUrl,
    path: 'M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94C17.4 17 15.25 18.7 12 18.7a6.7 6.7 0 1 1 0-13.4c1.8 0 3.28.66 4.4 1.72l3.26-3.18A11 11 0 1 0 12 23c6.42 0 10.6-4.51 10.6-10.75Z',
  },
];

const defaultSlides: ReadonlyArray<{ src: string; alt: string }> = [
  { src: '/ddu/hero/2.jpg', alt: 'Guests standing together at the DDUKK decennial celebrations' },
  { src: '/ddu/hero/3.jpg', alt: 'A speaker addressing the audience from the lectern' },
  { src: '/ddu/hero/4.jpg', alt: 'An award presentation on stage at DDUKK' },
  { src: '/ddu/hero/5.jpg', alt: 'Guests displaying copies of the anniversary publication' },
  { src: '/ddu/hero/6.jpg', alt: 'Presentation of a framed tenth anniversary memento' },
  { src: '/ddu/hero/7.jpg', alt: 'Guests lighting the ceremonial lamp' },
  { src: '/ddu/hero/8.jpg', alt: 'An award recipient with the guests on stage' },
  { src: '/ddu/hero/9.jpg', alt: 'Students and guests posing together after a presentation' },
];

export interface DduHeroSlide {
  id: string;
  image: string;
  title?: string[];
  subtitle?: string;
}

export default function DduHero({ heroSlides }: { heroSlides?: DduHeroSlide[] }) {
  const slides = useMemo(
    () =>
      heroSlides && heroSlides.length > 0
        ? heroSlides.map((s) => ({
            src: s.image,
            alt: [...(s.title || []), s.subtitle].filter(Boolean).join(' — ') || 'DDU Kaushal Kendra, CUSAT',
          }))
        : defaultSlides,
    [heroSlides]
  );
  const hero = useRef<HTMLElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLImageElement | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const count = slides.length;
  const move = (direction: number) => setIndex(i => (i + direction + count) % count);

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen = false;
    const update = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= .35;
      update();
    }, { threshold: .35 });
    observer.observe(hero.current!);
    const syncMotion = () => setPaused(motion.matches);
    syncMotion();
    motion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      motion.removeEventListener('change', syncMotion);
    };
  }, []);

  useEffect(() => {
    const canvas = surface.current!;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return;
    const resize = () => {
      if (!frame.current || !canvas.clientWidth || !canvas.clientHeight) return;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      paintPhoto(context, frame.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = surface.current!;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return;
    let cancelled = false;
    let request = 0;
    const currentSlide = slides[index] ?? slides[0];
    const src = currentSlide.src;
    if (index === shown && frame.current?.src.endsWith(src)) {
      paintPhoto(context, frame.current);
      return;
    }
    const next = new Image();
    next.src = src;
    next.decode().then(() => {
      if (cancelled) return;
      const prior = frame.current;
      const animate = prior && prior.src !== next.src && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      let start: number | undefined;
      function draw(now: number) {
        if (cancelled || !context) return;
        if (!canvas.clientWidth || !canvas.clientHeight) {
          request = requestAnimationFrame(draw);
          return;
        }
        if (!prior) {
          const scale = Math.min(devicePixelRatio, 2);
          canvas.width = Math.round(canvas.clientWidth * scale);
          canvas.height = Math.round(canvas.clientHeight * scale);
        }
        start ??= now;
        const progress = animate ? Math.min(1, (now - start) / 750) : 1;
        // Composite both photographs in one paint; the page never participates in the blend.
        if (prior && progress < 1) paintPhoto(context, prior);
        paintPhoto(context, next, progress * progress * (3 - 2 * progress));
        canvas.dataset.ready = 'true';
        if (progress < 1) {
          request = requestAnimationFrame(draw);
        } else {
          frame.current = next;
          setShown(index);
        }
      }
      request = requestAnimationFrame(draw);
    }).catch(() => {
      if (!cancelled) setIndex(shown);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(request);
    };
  }, [index, shown, slides]);

  useEffect(() => {
    if (paused || !visible || shown !== index) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % count), 5000);
    return () => window.clearTimeout(timer);
  }, [index, shown, paused, visible, count]);

  return (
    <>
    <section className={styles.hero} ref={hero} tabIndex={0} aria-label="DDUKK photographs. Use arrow keys to change photos and space to pause or play." aria-roledescription="carousel"
      onKeyDown={event => {
        if (event.target !== event.currentTarget && event.key === ' ') return;
        if (event.key === ' ') {
          event.preventDefault();
          setPaused(value => !value);
        }
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}
      onTouchStart={event => {
        const first = event.touches[0];
        touch.current = event.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null;
      }}
      onTouchEnd={event => {
        if (!touch.current) return;
        const dx = event.changedTouches[0].clientX - touch.current.x;
        const dy = event.changedTouches[0].clientY - touch.current.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        touch.current = null;
      }}>
      <h1 className="sr-only">DDU Kaushal Kendra, CUSAT</h1>
      <canvas className={styles.surface} ref={surface} role="img" aria-label={(slides[shown] ?? slides[0]).alt} />
      <button type="button" className={styles.previous} aria-label="Previous photo" onClick={() => move(-1)}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <button type="button" className={styles.next} aria-label="Next photo" onClick={() => move(1)}>
        <ChevronRight aria-hidden="true" />
      </button>
      <nav className={styles.socials} aria-label="Social media">
        {socials.map(({ name, href, path }) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer"
            aria-label={href === departmentUrl ? name + ' (DDUKK homepage)' : name}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d={path} />
            </svg>
          </a>
        ))}
      </nav>
    </section>
    <svg className={styles.border} aria-hidden="true" viewBox="0 0 122 162">
      <defs>
        {/* The visible checkerboard spans x=10 through 131 of the 150px artwork. */}
        <pattern id="hero-checkers" patternUnits="userSpaceOnUse" width="122" height="162">
          <image href="/ddu/tiles.png" x="-10" y="-14" width="150" height="146" />
        </pattern>
      </defs>
      <rect x="-12200" width="24522" height="162" fill="url(#hero-checkers)" />
    </svg>
    </>
  );
}
