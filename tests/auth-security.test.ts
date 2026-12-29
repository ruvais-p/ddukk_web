import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SignJWT } from 'jose';
import { NextRequest } from 'next/server';
import { proxy } from '../proxy';
import { prisma } from '../lib/prisma';
import { signFacultyToken, verifyFacultyToken, verifyAuthToken, verifyAdminToken } from '../lib/auth';

test('sessions enforce role, mandatory password change, current credentials and active status', async () => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'security-test-only-secret-at-least-32-characters';
  const account = { email: 'faculty@example.edu', password: 'test-password-hash', isActive: true, mustChangePassword: true };
  const originalFindUnique = prisma.faculty.findUnique;
  prisma.faculty.findUnique = (async () => account) as unknown as typeof prisma.faculty.findUnique;
  try {
    const token = await signFacultyToken({ id: 'faculty-1', email: account.email, name: 'Faculty' }, account.password);
    assert.equal(await verifyFacultyToken(token), null);
    assert.equal(await verifyAuthToken(token), null);
    assert.ok(await verifyFacultyToken(token, { allowPasswordChange: true }));
    assert.ok(await verifyAuthToken(token, { allowPasswordChange: true }));
    assert.equal(await verifyAdminToken(token), null);
    account.mustChangePassword = false;
    assert.ok(await verifyFacultyToken(token));
    account.isActive = false;
    assert.equal(await verifyFacultyToken(token), null);
    assert.equal(await verifyFacultyToken(token, { allowPasswordChange: true }), null);
    account.isActive = true;
    account.password = 'rotated-password-hash';
    assert.equal(await verifyFacultyToken(token), null);
    assert.equal((await proxy(new NextRequest('https://physics.example/login', {
      headers: { cookie: `auth_token=${token}` },
    }))).status, 200, 'Revoked cookies must not trap users in a login redirect loop');
    account.password = 'test-password-hash';
    account.email = 'renamed@example.edu';
    assert.equal(await verifyFacultyToken(token), null);
    assert.equal(await verifyFacultyToken(`${token}tampered`), null);

    const wrongIssuer = await new SignJWT({ id: 'faculty-1', email: account.email, name: 'Faculty', role: 'faculty', credentialVersion: 'test' })
      .setProtectedHeader({ alg: 'HS256' }).setIssuer('attacker').setAudience('physics-department-dashboard')
      .setExpirationTime('1h').sign(new TextEncoder().encode(process.env.JWT_SECRET));
    assert.equal(await verifyFacultyToken(wrongIssuer), null);
  } finally {
    prisma.faculty.findUnique = originalFindUnique;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
