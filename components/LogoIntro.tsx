'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import styles from './LogoIntro.module.css';

// Centres in the 260 × 269 tree artwork, in leaf-atlas tile order.
const leaves = [
  [130,29],[93,25],[170,26],[189,57],[78,60],[117,65],[152,67],
  [42,64],[221,70],[46,95],[179,94],[222,96],[121,92],[90,97],
  [21,119],[236,120],[74,124],[189,124],[40,146],[221,146],
  [184,154],[75,154],[76,187],[186,187],[37,179],[222,178],
].map(([x,y], index) => ({
  left: ((x-32)/260*100) + '%',
  top: ((y-32)/269*100) + '%',
  backgroundPosition: (index%6*20) + '% ' + (Math.floor(index/6)*25) + '%',
  '--dx': ((130-x)/64*100) + '%',
  '--dy': ((114-y)/64*100) + '%',
  '--turn': x < 130 ? '52deg' : '-52deg',
  animationDelay: Math.round(165 + Math.hypot(130-x,114-y)*3.7) + 'ms',
} as CSSProperties));

export default function LogoIntro() {
  const [phase, setPhase] = useState<'loading' | 'playing' | 'landing' | 'done'>('loading');
  const origin = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (['#about', '#recruiters'].includes(window.location.hash)) {
      if (phase === 'done') {
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
      } else {
        const frame = requestAnimationFrame(() => setPhase('done'));
        return () => cancelAnimationFrame(frame);
      }
      return;
    }
    if (phase !== 'loading') return;
    let cancelled = false;
    const play = () => {
      if (cancelled || document.hidden) return;
      document.removeEventListener('visibilitychange', play);
      setPhase('playing');
    };
    const ready = ['strand.png', 'leaf-atlas.png'].map(name => {
      const image = new Image();
      image.src = '/ddu/' + name;
      return image.decode();
    });
    const timeout = window.setTimeout(play, 2000);
    Promise.allSettled(ready).then(() => {
      if (cancelled) return;
      if (document.hidden) document.addEventListener('visibilitychange', play);
      else play();
    });
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', play);
    };
  }, [phase]);

  useLayoutEffect(() => {
    if (phase !== 'playing' && phase !== 'landing') return;
    const start = origin.current;
    const target = document.querySelector('.site-header .brand .dna-tree');
    const landing = phase === 'landing';
    const timeout = window.setTimeout(() => setPhase(landing ? 'done' : 'landing'), landing ? 950 : 2650);
    if (!start || !target) return () => clearTimeout(timeout);
    const measure = () => {
      const from = start.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      start.style.setProperty('--x', (to.left + to.width/2 - from.left - from.width/2) + 'px');
      start.style.setProperty('--y', (to.top + to.height/2 - from.top - from.height/2) + 'px');
      start.style.setProperty('--zoom', String(to.width/from.width));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(target);
    resize.observe(start);
    window.addEventListener('resize',measure);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', measure);
      window.clearTimeout(timeout);
    };
  }, [phase]);

  if (phase === 'done') return null;
  return (
    <div data-logo-intro={phase} className={styles.intro} aria-label="DDUKK introduction">
      <div ref={origin} className={styles.origin} aria-hidden="true">
        <div className={styles.flight}>
          <div className={styles.tree}>
            {leaves.map((style,index) => <i key={index} style={style}/>)}
          </div>
        </div>
        <div className={styles.type}>
          <strong>DDUKK - CUSAT</strong>
          <span>Empower Innovate Sustain</span>
        </div>
      </div>
    </div>
  );
}
