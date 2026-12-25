import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';
import { sanitizeUrl, slugify } from '@/lib/commerce';
import type { Product, ProductBadge, ProductCategory, ProductSize } from '@/lib/types';

const ALLOWED_CATEGORIES: ProductCategory[] = [
  'Puffer Jackets',
  'Hoodies',
  'Denim',
  'Knitwear',
  'Accessories',
];
const ALLOWED_SIZES: ProductSize[] = ['S', 'M', 'L', 'XL', 'One Size'];
const ALLOWED_BADGES: ProductBadge[] = ['Bestseller', 'New', 'Sale', 'Limited', ''];

function normalizeProductFields(body: Record<string, unknown>, existing?: Product): Product | null {
  const name =
    typeof body.name === 'string'
      ? body.name.trim().slice(0, 120)
      : existing?.name ?? '';
  if (name.length < 2) return null;

  const rawCategory = body.category;
  const category: ProductCategory =
    typeof rawCategory === 'string' && ALLOWED_CATEGORIES.includes(rawCategory as ProductCategory)
      ? (rawCategory as ProductCategory)
      : existing?.category ?? 'Puffer Jackets';

  const price =
    typeof body.price === 'number' && Number.isFinite(body.price)
      ? Math.max(0, Math.round(body.price))
      : existing?.price ?? 0;

  const compareAtPrice =
    body.compareAtPrice === null || body.compareAtPrice === '' || body.compareAtPrice === 0
      ? undefined
      : typeof body.compareAtPrice === 'number' && Number.isFinite(body.compareAtPrice)
        ? Math.max(0, Math.round(body.compareAtPrice))
        : existing?.compareAtPrice;

  const stock =
    typeof body.stock === 'number' && Number.isFinite(body.stock)
      ? Math.max(0, Math.round(body.stock))
      : existing?.stock ?? 0;

  const badge: ProductBadge =
    typeof body.badge === 'string' && ALLOWED_BADGES.includes(body.badge as ProductBadge)
      ? (body.badge as ProductBadge)
      : existing?.badge ?? '';

  const rawSizes = Array.isArray(body.sizes) ? body.sizes : existing?.sizes ?? ['S', 'M', 'L', 'XL'];
  const sizes = rawSizes.filter((s): s is ProductSize =>
    typeof s === 'string' && ALLOWED_SIZES.includes(s as ProductSize)
  );

  const image =
    typeof body.image === 'string'
      ? sanitizeUrl(body.image, '')
      : existing?.image ?? '';

  const visualType: Product['visualType'] =
    body.visualType === 'editorial-knit' || body.visualType === 'editorial-beanie'
      ? body.visualType
      : body.visualType === 'photo'
        ? 'photo'
        : image
          ? 'photo'
          : existing?.visualType ?? 'editorial-knit';

  return {
    id: existing?.id ?? `prod-${crypto.randomUUID().slice(0, 8)}`,
    slug: existing?.slug ?? `${slugify(name)}-${crypto.randomUUID().slice(0, 4)}`,
    name,
    category,
    price,
    compareAtPrice,
    rating:
      typeof body.rating === 'number' && Number.isFinite(body.rating)
        ? Math.min(5, Math.max(1, Number(body.rating.toFixed(1))))
        : existing?.rating ?? 4.8,
    reviewsCount:
      typeof body.reviewsCount === 'number' && Number.isFinite(body.reviewsCount)
        ? Math.max(0, Math.round(body.reviewsCount))
        : existing?.reviewsCount ?? 1,
    badge,
    colorName:
      typeof body.colorName === 'string'
        ? body.colorName.trim().slice(0, 48)
        : existing?.colorName ?? 'Obsidian',
    colorHex:
      typeof body.colorHex === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(body.colorHex.trim())
        ? body.colorHex.trim()
        : existing?.colorHex ?? '#181818',
    sizes: sizes.length > 0 ? sizes : ['M', 'L'],
    stock,
    fabric:
      typeof body.fabric === 'string'
        ? body.fabric.trim().slice(0, 140)
        : existing?.fabric ?? 'Premium winter blend',
    warmthRating:
      typeof body.warmthRating === 'string'
        ? body.warmthRating.trim().slice(0, 48)
        : existing?.warmthRating ?? 'Winter Rated',
    description:
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 500)
        : existing?.description ?? '',
    image,
    imageFilter:
      typeof body.imageFilter === 'string' ? body.imageFilter.trim().slice(0, 120) : existing?.imageFilter,
    visualType,
    featured: typeof body.featured === 'boolean' ? body.featured : existing?.featured ?? false,
    trending: typeof body.trending === 'boolean' ? body.trending : existing?.trending ?? false,
    active: typeof body.active === 'boolean' ? body.active : existing?.active ?? true,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const product = normalizeProductFields(body);
    if (!product) {
      return NextResponse.json({ error: 'Valid product name is required.' }, { status: 400 });
    }
    await mutateStore((draft) => {
      draft.products.unshift(product);
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/products failed:', err);
    return NextResponse.json({ error: 'Unable to create product.' }, { status: 500 });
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
      return NextResponse.json({ error: 'Product id is required.' }, { status: 400 });
    }
    const updated = await mutateStore((draft) => {
      const idx = draft.products.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const next = normalizeProductFields(body, draft.products[idx]);
      if (!next) return 'INVALID' as const;
      draft.products[idx] = next;
      return next;
    });
    if (!updated) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }
    if (updated === 'INVALID') {
      return NextResponse.json({ error: 'Invalid product fields.' }, { status: 400 });
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error('PATCH /api/admin/products failed:', err);
    return NextResponse.json({ error: 'Unable to update product.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const id = req.nextUrl.searchParams.get('id') ?? '';
    if (!id) {
      return NextResponse.json({ error: 'Product id is required.' }, { status: 400 });
    }
    const removed = await mutateStore((draft) => {
      const before = draft.products.length;
      draft.products = draft.products.filter((p) => p.id !== id);
      return draft.products.length < before;
    });
    if (!removed) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/admin/products failed:', err);
    return NextResponse.json({ error: 'Unable to delete product.' }, { status: 500 });
  }
}
