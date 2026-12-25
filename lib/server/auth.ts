import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { readStore } from './store';

interface GlobalWithAuthSecret {
  __sbOutfitSessionSecret?: string;
}

function getSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  const g = globalThis as GlobalWithAuthSecret;
  if (!g.__sbOutfitSessionSecret) {
    g.__sbOutfitSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return g.__sbOutfitSessionSecret;
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function safeEqualString(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getEnvAdminCredentials(): { username: string; password: string } | null {
  const username = process.env.ADMIN_USERNAME?.trim() ?? '';
  const password = process.env.ADMIN_PASSWORD?.trim() ?? '';
  if (username && password) {
    return { username, password };
  }
  return null;
}

export async function getAdminAuthMode(): Promise<'env' | 'claimed' | 'needs-setup'> {
  if (getEnvAdminCredentials()) return 'env';
  const store = await readStore();
  return store.adminCredential ? 'claimed' : 'needs-setup';
}

export async function verifyAdminLogin(username: string, password: string): Promise<boolean> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) return false;

  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    const userOk = safeEqualString(cleanUser, envCreds.username);
    const passOk = safeEqualString(password, envCreds.password);
    return userOk && passOk;
  }

  const store = await readStore();
  if (!store.adminCredential) return false;
  const userOk = safeEqualString(cleanUser, store.adminCredential.username);
  const passOk = verifyPassword(password, store.adminCredential.salt, store.adminCredential.hash);
  return userOk && passOk;
}

export interface SessionPayload {
  sub: string;
  role: 'admin';
  exp: number;
}

export function createAdminSessionToken(username: string): string {
  const payload: SessionPayload = {
    sub: username,
    role: 'admin',
    exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAdminSessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  if (!safeEqualString(signature, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || parsed.role !== 'admin' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function requireAdminRequest(req: NextRequest): SessionPayload | null {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifyAdminSessionToken(token);
}
