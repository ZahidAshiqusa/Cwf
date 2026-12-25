import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { mutateStore } from '@/lib/server/store';
import { verifyOtpVerificationToken } from '@/lib/server/otp';
import { sendWhatsAppOrderConfirmation } from '@/lib/server/whatsapp';
import {
  buildCartWhatsAppUrl,
  calculateCartTotals,
  isValidPakistanPhone,
  normalizePakistanPhone,
  validateCouponForSubtotal,
  type CouponLineItem,
} from '@/lib/commerce';
import type { Order, OrderItem } from '@/lib/types';

interface IncomingOrderItem {
  productId?: unknown;
  size?: unknown;
  quantity?: unknown;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      customerName?: unknown;
      phone?: unknown;
      city?: unknown;
      address?: unknown;
      notes?: unknown;
      couponCode?: unknown;
      paymentMethod?: unknown;
      otpToken?: unknown;
      items?: unknown;
    };

    const customerName =
      typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 100) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    const city = typeof body.city === 'string' ? body.city.trim().slice(0, 60) : 'Hasilpur';
    const address =
      typeof body.address === 'string' ? body.address.trim().slice(0, 260) : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : '';
    const couponCode =
      typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase().slice(0, 32) : '';
    const paymentMethod = body.paymentMethod === 'WhatsApp' ? 'WhatsApp' : 'COD';
    const otpToken = typeof body.otpToken === 'string' ? body.otpToken.trim().slice(0, 512) : '';
    const rawItems = Array.isArray(body.items) ? (body.items as IncomingOrderItem[]) : [];

    if (customerName.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!isValidPakistanPhone(phone)) {
      return NextResponse.json(
        { error: 'Please enter a valid Pakistani mobile number (03XX-XXXXXXX).' },
        { status: 400 }
      );
    }
    if (address.length < 5) {
      return NextResponse.json(
        { error: 'Please provide your complete delivery address.' },
        { status: 400 }
      );
    }
    if (rawItems.length === 0 || rawItems.length > 30) {
      return NextResponse.json({ error: 'Your bag is empty.' }, { status: 400 });
    }

    const normalizedPhone = normalizePakistanPhone(phone);
    const otpVerified = otpToken ? verifyOtpVerificationToken(otpToken, normalizedPhone) : false;

    const outcome = await mutateStore((draft) => {
      const orderItems: OrderItem[] = [];
      const couponItems: CouponLineItem[] = [];

      for (const rawItem of rawItems) {
        const productId = typeof rawItem.productId === 'string' ? rawItem.productId : '';
        const size = typeof rawItem.size === 'string' ? rawItem.size.slice(0, 20) : 'M';
        const qty =
          typeof rawItem.quantity === 'number' && Number.isInteger(rawItem.quantity)
            ? rawItem.quantity
            : 0;

        if (!productId || qty <= 0 || qty > 20) {
          throw new Error('INVALID_ITEM');
        }

        const product = draft.products.find((p) => p.id === productId && p.active);
        if (!product) {
          throw new Error('PRODUCT_NOT_FOUND');
        }

        orderItems.push({
          productId: product.id,
          name: product.name,
          size,
          color: product.colorName,
          price: product.price,
          quantity: qty,
          image: product.image,
        });

        couponItems.push({
          productId: product.id,
          category: product.category,
          price: product.price,
          quantity: qty,
        });

        product.stock = Math.max(0, product.stock - qty);
      }

      const rawSubtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      let discountAmount = 0;
      let appliedCode: string | undefined;

      if (couponCode) {
        const coupon = draft.coupons.find((c) => c.code.toUpperCase() === couponCode);
        const validation = validateCouponForSubtotal(coupon, rawSubtotal, Date.now(), couponItems);
        if (!validation.valid || !coupon) {
          throw new Error(`INVALID_COUPON:${validation.reason || 'Coupon code is invalid.'}`);
        }
        discountAmount = validation.discountAmount;
        appliedCode = coupon.code;
        coupon.usedCount += 1;
      }

      const totals = calculateCartTotals({
        items: orderItems,
        discountAmount,
        freeDeliveryThresholdPKR: draft.settings.freeDeliveryThresholdPKR,
        standardDeliveryFeePKR: draft.settings.standardDeliveryFeePKR,
        city,
      });

      const orderNumber = `SB-${2600 + draft.orders.length + 1}`;
      const order: Order = {
        id: `ord-${crypto.randomUUID().slice(0, 8)}`,
        orderNumber,
        customerName,
        phone,
        normalizedPhone,
        city,
        address,
        notes: notes || undefined,
        items: orderItems,
        subtotal: totals.subtotal,
        discount: totals.discount,
        couponCode: appliedCode,
        shippingFee: totals.shippingFee,
        total: totals.total,
        paymentMethod,
        status: 'Pending',
        otpVerified,
        createdAt: new Date().toISOString(),
      };

      draft.orders.unshift(order);

      const whatsappUrl = buildCartWhatsAppUrl({
        businessPhone: draft.settings.whatsappNumber,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.normalizedPhone,
        city: order.city,
        address: order.address,
        items: order.items,
        subtotal: order.subtotal,
        discount: order.discount,
        couponCode: order.couponCode,
        shippingFee: order.shippingFee,
        total: order.total,
      });

      return { order, whatsappUrl, businessPhone: draft.settings.whatsappNumber };
    });

    // Server-side Railway WhatsApp relay confirmation receipt (never blocks order creation)
    void sendWhatsAppOrderConfirmation(outcome.order).then((res) => {
      if (res.sent) {
        void mutateStore((draft) => {
          const target = draft.orders.find((o) => o.id === outcome.order.id);
          if (target) target.whatsappNotified = true;
        });
      }
    });

    return NextResponse.json(
      {
        order: outcome.order,
        whatsappUrl: outcome.whatsappUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'INVALID_ITEM') {
        return NextResponse.json({ error: 'Invalid item quantity in bag.' }, { status: 400 });
      }
      if (err.message === 'PRODUCT_NOT_FOUND') {
        return NextResponse.json(
          { error: 'One of the selected items is no longer available.' },
          { status: 400 }
        );
      }
      if (err.message.startsWith('INVALID_COUPON:')) {
        return NextResponse.json(
          { error: err.message.slice('INVALID_COUPON:'.length) },
          { status: 400 }
        );
      }
    }
    console.error('POST /api/orders failed:', err);
    return NextResponse.json({ error: 'Could not place your order. Please try again.' }, { status: 500 });
  }
}
