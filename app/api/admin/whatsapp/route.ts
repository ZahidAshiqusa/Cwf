import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore, readStore } from '@/lib/server/store';
import { sendRailwayWhatsAppMessage } from '@/lib/server/whatsapp';
import { formatPKR } from '@/lib/commerce';

export async function POST(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { orderId?: unknown; customMessage?: unknown };
    const orderId = typeof body.orderId === 'string' ? body.orderId : '';
    const customMessage =
      typeof body.customMessage === 'string' ? body.customMessage.trim().slice(0, 600) : '';

    const store = await readStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const message =
      customMessage ||
      [
        `Assalam-o-Alaikum ${order.customerName},`,
        `SBOutfit Hasilpur Order Update (${order.orderNumber})`,
        `Status: ${order.status}`,
        `Total: ${formatPKR(order.total)} (${order.paymentMethod})`,
        `Thank you for shopping with us.`,
      ].join('\n');

    const result = await sendRailwayWhatsAppMessage(order.normalizedPhone, message);
    if (result.sent) {
      await mutateStore((draft) => {
        const target = draft.orders.find((o) => o.id === order.id);
        if (target) target.whatsappNotified = true;
      });
    }

    return NextResponse.json(result, { status: result.sent ? 200 : 503 });
  } catch (err) {
    console.error('POST /api/admin/whatsapp failed:', err);
    return NextResponse.json({ error: 'Unable to send WhatsApp notification.' }, { status: 500 });
  }
}
