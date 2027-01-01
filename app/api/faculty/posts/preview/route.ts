import { NextResponse } from 'next/server';
import { getFacultySession } from '@/lib/api-auth';
import { extractPostLinkPreview } from '@/lib/post-preview';

export async function POST(request: Request) {
  try {
    const session = await getFacultySession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
    if (!rawUrl) {
      return NextResponse.json({ error: 'Please provide a post URL to preview.' }, { status: 400 });
    }

    const preview = await extractPostLinkPreview(rawUrl);
    return NextResponse.json(preview);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to extract post preview.';
    const status = message.toLowerCase().includes('valid public') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
