'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import type { ProgrammeNavItem } from '@/lib/nav-programmes';
import { handleInPageNav, useProgrammes } from '@/lib/use-programmes';

type Section = ProgrammeNavItem & { children?: ProgrammeNavItem[] };
const desktopQuery = '(min-width: 960px)';

export default function Navbar({ initialProgrammes }: { initialProgrammes?: ProgrammeNavItem[] }) {
  const pathname = usePathname();
  const programmes = useProgrammes(initialProgrammes);
  const [open, setOpen] = useState('');
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState('');
  const search = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const layout = matchMedia(desktopQuery);
    const resetMenu = () => {
      setMobile(false);
      setOpen('');
    };
    layout.addEventListener('change', resetMenu);
    return () => layout.removeEventListener('change', resetMenu);
  }, []);

  const sections: Section[] = [
    { name: 'Home', href: '/' },
    { name: 'About', href: '/#about', children: [
      { name: 'Placement cell', href: '/placement' },
      { name: 'Gallery', href: '/gallery' },
      { name: 'NAAC & agreements', href: '/department#naac' },
      { name: 'Entrepreneurship', href: '/entrepreneurship' },
      { name: 'NSS Unit 11', href: '/nss' },
      { name: 'Alumni', href: '/alumni' },
      { name: 'Department library', href: '/library' },
      { name: 'CUSAT website', href: 'https://cusat.ac.in' },
    ] },
    { name: 'Academics', href: '/courses', children: [
      { name: 'Admissions', href: '/admissions' },
      ...programmes,
      { name: 'Programme outcomes', href: '/admissions#outcomes' },
      { name: 'Academic calendar', href: 'https://cusat.ac.in/academic_calender' },
      { name: 'Exam results', href: 'https://results.cusat.ac.in/' },
    ] },
    { name: 'People', href: '/people', children: [
      { name: 'Director', href: '/department#director' },
      { name: 'Advisory committee', href: '/department#advisory' },
      { name: 'Faculty members', href: '/people/faculty' },
      { name: 'Research scholars', href: '/people/scholars' },
      { name: 'Staff members', href: '/people/staff' },
    ] },
    { name: 'Updates', href: '/announcements', children: [
      { name: 'Events', href: '/events' },
      { name: 'Achievements', href: '/achievements' },
      { name: 'News & awards', href: '/news' },
    ] },
    { name: 'Contact', href: '/contact' },
  ];
  const destinations = sections.flatMap(s => [s, ...(s.children || [])])
    .filter(item => (item.name + ' ' + item.href + (item.href === '/courses' ? ' programmes curriculum' : ''))
    .toLowerCase().includes(query.trim().toLowerCase()));

  const close = useCallback(() => {
    setOpen('');
    setMobile(false);
    search.current?.close();
  }, []);
  const showSearch = useCallback(() => {
    close();
    setQuery('');
    search.current?.showModal();
  }, [close]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        if (mobile) menu.current?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        showSearch();
      }
    };
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', outside);
    };
  }, [mobile, close, showSearch]);

  const link = (item: ProgrammeNavItem) => (
    <Link key={item.href + item.name} href={item.href}
      onClick={e => handleInPageNav(e, item.href, pathname, close)}>
      {item.name}<ArrowUpRight size={16} />
    </Link>
  );

  return (
    <header ref={header} className="site-header" data-home={pathname === '/'}>
      <a className="skip-link" href="#content">Skip to content</a>
      <div className="wrap masthead">
        <svg className="nav-canopy" viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden="true">
          <path fill="white" d="M0 0H1440C1386 0 1406 78 1340 78H875C822 78 828 96 782 96H658C612 96 618 78 565 78H100C34 78 54 0 0 0Z" />
        </svg>
        <Link className="brand" href="/" onClick={e => handleInPageNav(e, '/', pathname, close)}>
          <i className="dna-tree" aria-hidden="true"/><strong>DDUKK<small>CUSAT</small></strong>
        </Link>
        <nav id="primary-nav" className={mobile ? 'main-nav expanded' : 'main-nav'} aria-label="Main navigation">
          {sections.map(({ name, href, children }) => {
            const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/')) ||
              children?.some(item => item.href === pathname || pathname.startsWith(item.href + '/'));
            const expanded = open === name;
            return (
              <div className="nav-group" key={name} data-active={active || undefined} data-open={expanded || undefined}
                onPointerEnter={e => { if (e.pointerType === 'mouse' && !mobile && matchMedia(desktopQuery).matches) setOpen(name); }}
                onPointerLeave={e => { if (e.pointerType === 'mouse' && !mobile) setOpen(''); }}
                onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && !mobile) setOpen(''); }}>
                <Link href={href} aria-current={pathname === href ? 'page' : undefined}
                  onClick={e => handleInPageNav(e, href, pathname, close)}>{name}{href === '/contact' && <ArrowUpRight size={17}/>}</Link>
                {children && <>
                  <button aria-label={name + ' menu'} aria-expanded={expanded}
                    onClick={e => setOpen(expanded && (mobile || !e.detail || !matchMedia('(hover: hover)').matches) ? '' : name)}><ChevronDown size={15} /></button>
                  {expanded && <div className="nav-pop">{children.map(link)}</div>}
                </>}
              </div>
            );
          })}
        </nav>
        <div className="nav-tools">
          <button className="icon-btn" aria-label="Search site" title="Search (Ctrl + K)" onClick={showSearch}><Search size={21} /></button>
          <button ref={menu} className="icon-btn menu-toggle" aria-expanded={mobile} aria-controls="primary-nav"
            aria-label="Toggle navigation" onClick={() => { setOpen(''); setMobile(!mobile); }}>{mobile ? <X /> : <Menu />}</button>

        </div>
      </div>
      <dialog className="site-search" ref={search} aria-label="Search site" onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div>
          <div className="search-input">
            <Search size={23} />
            <input autoFocus aria-label="Search pages and programmes" placeholder="Search pages and programmes…"
              value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') search.current?.querySelector('a')?.click(); }} />
            <button className="icon-btn" aria-label="Close search" onClick={close}><X size={20}/></button>
          </div>
          <div className="search-results">
            {destinations.map(link)}
            {!destinations.length && <p>No matches. Try “faculty” or “courses”.</p>}
          </div>
        </div>
      </dialog>
    </header>
  );
}
