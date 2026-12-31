import archive from './department-archive.json';

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function makeIstMidday(year: number, monthIndex: number, day: number): Date {
  const safeDay = Math.min(Math.max(day, 1), 28);
  return new Date(Date.UTC(year, monthIndex, safeDay, 4, 30, 0));
}

export function parseArchiveDate(
  rawDate: string,
  title: string,
  fallbackDate: Date
): { startDate: Date; endDate: Date | null; note: string | null } {
  const text = rawDate.trim();
  const titleLower = title.toLowerCase();

  if (!text) {
    if (titleLower.includes("women's day")) {
      return { startDate: makeIstMidday(2023, 2, 8), endDate: null, note: null };
    }
    if (titleLower.includes('world youth skills day')) {
      return { startDate: makeIstMidday(2023, 6, 15), endDate: null, note: null };
    }
    if (titleLower.includes('independance day') || titleLower.includes('independence day')) {
      return { startDate: makeIstMidday(2023, 7, 15), endDate: null, note: null };
    }
    return { startDate: fallbackDate, endDate: null, note: null };
  }

  const yearMatch = text.match(/\b(20\d{2})\b/);
  if (!yearMatch) {
    return { startDate: fallbackDate, endDate: null, note: text };
  }
  const year = parseInt(yearMatch[1], 10);

  const monthMatches = Array.from(
    text.toLowerCase().matchAll(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\b/g
    )
  ).map((m) => MONTHS[m[1]]);

  if (monthMatches.length === 0) {
    return { startDate: makeIstMidday(year, 0, 15), endDate: null, note: text };
  }

  const withoutTime = text.replace(/\b\d{1,2}\.\d{2}\s*(to|-)\s*\d{1,2}\.\d{2}\s*(am|pm)?/gi, '');
  const withoutYear = withoutTime.replace(/\b20\d{2}\b/g, ' ');
  const dayMatches = Array.from(withoutYear.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\b/g)).map((m) =>
    parseInt(m[1], 10)
  );

  const firstMonth = monthMatches[0];
  const lastMonth = monthMatches[monthMatches.length - 1];
  const firstDay = dayMatches[0] ?? 1;
  const lastDay = dayMatches[dayMatches.length - 1] ?? firstDay;

  const startDate = makeIstMidday(year, firstMonth, firstDay);
  const endCandidate = makeIstMidday(year, lastMonth, lastDay);
  const endDate = endCandidate.getTime() > startDate.getTime() ? endCandidate : null;

  return { startDate, endDate, note: null };
}

export const DEFAULT_CONSULTING_CENTRE = {
  name: 'Centre for Technology & Management Consulting',
  description: `DDU Kaushal Kendra (DDUKK), CUSAT was established in 2015 to pioneer vocational education in Kerala. Operating across Technology & Management Consulting (TMC), Mobile Phone Application Development (MPAD), and Business Process & Data Analytics, the consulting division evolved into a dedicated Centre for Consulting delivering engineering, management, and social impact solutions in collaboration with CUSAT's academic departments and faculty.

## Focus Areas & Services

### Engineering Solutions
- Master Planning, Architectural, Structural & MEP Design
- Engineering Estimation, Electrical Design, HVAC, BMS & Fire Safety
- Project Management Consultancy (PMC), Ports & Logistics

### Management Solutions
- Business Project Counselling & Project Identification
- Techno-Economic Feasibility Reports (TEFR) & Detailed Project Reports (DPR)
- Market Studies, Marketing Strategies, Business Plans & Turnaround Strategy
- Logistics, Perception Measurement, Branding & Promotional Communication

### Supporting & Impact Solutions
- Energy Audits, Energy Conservation Studies & Asset Evaluation
- Operations & Maintenance Advisory, Office Efficiency & Productivity
- Management Information Systems (MIS) & Organizational Studies
- Social Research, Social Audits & Social Impact Studies`,
  image: '/ddu/hall.webp',
  website: null as string | null,
};

export function getArchivedNewsSeeds() {
  return archive.news.map((item, idx) => {
    const fallback = makeIstMidday(2023, Math.max(0, 11 - idx), 15);
    const { startDate } = parseArchiveDate(item.date, item.title, fallback);
    return {
      title: item.title.trim(),
      description: `${item.title.trim()}${item.date ? ` (${item.date.trim()})` : ''} at DDU Kaushal Kendra, CUSAT.`,
      image: item.image,
      date: startDate,
      link: item.href?.trim() || null,
    };
  });
}

export function getArchivedAwardSeeds() {
  return archive.awards.map((item, idx) => {
    const cleanTitle =
      item.title?.trim() || `Student Achievement Spotlight #${idx}`;
    const description =
      idx === 0
        ? 'Alumni Achievement Spotlight: Devaki R Menon — Revamping the way MSMEs function through expert management consultations.'
        : `Student & alumni excellence recognised at DDU Kaushal Kendra, CUSAT (Achievement #${idx}).`;
    return {
      title: cleanTitle,
      description,
      image: item.image,
      date: makeIstMidday(2023, idx % 12, Math.max(1, 25 - idx)),
      link: item.href?.trim() || null,
    };
  });
}

export const DEFAULT_ALUMNI_ACHIEVEMENT_SEED = {
  awardName: 'Alumni Excellence Spotlight — MSME Consulting',
  recipient: 'Devaki R Menon',
  batch: 'DDUKK Alumna',
  date: '2023',
  photo: '/ddu/archive/awards0.webp',
  desc: 'Revamping the way MSMEs function through expert management consultations.',
  sortOrder: 0,
};

export function getArchivedEventSeeds() {
  const buckets: Array<{
    entries: Array<{ image: string; title: string; date: string; href: string }>;
    fallbackYear: number;
    defaultVenue: string;
    categoryLabel: string;
  }> = [
    {
      entries: archive.events2023,
      fallbackYear: 2023,
      defaultVenue: 'DDU Kaushal Kendra, CUSAT',
      categoryLabel: 'Department Event',
    },
    {
      entries: archive.events2022,
      fallbackYear: 2021,
      defaultVenue: 'DDU Kaushal Kendra, CUSAT',
      categoryLabel: 'Seminar / Webinar',
    },
    {
      entries: archive.eventsworkshops,
      fallbackYear: 2022,
      defaultVenue: 'DDU Kaushal Kendra, CUSAT',
      categoryLabel: 'Skills Workshop',
    },
    {
      entries: archive['eventsstartup-stories'],
      fallbackYear: 2022,
      defaultVenue: 'Kaushal Ideate · DDUKK, CUSAT',
      categoryLabel: 'Startup Story Series',
    },
  ];

  const seen = new Set<string>();
  const records: Array<{
    title: string;
    description: string;
    image: string;
    startDate: Date;
    endDate: Date | null;
    venue: string;
    brochure: string | null;
  }> = [];

  for (const bucket of buckets) {
    bucket.entries.forEach((entry, idx) => {
      const normalizedTitle = entry.title
        .replace(/Independance/gi, 'Independence')
        .replace(/\s+/g, ' ')
        .trim();
      const dedupeKey = `${normalizedTitle.toLowerCase()}::${entry.image}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      const fallback = makeIstMidday(bucket.fallbackYear, Math.max(0, 11 - (idx % 12)), 10);
      const { startDate, endDate, note } = parseArchiveDate(
        entry.date,
        normalizedTitle,
        fallback
      );
      const isOnline = /online|webinar/i.test(normalizedTitle);
      const venue = isOnline ? 'Online · DDU Kaushal Kendra, CUSAT' : bucket.defaultVenue;
      const details = [
        normalizedTitle,
        `${bucket.categoryLabel} hosted by DDU Kaushal Kendra, CUSAT.`,
        note ? `Session details: ${note}.` : null,
      ]
        .filter(Boolean)
        .join(' — ');

      records.push({
        title: normalizedTitle,
        description: details,
        image: entry.image,
        startDate,
        endDate,
        venue,
        brochure: entry.href?.trim() || null,
      });
    });
  }

  return records;
}
