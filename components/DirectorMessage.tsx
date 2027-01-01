import Image from 'next/image';
import { Quote } from 'lucide-react';
import styles from './DirectorMessage.module.css';

interface DirectorInfo {
  name: string;
  designation?: string | null;
  image?: string | null;
}

export default function DirectorMessage({ director }: { director?: DirectorInfo | null }) {
  const name = director?.name || 'Prof. (Dr.) Santhosh Kumar S';
  const roleLabel = `${director?.designation || 'Director'}, DDUKK · CUSAT`;
  const portraitSrc = director?.image || '/ddu/santhoshsir.jpg';

  return (
    <section className={styles.section} aria-labelledby="director-heading">
      <div className={styles.panel}>
        <div className={styles.copy}>
          <h2 id="director-heading"><Quote aria-hidden="true" /> Director’s message</h2>
          <blockquote>Empowering Youth for a <em>Skilled and Sustainable</em> Nation.</blockquote>
          <p>DDU Kaushal Kendra (DDUKK), CUSAT stands as a beacon of innovation and excellence in vocational education within higher education. Since its establishment in 2015, DDUKK has evolved into a premier destination for vocational programmes in management and technology, guided by our vision of &ldquo;Empowering Youth for a Skilled and Sustainable Nation.&rdquo;</p>
          <p>With the digital landscape evolving rapidly, skilling, re-skilling, and upskilling are imperative. We remain committed to industry-aligned curricula delivered through immersive training, internships, and project-based learning, aligned with the New Education Policy 2020 to cultivate innovation, integrity, and social responsibility.</p>
        </div>
        <figure className={styles.portrait}>
          <div className={styles.frame}>
            <Image
              src={portraitSrc}
              width={1200}
              height={800}
              unoptimized={portraitSrc.startsWith('/uploads/')}
              sizes="(max-width: 850px) min(82vw, 450px), min(33vw, 440px)"
              alt={`${name} at DDUKK`}
            />
          </div>
          <div className={styles.seal} aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <defs><path id="director-ring" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0"/></defs>
              <text><textPath href="#director-ring" textLength="235">DDUKK • CUSAT • DDUKK • CUSAT • </textPath></text>
            </svg>
            <i className="dna-tree"/>
          </div>
          <figcaption><strong>{name}</strong>{roleLabel}</figcaption>
        </figure>
      </div>
    </section>
  );
}
