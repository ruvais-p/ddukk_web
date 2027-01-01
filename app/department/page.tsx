import { Fragment } from 'react';
import Link from 'next/link';
import { DepartmentPage } from '@/components/Department';
import { getPageHero } from '@/lib/page-hero';
import { prisma } from '@/lib/public-prisma';

export const revalidate = 300;

export const metadata = { title: 'Advisory committee and NAAC records | DDUKK, CUSAT' };

const members = [
  ['Prof. K.N. Madhusoodhanan','Chairman · Vice Chancellor, CUSAT'],
  ['Prof. Mathew Manimala','Retired professor, IIM Bangalore'],
  ['Prof. Saji Gopinath','IIM Kozhikode and Kerala Startup Mission'],
  ['Prof. R. David Koilpillai','Chair Professor, Electrical Engineering, IIT Madras'],
  ['Prof. J. Rajan','Executive Council, Kerala State Higher Education Council'],
  ['Neethu S. Thulaseedharan','Education Officer, UGC, New Delhi'],
  ['Deepak L. Aswani','Managing Partner, Lachmandas & Sons'],
  ['Rassal P.M.','Managing Director, Forefront Solutions and Consultancies'],
];

const agreements = [
  ['21 Mar 2016 · Forefront Solutions and Consultancies','Curriculum design and development'],
  ['21 Oct 2016 · KITCO','Professional instruction and student internships'],
  ['20 Mar 2017 · Bluecast Technologies','Internships and placement'],
  ['22 Mar 2017 · Mobtecnica Consultancy','Internships, curriculum workshops and guest instruction'],
  ['26 Jun 2019 · KITCO','Professional instruction and internships'],
  ['26 Jun 2019 · Geojit Financial Services','Curriculum workshops, visiting professionals, internships and placement support'],
  ['26 Jun 2019 · Forefront Solutions and Consultancies','Curriculum development workshops'],
  ['17 Oct 2019 · Paddle Business Consultants','Curriculum workshops, internships and placement support'],
  ['18 Jun 2020 · Deltasoft Consulting','Curriculum workshops, internships and placement support'],
  ['6 Oct 2020 · Kerala Waterways and Infrastructure','Mobile application for an inland waterway project'],
];

function Records({rows}:{rows:string[][]}) {
  return <dl>{rows.map(([name,role])=><Fragment key={name}><dt>{name}</dt><dd>{role}</dd></Fragment>)}</dl>;
}

export default async function Department() {
  const [director, heroData] = await Promise.all([
    prisma.faculty
      .findFirst({
        where: { isActive: true, designation: { contains: 'Director', mode: 'insensitive' } },
        select: { id: true, name: true, email: true, bio: true, documents: { select: { cv: true } } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      })
      .catch(() => null),
    getPageHero('department'),
  ]);

  return <DepartmentPage title={heroData.title} subtitle={heroData.subtitle} image={heroData.image}>
    <section id="director"><h2>Director</h2>
      <h3>{director?.name || 'Prof. (Dr.) Santhosh Kumar S'}</h3>
      <p>{director?.bio || 'Professor, School of Management Studies, CUSAT. His teaching and professional work cover corporate and personal finance, alternative finance, fintech and general management. He also leads workshops on finance and data analytics.'}</p>
      <a href={`mailto:${director?.email || 'drsan@cusat.ac.in'}`}>{director?.email || 'drsan@cusat.ac.in'}</a>
      {director?.id && <Link href={`/people/${director.id}`}>Academic profile →</Link>}
      <a href={director?.documents?.cv || '/ddu/Director.pdf'} target="_blank" rel="noopener noreferrer">Director’s profile (PDF)</a>
    </section>
    <section id="advisory"><h2>Advisory committee</h2>
      <p>Membership and affiliations as listed in the <a href="https://kaushalkendra.cusat.ac.in/advisory.html" target="_blank" rel="noopener noreferrer">department archive ↗</a></p>
      <Records rows={members}/>
    </section>
    <section id="naac"><h2>NAAC records</h2>
      <Link href="/people/faculty">Faculty details</Link>
      <Link href="/clubs">Student clubs</Link>
      <article><h3>Memoranda of understanding</h3><p>Industry partnerships recorded between 2016 and 2020.</p>
        <Records rows={agreements}/>
        <a href="https://kaushalkendra.cusat.ac.in/mou.html" target="_blank" rel="noopener noreferrer">Original MoU register ↗</a>
      </article>
    </section>
  </DepartmentPage>;
}
