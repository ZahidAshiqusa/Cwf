import { NextRequest, NextResponse } from 'next/server';
import {
  createAdminSessionToken,
  getEnvAdminCredentials,
  hashPassword,
} from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';

export async function POST(req: NextRequest) {
  try {
    if (getEnvAdminCredentials()) {
      return NextResponse.json(
        { error: 'Admin credentials are managed via environment variables.' },
        { status: 409 }
      );
    }

    const body = (await req.json()) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim().slice(0, 64) : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 3) {
      return NextResponse.json(
        { error: 'Username must be at least 3 characters.' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const { salt, hash } = hashPassword(password);

    const claimed = await mutateStore((draft) => {
      if (draft.adminCredential) {
        return false;
      }
      draft.adminCredential = {
        username,
        salt,
        hash,
        createdAt: new Date().toISOString(),
      };
      return true;
    });

    if (!claimed) {
      return NextResponse.json(
        { error: 'Admin account has already been claimed.' },
        { status: 409 }
      );
    }

    const token = createAdminSessionToken(username);
    return NextResponse.json({ token, username }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/bootstrap failed:', err);
    return NextResponse.json({ error: 'Unable to complete initial setup.' }, { status: 500 });
  }
}
