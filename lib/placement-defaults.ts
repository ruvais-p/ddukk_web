import archive from '@/lib/department-archive.json';

export type PlacementItemType = 'COORDINATOR' | 'PLACEMENT_PHOTO' | 'BROCHURE';

export interface PlacementRecruiterItem {
  id: number;
  name: string;
  logoPath: string;
  websiteUrl: string | null;
  sortOrder: number;
}

export interface PlacementEntryItem {
  id: number;
  type: PlacementItemType;
  title: string;
  subtitle: string | null;
  batch: string | null;
  filePath: string;
  contactEmail: string | null;
  sortOrder: number;
}

const DEFAULT_RECRUITER_ROWS: ReadonlyArray<readonly [string, string]> = [
  ['tcs', 'Tata Consultancy Services'],
  ['cognizant', 'Cognizant'],
  ['ey', 'EY'],
  ['sutherland', 'Sutherland'],
  ['geojit', 'Geojit'],
  ['ust', 'UST'],
  ['fingent', 'Fingent'],
  ['webandcrafts', 'Webandcrafts'],
  ['affine', 'Affine'],
  ['feathersoft', 'Feathersoft'],
  ['paddle', 'Paddle Business Consultants'],
  ['rapidvalue', 'RapidValue'],
  ['xena', 'Xena Intelligence'],
  ['webcastle', 'Webcastle'],
  ['byjus', 'BYJU’S'],
  ['corporate-solutions', 'Corporate Solutions'],
  ['guidehouse-lime-arrow', 'Guidehouse'],
  ['aabasoft', 'Aabasoft'],
  ['bluecast', 'Bluecast Technologies'],
  ['agaze', 'AGAZE Technology'],
  ['g10x', 'G10X'],
  ['linways', 'Linways'],
  ['spartanz', 'Spartanz Inc'],
  ['asterbyte', 'Asterbyte'],
  ['de-valor', 'De Valor Management Consultants'],
];

export const DEFAULT_RECRUITERS: PlacementRecruiterItem[] = DEFAULT_RECRUITER_ROWS.map(
  ([slug, name], idx) => ({
    id: idx + 1,
    name,
    logoPath: `/ddu/recruiters/${slug}.png`,
    websiteUrl: null,
    sortOrder: idx,
  })
);

const STUDENT_COORDINATOR_META: ReadonlyArray<{ name: string; programme: string }> = [
  { name: 'Anand OG', programme: 'M.Voc. Software Application Development' },
  { name: 'Geethika V', programme: 'M.Voc. Software Application Development' },
  { name: 'Ganga Mahesh', programme: 'M.Voc. Banking and Finance' },
  { name: 'Gouri Raj', programme: 'M.Voc. Banking and Finance' },
  { name: 'Devananda G S', programme: 'B.Voc.' },
  { name: 'Revathy A', programme: 'B.Voc.' },
];

function buildDefaultPlacementItems(): PlacementEntryItem[] {
  const items: PlacementEntryItem[] = [];
  let nextId = 1;

  // Faculty placement coordinator
  items.push({
    id: nextId++,
    type: 'COORDINATOR',
    title: 'Dr. Rinu C Varghese',
    subtitle: 'Faculty Placement Coordinator · Assistant Professor',
    batch: null,
    filePath: archive.coordinator[0]?.image || '/ddu/archive/coordinator0.webp',
    contactEmail: 'ddukkplacement@gmail.com',
    sortOrder: 0,
  });

  // Student placement coordinators
  archive.team.forEach((entry, idx) => {
    const meta = STUDENT_COORDINATOR_META[idx];
    items.push({
      id: nextId++,
      type: 'COORDINATOR',
      title: meta?.name || `Student Coordinator ${idx + 1}`,
      subtitle: meta?.programme || 'Student Placement Coordinator',
      batch: null,
      filePath: entry.image,
      contactEmail: null,
      sortOrder: idx + 1,
    });
  });

  // Placement photos grouped by batch year
  const batchGroups: Array<{ batch: string; entries: Array<{ image: string; title: string }> }> = [
    { batch: '2023–25', entries: archive.year2023 },
    { batch: '2022–25', entries: archive.year2022 },
    { batch: '2021–22', entries: archive.year2021 },
  ];

  let photoSort = 0;
  for (const group of batchGroups) {
    group.entries.forEach((entry, idx) => {
      items.push({
        id: nextId++,
        type: 'PLACEMENT_PHOTO',
        title: entry.title?.trim() || `${group.batch} Placement Highlight ${idx + 1}`,
        subtitle: null,
        batch: group.batch,
        filePath: entry.image,
        contactEmail: null,
        sortOrder: photoSort++,
      });
    });
  }

  // Placement brochures
  const brochures: Array<{ title: string; subtitle: string; filePath: string }> = [
    {
      title: 'M.Voc. MPAD Placement Brochure',
      subtitle: 'Mobile Phone Application Development',
      filePath: 'https://kaushalkendra.cusat.ac.in/Brochure%20M.voc%20MPAD.pdf',
    },
    {
      title: 'M.Voc. TMC Placement Brochure',
      subtitle: 'Technology and Management Consulting',
      filePath: 'https://kaushalkendra.cusat.ac.in/Brochure%20M.voc%20Tmc%20.pdf',
    },
    {
      title: 'B.Voc. Placement Brochure',
      subtitle: 'Business Process & Data Analytics',
      filePath: 'https://kaushalkendra.cusat.ac.in/B.Voc%20Brochure%20.pdf',
    },
  ];

  brochures.forEach((brochure, idx) => {
    items.push({
      id: nextId++,
      type: 'BROCHURE',
      title: brochure.title,
      subtitle: brochure.subtitle,
      batch: null,
      filePath: brochure.filePath,
      contactEmail: null,
      sortOrder: idx,
    });
  });

  return items;
}

export const DEFAULT_PLACEMENT_ITEMS: PlacementEntryItem[] = buildDefaultPlacementItems();
