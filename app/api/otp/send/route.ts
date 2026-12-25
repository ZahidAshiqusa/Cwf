import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isValidPakistanPhone, normalizePakistanPhone } from '@/lib/commerce';
import { generateOtpCode, hashOtpCode } from '@/lib/server/otp';
import { mutateStore } from '@/lib/server/store';
import { sendWhatsAppOtpMessage } from '@/lib/server/whatsapp';
import type { OtpRecord } from '@/lib/types';

const OTP_TTL_MINUTES = 5;
const COOLDOWN_MS = 45_000;
const WINDOW_MS = 15 * 60_000;
const MAX_SENDS_PER_WINDOW = 5;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { phone?: unknown };
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';

    if (!isValidPakistanPhone(rawPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid Pakistani mobile number (03XX-XXXXXXX).' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePakistanPhone(rawPhone);
    const code = generateOtpCode();
    const salt = crypto.randomBytes(16).toString('hex');
    const codeHash = hashOtpCode(code, salt);
    const now = Date.now();

    const reservation = await mutateStore((draft) => {
      const records = (draft.otpRecords ?? []).filter((r) => {
        const createdMs = Date.parse(r.createdAt);
        return Number.isFinite(createdMs) && now - createdMs < WINDOW_MS;
      });

      const phoneRecords = records.filter((r) => r.normalizedPhone === normalizedPhone);
      const latest = phoneRecords[0];
      if (latest) {
        const elapsed = now - Date.parse(latest.createdAt);
        if (elapsed < COOLDOWN_MS) {
          const waitSeconds = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
          return { ok: false as const, status: 429, error: `Please wait ${waitSeconds}s before requesting another OTP.` };
        }
      }
      if (phoneRecords.length >= MAX_SENDS_PER_WINDOW) {
        return {
          ok: false as const,
          status: 429,
          error: 'Too many OTP requests for this number. Try again in 15 minutes.',
        };
      }

      const record: OtpRecord = {
        id: `otp-${crypto.randomUUID().slice(0, 8)}`,
        normalizedPhone,
        salt,
        codeHash,
        expiresAt: new Date(now + OTP_TTL_MINUTES * 60_000).toISOString(),
        attempts: 0,
        verified: false,
        createdAt: new Date(now).toISOString(),
      };

      draft.otpRecords = [record, ...records].slice(0, 200);
      return { ok: true as const, recordId: record.id };
    });

    if (!reservation.ok) {
      return NextResponse.json({ error: reservation.error }, { status: reservation.status });
    }

    const relay = await sendWhatsAppOtpMessage(normalizedPhone, code, OTP_TTL_MINUTES);

    if (!relay.configured) {
      return NextResponse.json(
        {
          sent: false,
          configured: false,
          normalizedPhone,
          expiresInSeconds: OTP_TTL_MINUTES * 60,
          message:
            'WhatsApp relay is not connected yet. Add RAILWAY_WHATSAPP_URL and WHATSAPP_API_SECRET to send live OTPs.',
        },
        { status: 200 }
      );
    }

    if (!relay.sent) {
      return NextResponse.json(
        {
          sent: false,
          configured: true,
          normalizedPhone,
          error: 'Could not deliver OTP on WhatsApp right now. Please check relay QR connection.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      sent: true,
      configured: true,
      normalizedPhone,
      expiresInSeconds: OTP_TTL_MINUTES * 60,
      message: `Verification code sent to WhatsApp (${normalizedPhone}).`,
    });
  } catch (err) {
    console.error('POST /api/otp/send failed:', err);
    return NextResponse.json({ error: 'Could not send OTP. Please try again.' }, { status: 500 });
  }
}
