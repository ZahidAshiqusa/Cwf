import type {
  CartItem,
  Coupon,
  CouponScope,
  Product,
  ProductCategory,
  PublicCoupon,
  SortOption,
} from './types';

/**
 * Format numeric PKR amounts strictly with comma separators and Pakistani rupee sign.
 * Example: 140000 -> "₨ 140,000"
 */
export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₨ ${safe.toLocaleString('en-PK')}`;
}

/**
 * Normalize Pakistani phone numbers to international WhatsApp format (923XXXXXXXXX).
 * Supports inputs such as "0300-1234567", "0300 1234567", "+92 300 1234567", "3001234567".
 */
export function normalizePakistanPhone(raw: string): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0092') && digits.length >= 13) {
    return digits.slice(2);
  }
  if (digits.startsWith('92') && digits.length === 12) {
    return digits;
  }
  if (digits.startsWith('0') && digits.length === 11 && digits.startsWith('03')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith('3') && digits.length === 10) {
    return `92${digits}`;
  }
  return digits;
}

export function isValidPakistanPhone(raw: string): boolean {
  const normalized = normalizePakistanPhone(raw);
  return /^923\d{9}$/.test(normalized);
}

/**
 * Reject dangerous URL schemes (javascript:, data:, vbscript:) for dynamic href/src values.
 */
export function sanitizeUrl(raw: string, fallback = '#'): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function buildWhatsAppOrderUrl(params: {
  businessPhone: string;
  productName: string;
  size: string;
  color: string;
  price: number;
  quantity?: number;
}): string {
  const phone = normalizePakistanPhone(params.businessPhone) || '923000000000';
  const qty = params.quantity && params.quantity > 0 ? params.quantity : 1;
  const total = params.price * qty;
  const message = [
    `Assalam-o-Alaikum SBOutfit Hasilpur,`,
    `I would like to order:`,
    `• Item: ${params.productName}`,
    `• Color: ${params.color}`,
    `• Size: ${params.size}`,
    `• Qty: ${qty}`,
    `• Total: ${formatPKR(total)}`,
    `Please confirm availability and delivery.`,
  ].join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildCartWhatsAppUrl(params: {
  businessPhone: string;
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  city?: string;
  address?: string;
  items: Array<{ name: string; size: string; color: string; quantity: number; price: number }>;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
}): string {
  const phone = normalizePakistanPhone(params.businessPhone) || '923000000000';
  const lines = params.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (${item.color}, ${item.size}) x${item.quantity} — ${formatPKR(
        item.price * item.quantity
      )}`
  );

  const header = params.orderNumber
    ? `Order Confirmed: ${params.orderNumber}`
    : `New Order Request — SBOutfit Hasilpur`;

  const body = [
    `Assalam-o-Alaikum SBOutfit Hasilpur,`,
    header,
    ``,
    ...lines,
    ``,
    `Subtotal: ${formatPKR(params.subtotal)}`,
    params.discount > 0
      ? `Discount${params.couponCode ? ` (${params.couponCode})` : ''}: -${formatPKR(params.discount)}`
      : null,
    `Delivery: ${params.shippingFee === 0 ? 'Free' : formatPKR(params.shippingFee)}`,
    `Grand Total: ${formatPKR(params.total)}`,
    params.customerName ? `` : null,
    params.customerName ? `Name: ${params.customerName}` : null,
    params.customerPhone ? `Phone: ${normalizePakistanPhone(params.customerPhone)}` : null,
    params.city ? `City: ${params.city}` : null,
    params.address ? `Address: ${params.address}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(body)}`;
}

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Puffer Jackets',
  'Hoodies',
  'Denim',
  'Knitwear',
  'Accessories',
];

export interface CouponLineItem {
  productId: string;
  category?: ProductCategory;
  price: number;
  quantity: number;
}

export interface CouponValidationResult {
  valid: boolean;
  reason?: string;
  discountAmount: number;
  eligibleSubtotal?: number;
  matchedItemCount?: number;
  coupon?: PublicCoupon;
}

function parseCouponExpiryEndMs(expiresAt: string): number {
  const trimmed = String(expiresAt ?? '').trim();
  if (!trimmed) return Number.NaN;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return Date.parse(`${trimmed}T23:59:59.999Z`);
  }
  return Date.parse(trimmed);
}

export function getCouponScope(coupon: Pick<Coupon, 'scope' | 'applicableCategories' | 'applicableProductIds'>): CouponScope {
  if (coupon.scope === 'categories' && coupon.applicableCategories && coupon.applicableCategories.length > 0) {
    return 'categories';
  }
  if (coupon.scope === 'products' && coupon.applicableProductIds && coupon.applicableProductIds.length > 0) {
    return 'products';
  }
  return 'all';
}

export function formatCouponScopeLabel(
  coupon: Pick<Coupon, 'scope' | 'applicableCategories' | 'applicableProductIds'>
): string {
  const scope = getCouponScope(coupon);
  if (scope === 'categories' && coupon.applicableCategories?.length) {
    return coupon.applicableCategories.join(', ');
  }
  if (scope === 'products' && coupon.applicableProductIds?.length) {
    const count = coupon.applicableProductIds.length;
    return count === 1 ? '1 selected item' : `${count} selected items`;
  }
  return 'All items';
}

export function getEligibleSubtotalForCoupon(
  coupon: Pick<Coupon, 'scope' | 'applicableCategories' | 'applicableProductIds'>,
  items: CouponLineItem[]
): { eligibleSubtotal: number; matchedItemCount: number } {
  const scope = getCouponScope(coupon);
  let eligibleSubtotal = 0;
  let matchedItemCount = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    const price = Math.max(0, item.price);
    if (qty <= 0 || price <= 0) continue;

    let matches = true;
    if (scope === 'categories') {
      matches = Boolean(item.category && coupon.applicableCategories?.includes(item.category));
    } else if (scope === 'products') {
      matches = Boolean(coupon.applicableProductIds?.includes(item.productId));
    }

    if (matches) {
      eligibleSubtotal += price * qty;
      matchedItemCount += qty;
    }
  }

  return { eligibleSubtotal, matchedItemCount };
}

export function toPublicCoupon(coupon: Coupon): PublicCoupon {
  const scope = getCouponScope(coupon);
  return {
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    minOrderPKR: coupon.minOrderPKR,
    expiresAt: coupon.expiresAt,
    scope,
    applicableCategories: scope === 'categories' ? coupon.applicableCategories : undefined,
    applicableProductIds: scope === 'products' ? coupon.applicableProductIds : undefined,
  };
}

export function getPublicActiveCoupons(coupons: Coupon[], nowMs = Date.now()): PublicCoupon[] {
  return coupons
    .filter((coupon) => {
      if (!coupon.active) return false;
      if (coupon.expiresAt) {
        const expiryMs = parseCouponExpiryEndMs(coupon.expiresAt);
        if (Number.isFinite(expiryMs) && nowMs > expiryMs) return false;
      }
      if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return false;
      return true;
    })
    .map(toPublicCoupon);
}

export function validateCouponForSubtotal(
  coupon: Coupon | undefined,
  subtotal: number,
  nowMs = Date.now(),
  eligibleItems?: CouponLineItem[]
): CouponValidationResult {
  if (!coupon || !coupon.active) {
    return { valid: false, reason: 'Coupon code is invalid or inactive.', discountAmount: 0 };
  }
  if (coupon.expiresAt) {
    const expiryMs = parseCouponExpiryEndMs(coupon.expiresAt);
    if (Number.isFinite(expiryMs) && nowMs > expiryMs) {
      return { valid: false, reason: 'This coupon has expired.', discountAmount: 0 };
    }
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, reason: 'This coupon has reached its usage limit.', discountAmount: 0 };
  }

  const scope = getCouponScope(coupon);
  let eligibleSubtotal = Math.max(0, subtotal);
  let matchedItemCount: number | undefined;

  if (eligibleItems) {
    const computed = getEligibleSubtotalForCoupon(coupon, eligibleItems);
    eligibleSubtotal = computed.eligibleSubtotal;
    matchedItemCount = computed.matchedItemCount;
    if (scope !== 'all' && matchedItemCount === 0) {
      const target = formatCouponScopeLabel(coupon);
      return {
        valid: false,
        reason: `This coupon applies only to ${target}.`,
        discountAmount: 0,
        eligibleSubtotal: 0,
        matchedItemCount: 0,
      };
    }
  }

  if (eligibleSubtotal < coupon.minOrderPKR) {
    const scopeHint = scope === 'all' ? 'order' : `${formatCouponScopeLabel(coupon)} subtotal`;
    return {
      valid: false,
      reason: `Minimum ${scopeHint} of ${formatPKR(coupon.minOrderPKR)} required.`,
      discountAmount: 0,
      eligibleSubtotal,
      matchedItemCount,
    };
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, coupon.discountValue));
    discountAmount = Math.round((eligibleSubtotal * pct) / 100);
  } else {
    discountAmount = Math.min(eligibleSubtotal, Math.max(0, Math.round(coupon.discountValue)));
  }

  return {
    valid: true,
    discountAmount,
    eligibleSubtotal,
    matchedItemCount,
    coupon: toPublicCoupon(coupon),
  };
}

export function calculatePublicCouponDiscount(
  coupon: PublicCoupon,
  items: CouponLineItem[],
  nowMs = Date.now()
): CouponValidationResult {
  const synthetic: Coupon = {
    id: coupon.code,
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    minOrderPKR: coupon.minOrderPKR,
    maxUses: 0,
    usedCount: 0,
    expiresAt: coupon.expiresAt,
    active: true,
    scope: coupon.scope,
    applicableCategories: coupon.applicableCategories,
    applicableProductIds: coupon.applicableProductIds,
  };
  const subtotal = items.reduce(
    (sum, i) => sum + Math.max(0, i.price) * Math.max(0, Math.floor(i.quantity)),
    0
  );
  return validateCouponForSubtotal(synthetic, subtotal, nowMs, items);
}

export function calculateCartTotals(params: {
  items: Pick<CartItem, 'price' | 'quantity'>[];
  discountAmount?: number;
  freeDeliveryThresholdPKR: number;
  standardDeliveryFeePKR: number;
  city?: string;
}): {
  itemCount: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
} {
  const itemCount = params.items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const subtotal = params.items.reduce(
    (sum, item) => sum + Math.max(0, item.price) * Math.max(0, item.quantity),
    0
  );
  const discount = Math.min(subtotal, Math.max(0, Math.round(params.discountAmount ?? 0)));
  const afterDiscount = Math.max(0, subtotal - discount);
  const isHasilpur = (params.city ?? '').trim().toLowerCase().includes('hasilpur');
  const qualifiesFree =
    afterDiscount === 0 ||
    isHasilpur ||
    afterDiscount >= params.freeDeliveryThresholdPKR;
  const shippingFee = qualifiesFree ? 0 : Math.max(0, params.standardDeliveryFeePKR);
  const total = afterDiscount + shippingFee;

  return { itemCount, subtotal, discount, shippingFee, total };
}

export function filterAndSortProducts(
  products: Product[],
  options: {
    category: 'All' | ProductCategory;
    sort: SortOption;
    searchQuery?: string;
    sizeFilter?: string;
    saleOnly?: boolean;
    inStockOnly?: boolean;
  }
): Product[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (!p.active) return false;
    if (options.category !== 'All' && p.category !== options.category) return false;
    if (options.saleOnly && !(p.compareAtPrice && p.compareAtPrice > p.price)) return false;
    if (options.inStockOnly && p.stock <= 0) return false;
    if (options.sizeFilter && options.sizeFilter !== 'All') {
      if (!p.sizes.includes(options.sizeFilter as Product['sizes'][number])) return false;
    }
    if (q) {
      const hay = `${p.name} ${p.category} ${p.colorName} ${p.fabric} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        if (a.trending !== b.trending) return a.trending ? -1 : 1;
        return 0;
      });
      break;
  }

  return sorted;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
