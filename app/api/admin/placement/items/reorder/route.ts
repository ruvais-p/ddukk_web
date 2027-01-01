import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { revalidatePublicPages } from '@/lib/public-cache';
import { parseReorderItems } from '@/lib/gallery';

export async function PUT(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const items = parseReorderItems<number>(body, 'int');
    if (!items) {
      return NextResponse.json({ error: 'Invalid items array' }, { status: 400 });
    }

    await prisma.$transaction(
      items.map((item) =>
        prisma.placementItem.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to reorder placement items:', error);
    return NextResponse.json({ error: 'Failed to reorder placement items' }, { status: 500 });
  }
}
