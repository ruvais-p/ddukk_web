'use client';

import Image from 'next/image';
import GeometricEngraving from './GeometricEngraving';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Expand, MapPin, Search, X } from 'lucide-react';
import { sanitizeWebUrl } from '@/lib/url-security';
import { archive } from '@/lib/ddu-content';
import styles from './EventShowcase.module.css';

export interface HomeEventItem {
  id: number | string;
  title: string;
  description: string;
  image: string;
  startDate: string;
  endDate?: string | null;
  venue?: string | null;
  apply_link?: string | null;
  brochure?: string | null;
  archived?: boolean;
}

const zone = 'Asia/Kolkata';
const dayKey = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
const shortDate = new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: '2-digit', month: 'short', year: 'numeric' });
const pageSize = 3;

function dateLabel(event: HomeEventItem) {
  const start = new Date(event.startDate);
  return event.endDate && Date.parse(event.endDate) > start.getTime()
    ? shortDate.formatRange(start, new Date(event.endDate)) : shortDate.format(start);
}

export default function HomeEvents({ events, directory = false }: {
  events: HomeEventItem[];
  directory?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [filter, setFilter] = useState<'Upcoming' | 'Past' | null>(null);
  const [query, setQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const today = dayKey.format(new Date());
  const source: HomeEventItem[] = events.length ? events : archive;
  const active = (event: HomeEventItem) => dayKey.format(new Date(event.endDate || event.startDate)) >= today;
  const byStart = (a: HomeEventItem, b: HomeEventItem) => Date.parse(a.startDate) - Date.parse(b.startDate);
  const upcoming = source.filter(active).sort(byStart);
  const past = source.filter(event => !active(event)).sort((a,b) => byStart(b,a));
  const group = filter ?? (upcoming.length ? 'Upcoming' : 'Past');
  const matches = (group === 'Upcoming' ? upcoming : past).filter(event =>
    [event.title, event.venue, dateLabel(event)].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );
  const position = matches[index] ? index : 0;
  const current = matches[position];
  const offset = Math.floor(position / pageSize) * pageSize;
  const move = (delta: number) => setIndex((position + delta + matches.length) % matches.length);
  const apply = sanitizeWebUrl(current?.apply_link);
  const brochure = sanitizeWebUrl(current?.brochure);
  const poster = current?.image || '/eventssss.jpg';

  return (
    <section className={styles.section} aria-label="Events and workshops">
      <GeometricEngraving icon="star" />
      <div className="wrap">
        <div className={styles.heading}>
          <div>
            <div className="eyebrow">Department calendar</div>
            <h2>{directory ? <>Event <em>calendar</em></> : <>Events &amp; <em>workshops</em></>}</h2>
          </div>
          {directory ? (
            <label className={styles.search}>
              <Search size={19}/>
              <input type="search" value={query} aria-label="Search events" placeholder="Search by event, date or venue"
                onChange={e => { setQuery(e.target.value); setIndex(0); }}/>
            </label>
          ) : <Link href="/events">All events <ArrowUpRight size={18}/></Link>}
        </div>
        <div className={styles.toolbar}>
          {upcoming.length && past.length ? (['Upcoming','Past'] as const).map(key =>
            <button key={key} aria-pressed={key === group} onClick={() => { setFilter(key); setIndex(0); }}>
              {key} events
            </button>
          ) : <span>{group === 'Past' ? 'Event archive' : 'Upcoming events'}</span>}
          {matches.length > 1 && <div className={styles.controls}>
            <span>{String(position + 1).padStart(2,'0')} / {String(matches.length).padStart(2,'0')}</span>
            <button aria-label="Previous event" onClick={() => move(-1)}><ArrowLeft size={18}/></button>
            <button aria-label="Next event" onClick={() => move(1)}><ArrowRight size={18}/></button>
          </div>}
        </div>
        {current ? <div className={styles.board}>
          <div className={styles.list}>
            {matches.slice(offset, offset + pageSize).map((event,i) => {
              const [day,month,year] = shortDate.format(new Date(event.startDate)).split(' ');
              const selected = offset + i === position;
              return <article key={event.id} className={styles.row} data-current={selected}>
                <button aria-pressed={selected} onClick={() => setIndex(offset + i)}>
                  <time dateTime={event.startDate}><b>{day}</b>{month} {year}</time>
                  <span>{event.title}</span>
                  <ArrowRight size={22} aria-hidden="true"/>
                </button>
                {selected && <div className={styles.info}>
                  {event.endDate && <p>{dateLabel(event)}</p>}
                  {event.venue && <p><MapPin size={16}/>{event.venue}</p>}
                  {event.description.length > 160 ? (
                    <details className={styles.description}>
                      <summary>
                        <span>{event.description.slice(0, 160).replace(/\s+\S*$/, '')}… </span>
                        <strong>Read more</strong><strong>Show less</strong>
                      </summary>
                      <p>{event.description}</p>
                    </details>
                  ) : event.description && <p>{event.description}</p>}
                  <div className={styles.links}>
                    {event.archived ? <button onClick={() => dialog.current?.showModal()}>View poster <Expand size={15}/></button>
                      : <Link href={'/events/' + event.id}>Event details <ArrowUpRight size={16}/></Link>}
                    {apply && group === 'Upcoming' && <a href={apply} target="_blank" rel="noopener noreferrer">Register ↗</a>}
                    {brochure && <a href={brochure} target="_blank" rel="noopener noreferrer">Brochure ↗</a>}
                  </div>
                </div>}
              </article>;
            })}
          </div>
          <button className={styles.preview} onClick={() => dialog.current?.showModal()} aria-label={'Enlarge poster for ' + current.title}>
            <Image key={current.id} src={poster} unoptimized width={1100} height={1100} alt="" />
            <span>View full poster <Expand size={16} aria-hidden="true" /></span>
          </button>
          <p className="sr-only" aria-live="polite">{current.title}, {dateLabel(current)}</p>
        </div> : <p className={styles.empty} role="status">No matching events. <button onClick={() => setQuery('')}>Clear search</button></p>}
        <dialog ref={dialog} className={styles.dialog} aria-label={current?.title || 'Event poster'}
          onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
          <button onClick={() => dialog.current?.close()} aria-label="Close poster"><X size={22}/></button>
          {current && <a href={poster} target="_blank" rel="noopener noreferrer">
            <Image unoptimized width={1100} height={1100} src={poster} alt={current.title + ' — open full-size poster'} />
          </a>}
        </dialog>
      </div>
    </section>
  );
}
