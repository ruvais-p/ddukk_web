import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getProgrammesNavItems } from '@/lib/nav-programmes-server';
import ProgrammeArt from './ProgrammeArt';
import ProgrammeReveal from './ProgrammeReveal';

export default async function DduProgrammes() {
  const courses = await getProgrammesNavItems();
  return (
    <section className="wrap home-block" id="programmes">
      <div className="section-heading">
        <div><div className="eyebrow">Academics</div><h2>Our <em>programmes</em></h2></div>
        <Link className="more" href="/courses">View curriculum <ArrowUpRight size={18}/></Link>
      </div>
      <ProgrammeReveal>
        {courses.map(({name,href}) => {
          const degree = name.match(/^(B\.Voc\. \(Honours\)|M\.Voc\.) /)?.[0];
          const kind = /bank|finance/i.test(name) ? 'finance' : /software|application/i.test(name) ? 'software' : 'data';
          return (
            <Link key={href+name} href={href} data-kind={kind}>
              <small>{degree || 'Programme'}</small>
              <ArrowUpRight className="programme-arrow" aria-hidden="true"/>
              <ProgrammeArt kind={kind}/>
              <h3>{name.slice(degree?.length || 0)}</h3>
            </Link>
          );
        })}
      </ProgrammeReveal>
    </section>
  );
}
