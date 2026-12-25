import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';
import { PRODUCT_CATEGORIES } from '@/lib/commerce';
import type { Coupon, CouponScope, ProductCategory } from '@/lib/types';

function sanitizeCategories(raw: unknown): ProductCategory[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(PRODUCT_CATEGORIES);
  return Array.from(
    new Set(raw.filter((item): item is ProductCategory => typeof item === 'string' && allowed.has(item)))
  );
}

function sanitizeProductIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim().slice(0, 64))
        .filter(Boolean)
    )
  ).slice(0, 100);
}

function buildCoupon(body: Record<string, unknown>, existing?: Coupon): Coupon | null {
  const code =
    typeof body.code === 'string'
      ? body.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
      : existing?.code ?? '';
  if (code.length < 3) return null;

  const discountType: Coupon['discountType'] =
    body.discountType === 'fixed'
      ? 'fixed'
      : body.discountType === 'percentage'
        ? 'percentage'
        : existing?.discountType ?? 'percentage';

  const rawVal =
    typeof body.discountValue === 'number' && Number.isFinite(body.discountValue)
      ? Math.max(1, Math.round(body.discountValue))
      : existing?.discountValue ?? 10;

  const discountValue = discountType === 'percentage' ? Math.min(90, rawVal) : rawVal;

  const scope: CouponScope =
    body.scope === 'categories'
      ? 'categories'
      : body.scope === 'products'
        ? 'products'
        : body.scope === 'all'
          ? 'all'
          : existing?.scope ?? 'all';

  const applicableCategories =
    scope === 'categories'
      ? body.applicableCategories !== undefined
        ? sanitizeCategories(body.applicableCategories)
        : existing?.applicableCategories ?? []
      : undefined;

  const applicableProductIds =
    scope === 'products'
      ? body.applicableProductIds !== undefined
        ? sanitizeProductIds(body.applicableProductIds)
        : existing?.applicableProductIds ?? []
      : undefined;

  if (scope === 'categories' && (!applicableCategories || applicableCategories.length === 0)) {
    return null;
  }
  if (scope === 'products' && (!applicableProductIds || applicableProductIds.length === 0)) {
    return null;
  }

  return {
    id: existing?.id ?? `cpn-${crypto.randomUUID().slice(0, 8)}`,
    code,
    description:
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 140)
        : existing?.description ?? '',
    discountType,
    discountValue,
    minOrderPKR:
      typeof body.minOrderPKR === 'number' && Number.isFinite(body.minOrderPKR)
        ? Math.max(0, Math.round(body.minOrderPKR))
        : existing?.minOrderPKR ?? 0,
    maxUses:
      typeof body.maxUses === 'number' && Number.isFinite(body.maxUses)
        ? Math.max(0, Math.round(body.maxUses))
        : existing?.maxUses ?? 100,
    usedCount: existing?.usedCount ?? 0,
    expiresAt:
      typeof body.expiresAt === 'string' ? body.expiresAt.trim().slice(0, 20) : existing?.expiresAt ?? '',
    active: typeof body.active === 'boolean' ? body.active : existing?.active ?? true,
    scope,
    applicableCategories,
    applicableProductIds,
  };
}

export async function POST(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const coupon = buildCoupon(body);
    if (!coupon) {
      return NextResponse.json({ error: 'Coupon code must be at least 3 characters.' }, { status: 400 });
    }
    const created = await mutateStore((draft) => {
      if (draft.coupons.some((c) => c.code === coupon.code)) return null;
      draft.coupons.unshift(coupon);
      return coupon;
    });
    if (!created) {
      return NextResponse.json({ error: 'A coupon with this code already exists.' }, { status: 409 });
    }
    return NextResponse.json({ coupon: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/coupons failed:', err);
    return NextResponse.json({ error: 'Unable to create coupon.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) {
      return NextResponse.json({ error: 'Coupon id is required.' }, { status: 400 });
    }
    const updated = await mutateStore((draft) => {
      const idx = draft.coupons.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      const next = buildCoupon(body, draft.coupons[idx]);
      if (!next) return 'INVALID' as const;
      draft.coupons[idx] = next;
      return next;
    });
    if (!updated) return NextResponse.json({ error: 'Coupon not found.' }, { status: 404 });
    if (updated === 'INVALID') return NextResponse.json({ error: 'Invalid coupon.' }, { status: 400 });
    return NextResponse.json({ coupon: updated });
  } catch (err) {
    console.error('PATCH /api/admin/coupons failed:', err);
    return NextResponse.json({ error: 'Unable to update coupon.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const id = req.nextUrl.searchParams.get('id') ?? '';
    if (!id) return NextResponse.json({ error: 'Coupon id is required.' }, { status: 400 });
    const removed = await mutateStore((draft) => {
      const before = draft.coupons.length;
      draft.coupons = draft.coupons.filter((c) => c.id !== id);
      return draft.coupons.length < before;
    });
    if (!removed) return NextResponse.json({ error: 'Coupon not found.' }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/admin/coupons failed:', err);
    return NextResponse.json({ error: 'Unable to delete coupon.' }, { status: 500 });
  }
}
