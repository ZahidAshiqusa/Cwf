import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { mutateStore } from '@/lib/server/store';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: unknown };
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 140) : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const result = await mutateStore((draft) => {
      const existing = draft.subscribers.find((s) => s.email === email);
      if (existing) {
        return { duplicate: true, code: 'WINTER10' };
      }
      draft.subscribers.unshift({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email,
        createdAt: new Date().toISOString(),
      });
      return { duplicate: false, code: 'WINTER10' };
    });

    return NextResponse.json({
      success: true,
      duplicate: result.duplicate,
      welcomeCode: result.code,
      message: result.duplicate
        ? 'You are already subscribed. Use code WINTER10 at checkout.'
        : 'Welcome to SBOutfit Hasilpur. Use code WINTER10 for 10% off your first order.',
    });
  } catch (err) {
    console.error('POST /api/newsletter failed:', err);
    return NextResponse.json({ error: 'Unable to subscribe right now.' }, { status: 500 });
  }
}
