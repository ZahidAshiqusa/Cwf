import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuthMode, requireAdminRequest } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const mode = await getAdminAuthMode();
    const session = requireAdminRequest(req);
    return NextResponse.json({
      mode,
      authenticated: Boolean(session),
      username: session?.sub ?? null,
    });
  } catch (err) {
    console.error('GET /api/admin/auth failed:', err);
    return NextResponse.json({ error: 'Authentication status unavailable.' }, { status: 500 });
  }
}
