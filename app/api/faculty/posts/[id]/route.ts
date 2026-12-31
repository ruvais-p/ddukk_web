import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getFacultySession } from '@/lib/api-auth';
import { detectPostPlatform } from '@/lib/faculty-posts';
import { revalidatePublicPages } from '@/lib/public-cache';
import { sanitizeWebUrl } from '@/lib/url-security';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getFacultySession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.facultyPost.findUnique({ where: { id } });
    if (!existing || existing.facultyId !== session.id) {
      return NextResponse.json({ error: 'Post not found or access denied.' }, { status: 404 });
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (body?.postUrl !== undefined) {
      const cleanUrl = sanitizeWebUrl(body.postUrl, false);
      if (!cleanUrl) {
        return NextResponse.json({ error: 'A valid http:// or https:// post URL is required.' }, { status: 400 });
      }
      const detected = detectPostPlatform(cleanUrl);
      updateData.postUrl = cleanUrl;
      updateData.platform =
        typeof body?.platform === 'string' && body.platform.trim()
          ? body.platform.trim().slice(0, 80)
          : detected.platform;
      updateData.siteName =
        typeof body?.siteName === 'string' && body.siteName.trim()
          ? body.siteName.trim().slice(0, 120)
          : detected.siteName;
    } else {
      if (body?.platform !== undefined) {
        updateData.platform = typeof body.platform === 'string' && body.platform.trim() ? body.platform.trim().slice(0, 80) : existing.platform;
      }
      if (body?.siteName !== undefined) {
        updateData.siteName = typeof body.siteName === 'string' && body.siteName.trim() ? body.siteName.trim().slice(0, 120) : null;
      }
    }

    if (body?.previewTitle !== undefined) {
      updateData.previewTitle = typeof body.previewTitle === 'string' && body.previewTitle.trim() ? body.previewTitle.trim().slice(0, 240) : null;
    }
    if (body?.previewDescription !== undefined) {
      updateData.previewDescription = typeof body.previewDescription === 'string' && body.previewDescription.trim() ? body.previewDescription.trim().slice(0, 1000) : null;
    }
    if (body?.previewImage !== undefined) {
      updateData.previewImage = body.previewImage ? sanitizeWebUrl(body.previewImage, false) : null;
    }
    if (body?.caption !== undefined) {
      updateData.caption = typeof body.caption === 'string' && body.caption.trim() ? body.caption.trim().slice(0, 1000) : null;
    }
    if (typeof body?.isVisible === 'boolean') {
      updateData.isVisible = body.isVisible;
    }

    const updated = await prisma.facultyPost.update({
      where: { id },
      data: updateData,
    });

    revalidatePublicPages();
    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/faculty/posts/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update faculty post' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getFacultySession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.facultyPost.findUnique({ where: { id } });
    if (!existing || existing.facultyId !== session.id) {
      return NextResponse.json({ error: 'Post not found or access denied.' }, { status: 404 });
    }

    await prisma.facultyPost.delete({ where: { id } });
    revalidatePublicPages();
    return NextResponse.json({ message: 'Post deleted successfully.' });
  } catch (error) {
    console.error('DELETE /api/faculty/posts/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete faculty post' }, { status: 500 });
  }
}
