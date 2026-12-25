import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';

export async function DELETE(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const id = req.nextUrl.searchParams.get('id') ?? '';
    if (!id) return NextResponse.json({ error: 'Subscriber id is required.' }, { status: 400 });
    const removed = await mutateStore((draft) => {
      const before = draft.subscribers.length;
      draft.subscribers = draft.subscribers.filter((s) => s.id !== id);
      return draft.subscribers.length < before;
    });
    if (!removed) return NextResponse.json({ error: 'Subscriber not found.' }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/admin/subscribers failed:', err);
    return NextResponse.json({ error: 'Unable to delete subscriber.' }, { status: 500 });
  }
}
