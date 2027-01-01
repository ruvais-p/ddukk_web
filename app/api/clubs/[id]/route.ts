import { randomUUID } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { slugifyClubName } from '@/lib/clubs';
import { saveImageAsWebp, isAllowedImageType } from '@/lib/image';
import { deleteUploadedFile } from '@/lib/file-security';
import { cleanupEntityGalleryFiles } from '@/lib/entity-gallery';
import { sanitizeWebUrl } from '@/lib/url-security';
import { revalidatePublicPages } from '@/lib/public-cache';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const CLUB_IMAGES_DIR = path.join(process.cwd(), 'public', 'uploads', 'clubs');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clubInclude = {
  faculties: {
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      email: true,
      designation: true,
      documents: { select: { image: true } },
    },
  },
  images: {
    orderBy: { sortOrder: 'asc' as const },
    select: {
      id: true,
      imagePath: true,
      sortOrder: true,
      caption: true,
    },
  },
};

function parseFacultyIds(raw: FormDataEntryValue | null): string[] | null | undefined {
  if (raw === null) return undefined;
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return null;
  }
}

// GET /api/clubs/[id] (Public by id or slug)
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const admin = await getAdminSession();

    const club = await prisma.club.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
        ...(admin ? {} : { isActive: true }),
      },
      include: clubInclude,
    });

    if (!club) {
      return NextResponse.json({ error: 'Club not found' }, { status: 404 });
    }

    return NextResponse.json(club);
  } catch (error) {
    console.error('GET /api/clubs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to fetch club details' }, { status: 500 });
  }
}

// PUT /api/clubs/[id] (Admin only)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.club.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Club not found' }, { status: 404 });
    }

    await fs.mkdir(CLUB_IMAGES_DIR, { recursive: true });

    const formData = await request.formData();
    const nameEntry = formData.get('name');
    const name = typeof nameEntry === 'string' && nameEntry.trim() ? nameEntry.trim() : existing.name;
    const rawSlugEntry = formData.get('slug');
    const taglineEntry = formData.get('tagline');
    const categoryEntry = formData.get('category');
    const descEntry = formData.get('description');
    const coordNameEntry = formData.get('coordinatorName');
    const coordEmailEntry = formData.get('coordinatorEmail');
    const joinLinkEntry = formData.get('joinLink');
    const imageUrlEntry = formData.get('imageUrl');
    const isActiveEntry = formData.get('isActive');
    const imageFile = formData.get('image') as File | null;

    const description =
      typeof descEntry === 'string' && descEntry.trim() ? descEntry.trim() : existing.description;

    let nextSlug = existing.slug;
    if (typeof rawSlugEntry === 'string' && rawSlugEntry.trim()) {
      const normalized = slugifyClubName(rawSlugEntry);
      if (!normalized) {
        return NextResponse.json({ error: 'Slug must contain letters or numbers' }, { status: 400 });
      }
      if (normalized !== existing.slug) {
        const conflict = await prisma.club.findUnique({
          where: { slug: normalized },
          select: { id: true },
        });
        if (conflict && conflict.id !== id) {
          return NextResponse.json({ error: 'Another club already uses this URL slug.' }, { status: 409 });
        }
        nextSlug = normalized;
      }
    }

    const coordinatorEmail =
      coordEmailEntry === null
        ? existing.coordinatorEmail
        : String(coordEmailEntry).trim() || null;
    if (coordinatorEmail && !EMAIL_PATTERN.test(coordinatorEmail)) {
      return NextResponse.json({ error: 'Enter a valid coordinator email address' }, { status: 400 });
    }

    let joinLink = existing.joinLink;
    if (joinLinkEntry !== null) {
      const rawJoin = String(joinLinkEntry).trim();
      if (!rawJoin) {
        joinLink = null;
      } else {
        const safeJoin = sanitizeWebUrl(rawJoin, true);
        if (!safeJoin) {
          return NextResponse.json(
            { error: 'Join / info link must use http, https, or a local path.' },
            { status: 400 }
          );
        }
        joinLink = safeJoin;
      }
    }

    let newImagePath = existing.image;
    const removeImage = formData.get('removeImage') === 'true';

    if (removeImage) {
      newImagePath = null;
    } else if (typeof imageUrlEntry === 'string' && imageUrlEntry.trim()) {
      const safeImageUrl = sanitizeWebUrl(imageUrlEntry.trim());
      if (!safeImageUrl) {
        return NextResponse.json({ error: 'Image URL must use http, https, or a local path.' }, { status: 400 });
      }
      newImagePath = safeImageUrl;
    }

    if (imageFile && typeof imageFile === 'object' && 'arrayBuffer' in imageFile && imageFile.size > 0) {
      if (!isAllowedImageType(imageFile.type || imageFile.name)) {
        return NextResponse.json(
          { error: 'Invalid image format. Supported formats are JPG, PNG, and WebP.' },
          { status: 400 }
        );
      }
      if (imageFile.size > MAX_IMAGE_SIZE) {
        return NextResponse.json({ error: 'Image size exceeds maximum limit of 10 MB.' }, { status: 400 });
      }

      const { relativePath } = await saveImageAsWebp(
        imageFile,
        CLUB_IMAGES_DIR,
        `club_${id.slice(0, 8)}_${randomUUID().slice(0, 6)}`,
        { quality: 85, maxWidth: 1920 }
      );
      newImagePath = relativePath;
    }

    if (
      existing.image &&
      existing.image !== newImagePath &&
      existing.image.startsWith('/uploads/clubs/')
    ) {
      await deleteUploadedFile(existing.image, 'clubs').catch(() => {});
    }

    const facultyIds = parseFacultyIds(formData.get('facultyIds'));
    if (facultyIds === null) {
      return NextResponse.json({ error: 'Invalid facultyIds payload' }, { status: 400 });
    }

    const updated = await prisma.club.update({
      where: { id },
      data: {
        slug: nextSlug,
        name,
        tagline:
          taglineEntry === null ? existing.tagline : String(taglineEntry).trim() || null,
        category:
          categoryEntry === null ? existing.category : String(categoryEntry).trim() || 'Student Club',
        description,
        image: newImagePath,
        coordinatorName:
          coordNameEntry === null ? existing.coordinatorName : String(coordNameEntry).trim() || null,
        coordinatorEmail,
        joinLink,
        isActive: isActiveEntry === null ? existing.isActive : isActiveEntry === 'true',
        ...(facultyIds !== undefined && {
          faculties: {
            set: facultyIds.map((fId) => ({ id: fId })),
          },
        }),
      },
      include: clubInclude,
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, club: updated });
  } catch (error) {
    console.error('PUT /api/clubs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update club' }, { status: 500 });
  }
}

// DELETE /api/clubs/[id] (Admin only)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.club.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Club not found' }, { status: 404 });
    }

    await cleanupEntityGalleryFiles('clubs', id);
    if (existing.image?.startsWith('/uploads/clubs/')) {
      await deleteUploadedFile(existing.image, 'clubs').catch(() => {});
    }

    await prisma.club.delete({ where: { id } });

    revalidatePublicPages();
    return NextResponse.json({ success: true, message: 'Club deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/clubs/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete club' }, { status: 500 });
  }
}
