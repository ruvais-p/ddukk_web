import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Play } from 'lucide-react';
import Hero from './Hero';
import media from '@/lib/department-archive.json';
import s from './Department.module.css';

export function DepartmentPage({title, image, subtitle, children}: {title:string; image:string; subtitle?:string; children:ReactNode}) {
  return <>
    <Hero title={title} badge={'Home > '+title} subtitle={subtitle} bgImage={image}/>
    <div className={'wrap '+s.page}>{children}</div>
  </>;
}

type Entry = {title:string; date:string; image:string; href:string};

export function Collection({title, items}: {title:string; items:Entry[]}) {
  return <section className={'wrap '+s.collection}>
    <h2>{title}</h2>
    <ul className={s.grid}>
      {items.map(({title:name,date,image,href})=>
        <li key={image}>
          <a href={href || image} target="_blank" rel="noopener noreferrer">
            <div className={s.image}>
              <Image src={image} alt="" fill sizes="(max-width:700px) 45vw, 23vw"/>
            </div>
            {date && <small>{date}</small>}
            {name && <strong>{name}</strong>}
          </a>
        </li>)}
    </ul>
  </section>;
}

export function EventHistory() {
  return <div className={s.history}>
    <Collection items={media.news} title="Seminars & workshops · 2023–24"/>
    <Collection items={media.events2023} title="Events in 2023"/>
    <Collection items={media.events2022} title="Earlier events and webinars"/>
    <Collection items={media.eventsworkshops} title="Skills workshops"/>
    <Collection items={media['eventsstartup-stories']} title="Startup Stories"/>
  </div>;
}

const spotlight = [
  ['ZsCR9O3kOsY','Discover DDUKK · 2021'],
  ['gOF2XTaQ1hI','Taking startups to global markets'],
  ['wlr9TFcXa_E','Annual Day · 2021'],
];

export interface CampusNewsItem {
  title: string;
  image: string;
  date: string;
  href: string;
}

export interface CampusClubCard {
  href: string;
  name: string;
  label: string;
  image: string;
}

export function CampusLife({
  latestNews,
  clubs,
  latestAwardImage,
}: {
  latestNews?: CampusNewsItem[];
  clubs?: CampusClubCard[];
  latestAwardImage?: string | null;
}) {
  const newsItems =
    latestNews && latestNews.length > 0
      ? latestNews
      : [media.news[6], media.news[8], media.news[10]];

  const clubCards: CampusClubCard[] =
    clubs && clubs.length > 0
      ? clubs
      : [
          {
            href: '/clubs/kaushal-ideate',
            name: 'Kaushal Ideate',
            label: 'Entrepreneurship club',
            image: '/ddu/archive/gallery4.webp',
          },
          {
            href: '/clubs/nss-unit-11',
            name: 'NSS Unit 11',
            label: 'Community service',
            image: '/ddu/archive/service3.webp',
          },
        ];

  const beyondCards: Array<[string, string, string, string]> = [
    ['/achievements', 'Achievements', 'Student and alumni honours', latestAwardImage || '/ddu/archive/awards0.webp'],
    ...clubCards.map((c): [string, string, string, string] => [c.href, c.name, c.label, c.image]),
  ];

  return <div className={'wrap '+s.life}>
    <section>
      <div className="eyebrow">Department archive</div>
      <div className={s.heading}><h2>News <em>updates</em></h2>
        <Link href="/news" className="more">All news and awards <ArrowUpRight size={18}/></Link>
      </div>
      <div className={s.features}>
        {newsItems.map(({title,image,date,href})=>
          <a key={image + title} href={href || '/news'} target={href?.startsWith('http') ? '_blank' : undefined} rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}>
            <div className={s.image}><Image src={image} alt="" fill unoptimized={image.startsWith('/uploads/')} sizes="(max-width:700px) 90vw, 30vw" style={{ objectFit: 'contain' }}/></div>
            <small>{date}</small><strong>{title}</strong>
          </a>)}
      </div>
    </section>
    <section>
      <div className="eyebrow">Student life</div>
      <div className={s.heading}><h2>Beyond the <em>classroom</em></h2>
        <Link href="/gallery" className="more">View gallery <ArrowUpRight size={18}/></Link>
      </div>
      <div className={s.features}>
        {beyondCards.map(([href,name,label,src])=><Link href={href} key={href}>
          <div className={s.image}><Image src={src} fill unoptimized={src.startsWith('/uploads/')} sizes="(max-width:700px) 90vw, 30vw" alt=""/><ArrowUpRight/></div>
          <small>{label}</small><h3>{name}</h3>
        </Link>)}
      </div>
    </section>
    <section>
      <div className="eyebrow">DDUKK on film</div>
      <div className={s.heading}><h2>Spot<em>light</em></h2></div>
      <div className={s.features}>
        {spotlight.map(([id,name],i)=><a key={id} href={'https://www.youtube.com/watch?v='+id} target="_blank" rel="noopener noreferrer">
          <div className={s.image}><Image src={'/ddu/archive/spotlight'+i+'.jpg'} alt="" fill sizes="(max-width:700px) 90vw, 30vw"/><Play/></div>
          <strong>{name}</strong>
        </a>)}
      </div>
    </section>
  </div>;
}
