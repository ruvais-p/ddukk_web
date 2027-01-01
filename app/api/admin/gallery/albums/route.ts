import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { revalidatePublicPages } from '@/lib/public-cache';
import { ensureUniqueAlbumSlug } from '@/lib/gallery';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const albums = await prisma.galleryAlbum.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: {
        images: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        },
      },
    });
    return NextResponse.json({ albums });
  } catch (error) {
    console.error('Failed to list gallery albums:', error);
    return NextResponse.json({ error: 'Failed to fetch gallery albums' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawName = typeof body?.name === 'string' ? body.name : body?.title;
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    const description =
      typeof body?.description === 'string' && body.description.trim()
        ? body.description.trim()
        : null;
    const isActive = body?.isActive !== undefined ? Boolean(body.isActive) : true;

    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const slugSource =
      typeof body?.slug === 'string' && body.slug.trim() ? body.slug.trim() : name;
    const slug = await ensureUniqueAlbumSlug(slugSource);

    const maxSort = await prisma.galleryAlbum.aggregate({ _max: { sortOrder: true } });
    const nextSortOrder = (maxSort._max.sortOrder ?? -1) + 1;

    const album = await prisma.galleryAlbum.create({
      data: {
        name,
        slug,
        description,
        isActive,
        sortOrder: nextSortOrder,
      },
      include: { images: true },
    });

    revalidatePublicPages();
    return NextResponse.json({ album }, { status: 201 });
  } catch (error) {
    console.error('Failed to create gallery album:', error);
    return NextResponse.json({ error: 'Failed to create gallery album' }, { status: 500 });
  }
}
