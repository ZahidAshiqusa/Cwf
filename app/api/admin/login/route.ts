import { NextRequest, NextResponse } from 'next/server';
import {
  createAdminSessionToken,
  getAdminAuthMode,
  verifyAdminLogin,
} from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  try {
    const mode = await getAdminAuthMode();
    if (mode === 'needs-setup') {
      return NextResponse.json(
        { error: 'Admin account has not been initialized yet.' },
        { status: 409 }
      );
    }

    const body = (await req.json()) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required.' },
        { status: 400 }
      );
    }

    const valid = await verifyAdminLogin(username, password);
    if (!valid) {
      return NextResponse.json(
        { error: 'Invalid admin credentials.' },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(username);
    return NextResponse.json({ token, username });
  } catch (err) {
    console.error('POST /api/admin/login failed:', err);
    return NextResponse.json({ error: 'Sign in failed.' }, { status: 500 });
  }
}
