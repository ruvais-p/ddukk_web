import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { prisma as publicPrisma } from '@/lib/public-prisma';
import { deleteUploadedFile, hasPdfSignature } from '@/lib/file-security';
import { isAllowedImageType, saveImageAsWebp } from '@/lib/image';
import {
  DEFAULT_PLACEMENT_ITEMS,
  DEFAULT_RECRUITERS,
  type PlacementEntryItem,
  type PlacementItemType,
  type PlacementRecruiterItem,
} from '@/lib/placement-defaults';

export const PLACEMENT_UPLOAD_DIR = 'public/uploads/placement';
export const PLACEMENT_BROCHURE_DIR = 'public/uploads/placement/brochures';
export const PLACEMENT_UPLOAD_SUBDIR = 'placement';
export const PLACEMENT_MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const PLACEMENT_MAX_PDF_BYTES = 20 * 1024 * 1024;

export const VALID_PLACEMENT_TYPES: ReadonlySet<PlacementItemType> = new Set([
  'COORDINATOR',
  'PLACEMENT_PHOTO',
  'BROCHURE',
]);

export function normalizePlacementType(raw: unknown): PlacementItemType | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim().toUpperCase() as PlacementItemType;
  return VALID_PLACEMENT_TYPES.has(upper) ? upper : null;
}

export async function cleanupPlacementFile(filePath: string | null | undefined) {
  if (!filePath || !filePath.startsWith('/uploads/placement/')) return;
  await deleteUploadedFile(filePath, PLACEMENT_UPLOAD_SUBDIR);
}

export async function savePlacementImage(file: File, prefix: string): Promise<string> {
  if (!isAllowedImageType(file.type || file.name)) {
    throw new Error(`Unsupported image format: ${file.name}`);
  }
  if (file.size > PLACEMENT_MAX_IMAGE_BYTES) {
    throw new Error(`Image exceeds 10 MB limit: ${file.name}`);
  }
  const suffix = crypto.randomBytes(3).toString('hex');
  const saved = await saveImageAsWebp(file, PLACEMENT_UPLOAD_DIR, `${prefix}_${suffix}`, {
    quality: 85,
    maxWidth: 1920,
  });
  return saved.relativePath;
}

export async function savePlacementPdf(file: File, prefix: string): Promise<string> {
  if (file.size === 0 || file.size > PLACEMENT_MAX_PDF_BYTES) {
    throw new Error('PDF file must be between 1 byte and 20 MB.');
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasPdfSignature(buffer)) {
    throw new Error('Uploaded file must be a valid PDF document.');
  }

  const targetDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), PLACEMENT_BROCHURE_DIR);
  await fs.mkdir(targetDir, { recursive: true });

  const suffix = crypto.randomBytes(3).toString('hex');
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safePrefix}_${Date.now()}_${suffix}.pdf`;
  const absPath = path.join(targetDir, fileName);
  await fs.writeFile(absPath, buffer);

  return `/uploads/placement/brochures/${fileName}`;
}

export async function getPublicRecruiters(): Promise<PlacementRecruiterItem[]> {
  try {
    const total = await publicPrisma.placementRecruiter.count();
    if (total === 0) {
      return DEFAULT_RECRUITER_FALLBACK();
    }

    const rows = await publicPrisma.placementRecruiter.findMany({
      where: { isVisible: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        name: true,
        logoPath: true,
        websiteUrl: true,
        sortOrder: true,
      },
    });

    return rows;
  } catch (error) {
    console.error('Failed to load placement recruiters:', error);
    return DEFAULT_RECRUITER_FALLBACK();
  }
}

function DEFAULT_RECRUITER_FALLBACK() {
  return DEFAULT_RECRUITERS;
}

export async function getPublicPlacementData(): Promise<{
  recruiters: PlacementRecruiterItem[];
  coordinators: PlacementEntryItem[];
  photos: PlacementEntryItem[];
  brochures: PlacementEntryItem[];
}> {
  const [recruiters, items] = await Promise.all([
    getPublicRecruiters(),
    getPublicPlacementItems(),
  ]);

  return {
    recruiters,
    coordinators: items.filter((item) => item.type === 'COORDINATOR'),
    photos: items.filter((item) => item.type === 'PLACEMENT_PHOTO'),
    brochures: items.filter((item) => item.type === 'BROCHURE'),
  };
}

async function getPublicPlacementItems(): Promise<PlacementEntryItem[]> {
  try {
    const total = await publicPrisma.placementItem.count();
    if (total === 0) {
      return DEFAULT_PLACEMENT_ITEMS;
    }

    const rows = await publicPrisma.placementItem.findMany({
      where: { isVisible: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        type: true,
        title: true,
        subtitle: true,
        batch: true,
        filePath: true,
        contactEmail: true,
        sortOrder: true,
      },
    });

    return rows
      .map((row) => {
        const type = normalizePlacementType(row.type);
        if (!type) return null;
        return { ...row, type };
      })
      .filter((row): row is PlacementEntryItem => row !== null);
  } catch (error) {
    console.error('Failed to load placement items:', error);
    return DEFAULT_PLACEMENT_ITEMS;
  }
}
