import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { isAllowedImageType, saveImageAsWebp } from '@/lib/image';
import { revalidatePublicPages } from '@/lib/public-cache';
import {
  cleanupGalleryImageFile,
  GALLERY_MAX_FILE_SIZE,
  GALLERY_UPLOAD_DIR,
} from '@/lib/gallery';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let newlySavedPath: string | null = null;

  try {
    const { id } = await context.params;
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid image ID' }, { status: 400 });
    }

    const existing = await prisma.galleryImage.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const contentType = req.headers.get('content-type') || '';
    let nextAlbumId = existing.albumId;
    let nextCaption = existing.caption;
    let nextVisible = existing.isVisible;
    let nextImagePath = existing.imagePath;
    let nextSortOrder = existing.sortOrder;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      if (formData.has('albumId')) {
        const parsedAlbumId = formData.get('albumId');
        if (typeof parsedAlbumId !== 'string' || !parsedAlbumId.trim()) {
          return NextResponse.json({ error: 'Invalid target albumId' }, { status: 400 });
        }
        nextAlbumId = parsedAlbumId.trim();
      }
      if (formData.has('caption')) {
        const rawCaption = formData.get('caption');
        nextCaption = typeof rawCaption === 'string' && rawCaption.trim() ? rawCaption.trim() : null;
      }
      if (formData.has('isVisible')) {
        const rawVisible = formData.get('isVisible');
        nextVisible = rawVisible !== 'false' && rawVisible !== '0';
      }

      const file = formData.get('file');
      if (file instanceof File && file.size > 0) {
        if (!isAllowedImageType(file.type || file.name)) {
          return NextResponse.json({ error: 'Unsupported image format' }, { status: 400 });
        }
        if (file.size > GALLERY_MAX_FILE_SIZE) {
          return NextResponse.json({ error: 'Image exceeds 10 MB limit' }, { status: 400 });
        }
        const suffix = crypto.randomBytes(3).toString('hex');
        const saved = await saveImageAsWebp(
          file,
          GALLERY_UPLOAD_DIR,
          `gallery_${numericId}_${suffix}`,
          { quality: 85, maxWidth: 1920 }
        );
        newlySavedPath = saved.relativePath;
        nextImagePath = saved.relativePath;
      }
    } else {
      const body = await req.json();
      if (body?.albumId !== undefined) {
        if (typeof body.albumId !== 'string' || !body.albumId.trim()) {
          return NextResponse.json({ error: 'Invalid target albumId' }, { status: 400 });
        }
        nextAlbumId = body.albumId.trim();
      }
      if (body?.caption !== undefined) {
        nextCaption =
          typeof body.caption === 'string' && body.caption.trim() ? body.caption.trim() : null;
      }
      if (body?.isVisible !== undefined) {
        nextVisible = Boolean(body.isVisible);
      }
    }

    if (nextAlbumId !== existing.albumId) {
      const targetAlbum = await prisma.galleryAlbum.findUnique({ where: { id: nextAlbumId } });
      if (!targetAlbum) {
        if (newlySavedPath) await cleanupGalleryImageFile(newlySavedPath);
        return NextResponse.json({ error: 'Target album not found' }, { status: 404 });
      }
      const maxSort = await prisma.galleryImage.aggregate({
        where: { albumId: nextAlbumId },
        _max: { sortOrder: true },
      });
      nextSortOrder = (maxSort._max.sortOrder ?? -1) + 1;
    }

    const updated = await prisma.galleryImage.update({
      where: { id: numericId },
      data: {
        albumId: nextAlbumId,
        caption: nextCaption,
        isVisible: nextVisible,
        imagePath: nextImagePath,
        sortOrder: nextSortOrder,
      },
    });

    if (nextImagePath !== existing.imagePath) {
      await cleanupGalleryImageFile(existing.imagePath);
    }

    revalidatePublicPages();
    return NextResponse.json({ image: updated });
  } catch (error) {
    if (newlySavedPath) {
      await cleanupGalleryImageFile(newlySavedPath);
    }
    console.error('Failed to update gallery image:', error);
    return NextResponse.json({ error: 'Failed to update gallery image' }, { status: 500 });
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
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid image ID' }, { status: 400 });
    }

    const existing = await prisma.galleryImage.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    await prisma.galleryImage.delete({ where: { id: numericId } });
    await cleanupGalleryImageFile(existing.imagePath);

    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete gallery image:', error);
    return NextResponse.json({ error: 'Failed to delete gallery image' }, { status: 500 });
  }
}
