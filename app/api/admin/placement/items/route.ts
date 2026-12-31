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

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const typeFilter = normalizePlacementType(searchParams.get('type'));

    const items = await prisma.placementItem.findMany({
      where: typeFilter ? { type: typeFilter } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    return NextResponse.json({ items });
  } catch (error) {
    console.error('Failed to list placement items:', error);
    return NextResponse.json({ error: 'Failed to load placement items' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const savedPaths: string[] = [];

  try {
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });
    }

    const formData = await req.formData();
    const type = normalizePlacementType(formData.get('type'));
    if (!type) {
      return NextResponse.json(
        { error: 'Valid type (COORDINATOR, PLACEMENT_PHOTO, or BROCHURE) is required' },
        { status: 400 }
      );
    }

    const rawTitle = formData.get('title');
    const sharedTitle = typeof rawTitle === 'string' ? rawTitle.trim() : '';
    const rawSubtitle = formData.get('subtitle');
    const subtitle =
      typeof rawSubtitle === 'string' && rawSubtitle.trim() ? rawSubtitle.trim() : null;
    const rawBatch = formData.get('batch');
    const batch = typeof rawBatch === 'string' && rawBatch.trim() ? rawBatch.trim() : null;
    const rawEmail = formData.get('contactEmail');
    const contactEmail =
      typeof rawEmail === 'string' && rawEmail.trim() ? rawEmail.trim() : null;
    const rawVisible = formData.get('isVisible');
    const isVisible =
      rawVisible !== null ? rawVisible !== 'false' && rawVisible !== '0' : true;

    const files: File[] = [];
    for (const entry of [...formData.getAll('files'), ...formData.getAll('file')]) {
      if (entry instanceof File && entry.size > 0) {
        files.push(entry);
      }
    }
    const rawTitles = formData.getAll('titles');

    if (files.length === 0) {
      return NextResponse.json({ error: 'Please select a file to upload' }, { status: 400 });
    }

    if (type === 'BROCHURE') {
      if (!sharedTitle) {
        return NextResponse.json({ error: 'Brochure title is required' }, { status: 400 });
      }
      let savedPdf: string;
      try {
        savedPdf = await savePlacementPdf(files[0], 'brochure');
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Invalid PDF upload' },
          { status: 400 }
        );
      }
      savedPaths.push(savedPdf);

      const maxSort = await prisma.placementItem.aggregate({
        where: { type },
        _max: { sortOrder: true },
      });
      const sortOrder = (maxSort._max.sortOrder ?? -1) + 1;

      const created = await prisma.placementItem.create({
        data: {
          type,
          title: sharedTitle,
          subtitle,
          batch: null,
          filePath: savedPdf,
          contactEmail: null,
          sortOrder,
          isVisible,
        },
      });

      revalidatePublicPages();
      return NextResponse.json({ item: created, items: [created], count: 1 }, { status: 201 });
    }

    if (type === 'COORDINATOR' && !sharedTitle) {
      return NextResponse.json({ error: 'Coordinator name is required' }, { status: 400 });
    }

    for (let i = 0; i < files.length; i += 1) {
      let savedImage: string;
      try {
        savedImage = await savePlacementImage(
          files[i],
          type === 'COORDINATOR' ? `coord_${i}` : `placement_${i}`
        );
      } catch (err) {
        await Promise.all(savedPaths.map((p) => cleanupPlacementFile(p)));
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Invalid image upload' },
          { status: 400 }
        );
      }
      savedPaths.push(savedImage);
    }

    const maxSort = await prisma.placementItem.aggregate({
      where: { type },
      _max: { sortOrder: true },
    });
    const baseOrder = (maxSort._max.sortOrder ?? -1) + 1;

    const created = await prisma.$transaction(
      savedPaths.map((filePath, idx) => {
        const entryTitle = rawTitles[idx];
        const title =
          typeof entryTitle === 'string' && entryTitle.trim()
            ? entryTitle.trim()
            : sharedTitle ||
              (batch
                ? `${batch} Placement Highlight`
                : `Placement Photo ${baseOrder + idx + 1}`);
        return prisma.placementItem.create({
          data: {
            type,
            title,
            subtitle,
            batch: type === 'PLACEMENT_PHOTO' ? batch : null,
            filePath,
            contactEmail: type === 'COORDINATOR' ? contactEmail : null,
            sortOrder: baseOrder + idx,
            isVisible,
          },
        });
      })
    );

    revalidatePublicPages();
    return NextResponse.json(
      { items: created, item: created[0], count: created.length },
      { status: 201 }
    );
  } catch (error) {
    await Promise.all(savedPaths.map((p) => cleanupPlacementFile(p)));
    console.error('Failed to create placement item:', error);
    return NextResponse.json({ error: 'Failed to create placement item' }, { status: 500 });
  }
}
