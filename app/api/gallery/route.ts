import { NextResponse } from 'next/server';
import { getPublicGalleryAlbums } from '@/lib/gallery';

export const revalidate = 60;

export async function GET() {
  try {
    const albums = await getPublicGalleryAlbums();
    return NextResponse.json({ albums });
  } catch (error) {
    console.error('Failed to load public gallery:', error);
    return NextResponse.json({ error: 'Failed to load gallery' }, { status: 500 });
  }
}
