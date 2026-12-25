import { NextResponse } from 'next/server';
import { getPublicActiveCoupons } from '@/lib/commerce';
import { readStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const store = await readStore();
    const products = store.products.filter((p) => p.active);
    const banners = store.banners
      .filter((b) => b.active)
      .sort((a, b) => a.order - b.order);
    const coupons = getPublicActiveCoupons(store.coupons);

    return NextResponse.json({
      products,
      banners,
      settings: store.settings,
      coupons,
    });
  } catch (err) {
    console.error('GET /api/store failed:', err);
    return NextResponse.json(
      { error: 'Unable to load storefront catalog.' },
      { status: 500 }
    );
  }
}
