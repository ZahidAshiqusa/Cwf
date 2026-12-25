import crypto from 'node:crypto';

const EPHEMERAL_OTP_KEY = crypto.randomBytes(32);

function getSigningKey(): Buffer {
  const envSecret = process.env.WHATSAPP_API_SECRET?.trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(`sboutfit-otp:${envSecret}`).digest();
  }
  return EPHEMERAL_OTP_KEY;
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(code: string, salt: string): string {
  return crypto.scryptSync(code, salt, 32).toString('hex');
}

export function verifyOtpCodeHash(code: string, salt: string, expectedHex: string): boolean {
  const actual = crypto.scryptSync(code, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function createOtpVerificationToken(normalizedPhone: string, ttlSeconds = 900): string {
  const payloadObj = {
    phone: normalizedPhone,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOtpVerificationToken(token: string, expectedPhone: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      phone?: string;
      exp?: number;
    };
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    return parsed.phone === expectedPhone;
  } catch {
    return false;
  }
}
