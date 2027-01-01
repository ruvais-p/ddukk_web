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

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const savedPaths: string[] = [];

  try {
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Expected multipart/form-data image upload' },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const albumIdRaw = formData.get('albumId');
    const rawCaption = formData.get('caption');
    const sharedCaption =
      typeof rawCaption === 'string' && rawCaption.trim() ? rawCaption.trim() : null;
    const rawCaptions = formData.getAll('captions');
    const rawVisible = formData.get('isVisible');
    const isVisible =
      rawVisible !== null ? rawVisible !== 'false' && rawVisible !== '0' : true;

    const files: File[] = [];
    for (const entry of [...formData.getAll('files'), ...formData.getAll('file')]) {
      if (entry instanceof File && entry.size > 0) {
        files.push(entry);
      }
    }

    const albumId = typeof albumIdRaw === 'string' ? albumIdRaw.trim() : '';
    if (!albumId) {
      return NextResponse.json({ error: 'Valid albumId is required' }, { status: 400 });
    }

    const album = await prisma.galleryAlbum.findUnique({ where: { id: albumId } });
    if (!album) {
      return NextResponse.json({ error: 'Album not found' }, { status: 404 });
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: 'Please select at least one image file to upload' },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (!isAllowedImageType(file.type || file.name)) {
        return NextResponse.json(
          { error: `Unsupported image format: ${file.name}` },
          { status: 400 }
        );
      }
      if (file.size > GALLERY_MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `Image exceeds 10 MB limit: ${file.name}` },
          { status: 400 }
        );
      }
    }

    for (let i = 0; i < files.length; i += 1) {
      const suffix = crypto.randomBytes(3).toString('hex');
      const saved = await saveImageAsWebp(
        files[i],
        GALLERY_UPLOAD_DIR,
        `gallery_${album.slug}_${i}_${suffix}`,
        { quality: 85, maxWidth: 1920 }
      );
      savedPaths.push(saved.relativePath);
    }

    const maxSort = await prisma.galleryImage.aggregate({
      where: { albumId },
      _max: { sortOrder: true },
    });
    const baseOrder = (maxSort._max.sortOrder ?? -1) + 1;

    const created = await prisma.$transaction(
      savedPaths.map((imagePath, idx) => {
        const entryCaption = rawCaptions[idx];
        const itemCaption =
          typeof entryCaption === 'string' && entryCaption.trim()
            ? entryCaption.trim()
            : sharedCaption;
        return prisma.galleryImage.create({
          data: {
            albumId,
            imagePath,
            caption: itemCaption,
            isVisible,
            sortOrder: baseOrder + idx,
          },
        });
      })
    );

    revalidatePublicPages();
    return NextResponse.json(
      { images: created, image: created[0], count: created.length },
      { status: 201 }
    );
  } catch (error) {
    await Promise.all(savedPaths.map((p) => cleanupGalleryImageFile(p)));
    console.error('Failed to upload gallery image(s):', error);
    return NextResponse.json({ error: 'Failed to add gallery image' }, { status: 500 });
  }
}
