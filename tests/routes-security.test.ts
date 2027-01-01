// Supply the same AsyncLocalStorage implementation used by the Next.js server.
import 'next/dist/server/node-environment';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RequestCookies } from 'next/dist/server/web/spec-extension/cookies';
import { workAsyncStorage, type WorkStore } from 'next/dist/server/app-render/work-async-storage.external';
import { workUnitAsyncStorage, type RequestStore } from 'next/dist/server/app-render/work-unit-async-storage.external';
import { prisma } from '../lib/prisma';
import { signAdminToken, signFacultyToken } from '../lib/auth';

type Handler = (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>;

async function routeFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? routeFiles(filename) : Promise.resolve(entry.name === 'route.ts' ? [filename] : []);
  }))).flat();
}

function withCookies<T>(cookieHeader: string, action: () => T): T {
  const cookies = new RequestCookies(new Headers({ cookie: cookieHeader }));
  return workAsyncStorage.run({ route: '/api/security-test', page: '/api/security-test/route' } as WorkStore,
    () => workUnitAsyncStorage.run({ type: 'request', phase: 'render', cookies } as unknown as RequestStore, action));
}

test('protected API handlers reject anonymous callers independently of proxy middleware', async () => {
  const apiRoot = path.resolve('app/api');
  let checked = 0;
  for (const file of await routeFiles(apiRoot)) {
    const route = path.relative(apiRoot, file).replace(/\\/g, '/').replace(/\/route\.ts$/, '');
    if (['auth/login', 'auth/logout', 'contact'].includes(route)) continue;
    const handlers = await import(pathToFileURL(file).href) as Record<string, Handler>;
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
      if (!handlers[method]) continue;
      const privateGet = /^(admin\/|faculty\/|auth\/me$|cms\/(about|hero|page-heroes)(\/|$))/.test(route);
      if (method === 'GET' && !privateGet) continue;
      const response = await withCookies('', () => handlers[method](
        new Request(`https://ddukk.example/api/${route}`, { method }),
        { params: Promise.resolve({ id: 'test', studentId: 'test', publicationId: 'test', projectId: 'test', pageKey: 'about', imageId: 'test' }) },
      ));
      assert.equal(response.status, 401, `${method} ${route}`);
      checked++;
    }
  }
  assert.ok(checked > 90, `Checked ${checked} protected handlers`);
});

test('faculty credentials cannot invoke any administrator mutation', async () => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'route-security-test-secret-at-least-32-characters';
  try {
    const token = await signFacultyToken({ id: 'faculty', email: 'faculty@example.edu', name: 'Faculty' }, 'test-hash');
    const apiRoot = path.resolve('app/api');
    let checked = 0;
    for (const file of await routeFiles(apiRoot)) {
      const route = path.relative(apiRoot, file).replace(/\\/g, '/').replace(/\/route\.ts$/, '');
      if (/^(faculty|auth|public)\//.test(route) || route === 'contact') continue;
      const handlers = await import(pathToFileURL(file).href) as Record<string, Handler>;
      for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
        if (!handlers[method]) continue;
        const response = await withCookies(`auth_token=${token}; faculty_token=${token}`, () => handlers[method](
          new Request(`https://ddukk.example/api/${route}`, { method }),
          { params: Promise.resolve({ id: 'test', studentId: 'test', publicationId: 'test', projectId: 'test', pageKey: 'about', imageId: 'test' }) },
        ));
        assert.equal(response.status, 401, `${method} ${route}`);
        checked++;
      }
    }
    assert.ok(checked > 60, `Checked ${checked} administrator mutations`);
  } finally {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test('faculty administration responses omit password hashes at the query boundary', async () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalAdminFind = prisma.admin.findUnique;
  const originalFacultyFind = prisma.faculty.findUnique;
  process.env.JWT_SECRET = 'route-security-test-secret-at-least-32-characters';
  prisma.admin.findUnique = (async () => ({ email: 'admin@example.edu', password: 'admin-hash' })) as unknown as typeof prisma.admin.findUnique;
  prisma.faculty.findUnique = (async (args: { omit?: { password?: boolean } }) => {
    assert.equal(args.omit?.password, true);
    return { id: 'faculty', name: 'Faculty', email: 'faculty@example.edu' };
  }) as unknown as typeof prisma.faculty.findUnique;
  try {
    const token = await signAdminToken({ id: 'admin', email: 'admin@example.edu', name: 'Admin' }, 'admin-hash');
    const { GET } = await import('../app/api/admin/faculty/[id]/route');
    const response = await withCookies(`auth_token=${token}`, () => GET(new Request('https://ddukk.example/api/admin/faculty/test'), {
      params: Promise.resolve({ id: 'test' }),
    }));
    assert.equal(response.status, 200);
    assert.equal(Object.hasOwn(await response.json(), 'password'), false);
  } finally {
    prisma.admin.findUnique = originalAdminFind;
    prisma.faculty.findUnique = originalFacultyFind;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
