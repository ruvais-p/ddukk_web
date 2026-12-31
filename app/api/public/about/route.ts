import { NextResponse } from 'next/server';
import { prisma } from '@/lib/public-prisma';
import { about as defaultAboutContent } from '@/lib/ddu-content';

export async function GET() {
  try {
    const aboutRecord = await prisma.aboutUs.findFirst({
      orderBy: { id: 'asc' },
    });

    if (!aboutRecord) {
      // Default fallback content if database table is empty
      return NextResponse.json({
        id: 1,
        content: defaultAboutContent,
        image: '/ddu/entrance.png',
        updatedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json(aboutRecord);
  } catch (error) {
    console.error('Error fetching public about us data:', error);
    return NextResponse.json(
      { error: 'Failed to load about us details' },
      { status: 500 }
    );
  }
}
