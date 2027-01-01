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

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let newlySavedLogo: string | null = null;

  try {
    const { id } = await context.params;
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid recruiter ID' }, { status: 400 });
    }

    const existing = await prisma.placementRecruiter.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ error: 'Recruiter not found' }, { status: 404 });
    }

    const contentType = req.headers.get('content-type') || '';
    let nextName = existing.name;
    let nextWebsite = existing.websiteUrl;
    let nextVisible = existing.isVisible;
    let nextLogoPath = existing.logoPath;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const rawName = formData.get('name');
      if (typeof rawName === 'string' && rawName.trim()) {
        nextName = rawName.trim();
      }
      if (formData.has('websiteUrl')) {
        const rawWebsite = formData.get('websiteUrl');
        if (typeof rawWebsite === 'string' && rawWebsite.trim()) {
          const safe = sanitizeWebUrl(rawWebsite, false);
          if (!safe) {
            return NextResponse.json({ error: 'Invalid website URL' }, { status: 400 });
          }
          nextWebsite = safe;
        } else {
          nextWebsite = null;
        }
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
        if (file.size > PLACEMENT_MAX_IMAGE_BYTES) {
          return NextResponse.json({ error: 'Image exceeds 10 MB limit' }, { status: 400 });
        }
        const suffix = crypto.randomBytes(3).toString('hex');
        const saved = await saveImageAsWebp(
          file,
          PLACEMENT_UPLOAD_DIR,
          `recruiter_${numericId}_${suffix}`,
          { quality: 90, maxWidth: 600 }
        );
        newlySavedLogo = saved.relativePath;
        nextLogoPath = saved.relativePath;
      }
    } else {
      const body = await req.json();
      if (typeof body?.name === 'string' && body.name.trim()) {
        nextName = body.name.trim();
      }
      if (body?.websiteUrl !== undefined) {
        if (typeof body.websiteUrl === 'string' && body.websiteUrl.trim()) {
          const safe = sanitizeWebUrl(body.websiteUrl, false);
          if (!safe) {
            return NextResponse.json({ error: 'Invalid website URL' }, { status: 400 });
          }
          nextWebsite = safe;
        } else {
          nextWebsite = null;
        }
      }
      if (body?.isVisible !== undefined) {
        nextVisible = Boolean(body.isVisible);
      }
    }

    const updated = await prisma.placementRecruiter.update({
      where: { id: numericId },
      data: {
        name: nextName,
        websiteUrl: nextWebsite,
        isVisible: nextVisible,
        logoPath: nextLogoPath,
      },
    });

    if (nextLogoPath !== existing.logoPath) {
      await cleanupPlacementFile(existing.logoPath);
    }

    revalidatePublicPages();
    return NextResponse.json({ recruiter: updated });
  } catch (error) {
    if (newlySavedLogo) {
      await cleanupPlacementFile(newlySavedLogo);
    }
    console.error('Failed to update recruiter:', error);
    return NextResponse.json({ error: 'Failed to update recruiter' }, { status: 500 });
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
      return NextResponse.json({ error: 'Invalid recruiter ID' }, { status: 400 });
    }

    const existing = await prisma.placementRecruiter.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ error: 'Recruiter not found' }, { status: 404 });
    }

    await prisma.placementRecruiter.delete({ where: { id: numericId } });
    await cleanupPlacementFile(existing.logoPath);

    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete recruiter:', error);
    return NextResponse.json({ error: 'Failed to delete recruiter' }, { status: 500 });
  }
}
