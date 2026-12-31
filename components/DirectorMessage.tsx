import Image from 'next/image';
import { Quote } from 'lucide-react';
import styles from './DirectorMessage.module.css';

export default function DirectorMessage() {
  return (
    <section className={styles.section} aria-labelledby="director-heading">
      <div className={styles.panel}>
        <div className={styles.copy}>
          <h2 id="director-heading"><Quote aria-hidden="true" /> Director’s message</h2>
          <blockquote>Empowering Youth for a <em>Skilled and Sustainable</em> Nation.</blockquote>
          <p>Since 2015, DDU Kaushal Kendra at CUSAT has helped students build practical skills in management and technology. Our undergraduate and postgraduate programmes bring students into the workplace through internships, hands-on training and projects shaped by industry needs. As technology changes, I want our graduates to leave with the confidence to learn new skills throughout their careers. We encourage them to innovate, act with integrity and take responsibility for the impact of their work on their communities.</p>
        </div>
        <figure className={styles.portrait}>
          <div className={styles.frame}>
            <Image src="/ddu/santhoshsir.jpg" width={1200} height={800} sizes="(max-width: 850px) min(82vw, 450px), min(33vw, 440px)" alt="Prof. (Dr.) Santhosh Kumar S at his desk at DDUKK" />
          </div>
          <div className={styles.seal} aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <defs><path id="director-ring" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0"/></defs>
              <text><textPath href="#director-ring" textLength="235">DDUKK • CUSAT • DDUKK • CUSAT • </textPath></text>
            </svg>
            <i className="dna-tree"/>
          </div>
          <figcaption><strong>Prof. (Dr.) Santhosh Kumar S</strong>Director, DDUKK · CUSAT</figcaption>
        </figure>
      </div>
    </section>
  );
}
