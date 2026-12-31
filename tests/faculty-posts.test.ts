import assert from 'node:assert/strict';
import test from 'node:test';
import { PrismaClient } from '@prisma/client';
import { detectPostPlatform, getUrlHostname } from '../lib/faculty-posts';
import { extractPostLinkPreview } from '../lib/post-preview';

test('detectPostPlatform identifies LinkedIn and major social/academic hosts', () => {
  assert.deepEqual(
    detectPostPlatform('https://www.linkedin.com/posts/someone_example-activity-123'),
    { platform: 'LinkedIn', siteName: 'LinkedIn' }
  );
  assert.deepEqual(
    detectPostPlatform('https://lnkd.in/abc123'),
    { platform: 'LinkedIn', siteName: 'LinkedIn' }
  );
  assert.deepEqual(
    detectPostPlatform('https://youtu.be/dQw4w9WgXcQ'),
    { platform: 'YouTube', siteName: 'YouTube' }
  );
  assert.deepEqual(
    detectPostPlatform('https://x.com/example/status/123'),
    { platform: 'X (Twitter)', siteName: 'X' }
  );
  assert.deepEqual(
    detectPostPlatform('https://www.researchgate.net/publication/123'),
    { platform: 'ResearchGate', siteName: 'ResearchGate' }
  );
  assert.deepEqual(
    detectPostPlatform('https://www.cusat.ac.in/news'),
    { platform: 'External Post', siteName: 'cusat.ac.in' }
  );
  assert.equal(getUrlHostname('https://www.linkedin.com/in/test'), 'linkedin.com');
});

test('extractPostLinkPreview rejects private, loopback, and non-HTTP(S) URLs', async () => {
  const dangerousUrls = [
    'http://localhost:3000/secret',
    'http://127.0.0.1:55432/',
    'http://169.254.169.254/latest/meta-data/',
    'http://192.168.1.10/admin',
    'http://[::1]/admin',
    'ftp://example.com/file',
    'javascript:alert(1)',
  ];

  for (const url of dangerousUrls) {
    await assert.rejects(
      () => extractPostLinkPreview(url),
      /valid public/i,
      `Expected SSRF guard to reject ${url}`
    );
  }
});

test('FacultyPost Prisma CRUD and public visibility query work end-to-end', async () => {
  const prisma = new PrismaClient();
  let createdPostId: string | null = null;

  try {
    const faculty = await prisma.faculty.findFirst({
      where: { isActive: true },
      select: { id: true },
    });

    if (!faculty) {
      return;
    }

    const created = await prisma.facultyPost.create({
      data: {
        facultyId: faculty.id,
        postUrl: 'https://www.linkedin.com/posts/ddukk-cusat-test-post',
        platform: 'LinkedIn',
        siteName: 'LinkedIn',
        previewTitle: 'Verification Post Title',
        previewDescription: 'Automated test post preview snapshot.',
        caption: 'Test note',
        isVisible: true,
        sortOrder: -999,
      },
    });
    createdPostId = created.id;

    const visiblePosts = await prisma.facultyPost.findMany({
      where: { facultyId: faculty.id, isVisible: true },
      select: { id: true, postUrl: true, previewTitle: true },
    });
    assert.ok(visiblePosts.some((p) => p.id === created.id));

    await prisma.facultyPost.update({
      where: { id: created.id },
      data: { isVisible: false, previewTitle: 'Updated Hidden Title' },
    });

    const visibleAfterHide = await prisma.facultyPost.findMany({
      where: { facultyId: faculty.id, isVisible: true },
      select: { id: true },
    });
    assert.equal(
      visibleAfterHide.some((p) => p.id === created.id),
      false
    );
  } finally {
    if (createdPostId) {
      await prisma.facultyPost.delete({ where: { id: createdPostId } }).catch(() => undefined);
    }
    await prisma.$disconnect();
  }
});
