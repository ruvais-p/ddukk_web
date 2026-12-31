import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { revalidatePublicPages } from '@/lib/public-cache';
import { cleanupGalleryImageFile, ensureUniqueAlbumSlug } from '@/lib/gallery';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const albumId = id?.trim();
    if (!albumId) {
      return NextResponse.json({ error: 'Invalid album ID' }, { status: 400 });
    }

    const existing = await prisma.galleryAlbum.findUnique({ where: { id: albumId } });
    if (!existing) {
      return NextResponse.json({ error: 'Album not found' }, { status: 404 });
    }

    const body = await req.json();
    const rawName = typeof body?.name === 'string' ? body.name : body?.title;
    const name =
      typeof rawName === 'string' && rawName.trim() ? rawName.trim() : existing.name;
    const description =
      body?.description !== undefined
        ? typeof body.description === 'string' && body.description.trim()
          ? body.description.trim()
          : null
        : existing.description;
    const isActive =
      body?.isActive !== undefined ? Boolean(body.isActive) : existing.isActive;

    const slugSource =
      typeof body?.slug === 'string' && body.slug.trim()
        ? body.slug.trim()
        : name !== existing.name
          ? name
          : existing.slug;
    const slug = await ensureUniqueAlbumSlug(slugSource, albumId);

    const album = await prisma.galleryAlbum.update({
      where: { id: albumId },
      data: { name, slug, description, isActive },
      include: {
        images: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
      },
    });

    revalidatePublicPages();
    return NextResponse.json({ album });
  } catch (error) {
    console.error('Failed to update gallery album:', error);
    return NextResponse.json({ error: 'Failed to update gallery album' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const albumId = id?.trim();
    if (!albumId) {
      return NextResponse.json({ error: 'Invalid album ID' }, { status: 400 });
    }

    const existing = await prisma.galleryAlbum.findUnique({
      where: { id: albumId },
      include: { images: { select: { imagePath: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Album not found' }, { status: 404 });
    }

    await prisma.galleryAlbum.delete({ where: { id: albumId } });
    await Promise.all(
      existing.images.map((img) => cleanupGalleryImageFile(img.imagePath))
    );

    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete gallery album:', error);
    return NextResponse.json({ error: 'Failed to delete gallery album' }, { status: 500 });
  }
}
