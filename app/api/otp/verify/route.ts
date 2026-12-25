import { NextRequest, NextResponse } from 'next/server';
import { isValidPakistanPhone, normalizePakistanPhone } from '@/lib/commerce';
import { createOtpVerificationToken, verifyOtpCodeHash } from '@/lib/server/otp';
import { mutateStore } from '@/lib/server/store';

const MAX_VERIFY_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { phone?: unknown; code?: unknown };
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    const rawCode = typeof body.code === 'string' ? body.code.replace(/\D/g, '').slice(0, 6) : '';

    if (!isValidPakistanPhone(rawPhone)) {
      return NextResponse.json(
        { verified: false, error: 'Please enter a valid Pakistani mobile number.' },
        { status: 400 }
      );
    }
    if (rawCode.length !== 6) {
      return NextResponse.json(
        { verified: false, error: 'Enter the 6-digit OTP code from WhatsApp.' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePakistanPhone(rawPhone);
    const now = Date.now();

    const check = await mutateStore((draft) => {
      const records = draft.otpRecords ?? [];
      const record = records.find((r) => r.normalizedPhone === normalizedPhone && !r.verified);
      if (!record) {
        return { ok: false as const, error: 'No active OTP found. Request a new code.' };
      }
      if (Date.parse(record.expiresAt) < now) {
        return { ok: false as const, error: 'OTP has expired. Please request a new code.' };
      }
      if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
        return { ok: false as const, error: 'Maximum attempts reached. Request a new OTP.' };
      }

      record.attempts += 1;
      const matches = verifyOtpCodeHash(rawCode, record.salt, record.codeHash);
      if (!matches) {
        return { ok: false as const, error: 'Incorrect verification code. Please try again.' };
      }

      record.verified = true;
      return { ok: true as const };
    });

    if (!check.ok) {
      return NextResponse.json({ verified: false, error: check.error }, { status: 400 });
    }

    const otpToken = createOtpVerificationToken(normalizedPhone);
    return NextResponse.json({
      verified: true,
      normalizedPhone,
      otpToken,
      message: 'WhatsApp number verified.',
    });
  } catch (err) {
    console.error('POST /api/otp/verify failed:', err);
    return NextResponse.json(
      { verified: false, error: 'Could not verify code right now.' },
      { status: 500 }
    );
  }
}
