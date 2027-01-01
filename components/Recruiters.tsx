'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { DEFAULT_RECRUITERS, type PlacementRecruiterItem } from '@/lib/placement-defaults';
import { sanitizeWebUrl } from '@/lib/url-security';
import styles from './Recruiters.module.css';

interface RecruitersProps {
  recruiters?: PlacementRecruiterItem[];
}

export default function Recruiters({ recruiters = DEFAULT_RECRUITERS }: RecruitersProps) {
  const grid = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (
      !grid.current ||
      !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add(styles.reveal);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12 }
    );
    for (const item of grid.current.children) observer.observe(item);
    return () => observer.disconnect();
  }, [recruiters.length]);

  if (recruiters.length === 0) return null;

  return (
    <section id="recruiters" className={`wrap ${styles.section}`} aria-labelledby="recruiters-title">
      <div className="eyebrow">Placements</div>
      <h2 id="recruiters-title">
        Companies hiring from{' '}
        <em>
          DDUKK
          <svg viewBox="0 0 200 16" aria-hidden="true">
            <path
              d="M3 13Q87 -4 197 9Q140 6 69 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </em>
      </h2>
      <ul ref={grid} className={styles.grid}>
        {recruiters.map((company) => {
          const safeHref = company.websiteUrl ? sanitizeWebUrl(company.websiteUrl, false) : null;
          const logoEl = (
            <div className={styles.logo} title={company.name}>
              <Image
                src={company.logoPath}
                alt={company.name}
                fill
                unoptimized={company.logoPath.startsWith('/uploads/')}
                sizes="(max-width: 720px) 36vw, (max-width: 1580px) 14vw, 210px"
              />
            </div>
          );

          return (
            <li key={company.id}>
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-full grid place-items-center"
                  aria-label={company.name}
                >
                  {logoEl}
                </a>
              ) : (
                logoEl
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
