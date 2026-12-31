import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { revalidatePublicPages } from '@/lib/public-cache';
import {
  cleanupPlacementFile,
  normalizePlacementType,
  savePlacementImage,
  savePlacementPdf,
} from '@/lib/placement';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let newlySavedFile: string | null = null;

  try {
    const { id } = await context.params;
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const existing = await prisma.placementItem.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ error: 'Placement item not found' }, { status: 404 });
    }

    const contentType = req.headers.get('content-type') || '';
    let nextTitle = existing.title;
    let nextSubtitle = existing.subtitle;
    let nextBatch = existing.batch;
    let nextEmail = existing.contactEmail;
    let nextVisible = existing.isVisible;
    let nextFilePath = existing.filePath;
    const itemType = normalizePlacementType(existing.type) ?? 'PLACEMENT_PHOTO';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const rawTitle = formData.get('title');
      if (typeof rawTitle === 'string' && rawTitle.trim()) {
        nextTitle = rawTitle.trim();
      }
      if (formData.has('subtitle')) {
        const rawSubtitle = formData.get('subtitle');
        nextSubtitle =
          typeof rawSubtitle === 'string' && rawSubtitle.trim() ? rawSubtitle.trim() : null;
      }
      if (formData.has('batch')) {
        const rawBatch = formData.get('batch');
        nextBatch =
          typeof rawBatch === 'string' && rawBatch.trim() ? rawBatch.trim() : null;
      }
      if (formData.has('contactEmail')) {
        const rawEmail = formData.get('contactEmail');
        nextEmail =
          typeof rawEmail === 'string' && rawEmail.trim() ? rawEmail.trim() : null;
      }
      if (formData.has('isVisible')) {
        const rawVisible = formData.get('isVisible');
        nextVisible = rawVisible !== 'false' && rawVisible !== '0';
      }

      const file = formData.get('file');
      if (file instanceof File && file.size > 0) {
        try {
          newlySavedFile =
            itemType === 'BROCHURE'
              ? await savePlacementPdf(file, `brochure_${numericId}`)
              : await savePlacementImage(file, `item_${numericId}`);
          nextFilePath = newlySavedFile;
        } catch (err) {
          return NextResponse.json(
            { error: err instanceof Error ? err.message : 'Invalid file upload' },
            { status: 400 }
          );
        }
      }
    } else {
      const body = await req.json();
      if (typeof body?.title === 'string' && body.title.trim()) {
        nextTitle = body.title.trim();
      }
      if (body?.subtitle !== undefined) {
        nextSubtitle =
          typeof body.subtitle === 'string' && body.subtitle.trim()
            ? body.subtitle.trim()
            : null;
      }
      if (body?.batch !== undefined) {
        nextBatch =
          typeof body.batch === 'string' && body.batch.trim() ? body.batch.trim() : null;
      }
      if (body?.contactEmail !== undefined) {
        nextEmail =
          typeof body.contactEmail === 'string' && body.contactEmail.trim()
            ? body.contactEmail.trim()
            : null;
      }
      if (body?.isVisible !== undefined) {
        nextVisible = Boolean(body.isVisible);
      }
    }

    const updated = await prisma.placementItem.update({
      where: { id: numericId },
      data: {
        title: nextTitle,
        subtitle: nextSubtitle,
        batch: itemType === 'PLACEMENT_PHOTO' ? nextBatch : null,
        contactEmail: itemType === 'COORDINATOR' ? nextEmail : null,
        isVisible: nextVisible,
        filePath: nextFilePath,
      },
    });

    if (nextFilePath !== existing.filePath) {
      await cleanupPlacementFile(existing.filePath);
    }

    revalidatePublicPages();
    return NextResponse.json({ item: updated });
  } catch (error) {
    if (newlySavedFile) {
      await cleanupPlacementFile(newlySavedFile);
    }
    console.error('Failed to update placement item:', error);
    return NextResponse.json({ error: 'Failed to update placement item' }, { status: 500 });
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
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const existing = await prisma.placementItem.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ error: 'Placement item not found' }, { status: 404 });
    }

    await prisma.placementItem.delete({ where: { id: numericId } });
    await cleanupPlacementFile(existing.filePath);

    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete placement item:', error);
    return NextResponse.json({ error: 'Failed to delete placement item' }, { status: 500 });
  }
}
