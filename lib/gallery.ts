import archive from '@/lib/department-archive.json';
import { prisma as publicPrisma } from '@/lib/public-prisma';
import { prisma } from '@/lib/prisma';
import { slugifyTitle } from '@/lib/nav-programmes';
import { deleteUploadedFile } from '@/lib/file-security';

export const GALLERY_UPLOAD_DIR = 'public/uploads/gallery';
export const GALLERY_UPLOAD_SUBDIR = 'gallery';
export const GALLERY_MAX_FILE_SIZE = 10 * 1024 * 1024;

export interface PublicGalleryPhoto {
  id: number;
  albumId: string;
  imagePath: string;
  caption: string | null;
  sortOrder: number;
}

export interface PublicGalleryAlbum {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  images: PublicGalleryPhoto[];
}

export const DEFAULT_GALLERY_ALBUMS: PublicGalleryAlbum[] = [
  {
    id: 'campus-life',
    name: 'Campus Life',
    slug: 'campus-life',
    description:
      'Workshops, laboratory sessions, industry interactions, and student life at DDU Kaushal Kendra.',
    sortOrder: 0,
    images: archive.gallery.map((item, idx) => ({
      id: idx + 1,
      albumId: 'campus-life',
      imagePath: item.image,
      caption: item.title?.trim() || null,
      sortOrder: idx,
    })),
  },
];

export async function ensureUniqueAlbumSlug(name: string, excludeId?: string): Promise<string> {
  const baseSlug = slugifyTitle(name) || 'gallery-album';
  let candidate = baseSlug;
  let suffix = 2;

  while (true) {
    const existing = await prisma.galleryAlbum.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || (excludeId !== undefined && existing.id === excludeId)) {
      return candidate;
    }

    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

export async function cleanupGalleryImageFile(imagePath: string | null | undefined) {
  if (!imagePath || !imagePath.startsWith('/uploads/gallery/')) return;
  await deleteUploadedFile(imagePath, GALLERY_UPLOAD_SUBDIR);
}

export function parseReorderItems<T extends string | number>(
  body: unknown,
  idType: 'string' | 'int'
): Array<{ id: T; sortOrder: number }> | null {
  if (!body || typeof body !== 'object') return null;
  const items = (body as { items?: unknown }).items;
  if (!Array.isArray(items) || items.length === 0) return null;

  const parsed: Array<{ id: T; sortOrder: number }> = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') return null;
    const rawId = (item as { id?: unknown }).id;
    const sortOrder = Number((item as { sortOrder?: unknown }).sortOrder);
    if (!Number.isInteger(sortOrder) || sortOrder < 0) return null;

    if (idType === 'int') {
      const numId = Number(rawId);
      if (!Number.isInteger(numId) || numId <= 0) return null;
      parsed.push({ id: numId as T, sortOrder });
    } else {
      if (typeof rawId !== 'string' || !rawId.trim()) return null;
      parsed.push({ id: rawId.trim() as T, sortOrder });
    }
  }
  return parsed;
}

export async function getPublicGalleryAlbums(): Promise<PublicGalleryAlbum[]> {
  try {
    const totalAlbums = await publicPrisma.galleryAlbum.count();
    if (totalAlbums === 0) {
      return DEFAULT_GALLERY_ALBUMS;
    }

    const albums = await publicPrisma.galleryAlbum.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: {
        images: {
          where: { isVisible: true },
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            albumId: true,
            imagePath: true,
            caption: true,
            sortOrder: true,
          },
        },
      },
    });

    return albums
      .filter((album) => album.images.length > 0)
      .map((album) => ({
        id: album.id,
        name: album.name,
        slug: album.slug,
        description: album.description,
        sortOrder: album.sortOrder,
        images: album.images,
      }));
  } catch (error) {
    console.error('Failed to fetch public gallery albums:', error);
    return DEFAULT_GALLERY_ALBUMS;
  }
}
