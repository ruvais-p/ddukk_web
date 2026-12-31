import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Play } from 'lucide-react';
import Hero from './Hero';
import media from '@/lib/department-archive.json';
import s from './Department.module.css';

export function DepartmentPage({title, image, children}: {title:string; image:string; children:ReactNode}) {
  return <>
    <Hero title={title} badge={'Home > '+title} bgImage={image}/>
    <div className={'wrap '+s.page}>{children}</div>
  </>;
}

type Entry = {title:string; date:string; image:string; href:string};

export function Collection({title, items, photos=false}: {title:string; items:Entry[]; photos?:boolean}) {
  return <section className={'wrap '+s.collection}>
    <h2>{title}</h2>
    <ul className={s.grid} data-photos={photos}>
      {items.map(({title:name,date,image,href},i)=>
        <li key={image}>
          <a href={href || image} target="_blank" rel="noopener noreferrer">
            <div className={s.image}>
              <Image src={image} alt={name ? '' : title+' '+(i+1)} fill sizes="(max-width:700px) 45vw, 23vw"/>
              <ArrowUpRight aria-hidden="true"/>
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
    <Collection items={media.news} title="News archive · 2023–24"/>
    <Collection items={media.events2023} title="Events in 2023"/>
    <Collection items={media.events2022} title="Earlier events and webinars"/>
    <Collection items={media.eventsworkshops} title="Skills workshops"/>
    <Collection items={media['eventsstartup-stories']} title="Startup Stories"/>
  </div>;
}

const features = [
  ['/achievements','Achievements','Student and alumni honours','/ddu/archive/awards0.webp'],
  ['/clubs/kaushal-ideate','Kaushal Ideate','Entrepreneurship club','/ddu/archive/gallery4.webp'],
  ['/clubs/nss-unit-11','NSS Unit 11','Community service','/ddu/archive/service3.webp'],
];

const spotlight = [
  ['ZsCR9O3kOsY','Discover DDUKK · 2021'],
  ['gOF2XTaQ1hI','Taking startups to global markets'],
  ['wlr9TFcXa_E','Annual Day · 2021'],
];

export function CampusLife() {
  return <div className={'wrap '+s.life}>
    <section>
      <div className="eyebrow">Department archive</div>
      <div className={s.heading}><h2>News <em>updates</em></h2>
        <Link href="/news" className="more">All news and awards <ArrowUpRight size={18}/></Link>
      </div>
      <div className={s.features}>
        {[media.news[6],media.news[8],media.news[10]].map(({title,image,date,href})=>
          <a key={image} href={href || image} target="_blank" rel="noopener noreferrer">
            <div className={s.image}><Image src={image} alt="" fill sizes="(max-width:700px) 90vw, 30vw" style={{ objectFit: 'contain' }}/></div>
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
        {features.map(([href,name,label,src])=><Link href={href} key={href}>
          <div className={s.image}><Image src={src} fill sizes="(max-width:700px) 90vw, 30vw" alt=""/><ArrowUpRight/></div>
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
