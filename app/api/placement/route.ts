import { NextResponse } from 'next/server';
import { getPublicPlacementData } from '@/lib/placement';

export const revalidate = 60;

export async function GET() {
  try {
    const data = await getPublicPlacementData();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to load placement data:', error);
    return NextResponse.json({ error: 'Failed to load placement data' }, { status: 500 });
  }
}
