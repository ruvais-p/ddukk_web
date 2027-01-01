import { randomUUID } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { slugifyClubName } from '@/lib/clubs';
import { saveImageAsWebp, isAllowedImageType } from '@/lib/image';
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

function parseFacultyIds(raw: FormDataEntryValue | null): string[] | null {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return null;
  }
}

async function resolveUniqueSlug(desired: string): Promise<string> {
  const base = slugifyClubName(desired) || `club-${randomUUID().slice(0, 8)}`;
  const existing = await prisma.club.findUnique({ where: { slug: base }, select: { id: true } });
  if (!existing) return base;
  return `${base}-${randomUUID().slice(0, 6)}`;
}

// GET /api/clubs (Public active clubs; admins can pass ?includeInactive=1)
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get('includeInactive') === '1';
    const admin = includeInactive ? await getAdminSession() : null;

    const clubs = await prisma.club.findMany({
      where: admin && includeInactive ? undefined : { isActive: true },
      include: clubInclude,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json(clubs);
  } catch (error) {
    console.error('GET /api/clubs error:', error);
    return NextResponse.json({ error: 'Failed to fetch clubs' }, { status: 500 });
  }
}

// POST /api/clubs (Admin only)
export async function POST(request: Request) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await fs.mkdir(CLUB_IMAGES_DIR, { recursive: true });

    const formData = await request.formData();
    const name = String(formData.get('name') || '').trim();
    const rawSlug = String(formData.get('slug') || '').trim();
    const tagline = String(formData.get('tagline') || '').trim() || null;
    const category = String(formData.get('category') || '').trim() || 'Student Club';
    const description = String(formData.get('description') || '').trim();
    const coordinatorName = String(formData.get('coordinatorName') || '').trim() || null;
    const coordinatorEmail = String(formData.get('coordinatorEmail') || '').trim() || null;
    const joinLinkInput = String(formData.get('joinLink') || '').trim();
    const imageUrlInput = String(formData.get('imageUrl') || '').trim();
    const isActiveRaw = formData.get('isActive');
    const isActive = isActiveRaw === null ? true : isActiveRaw === 'true';
    const imageFile = formData.get('image') as File | null;

    if (!name) {
      return NextResponse.json({ error: 'Club name is required' }, { status: 400 });
    }
    if (!description) {
      return NextResponse.json({ error: 'Club description is required' }, { status: 400 });
    }
    if (coordinatorEmail && !EMAIL_PATTERN.test(coordinatorEmail)) {
      return NextResponse.json({ error: 'Enter a valid coordinator email address' }, { status: 400 });
    }

    let joinLink: string | null = null;
    if (joinLinkInput) {
      const safeJoinUrl = sanitizeWebUrl(joinLinkInput, true);
      if (!safeJoinUrl) {
        return NextResponse.json({ error: 'Join / info link must use http, https, or a local path.' }, { status: 400 });
      }
      joinLink = safeJoinUrl;
    }

    let imagePath: string | null = null;
    if (imageUrlInput) {
      const safeImageUrl = sanitizeWebUrl(imageUrlInput);
      if (!safeImageUrl) {
        return NextResponse.json({ error: 'Image URL must use http, https, or a local path.' }, { status: 400 });
      }
      imagePath = safeImageUrl;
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
        `club_${randomUUID().slice(0, 8)}`,
        { quality: 85, maxWidth: 1920 }
      );
      imagePath = relativePath;
    }

    const facultyIds = parseFacultyIds(formData.get('facultyIds'));
    if (facultyIds === null) {
      return NextResponse.json({ error: 'Invalid facultyIds payload' }, { status: 400 });
    }

    const slug = await resolveUniqueSlug(rawSlug || name);
    const lastClub = await prisma.club.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    const club = await prisma.club.create({
      data: {
        slug,
        name,
        tagline,
        category,
        description,
        image: imagePath,
        coordinatorName,
        coordinatorEmail,
        joinLink,
        isActive,
        sortOrder: (lastClub?.sortOrder ?? 0) + 1,
        ...(facultyIds.length > 0 && {
          faculties: {
            connect: facultyIds.map((id) => ({ id })),
          },
        }),
      },
      include: clubInclude,
    });

    revalidatePublicPages();
    return NextResponse.json({ success: true, club }, { status: 201 });
  } catch (error) {
    console.error('POST /api/clubs error:', error);
    return NextResponse.json({ error: 'Failed to create club' }, { status: 500 });
  }
}
