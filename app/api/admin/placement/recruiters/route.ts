import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { isAllowedImageType, saveImageAsWebp } from '@/lib/image';
import { sanitizeWebUrl } from '@/lib/url-security';
import { revalidatePublicPages } from '@/lib/public-cache';
import {
  cleanupPlacementFile,
  PLACEMENT_MAX_IMAGE_BYTES,
  PLACEMENT_UPLOAD_DIR,
} from '@/lib/placement';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const recruiters = await prisma.placementRecruiter.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    return NextResponse.json({ recruiters });
  } catch (error) {
    console.error('Failed to load recruiters:', error);
    return NextResponse.json({ error: 'Failed to load recruiters' }, { status: 500 });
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
      return NextResponse.json(
        { error: 'Expected multipart/form-data with logo upload' },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const rawName = formData.get('name');
    const singleName = typeof rawName === 'string' ? rawName.trim() : '';
    const rawWebsite = formData.get('websiteUrl');
    const websiteUrl = rawWebsite ? sanitizeWebUrl(rawWebsite, false) : null;
    if (rawWebsite && typeof rawWebsite === 'string' && rawWebsite.trim() && !websiteUrl) {
      return NextResponse.json({ error: 'Invalid website URL' }, { status: 400 });
    }
    const rawVisible = formData.get('isVisible');
    const isVisible =
      rawVisible !== null ? rawVisible !== 'false' && rawVisible !== '0' : true;

    const files: File[] = [];
    for (const entry of [...formData.getAll('files'), ...formData.getAll('file')]) {
      if (entry instanceof File && entry.size > 0) {
        files.push(entry);
      }
    }
    const rawNames = formData.getAll('names');

    if (files.length === 0) {
      return NextResponse.json({ error: 'Please select at least one logo image' }, { status: 400 });
    }

    for (const file of files) {
      if (!isAllowedImageType(file.type || file.name)) {
        return NextResponse.json(
          { error: `Unsupported image format: ${file.name}` },
          { status: 400 }
        );
      }
      if (file.size > PLACEMENT_MAX_IMAGE_BYTES) {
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
        PLACEMENT_UPLOAD_DIR,
        `recruiter_${i}_${suffix}`,
        { quality: 90, maxWidth: 600 }
      );
      savedPaths.push(saved.relativePath);
    }

    const maxSort = await prisma.placementRecruiter.aggregate({ _max: { sortOrder: true } });
    const baseOrder = (maxSort._max.sortOrder ?? -1) + 1;

    const created = await prisma.$transaction(
      savedPaths.map((logoPath, idx) => {
        const entryName = rawNames[idx];
        const fallbackFromFile = files[idx].name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        const name =
          typeof entryName === 'string' && entryName.trim()
            ? entryName.trim()
            : singleName || fallbackFromFile || `Recruiter ${baseOrder + idx + 1}`;
        return prisma.placementRecruiter.create({
          data: {
            name,
            logoPath,
            websiteUrl: files.length === 1 ? websiteUrl : null,
            isVisible,
            sortOrder: baseOrder + idx,
          },
        });
      })
    );

    revalidatePublicPages();
    return NextResponse.json(
      { recruiters: created, recruiter: created[0], count: created.length },
      { status: 201 }
    );
  } catch (error) {
    await Promise.all(savedPaths.map((p) => cleanupPlacementFile(p)));
    console.error('Failed to add recruiter:', error);
    return NextResponse.json({ error: 'Failed to add recruiter' }, { status: 500 });
  }
}
