import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { revalidatePublicPages } from '@/lib/public-cache';
import { authenticateAdmin } from '@/lib/api-auth';

// PUT /api/admin/clubs/reorder - Reorder student clubs
export async function PUT(request: Request) {
  const admin = await authenticateAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { items } = body as { items: Array<{ id: string; sortOrder: number }> };

    if (!Array.isArray(items)) {
      return NextResponse.json({ error: 'Items array is required for reordering' }, { status: 400 });
    }

    await prisma.$transaction(
      items.map((item) =>
        prisma.club.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    revalidatePublicPages();
    return NextResponse.json({
      success: true,
      message: 'Clubs reordered successfully',
    });
  } catch (error) {
    console.error('Error reordering clubs:', error);
    return NextResponse.json(
      { error: 'Failed to reorder clubs' },
      { status: 500 }
    );
  }
}
