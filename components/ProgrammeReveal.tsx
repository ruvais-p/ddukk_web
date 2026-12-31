'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function ProgrammeReveal({ children }: { children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = grid.current;
    if (!element || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          entry.target.classList.add('programme-enter');
        }
      }
    });
    for (const card of element.children) observer.observe(card);
    return () => observer.disconnect();
  }, [children]);

  return <div className="ddu-cards study" ref={grid}>{children}</div>;
}
