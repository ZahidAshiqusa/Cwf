import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';
import { sanitizeUrl } from '@/lib/commerce';
import type { Banner } from '@/lib/types';

function buildBanner(body: Record<string, unknown>, existing?: Banner): Banner | null {
  const title =
    typeof body.title === 'string'
      ? body.title.trim().slice(0, 80)
      : existing?.title ?? '';
  if (title.length < 2) return null;

  return {
    id: existing?.id ?? `banner-${crypto.randomUUID().slice(0, 8)}`,
    eyebrow:
      typeof body.eyebrow === 'string'
        ? body.eyebrow.trim().slice(0, 60)
        : existing?.eyebrow ?? "Winter '26",
    title,
    highlight:
      typeof body.highlight === 'string'
        ? body.highlight.trim().slice(0, 60)
        : existing?.highlight ?? '',
    subtitle:
      typeof body.subtitle === 'string'
        ? body.subtitle.trim().slice(0, 260)
        : existing?.subtitle ?? '',
    offerText:
      typeof body.offerText === 'string'
        ? body.offerText.trim().slice(0, 140)
        : existing?.offerText ?? '',
    ctaLabel:
      typeof body.ctaLabel === 'string'
        ? body.ctaLabel.trim().slice(0, 40)
        : existing?.ctaLabel ?? 'Shop Now',
    ctaHref:
      typeof body.ctaHref === 'string'
        ? sanitizeUrl(body.ctaHref, '#collection')
        : existing?.ctaHref ?? '#collection',
    image:
      typeof body.image === 'string'
        ? sanitizeUrl(body.image, '/images/banner-puffer-edit.jpg')
        : existing?.image ?? '/images/banner-puffer-edit.jpg',
    featuredProductId:
      typeof body.featuredProductId === 'string'
        ? body.featuredProductId.trim()
        : existing?.featuredProductId,
    active: typeof body.active === 'boolean' ? body.active : existing?.active ?? true,
    order:
      typeof body.order === 'number' && Number.isFinite(body.order)
        ? Math.max(1, Math.round(body.order))
        : existing?.order ?? 1,
  };
}

export async function POST(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const banner = buildBanner(body);
    if (!banner) {
      return NextResponse.json({ error: 'Banner title is required.' }, { status: 400 });
    }
    await mutateStore((draft) => {
      banner.order = draft.banners.length + 1;
      draft.banners.push(banner);
    });
    return NextResponse.json({ banner }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/banners failed:', err);
    return NextResponse.json({ error: 'Unable to create banner.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) return NextResponse.json({ error: 'Banner id is required.' }, { status: 400 });
    const updated = await mutateStore((draft) => {
      const idx = draft.banners.findIndex((b) => b.id === id);
      if (idx === -1) return null;
      const next = buildBanner(body, draft.banners[idx]);
      if (!next) return 'INVALID' as const;
      draft.banners[idx] = next;
      return next;
    });
    if (!updated) return NextResponse.json({ error: 'Banner not found.' }, { status: 404 });
    if (updated === 'INVALID') return NextResponse.json({ error: 'Invalid banner.' }, { status: 400 });
    return NextResponse.json({ banner: updated });
  } catch (err) {
    console.error('PATCH /api/admin/banners failed:', err);
    return NextResponse.json({ error: 'Unable to update banner.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const id = req.nextUrl.searchParams.get('id') ?? '';
    if (!id) return NextResponse.json({ error: 'Banner id is required.' }, { status: 400 });
    const removed = await mutateStore((draft) => {
      const before = draft.banners.length;
      draft.banners = draft.banners.filter((b) => b.id !== id);
      return draft.banners.length < before;
    });
    if (!removed) return NextResponse.json({ error: 'Banner not found.' }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/admin/banners failed:', err);
    return NextResponse.json({ error: 'Unable to delete banner.' }, { status: 500 });
  }
}
