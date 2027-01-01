import styles from './ProgrammeArt.module.css';

const symbols = {
  data: [
    'M5 5Q4 22 5 35Q22 34 36 35',
    'M10 30V24M17 30V18M24 30V22M31 30V14',
    'M9 18L17 11L23 15L34 5M28 5H34L34 11',
  ],
  software: [
    'M4 28Q3 18 4 7Q19 6 36 7V28ZM4 28L1 33Q18 34 39 33L36 28',
    'M14 13L9 17L14 21M26 13L31 17L26 21',
    'M22 11L18 23',
  ],
  finance: [
    'M3 13L20 4L37 13Q20 14 3 13ZM5 31H35M2 35Q19 34 38 35',
    'M8 17L8 28M32 17V28',
    'M16 17H24M16 20H24M18 17C24 17 24 23 16 23L22 28',
  ],
};

export default function ProgrammeArt({ kind }: { kind: keyof typeof symbols }) {
  return (
    <span className={styles.art} aria-hidden="true">
      <svg viewBox="0 0 40 40" width="40" height="40" fill="none"
        stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        {symbols[kind].map(path => <path key={path} d={path} pathLength="1" />)}
      </svg>
    </span>
  );
}
