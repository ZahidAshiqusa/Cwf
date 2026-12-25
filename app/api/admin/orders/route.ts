import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';
import type { OrderStatus } from '@/lib/types';

const ALLOWED_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export async function PATCH(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { id?: unknown; status?: unknown };
    const id = typeof body.id === 'string' ? body.id : '';
    const status =
      typeof body.status === 'string' && ALLOWED_STATUSES.includes(body.status as OrderStatus)
        ? (body.status as OrderStatus)
        : null;

    if (!id || !status) {
      return NextResponse.json({ error: 'Valid order id and status are required.' }, { status: 400 });
    }

    const updated = await mutateStore((draft) => {
      const order = draft.orders.find((o) => o.id === id);
      if (!order) return null;
      order.status = status;
      return order;
    });

    if (!updated) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error('PATCH /api/admin/orders failed:', err);
    return NextResponse.json({ error: 'Unable to update order.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const id = req.nextUrl.searchParams.get('id') ?? '';
    if (!id) return NextResponse.json({ error: 'Order id is required.' }, { status: 400 });
    const removed = await mutateStore((draft) => {
      const before = draft.orders.length;
      draft.orders = draft.orders.filter((o) => o.id !== id);
      return draft.orders.length < before;
    });
    if (!removed) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/admin/orders failed:', err);
    return NextResponse.json({ error: 'Unable to delete order.' }, { status: 500 });
  }
}
