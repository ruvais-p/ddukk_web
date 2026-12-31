'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/Navbar';
import LogoIntro from '@/components/LogoIntro';
import Footer from '@/components/Footer';
import type { ProgrammeNavItem } from '@/lib/nav-programmes';

export default function LayoutWrapper({
  children,
  initialProgrammes,
  departmentEmail,
}: {
  children: ReactNode;
  initialProgrammes?: ProgrammeNavItem[];
  departmentEmail?: string;
}) {
  const pathname = usePathname();
  const isPortalRoute = pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin') || pathname?.startsWith('/faculty') || pathname === '/login' || pathname?.startsWith('/display') || pathname?.startsWith('/tv');

  // Ensure window always starts at the top when navigating between routes
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname]);

  if (isPortalRoute) {
    return <div className="flex-grow flex flex-col">{children}</div>;
  }

  return (
    <>
      {pathname === '/' && <LogoIntro />}
      <Navbar key={pathname} initialProgrammes={initialProgrammes} />
      <main id="content" className="flex-grow site-content">
        {children}
      </main>
      <Footer initialProgrammes={initialProgrammes} departmentEmail={departmentEmail} />
    </>
  );
}

