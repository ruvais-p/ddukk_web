'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import styles from './Recruiters.module.css';

const companies = [
  ['tcs', 'Tata Consultancy Services'],
  ['cognizant', 'Cognizant'],
  ['ey', 'EY'],
  ['sutherland', 'Sutherland'],
  ['geojit', 'Geojit'],
  ['ust', 'UST'],
  ['fingent', 'Fingent'],
  ['webandcrafts', 'Webandcrafts'],
  ['affine', 'Affine'],
  ['feathersoft', 'Feathersoft'],
  ['paddle', 'Paddle Business Consultants'],
  ['rapidvalue', 'RapidValue'],
  ['xena', 'Xena Intelligence'],
  ['webcastle', 'Webcastle'],
  ['byjus', 'BYJU’S'],
  ['corporate-solutions', 'Corporate Solutions'],
  ['guidehouse-lime-arrow', 'Guidehouse'],
  ['aabasoft', 'Aabasoft'],
  ['bluecast', 'Bluecast Technologies'],
  ['agaze', 'AGAZE Technology'],
  ['g10x', 'G10X'],
  ['linways', 'Linways'],
  ['spartanz', 'Spartanz Inc'],
  ['asterbyte', 'Asterbyte'],
  ['de-valor', 'De Valor Management Consultants'],
] as const;

export default function Recruiters() {
  const grid = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!grid.current || !('IntersectionObserver' in window) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add(styles.reveal);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    for (const item of grid.current.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="recruiters" className={`wrap ${styles.section}`} aria-labelledby="recruiters-title">
      <div className="eyebrow">Placements</div>
      <h2 id="recruiters-title">Companies hiring from <em>DDUKK
        <svg viewBox="0 0 200 16" aria-hidden="true">
          <path d="M3 13Q87 -4 197 9Q140 6 69 14" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </em></h2>
      <ul ref={grid} className={styles.grid}>
        {companies.map(([slug, name]) => (
          <li key={slug}>
            <div className={styles.logo}>
              <Image src={`/ddu/recruiters/${slug}.png`} alt={name} fill
                sizes="(max-width: 720px) 36vw, (max-width: 1580px) 14vw, 210px" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
