'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import type { ProgrammeNavItem } from '@/lib/nav-programmes';
import { useProgrammes, handleInPageNav } from '@/lib/use-programmes';

export default function Footer({
  initialProgrammes,
  departmentEmail = 'kaushalkendra@cusat.ac.in',
}: {
  initialProgrammes?: ProgrammeNavItem[];
  departmentEmail?: string;
}) {
  const programmes = useProgrammes(initialProgrammes);
  const pathname = usePathname();
  const columns = [
    { label: 'Department', items: [
      { href: '/#about', name: 'About us' }, { href: '/people', name: 'People' },
      { href: '/clubs', name: 'Clubs' }, { href: '/gallery', name: 'Gallery' },
      { href: '/department#naac', name: 'NAAC' },
      { href: '/library', name: 'Department library' },
      { href: '/alumni', name: 'Alumni' }, { href: '/events', name: 'Events' },
      { href: '/news', name: 'News & awards' }, { href: '/announcements', name: 'Announcements' },
    ] },
    { label: 'Programmes', items: [...programmes, { href: '/courses', name: 'All programmes' }] },
  ];
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <Link href="/"><i className="dna-tree" />DDU Kaushal Kendra</Link>
          <button onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>Back to top <ArrowUp size={17}/></button>
        </div>
        <div className="footer-grid">
          <address>
            Cochin University of Science and Technology<br/>South Kalamassery, Kochi 682022<br/>Kerala, India
            <a href={`mailto:${departmentEmail}`}>{departmentEmail}</a>
            <a href="tel:+914842862839">+91 484 2862839 / 2862841</a>
            <Link href="/contact">Admissions & contact <ArrowUpRight size={15}/></Link>
          </address>
          {columns.map(column => <div key={column.label}>
            <h3>{column.label}</h3>
            {column.items.map(item => <Link key={item.name} href={item.href}
              onClick={e => handleInPageNav(e, item.href, pathname)}>{item.name}</Link>)}
          </div>)}
        </div>
        <div className="recognition"><Link href="/placement">Placement cell ↗</Link><Link href="/admissions">Admissions ↗</Link></div>
        <div className="footer-end">
          <span>© {new Date().getFullYear()} DDU Kaushal Kendra, CUSAT</span>
          <a href="https://cusat.ac.in">University website <ArrowUpRight size={14}/></a>
          <a href="https://iqac.cusat.ac.in">IQAC <ArrowUpRight size={14}/></a>
        </div>
      </div>
    </footer>
  );
}
