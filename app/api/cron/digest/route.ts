import { NextRequest, NextResponse } from 'next/server';
import { safeEqualString } from '@/lib/server/auth';
import { readStore } from '@/lib/server/store';

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json({ error: 'Cron secret not configured.' }, { status: 503 });
  }

  const provided = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
  if (!provided || !safeEqualString(provided, cronSecret)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const store = await readStore();
    const pendingOrders = store.orders.filter((o) => o.status === 'Pending').length;
    const lowStockProducts = store.products.filter((p) => p.stock <= 5).length;

    return NextResponse.json({
      ok: true,
      pendingOrders,
      lowStockProducts,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('POST /api/cron/digest failed:', err);
    return NextResponse.json({ error: 'Digest check failed.' }, { status: 500 });
  }
}
