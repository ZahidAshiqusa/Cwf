import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/lib/server/store';
import { validateCouponForSubtotal, type CouponLineItem } from '@/lib/commerce';

interface IncomingValidateItem {
  productId?: unknown;
  quantity?: unknown;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      code?: unknown;
      subtotal?: unknown;
      items?: unknown;
    };
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase().slice(0, 32) : '';

    if (!code) {
      return NextResponse.json(
        { valid: false, reason: 'Please enter a coupon code.', discountAmount: 0 },
        { status: 400 }
      );
    }

    const store = await readStore();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code);

    let subtotal =
      typeof body.subtotal === 'number' && Number.isFinite(body.subtotal)
        ? Math.max(0, body.subtotal)
        : 0;
    let eligibleItems: CouponLineItem[] | undefined;

    if (Array.isArray(body.items) && body.items.length > 0) {
      eligibleItems = [];
      let computedSubtotal = 0;

      for (const raw of body.items as IncomingValidateItem[]) {
        const productId = typeof raw?.productId === 'string' ? raw.productId : '';
        const qty =
          typeof raw?.quantity === 'number' && Number.isInteger(raw.quantity) && raw.quantity > 0
            ? Math.min(20, raw.quantity)
            : 0;
        if (!productId || qty <= 0) continue;

        const product = store.products.find((p) => p.id === productId && p.active);
        if (!product) continue;

        computedSubtotal += product.price * qty;
        eligibleItems.push({
          productId: product.id,
          category: product.category,
          price: product.price,
          quantity: qty,
        });
      }

      subtotal = computedSubtotal;
    }

    const result = validateCouponForSubtotal(coupon, subtotal, Date.now(), eligibleItems);

    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch (err) {
    console.error('POST /api/coupons/validate failed:', err);
    return NextResponse.json(
      { valid: false, reason: 'Unable to validate coupon right now.', discountAmount: 0 },
      { status: 500 }
    );
  }
}
