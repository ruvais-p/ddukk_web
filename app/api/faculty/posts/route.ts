import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getFacultySession } from '@/lib/api-auth';
import { detectPostPlatform } from '@/lib/faculty-posts';
import { revalidatePublicPages } from '@/lib/public-cache';
import { sanitizeWebUrl } from '@/lib/url-security';

export async function GET() {
  try {
    const session = await getFacultySession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const posts = await prisma.facultyPost.findMany({
      where: { facultyId: session.id },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json(posts);
  } catch (error) {
    console.error('GET /api/faculty/posts error:', error);
    return NextResponse.json({ error: 'Failed to fetch faculty posts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getFacultySession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const cleanUrl = sanitizeWebUrl(body?.postUrl, false);
    if (!cleanUrl) {
      return NextResponse.json({ error: 'A valid http:// or https:// post URL is required.' }, { status: 400 });
    }

    const detected = detectPostPlatform(cleanUrl);
    const cleanPreviewImage = body?.previewImage ? sanitizeWebUrl(body.previewImage, false) : null;

    const existingMin = await prisma.facultyPost.aggregate({
      where: { facultyId: session.id },
      _min: { sortOrder: true },
    });
    const nextSortOrder = typeof existingMin._min.sortOrder === 'number' ? existingMin._min.sortOrder - 1 : 0;

    const created = await prisma.facultyPost.create({
      data: {
        facultyId: session.id,
        postUrl: cleanUrl,
        platform: typeof body?.platform === 'string' && body.platform.trim() ? body.platform.trim().slice(0, 80) : detected.platform,
        siteName: typeof body?.siteName === 'string' && body.siteName.trim() ? body.siteName.trim().slice(0, 120) : detected.siteName,
        previewTitle: typeof body?.previewTitle === 'string' && body.previewTitle.trim() ? body.previewTitle.trim().slice(0, 240) : null,
        previewDescription: typeof body?.previewDescription === 'string' && body.previewDescription.trim() ? body.previewDescription.trim().slice(0, 1000) : null,
        previewImage: cleanPreviewImage,
        caption: typeof body?.caption === 'string' && body.caption.trim() ? body.caption.trim().slice(0, 1000) : null,
        isVisible: typeof body?.isVisible === 'boolean' ? body.isVisible : true,
        sortOrder: nextSortOrder,
      },
    });

    revalidatePublicPages();
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('POST /api/faculty/posts error:', error);
    return NextResponse.json({ error: 'Failed to save faculty post' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getFacultySession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const orderedIds = Array.isArray(body?.orderedIds)
      ? body.orderedIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (orderedIds.length === 0) {
      return NextResponse.json({ error: 'orderedIds array is required.' }, { status: 400 });
    }

    const owned = await prisma.facultyPost.findMany({
      where: { facultyId: session.id, id: { in: orderedIds } },
      select: { id: true },
    });
    const ownedSet = new Set(owned.map((item) => item.id));
    const validIds = orderedIds.filter((id: string) => ownedSet.has(id));

    await prisma.$transaction(
      validIds.map((id: string, index: number) =>
        prisma.facultyPost.update({
          where: { id },
          data: { sortOrder: index },
        })
      )
    );

    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/faculty/posts error:', error);
    return NextResponse.json({ error: 'Failed to reorder faculty posts' }, { status: 500 });
  }
}
