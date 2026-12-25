import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { readStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = requireAdminRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const store = await readStore();
    return NextResponse.json({
      products: store.products,
      banners: [...store.banners].sort((a, b) => a.order - b.order),
      coupons: store.coupons,
      orders: store.orders,
      subscribers: store.subscribers,
      settings: store.settings,
      whatsappRelayConfigured: Boolean(
        process.env.RAILWAY_WHATSAPP_URL?.trim() && process.env.WHATSAPP_API_SECRET?.trim()
      ),
    });
  } catch (err) {
    console.error('GET /api/admin/data failed:', err);
    return NextResponse.json({ error: 'Unable to load dashboard data.' }, { status: 500 });
  }
}
