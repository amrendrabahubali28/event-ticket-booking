import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import {
  extractToken,
  extractUser,
  expectNoPasswordLeak,
} from './helpers/testUtils';

describe('Authentication API', () => {
  const validUser = {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'StrongPassword1!',
  };

  beforeEach(async () => {
    // Clean up test data in dependency order before each test
    await prisma.booking?.deleteMany?.();
    await prisma.seat?.deleteMany?.();
    await prisma.event?.deleteMany?.();
    await prisma.user.deleteMany();
  });

  describe('POST /api/auth/register', () => {
    it('successfully registers a valid user and returns 201 without password fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(validUser);

      expect(res.status).toBe(201);

      const user = extractUser(res.body);
      expect(user).toBeDefined();
      expect(user?.email).toBe(validUser.email);
      expect(user?.name).toBe(validUser.name);
      expect(user?.id).toBeDefined();
      expect(user?.role).toBe('USER');

      expectNoPasswordLeak(res.body);
    });

    it('hashes the password before persisting to the database', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(validUser);

      expect(res.status).toBe(201);

      const dbUser = await prisma.user.findUnique({
        where: { email: validUser.email },
      });

      expect(dbUser).not.toBeNull();
      const storedHash = (dbUser as Record<string, unknown>).passwordHash ??
        (dbUser as Record<string, unknown>).password;

      expect(typeof storedHash).toBe('string');
      expect(storedHash).not.toBe(validUser.password);
      expect(String(storedHash)).toMatch(/^\$2[aby]\$/);

      const isMatch = await bcrypt.compare(validUser.password, String(storedHash));
      expect(isMatch).toBe(true);
    });

    it('never returns password or password hash in register or login responses', async () => {
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send(validUser);

      expect(registerRes.status).toBe(201);
      expectNoPasswordLeak(registerRes.body);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(loginRes.status).toBe(200);
      expectNoPasswordLeak(loginRes.body);
    });

    it('rejects duplicate email addresses', async () => {
      const first = await request(app)
        .post('/api/auth/register')
        .send(validUser);
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          name: 'Another Alice',
        });

      expect([400, 409]).toContain(duplicate.status);
    });

    it('rejects case-insensitive duplicate email addresses', async () => {
      const first = await request(app)
        .post('/api/auth/register')
        .send(validUser);
      expect(first.status).toBe(201);

      const duplicateUpper = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          email: 'ALICE@EXAMPLE.COM',
        });

      expect([400, 409]).toContain(duplicateUpper.status);
    });

    it.each([
      'not-an-email',
      'alice@',
      '@example.com',
      'alice@example',
      'alice@.com',
      'alice example@test.com',
      '',
    ])('rejects invalid email address: %s', async (invalidEmail) => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          email: invalidEmail,
        });

      expect(res.status).toBe(400);
    });

    it.each([
      { name: validUser.name, email: validUser.email }, // missing password
      { name: validUser.name, password: validUser.password }, // missing email
      { email: validUser.email, password: validUser.password }, // missing name
      {}, // empty body
    ])('rejects missing required fields: %o', async (payload) => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(payload);

      expect(res.status).toBe(400);
    });

    it.each(['', '   ', '\t\n'])(
      'rejects empty or whitespace-only name: %j',
      async (emptyName) => {
        const res = await request(app)
          .post('/api/auth/register')
          .send({
            ...validUser,
            name: emptyName,
          });

        expect(res.status).toBe(400);
      },
    );

    it.each([
      'short', // too short (< 8 chars)
      '1234567', // 7 chars, digits only
      'alllowercase1!', // missing uppercase
      'ALLUPPERCASE1!', // missing lowercase
      'NoNumbersHere!', // missing digit
      'NoSpecialChar1', // missing special character
      'password', // common weak password
    ])('rejects weak password: %s', async (weakPassword) => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          password: weakPassword,
        });

      expect(res.status).toBe(400);
    });

    it('prevents users from self-registering with ADMIN privileges', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          role: 'ADMIN',
        });

      // Either reject privilege escalation outright (400/403) OR ignore role and force USER
      expect([201, 400, 403]).toContain(res.status);

      if (res.status === 201) {
        const user = extractUser(res.body);
        expect(user?.role).toBe('USER');

        const dbUser = await prisma.user.findUnique({
          where: { email: validUser.email },
        });
        expect(dbUser?.role).toBe('USER');
      } else {
        const dbUser = await prisma.user.findUnique({
          where: { email: validUser.email },
        });
        expect(dbUser).toBeNull();
      }
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(validUser);
    });

    it('returns a valid JWT on successful login', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(res.status).toBe(200);
      expectNoPasswordLeak(res.body);

      const token = extractToken(res.body);
      expect(typeof token).toBe('string');
      expect(token!.split('.')).toHaveLength(3);

      const secret = process.env.JWT_SECRET;
      if (secret) {
        const decoded = jwt.verify(token!, secret) as jwt.JwtPayload;
        expect(decoded).toBeDefined();
        expect(decoded.role ?? decoded.userRole).toBe('USER');
      } else {
        const decoded = jwt.decode(token!) as jwt.JwtPayload | null;
        expect(decoded).not.toBeNull();
        expect(decoded?.exp).toBeTypeOf('number');
      }
    });

    it('rejects an incorrect password with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: validUser.email,
          password: 'WrongPassword1!',
        });

      expect(res.status).toBe(401);
      expect(extractToken(res.body)).toBeUndefined();
    });

    it('rejects an unknown email address with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: validUser.password,
        });

      expect(res.status).toBe(401);
      expect(extractToken(res.body)).toBeUndefined();
    });

    it.each([
      { email: validUser.email },
      { password: validUser.password },
      {},
      { email: '', password: '' },
    ])('rejects missing credentials: %o', async (payload) => {
      const res = await request(app)
        .post('/api/auth/login')
        .send(payload);

      expect(res.status).toBe(400);
    });

    it('rejects malformed JSON request bodies with 400', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "alice@example.com", "password": ');

      expect(res.status).toBe(400);
    });

    it('rejects non-string credential field types with 400', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 12345,
          password: { $ne: '' },
        });

      expect(res.status).toBe(400);
    });
  });
});
