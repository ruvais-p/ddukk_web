import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextRequest } from 'next/server';
import { readJsonBody, readFormBody, RequestValidationError } from '../lib/request-security';
import { isValidNewPassword } from '../lib/password-policy';
import { isValidEmail } from '../lib/email-security';
import { convertToWebpBuffer } from '../lib/image';
import { saveProofDocument } from '../lib/proof-upload';
import { createUploadFilename, resolveUploadedFile } from '../lib/file-security';
import { sanitizeWebUrl } from '../lib/url-security';
import { consumeRateLimit, clearRateLimit, getClientAddress } from '../lib/rate-limit';
import { proxy } from '../proxy';
import { parseInlineMarkdown } from '../lib/markdown';

function jsonRequest(body: string, headers: Record<string, string> = {}) {
  return new Request('https://physics.example/api/test', {
    method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers },
  });
}

test('JSON parsing rejects oversized bodies even when Content-Length lies or is absent', async () => {
  for (const headers of [{}, { 'content-length': '1' }] as Record<string, string>[]) {
    await assert.rejects(readJsonBody(jsonRequest(JSON.stringify({ text: 'a'.repeat(100) }), headers), 32),
      (error: unknown) => error instanceof RequestValidationError && error.status === 413);
  }
  assert.deepEqual(await readJsonBody(jsonRequest('{"title":"Physics"}')), { title: 'Physics' });
});

test('JSON parsing rejects malformed payloads, non-objects and simple form content types', async () => {
  for (const body of ['{', 'null', '[]', '"text"']) {
    await assert.rejects(readJsonBody(jsonRequest(body)), RequestValidationError);
  }
  await assert.rejects(readJsonBody(jsonRequest('{}', { 'content-type': 'text/plain' })),
    (error: unknown) => error instanceof RequestValidationError && error.status === 415);
});

test('multipart parsing preserves fields and files and rejects malformed boundaries', async () => {
  const form = new FormData();
  form.set('title', 'Physics');
  form.set('proof', new Blob(['%PDF-test'], { type: 'application/pdf' }), 'proof.pdf');
  const parsed = await readFormBody(new Request('https://physics.example', { method: 'POST', body: form }));
  assert.equal(parsed.get('title'), 'Physics');
  assert.equal(await (parsed.get('proof') as globalThis.File).text(), '%PDF-test');
  await assert.rejects(readFormBody(new Request('https://physics.example', {
    method: 'POST', body: 'invalid', headers: { 'content-type': 'multipart/form-data' },
  })), RequestValidationError);
});

test('streamed multipart bodies are cancelled when the byte limit is exceeded', async () => {
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) { controller.enqueue(new Uint8Array(1024 * 1024)); },
    cancel() { cancelled = true; },
  });
  const request = new Request('https://physics.example', {
    method: 'POST', body, duplex: 'half',
    headers: { 'content-type': 'multipart/form-data; boundary=test' },
  } as RequestInit);
  await assert.rejects(readFormBody(request),
    (error: unknown) => error instanceof RequestValidationError && error.status === 413);
  assert.equal(cancelled, true);
});

test('password validation respects bcrypt UTF-8 byte boundaries', () => {
  assert.equal(isValidNewPassword('a'.repeat(11)), false);
  assert.equal(isValidNewPassword('a'.repeat(72)), true);
  assert.equal(isValidNewPassword('a'.repeat(73)), false);
  assert.equal(isValidNewPassword('é'.repeat(36)), true);
  assert.equal(isValidNewPassword('é'.repeat(37)), false);
  assert.equal(isValidNewPassword(null), false);
});

test('email validation permits a single mailbox and rejects recipient/header injection', () => {
  assert.equal(isValidEmail('research+inquiry@example.edu'), true);
  for (const email of ['victim,attacker@example.edu', 'victim;attacker@example.edu',
    'Name <user@example.edu>', 'user@example.edu\r\nBcc:other@example.edu', 'user@-example.edu']) {
    assert.equal(isValidEmail(email), false, email);
  }
});

test('proof uploads reject HTML, SVG, disguised PDFs and oversized files before writing', async () => {
  for (const file of [
    new File(['<script>alert(1)</script>'], 'proof.html', { type: 'text/html' }),
    new File(['<svg/>'], 'proof.svg', { type: 'image/svg+xml' }),
    new File(['<html>not a PDF</html>'], 'proof.pdf', { type: 'application/pdf' }),
    new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.pdf', { type: 'application/pdf' }),
  ]) {
    await assert.rejects(saveProofDocument(file as globalThis.File), RequestValidationError);
  }
});

test('image decoder rejects SVG disguised as PNG and keeps valid raster conversion working', async () => {
  const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'], 'image.png', { type: 'image/png' });
  await assert.rejects(convertToWebpBuffer(svg as globalThis.File), RequestValidationError);
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#fff' } }).png().toBuffer();
  assert.equal((await sharp(await convertToWebpBuffer(png)).metadata()).format, 'webp');
  await assert.rejects(convertToWebpBuffer(Buffer.alloc(10 * 1024 * 1024 + 1)), RequestValidationError);
});

test('URL and deletion-path checks reject script URLs, external paths and traversal', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,test', '//evil.example', '/\\evil.example']) {
    assert.equal(sanitizeWebUrl(value), null);
  }
  assert.equal(sanitizeWebUrl('/uploads/proof.pdf'), '/uploads/proof.pdf');
  for (const value of ['/uploads/faculty/../../secret', '/uploads/faculty/%2e%2e/%2e%2e/secret', 'https://example.com/file']) {
    assert.equal(resolveUploadedFile(value, 'faculty'), null);
  }
});

test('generated filenames cannot traverse directories or collide for the same input', () => {
  const name = createUploadFilename('../../course/../../../config', 'pdf');
  assert.match(name, /^[a-zA-Z0-9_-]+\.pdf$/);
  assert.notEqual(createUploadFilename('course', 'pdf'), createUploadFilename('course', 'pdf'));
});

test('markdown safely renders hostile markup and long unmatched link delimiters', () => {
  const text = '['.repeat(100_000);
  assert.equal(renderToStaticMarkup(parseInlineMarkdown(text)), text);
  const html = renderToStaticMarkup(parseInlineMarkdown('<script>alert(1)</script> [test](javascript:alert) [Physics](https://example.edu)'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('href="javascript:'));
  assert.ok(html.includes('href="https://example.edu/"'));
});

test('client-provided forwarding headers are ignored unless explicitly trusted', () => {
  const previous = process.env.TRUSTED_CLIENT_IP_HEADER;
  try {
    delete process.env.TRUSTED_CLIENT_IP_HEADER;
    const request = new Request('https://physics.example', { headers: { 'x-real-ip': '192.0.2.1' } });
    assert.equal(getClientAddress(request), 'unknown');
    process.env.TRUSTED_CLIENT_IP_HEADER = 'x-real-ip';
    assert.equal(getClientAddress(request), '192.0.2.1');
    assert.equal(getClientAddress(new Request('https://physics.example', { headers: { 'x-real-ip': 'forged' } })), 'unknown');
  } finally {
    if (previous === undefined) delete process.env.TRUSTED_CLIENT_IP_HEADER;
    else process.env.TRUSTED_CLIENT_IP_HEADER = previous;
  }
});

test('active rate limits cannot be evicted by flooding new keys', () => {
  consumeRateLimit('security-test:locked', 1, 60_000);
  for (let i = 0; i < 10_010; i++) consumeRateLimit(`security-test:${i}`, 1, 60_000);
  assert.equal(consumeRateLimit('security-test:locked', 1, 60_000).allowed, false);
  assert.equal(consumeRateLimit('security-test:new', 1, 60_000).allowed, false);
  clearRateLimit('security-test:locked');
  for (let i = 0; i < 10_010; i++) clearRateLimit(`security-test:${i}`);
});

test('CSRF protection rejects opaque, malformed, absent and foreign origins', async () => {
  const previous = process.env.APP_URL;
  const previousAuth = process.env.AUTH_URL;
  process.env.APP_URL = 'https://physics.example';
  delete process.env.AUTH_URL;
  try {
    for (const origin of ['null', 'invalid', 'https://evil.example', 'file:///tmp/test', undefined]) {
      const request = new NextRequest('https://physics.example/api/admin/faculty', {
        method: 'POST', headers: origin === undefined ? {} : { origin },
      });
      assert.equal((await proxy(request)).status, 403, origin);
    }
    for (const headers of [{ origin: 'https://physics.example' }, { referer: 'https://physics.example/dashboard' }] as Record<string, string>[]) {
      // The configured public origin works even behind an internal proxy URL.
      assert.equal((await proxy(new NextRequest('http://internal:3000/api/contact', { method: 'POST', headers }))).status, 200);
    }
    assert.equal((await proxy(new NextRequest('https://physics.example/api/contact', {
      method: 'POST', headers: { origin: 'https://physics.example', 'sec-fetch-site': 'cross-site' },
    }))).status, 403);
  } finally {
    if (previous === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previous;
    if (previousAuth === undefined) delete process.env.AUTH_URL;
    else process.env.AUTH_URL = previousAuth;
  }
});
